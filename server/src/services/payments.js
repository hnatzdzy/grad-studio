import { randomUUID } from 'node:crypto';
import { inTransaction } from '../db.js';
import { AppError, forbidden, notFound } from '../errors.js';
import * as repo from '../repositories/payments.js';
import { depositFor, remainingFor } from './money.js';
import { bookingFacts, assertTransition } from './transitions.js';
import { checkClash } from './availability.js';
import { assignStaff } from './jobs-core.js';
import { scheduleReminders } from './reminder-schedule.js';
import { paymentUrl, gatewayConfig, verifyReturn, invalidReturn } from './gateway.js';

const processed = (p, b) =>
  new AppError(409, 'INVALID_STATUS', 'Khoản thanh toán này đã được xử lý.', details(p, b));
const expired = (p, b) =>
  new AppError(
    409,
    'INVALID_STATUS',
    'Khoản thanh toán này đã hết hạn. Vui lòng tạo khoản thanh toán mới.',
    details(p, b),
  );
const brief = (b) => ({ code: b.code, status: b.status });
const details = (p, b) => ({ paymentId: p.id, paymentStatus: p.status, bookingStatus: b.status });

async function ready(ctx, booking, type) {
  const facts = await bookingFacts(ctx, booking.code);
  assertTransition(facts, type === 'deposit' ? 'deposit' : 'pay-remaining');
  if (
    type === 'remaining' &&
    (!facts.depositPaid || !(await repo.savedSelection(ctx.db, booking.code)))
  ) {
    throw new AppError(409, 'INVALID_STATUS', 'Chưa thể thanh toán phần còn lại ở bước này.');
  }
}
export async function create(ctx, input, ip) {
  return inTransaction(ctx.db, async (db) => {
    const booking = await repo.lockBooking(db, input.bookingCode);
    if (!booking) throw notFound('Không tìm thấy booking này.');
    if (booking.customer_id !== ctx.user.id) throw forbidden();
    await ready({ ...ctx, db }, booking, input.type);
    gatewayConfig(ctx.config);
    const deposit = depositFor(booking.price);
    const amount = input.type === 'deposit' ? deposit : remainingFor(booking.price, deposit);
    const ref = randomUUID().replaceAll('-', '');
    const redirectUrl = paymentUrl(
      ctx.config,
      { bookingCode: booking.code, type: input.type, amount },
      ref,
      ip,
    );
    const payment = await repo.create(db, booking, input.type, amount, ref, ctx.now(), redirectUrl);
    return { payment: repo.toPayment(payment), redirectUrl };
  });
}
export async function read(ctx, id) {
  let payment = await repo.findPayment(ctx.db, id);
  if (!payment) throw notFound('Không tìm thấy khoản thanh toán này.');
  if (payment.customer_id !== ctx.user.id) throw forbidden();
  await repo.expireOne(ctx.db, payment.id, ctx.now());
  payment = await repo.findPayment(ctx.db, id);
  return {
    payment: repo.toPayment(payment),
    booking: { code: payment.booking_code, status: payment.booking_status },
    provider: 'vnpay',
    redirectUrl:
      payment.status === 'Chờ thanh toán' ? (payment.gateway_response?.redirectUrl ?? null) : null,
  };
}
export async function confirm(ctx, parameters) {
  const verified = verifyReturn(ctx.config, parameters);
  const reference = await repo.byReference(ctx.db, verified.reference);
  if (!reference) throw notFound('Không tìm thấy khoản thanh toán này.');
  const result = await inTransaction(ctx.db, async (db) => {
    const booking = await repo.lockBooking(db, reference.booking_code);
    if (booking.customer_id !== ctx.user.id) throw forbidden();
    let payment = await repo.lockPayment(db, reference.id);
    if (payment.amount * 100 !== verified.amount) throw invalidReturn();
    if (
      payment.status !== 'Chờ thanh toán' ||
      (await repo.paidPart(db, booking.code, payment.type))
    ) {
      return { error: processed(payment, booking) };
    }
    const now = ctx.now();
    if (payment.expires_at <= now) {
      payment = await repo.expireOne(db, payment.id, now);
      return { error: expired(payment, booking) };
    }
    if (!verified.success) {
      payment = await repo.mark(db, payment.id, 'Thất bại', now, verified.fields);
      return {
        error: new AppError(
          402,
          'PAYMENT_FAILED',
          'Thanh toán không thành công. Bạn có thể thử lại từ chi tiết booking.',
          details(payment, booking),
        ),
      };
    }
    if (booking.status === 'Đã hủy') {
      payment = await repo.mark(db, payment.id, 'Đã thanh toán', now, verified.fields);
      return {
        error: new AppError(
          409,
          'INVALID_STATUS',
          'Booking đã bị hủy. Khoản tiền đã được ghi nhận, studio sẽ liên hệ để hoàn tiền.',
          details(payment, booking),
        ),
      };
    }
    const scoped = { ...ctx, db };
    try {
      await ready(scoped, booking, payment.type);
    } catch (error) {
      if (error instanceof AppError && error.status === 409)
        return { error: processed(payment, booking) };
      throw error;
    }
    if (payment.type === 'deposit') {
      const items = await repo.lockItems(db, booking.code);
      const clash = await checkClash(scoped, { items, excludeBookingId: booking.code });
      payment = await repo.mark(db, payment.id, 'Đã thanh toán', now, verified.fields);
      if (clash.clashes.length) {
        const first = clash.clashes[0];
        return {
          error: new AppError(
            409,
            'SLOT_CLASH',
            'Đã nhận tiền cọc nhưng lịch này vừa có người khác đặt, booking chưa được giữ chỗ. Studio sẽ liên hệ với bạn.',
            {
              ...details(payment, booking),
              resource: first.resource,
              busyFrom: first.busyFrom,
              busyTo: first.busyTo,
            },
          ),
        };
      }
      await repo.confirmBooking(db, booking.code, now);
      booking.status = 'Đã đặt lịch';
      await assignStaff(scoped, booking);
      await scheduleReminders(scoped, booking);
    } else {
      payment = await repo.mark(db, payment.id, 'Đã thanh toán', now, verified.fields);
    }
    return { payment: repo.toPayment(payment), booking: brief(booking) };
  });
  // Refusals that record received money/failure must be thrown AFTER transaction commit.
  if (result.error) throw result.error;
  return result;
}
