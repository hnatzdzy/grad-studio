import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { useF7, signedReturn, gatewayEnv } from './helpers/f7.js';
import { setBookingState, tokenFor } from './helpers/index.js';

const f = useF7();
test('R8 payment URL uses the real sandbox, unique references, signature and 15 minute gateway deadline', async () => {
  const a = await f.create();
  const cancelled = signedReturn(a.redirectUrl, {
    vnp_ResponseCode: '24',
    vnp_TransactionStatus: '02',
  });
  assert.equal((await f.confirm(cancelled)).status, 402);
  const b = await f.create();
  const url = new URL(a.redirectUrl);
  assert.equal(url.origin + url.pathname, gatewayEnv.VNP_URL);
  const params = url.searchParams;
  const hash = params.get('vnp_SecureHash');
  params.delete('vnp_SecureHash');
  const encode = (value) => encodeURIComponent(value).replace(/%20/g, '+');
  const text = [...params.keys()]
    .sort()
    .map((k) => encode(k) + '=' + encode(params.get(k)))
    .join('&');
  assert.equal(hash, createHmac('sha512', gatewayEnv.VNP_HASH_SECRET).update(text).digest('hex'));
  assert.notEqual(params.get('vnp_TxnRef'), new URL(b.redirectUrl).searchParams.get('vnp_TxnRef'));
  assert.equal(params.get('vnp_ReturnUrl'), gatewayEnv.VNP_RETURN_URL);
  const date = (s) =>
    Date.parse(
      s.slice(0, 4) +
        '-' +
        s.slice(4, 6) +
        '-' +
        s.slice(6, 8) +
        'T' +
        s.slice(8, 10) +
        ':' +
        s.slice(10, 12) +
        ':' +
        s.slice(12, 14) +
        '+07:00',
    );
  assert.equal(date(params.get('vnp_ExpireDate')) - date(params.get('vnp_CreateDate')), 15 * 60000);
});

test('R8 unsigned, tampered, wrong-key, wrong-amount, wrong-terminal and duplicate-field returns change nothing', async () => {
  const p = await f.create();
  const valid = signedReturn(p.redirectUrl);
  const cases = [
    valid.replace(/vnp_SecureHash=[^&]+/, ''),
    valid.replace('vnp_Amount=54000000', 'vnp_Amount=1'),
    signedReturn(p.redirectUrl, {}, 'a-wrong-test-key'),
    signedReturn(p.redirectUrl, { vnp_Amount: '1' }),
    signedReturn(p.redirectUrl, { vnp_TmnCode: 'OTHER' }),
    valid + '&vnp_Amount=54000000',
    valid + '&unexpected=1',
    'status=success',
  ];
  for (const data of cases) assert.equal((await f.confirm(data)).status, 400);
  assert.equal(
    (await f.read('/api/payments/' + p.payment.id)).body.payment.status,
    'Chờ thanh toán',
  );
  assert.equal((await f.confirm(valid)).status, 200);
});

test('R8 sequential and concurrent replays apply a success only once without server errors', async () => {
  const p = await f.create();
  const data = signedReturn(p.redirectUrl);
  const results = await Promise.all([f.confirm(data), f.confirm(data)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await f.confirm(data)).status, 409);
  assert.equal(
    (await f.db.query("SELECT count(*)::int n FROM jobs WHERE booking_code = 'GS-1024'")).rows[0].n,
    3,
  );
  assert.equal(
    (await f.db.query("SELECT count(*)::int n FROM reminders WHERE booking_code = 'GS-1024'"))
      .rows[0].n,
    1,
  );
  assert.deepEqual(f.server.errors, []);
});

test('R8 expiry at the exact deadline refuses a signed success and records failure at the deadline', async () => {
  const p = await f.create();
  f.instant = p.payment.expiresAt;
  const res = await f.confirm(signedReturn(p.redirectUrl));
  assert.equal(res.status, 409);
  const read = await f.read('/api/payments/' + p.payment.id);
  assert.equal(read.body.payment.status, 'Thất bại');
  assert.equal(read.body.payment.settledAt, p.payment.expiresAt);
  assert.equal(read.body.booking.status, 'Chờ cọc 30%');
});

