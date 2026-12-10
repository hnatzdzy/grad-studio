import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv } from './helpers/f7.js';
import { photoIdOf, saveSelectionRows, vn } from './fixtures/staff-gallery.js';

// R6 and PO 37 on the remaining 70% of GS-1020 (Hằng). Expected values come from Vy's payment
// contract commit eb6aa4d ("Define PO37 live checkout conflicts in the payment contract", branch
// vy/f7-po37-payment-guard): while a remaining attempt of the same booking is live, a new
// POST /api/payments is 409 INVALID_STATUS, message `Bạn đang có một giao dịch chờ thanh toán đến
// HH:MM.`, details `{ paymentId, expiresAt }`, for either provider, before any order is opened.
// Until that commit and its implementation are merged into this branch the PO 37 cases are red on
// purpose; they are not skipped. Only the ZaloPay sandbox host is stubbed, inside the test.

const START = vn('2026-10-23T14:00');
const LINK = 'https://example.com/anh-cuoi/GS-1020';
const CHOICE = [12, 4, 7].map((n) => photoIdOf('GS-1020', n));
const PAY_FIRST = 'Bạn cần thanh toán 70% trước khi nhận ảnh.';
const env = {
  ...gatewayEnv,
  VNP_PAYMENT_TTL_SECONDS: '1200',
  ZALOPAY_PAYMENT_TTL_SECONDS: '1800',
  ZALOPAY_APP_ID: '1234',
  ZALOPAY_KEY_ONE: randomBytes(32).toString('hex'),
};
const realFetch = globalThis.fetch;

// HH:MM of an instant in Vietnam time (UTC+7, no daylight saving), computed here so the expected
// message does not come from the production formatter.
function vietnamClock(iso) {
  const local = new Date(Date.parse(iso) + 7 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
}

describe('R6 PO37 one live remaining checkout of GS-1020', () => {
  let db;
  let server;
  let now;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(now), env });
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

  function stubZaloPay(t) {
    const orders = [];
    t.mock.method(globalThis, 'fetch', async (url, opts) => {
      if (!String(url).startsWith('https://sb-openapi.zalopay.vn/')) return realFetch(url, opts);
      if (String(url).endsWith('/create')) {
        orders.push(JSON.parse(opts.body));
        return Response.json({
          return_code: 1,
          order_url: 'https://qcgateway.zalopay.vn/openinapp?order=r6-po37',
        });
      }
      return Response.json({ return_code: 3 });
    });
    return orders;
  }
  const http = (method, path, body) =>
    server.request(method, path, { token: tokenFor('linh'), body });
  const payRemaining = (provider) =>
    http('POST', '/api/payments', { bookingCode: 'GS-1020', type: 'remaining', provider });
  const rows = async () =>
    (
      await db.query(
        `SELECT id, status, expires_at FROM payments
         WHERE booking_code = $1 AND type = 'remaining' ORDER BY id`,
        ['GS-1020'],
      )
    ).rows;
  const scoped = async () => ({
    booking: (
      await db.query('SELECT status, completed_at, final_link FROM bookings WHERE code = $1', [
        'GS-1020',
      ])
    ).rows,
    conversation: (
      await db.query('SELECT status FROM conversations WHERE id = $1', ['conv-linh-1020'])
    ).rows,
    selection: (
      await db.query(
        'SELECT photo_id, position, note FROM selection_photos WHERE booking_code = $1 ORDER BY position',
        ['GS-1020'],
      )
    ).rows,
    jobs: (
      await db.query('SELECT id, status FROM jobs WHERE booking_code = $1 ORDER BY id', ['GS-1020'])
    ).rows,
  });
  function refusedFor(res, payment) {
    assert.equal(res.status, 409, res.text);
    assert.equal(res.body.error.code, 'INVALID_STATUS');
    assert.equal(
      res.body.error.message,
      `Bạn đang có một giao dịch chờ thanh toán đến ${vietnamClock(payment.expiresAt)}.`,
    );
    assert.deepEqual(res.body.error.details, {
      paymentId: payment.id,
      expiresAt: payment.expiresAt,
    });
  }

  for (const [first, second] of [
    ['vnpay', 'vnpay'],
    ['vnpay', 'zalopay'],
    ['zalopay', 'vnpay'],
  ]) {
    test(`R6 PO37 a live ${first} remaining refuses a new ${second} attempt and changes nothing`, async (t) => {
      const orders = stubZaloPay(t);
      const created = await payRemaining(first);
      assert.equal(created.status, 201, created.text);
      const { payment, redirectUrl } = created.body;
      const ordersBefore = orders.length;
      const rowsBefore = await rows();
      const before = await scoped();

      refusedFor(await payRemaining(second), payment);
      assert.equal(orders.length, ordersBefore, 'no new ZaloPay order is opened');
      assert.deepEqual(await rows(), rowsBefore);
      assert.deepEqual(await scoped(), before);

      // The live attempt is resumed by its ID, with its original checkout and provider.
      const read = await http('GET', `/api/payments/${payment.id}`);
      assert.equal(read.body.payment.status, 'Chờ thanh toán');
      assert.equal(read.body.provider, first);
      assert.equal(read.body.redirectUrl, redirectUrl);

      // Refused checkout does not unlock Nhận ảnh or the photo choice.
      const g = (await http('GET', '/api/bookings/GS-1020/gallery')).body.gallery;
      assert.equal(g.selection.locked, false);
      assert.equal(g.canReceive, false);
      const receive = await http('POST', '/api/bookings/GS-1020/receive');
      assert.equal(receive.status, 409, receive.text);
      assert.equal(receive.body.error.message, PAY_FIRST);
      assert.deepEqual(await scoped(), before);
    });
  }

  test('R6 PO37 a double click on either provider creates one remaining attempt', async (t) => {
    stubZaloPay(t);
    const answers = await Promise.all([
      payRemaining('vnpay'),
      payRemaining('vnpay'),
      payRemaining('zalopay'),
    ]);
    assert.deepEqual(answers.map((r) => r.status).sort(), [201, 409, 409]);
    const { payment } = answers.find((r) => r.status === 201).body;
    for (const r of answers.filter((r) => r.status === 409)) refusedFor(r, payment);
    assert.deepEqual(
      (await rows()).map((r) => r.id),
      [payment.id],
    );
  });

  test('R6 PO37 at the deadline the attempt is released and a new one, on any provider, is created', async (t) => {
    stubZaloPay(t);
    const { payment } = (await payRemaining('vnpay')).body;
    now = payment.expiresAt;
    const next = await payRemaining('zalopay');
    assert.equal(next.status, 201, next.text);
    assert.notEqual(next.body.payment.id, payment.id);
    assert.equal(
      (await http('GET', `/api/payments/${payment.id}`)).body.payment.status,
      'Thất bại',
    );
  });
});
