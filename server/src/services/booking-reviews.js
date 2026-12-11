import { randomUUID } from 'node:crypto';
import { inTransaction } from '../db.js';
import { AppError, forbidden, notFound } from '../errors.js';
import * as repository from '../repositories/booking-reviews.js';

async function ownedBooking(ctx, code, lock = false) {
  const booking = await repository.booking(ctx.db, code, { lock });
  if (!booking) throw notFound('Không tìm thấy booking này.');
  if (booking.customer_id !== ctx.user.id) throw forbidden();
  return booking;
}

export async function read(ctx, code) {
  const booking = await ownedBooking(ctx, code);
  const review = await repository.find(ctx.db, code);
  return {
    canReview: booking.status === 'Hoàn thành' && !review,
    review: review ? repository.ownerReview(review) : null,
  };
}

export function submit(ctx, code, input) {
  return inTransaction(ctx.db, async (db) => {
    const booking = await ownedBooking({ ...ctx, db }, code, true);
    if (booking.status !== 'Hoàn thành') {
      throw new AppError(409, 'INVALID_STATUS', 'Chỉ đánh giá sau khi booking Hoàn thành.');
    }
    const row = await repository.insert(db, {
      id: `rvw-${randomUUID()}`,
      bookingCode: code,
      customerId: ctx.user.id,
      serviceId: booking.service_id,
      authorName: booking.author_name,
      rating: input.rating,
      text: input.text,
      createdAt: ctx.now(),
    });
    if (!row) throw new AppError(409, 'REVIEW_EXISTS', 'Bạn đã đánh giá booking này rồi.');
    return { review: repository.ownerReview(row) };
  });
}

export async function list(ctx, serviceId) {
  if (serviceId !== undefined && !(await repository.serviceExists(ctx.db, serviceId))) {
    throw notFound('Không tìm thấy dịch vụ này.');
  }
  return { reviews: await repository.list(ctx.db, serviceId) };
}
