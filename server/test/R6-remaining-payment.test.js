import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';
import { photoIdOf, saveSelectionRows, vn } from './fixtures/staff-gallery.js';

// R6 with real remaining attempts of GS-1020 (Hằng). Every payment here is created and settled
// through Vy's HTTP endpoints, with the VNPay return signed only inside the test boundary
// (helpers/f7.js); no sandbox is contacted and no payment row is inserted by hand. The test clock
// of startTestServer moves to a payment's own deadline; nothing waits in real time.
//
// Grounded in payments.md (PO 35 late receipt, GET resume, failure, paid part) and gallery.md
// (canReceive, receiveNotice, selection.locked) as committed on this branch. The PO 37 refusal of
// a second live attempt is in R6-PO37-remaining-checkout.test.js.

const START = vn('2026-10-23T14:00');
const LINK = 'https://example.com/anh-cuoi/GS-1020';
const CHOICE = [12, 4, 7].map((n) => photoIdOf('GS-1020', n));
const PAY_FIRST = 'Bạn cần thanh toán 70% trước khi nhận ảnh.';
const NOT_READY = 'Chưa thể thanh toán phần còn lại ở bước này.';
const EXPIRED = 'Khoản thanh toán này đã hết hạn. Vui lòng tạo khoản thanh toán mới.';
const FAILED = 'Thanh toán không thành công. Bạn có thể thử lại từ chi tiết booking.';