test('R8 valid late success on a cancelled booking records money without restoring its booking', async () => {
  const p = await f.create();
  await setBookingState(f.db, 'GS-1024', 'Đã hủy');
  const res = await f.confirm(signedReturn(p.redirectUrl));
  assert.equal(res.status, 409);
  assert.equal(res.body.error.details.paymentStatus, 'Đã thanh toán');
  const read = await f.read('/api/payments/' + p.payment.id);
  assert.equal(read.body.booking.status, 'Đã hủy');
  assert.equal(read.body.payment.status, 'Đã thanh toán');
  assert.equal(
    (await f.db.query("SELECT count(*)::int n FROM jobs WHERE booking_code = 'GS-1024'")).rows[0].n,
    0,
  );
});

test('R8 another successful attempt prevents applying the same part twice, even after cancellation', async () => {
  const a = await f.create();
  // An older booking may already have two live attempts from before the PO37 guard.
  const legacyId = 'pay-9201';
  const legacyReference = 'LegacyDuplicateVNPay';
  const legacy = await f.db.query(
    `INSERT INTO payments (id, booking_code, type, amount, created_at, expires_at,
       provider, gateway_ref, gateway_expires_at)
     SELECT $2, booking_code, type, amount, created_at, expires_at, provider, $3, gateway_expires_at
     FROM payments WHERE id = $1`,
    [a.payment.id, legacyId, legacyReference],
  );
  assert.equal(legacy.rowCount, 1);
  const legacyReturn = signedReturn(a.redirectUrl, { vnp_TxnRef: legacyReference });
  assert.equal((await f.confirm(signedReturn(a.redirectUrl))).status, 200);
  await setBookingState(f.db, 'GS-1024', 'Đã hủy');
  assert.equal((await f.confirm(legacyReturn)).status, 409);
  assert.equal((await f.read('/api/payments/' + legacyId)).body.payment.status, 'Chờ thanh toán');
});

test('R8 remaining requires completed shoot, paid deposit and a nonempty saved selection', async () => {
  for (const spec of [
    { status: 'Đã đặt lịch' },
    { status: 'Đã đặt lịch', shootDone: true },
    { status: 'Đã đặt lịch', photosChosen: true },
  ]) {
    await setBookingState(f.db, 'GS-1024', 'Chờ cọc 30%');
    await setBookingState(f.db, 'GS-1024', spec);
    const res = await f.server.request('POST', '/api/payments', {
      token: tokenFor('linh'),
      body: { bookingCode: 'GS-1024', type: 'remaining' },
    });
    assert.equal(res.status, 409);
    await f.db.query("DELETE FROM photo_selections WHERE booking_code = 'GS-1024'");
  }
  await setBookingState(f.db, 'GS-1024', {
    status: 'Đã đặt lịch',
    shootDone: true,
    photosChosen: true,
  });
  const p = await f.create('GS-1024', 'remaining');
  assert.equal((await f.confirm(signedReturn(p.redirectUrl))).status, 200);
  const booking = (await f.read('/api/bookings/GS-1024')).body.booking;
  assert.equal(booking.status, 'Đã đặt lịch');
  assert.equal(
    booking.payments.some((p) => p.type === 'remaining' && p.status === 'Đã thanh toán'),
    true,
  );
});

test('R8 Express never accepts an unsigned PA3 outcome as a real payment confirmation', async () => {
  const p = await f.create();
  const res = await f.server.request('POST', '/api/payments/' + p.payment.id + '/result', {
    token: tokenFor('linh'),
    body: { outcome: 'success' },
  });
  assert.ok([400, 404, 405].includes(res.status));
  assert.equal(
    (await f.read('/api/payments/' + p.payment.id)).body.payment.status,
    'Chờ thanh toán',
  );
  assert.equal((await f.confirm(signedReturn(p.redirectUrl))).status, 200);
});
