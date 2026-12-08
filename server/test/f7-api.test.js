import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7, signedReturn } from './helpers/f7.js';
import { tokenFor, startTestServer } from './helpers/index.js';

const f = useF7();
test('F7 lists only caller bookings, newest code first, with historical snapshots and no internal data', async () => {
  const res = await f.read('/api/bookings');
  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.bookings.map((b) => b.code),
    ['GS-1024', 'GS-1020'],
  );
  const b = res.body.bookings[0];
  assert.equal(b.package, 'Gói Tốt nghiệp Premium');
  assert.equal(b.customerId, 'u-linh');
  assert.equal(b.customerName, 'Nguyễn Thùy Linh');
  assert.equal(b.items[0].start, '2026-10-24T13:00:00+07:00');
  assert.equal(b.assignments.shoot, 'u-tuan');
  assert.equal(b.finalFileUrl, null);
  assert.equal('jobs' in b, false);
  assert.equal('photosChosen' in b, false);
  assert.deepEqual((await f.read('/api/bookings', 'customer2')).body.bookings, []);
  assert.deepEqual((await f.read('/api/reminders', 'customer2')).body.reminders, []);
});

test('F7 reminders preserve historical sent records and exclude cancelled/replaced bookings', async () => {
  const res = await f.read('/api/reminders');
  assert.equal(res.status, 200);
  assert.equal(res.body.reminders[0].bookingCode, 'GS-1020');
  assert.equal(res.body.reminders[0].emailStatus, 'Đã gửi');
  const p = await f.create();
  await f.confirm(signedReturn(p.redirectUrl));
  await f.db.query("UPDATE reminders SET replaced_at = $1 WHERE booking_code = 'GS-1024'", [
    new Date(f.instant),
  ]);
  assert.equal(
    (await f.read('/api/reminders')).body.reminders.some((r) => r.bookingCode === 'GS-1024'),
    false,
  );
});

test('F7 reads and payments enforce role and ownership before changing data', async () => {
  const p = await f.create();
  for (const [method, path, body] of [
    ['GET', '/api/bookings'],
    ['GET', '/api/bookings/GS-1024'],
    ['GET', '/api/reminders'],
    ['GET', '/api/payments/' + p.payment.id],
    ['POST', '/api/payments', { bookingCode: 'GS-1024', type: 'deposit' }],
    ['POST', '/api/payments/vnpay/confirm', { parameters: signedReturn(p.redirectUrl) }],
  ]) {
    assert.equal((await f.server.request(method, path, { body })).status, 401);
    for (const role of ['thao', 'mai', 'superadmin']) {
      assert.equal(
        (await f.server.request(method, path, { body, token: tokenFor(role) })).status,
        403,
      );
    }
  }
  assert.equal((await f.read('/api/bookings/GS-1024', 'customer2')).status, 403);
  assert.equal((await f.read('/api/payments/' + p.payment.id, 'customer2')).status, 403);
  assert.equal((await f.confirm(signedReturn(p.redirectUrl), 'customer2')).status, 403);
  assert.equal((await f.read('/api/payments/' + p.payment.id)).body.provider, 'vnpay');
  assert.equal((await f.confirm(signedReturn(p.redirectUrl))).status, 200);
});

test('F7 validates query, path, missing records and malformed JSON; mode is accepted and ignored', async () => {
  for (const path of [
    '/api/bookings?owner=u-an',
    '/api/bookings/not-code',
    '/api/payments/wrong',
    '/api/reminders?owner=u-an',
  ]) {
    assert.equal((await f.read(path)).status, 400);
  }
  assert.equal((await f.read('/api/bookings/GS-9999')).status, 404);
  assert.equal((await f.read('/api/payments/pay-999')).status, 404);
  assert.equal((await f.read('/api/bookings?mode=error')).status, 200);
  const broken = await f.server.request('POST', '/api/payments', {
    token: tokenFor('linh'),
    rawBody: '{',
    headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(broken.status, 400);
  assert.equal(broken.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
});

test('F7 a customer read rejects a JSON body and expires only their own pending attempts', async () => {
  const response = await new Promise((resolve, reject) => {
    import('node:http').then(({ request }) => {
      const req = request(
        f.server.url + '/api/bookings',
        {
          method: 'GET',
          headers: {
            Authorization: 'Bearer ' + tokenFor('linh'),
            'Content-Type': 'application/json',
            'Content-Length': 2,
          },
        },
        (res) => {
          res.resume();
          res.on('end', () => resolve(res.statusCode));
        },
      );
      req.on('error', reject);
      req.end('{}');
    }, reject);
  });
  assert.equal(response, 400);
  const p = await f.create();
  f.instant = p.payment.expiresAt;
  const booking = (await f.read('/api/bookings/GS-1024')).body.booking;
  assert.equal(booking.payments[0].status, 'Thất bại');
  assert.equal(booking.payments[0].settledAt, p.payment.expiresAt);
});

test('F7 missing gateway configuration returns a safe error and creates no attempt', async () => {
  const noGateway = await startTestServer({
    db: f.db,
    now: () => new Date(f.instant),
    env: { VNP_TMN_CODE: '', VNP_HASH_SECRET: '', VNP_URL: '', VNP_RETURN_URL: '' },
  });
  try {
    const res = await noGateway.request('POST', '/api/payments', {
      token: tokenFor('linh'),
      body: { bookingCode: 'GS-1024', type: 'deposit' },
    });
    assert.equal(res.status, 503);
    assert.equal(
      (await f.db.query("SELECT count(*)::int n FROM payments WHERE booking_code = 'GS-1024'"))
        .rows[0].n,
      0,
    );
  } finally {
    await noGateway.close();
  }
});