describe('R6 remaining payment attempts of GS-1020', () => {
  let db;
  let server;
  let now;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(now), env: gatewayEnv });
  });
  after(async () => {
    await server?.close();
    await db?.end();
  });
  beforeEach(async () => {
    now = START;
    await seed(db);
    await saveSelectionRows(db, 'GS-1020', CHOICE);
    await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
  });

  const http = (method, path, body) =>
    server.request(method, path, { token: tokenFor('linh'), body });
  const payRemaining = () =>
    http('POST', '/api/payments', { bookingCode: 'GS-1020', type: 'remaining' });
  const confirm = (parameters) => http('POST', '/api/payments/vnpay/confirm', { parameters });
  const gallery = async () => {
    const res = await http('GET', '/api/bookings/GS-1020/gallery');
    assert.equal(res.status, 200, res.text);
    return res.body.gallery;
  };
  const receive = () => http('POST', '/api/bookings/GS-1020/receive');
  // Everything a refused step must leave alone, scoped to GS-1020.
  const scoped = async () => ({
    booking: (
      await db.query('SELECT status, completed_at, final_link FROM bookings WHERE code = $1', [
        'GS-1020',
      ])
    ).rows,
    conversation: (
      await db.query('SELECT id, status FROM conversations WHERE id = $1', ['conv-linh-1020'])
    ).rows,
    selection: (
      await db.query(
        `SELECT s.saved_at, p.photo_id, p.position, p.note, p.edit_status
         FROM photo_selections s JOIN selection_photos p USING (booking_code)
         WHERE s.booking_code = $1 ORDER BY p.position`,
        ['GS-1020'],
      )
    ).rows,
    jobs: (
      await db.query('SELECT id, status FROM jobs WHERE booking_code = $1 ORDER BY id', ['GS-1020'])
    ).rows,
    reminders: (
      await db.query('SELECT * FROM reminders WHERE booking_code = $1 ORDER BY 1', ['GS-1020'])
    ).rows,
  });
  const rows = async () =>
    (
      await db.query(
        `SELECT id, status, settled_at, gateway_response->'lateReceipt' AS late
         FROM payments WHERE booking_code = $1 AND type = 'remaining' ORDER BY id`,
        ['GS-1020'],
      )
    ).rows;

  test('R6 a live remaining attempt is read back with its own checkout and deadline, and Nhận ảnh stays refused', async () => {
    const created = await payRemaining();
    assert.equal(created.status, 201, created.text);
    const { payment, redirectUrl } = created.body;
    assert.equal(payment.amount, 483000);

    const read = await http('GET', `/api/payments/${payment.id}`);
    assert.equal(read.status, 200, read.text);
    assert.equal(read.body.payment.status, 'Chờ thanh toán');
    assert.equal(read.body.payment.expiresAt, payment.expiresAt);
    assert.equal(read.body.provider, 'vnpay');
    assert.equal(read.body.redirectUrl, redirectUrl);
    assert.deepEqual(read.body.booking, { code: 'GS-1020', status: 'Đã đặt lịch' });

    // While it is live the choice stays changeable and nothing can be received (gallery.md).
    const g = await gallery();
    assert.equal(g.selection.locked, false);
    assert.equal(g.canReceive, false);
    assert.equal(g.receiveNotice, PAY_FIRST);
    const before = await scoped();
    const res = await receive();
    assert.equal(res.status, 409, res.text);
    assert.equal(res.body.error.message, PAY_FIRST);
    assert.deepEqual(await scoped(), before);
  });

  test('R6 PO35 a signed VNPay success received at the deadline is a late receipt, never Nhận ảnh, even with the final link', async () => {
    const { payment, redirectUrl } = (await payRemaining()).body;
    const before = await scoped();

    now = payment.expiresAt;
    const late = await confirm(signedReturn(redirectUrl));
    assert.equal(late.status, 409, late.text);
    assert.equal(late.body.error.code, 'INVALID_STATUS');
    assert.equal(late.body.error.message, EXPIRED);
    assert.equal(late.body.error.details.paymentId, payment.id);
    assert.equal(late.body.error.details.paymentStatus, 'Thất bại');
    assert.equal(late.body.error.details.bookingStatus, 'Đã đặt lịch');

    const [row] = await rows();
    assert.equal(row.status, 'Thất bại');
    assert.equal(row.late.amount, 483000);
    assert.equal(row.late.provider, 'vnpay');
    assert.equal(row.late.label, 'nhận sau hạn');
    assert.ok(row.late.transactionId);
    assert.ok(row.late.receivedAt);
    assert.deepEqual(await scoped(), before);

    const g = await gallery();
    assert.equal(g.finalFileUrl, LINK);
    assert.equal(g.selection.locked, false);
    assert.equal(g.canReceive, false);
    assert.equal(g.receiveNotice, PAY_FIRST);
    assert.equal(g.canPayRemaining, true);
    assert.deepEqual(
      g.remainingPayments.map((p) => [p.id, p.status]),
      [[payment.id, 'Thất bại']],
    );

    const res = await receive();
    assert.equal(res.status, 409, res.text);
    assert.equal(res.body.error.message, PAY_FIRST);
    assert.deepEqual(await scoped(), before);

    // The replay changes neither the receipt nor the booking.
    const saved = await rows();
    assert.equal((await confirm(signedReturn(redirectUrl))).status, 409);
    assert.deepEqual(await rows(), saved);
    assert.deepEqual(await scoped(), before);

    // A new attempt is the only way on, still at the deadline: the late receipt is not counted
    // as paid and the clock is not turned back.
    const next = await payRemaining();
    assert.equal(next.status, 201, next.text);
    assert.notEqual(next.body.payment.id, payment.id);
  });

  test('R6 a verified gateway failure ends the attempt and a new one can be created', async () => {
    const { payment, redirectUrl } = (await payRemaining()).body;
    const before = await scoped();
    const failed = await confirm(
      signedReturn(redirectUrl, { vnp_ResponseCode: '24', vnp_TransactionStatus: '02' }),
    );
    assert.equal(failed.status, 402, failed.text);
    assert.equal(failed.body.error.message, FAILED);
    assert.equal(failed.body.error.details.paymentId, payment.id);
    assert.equal(failed.body.error.details.paymentStatus, 'Thất bại');
    assert.deepEqual(await scoped(), before);
    assert.equal((await receive()).status, 409);

    const next = await payRemaining();
    assert.equal(next.status, 201, next.text);
    assert.notEqual(next.body.payment.id, payment.id);
  });

  test('R6 an attempt read at its deadline is Thất bại and a new one can be created', async () => {
    const { payment } = (await payRemaining()).body;
    now = payment.expiresAt;
    const read = await http('GET', `/api/payments/${payment.id}`);
    assert.equal(read.body.payment.status, 'Thất bại');
    assert.equal(read.body.redirectUrl, null);
    const next = await payRemaining();
    assert.equal(next.status, 201, next.text);
    assert.notEqual(next.body.payment.id, payment.id);
  });

  test('R6 once the 70% is paid no further attempt is created, and only then Nhận ảnh is accepted', async () => {
    const { payment, redirectUrl } = (await payRemaining()).body;
    const ok = await confirm(signedReturn(redirectUrl));
    assert.equal(ok.status, 200, ok.text);
    assert.equal(ok.body.payment.status, 'Đã thanh toán');
    assert.equal((await gallery()).selection.locked, true);

    const saved = await rows();
    const again = await payRemaining();
    assert.equal(again.status, 409, again.text);
    assert.deepEqual(again.body, { error: { code: 'INVALID_STATUS', message: NOT_READY } });
    assert.deepEqual(await rows(), saved);
    assert.deepEqual(
      saved.map((r) => [r.id, r.status]),
      [[payment.id, 'Đã thanh toán']],
    );

    const res = await receive();
    assert.equal(res.status, 200, res.text);
    assert.equal(res.body.gallery.bookingStatus, 'Hoàn thành');
  });
});
