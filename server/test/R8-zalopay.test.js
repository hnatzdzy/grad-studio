import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { seededTestDb, startTestServer, setBookingState, tokenFor } from './helpers/index.js';
import { seed } from '../db/seed/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';

const key = randomBytes(32).toString('hex');
const env = {
  ...gatewayEnv,
  ZALOPAY_APP_ID: '1234',
  ZALOPAY_KEY_ONE: key,
  ZALOPAY_RETURN_URL: 'http://localhost:4176/ket-qua-thanh-toan',
};
const host = 'https://sb-openapi.zalopay.vn';
const checkout = 'https://sbgateway.zalopay.vn/openinapp?order=test-local-fixture';
const realFetch = globalThis.fetch;
const sign = (values) => createHmac('sha256', key).update(values.join('|')).digest('hex');
let db, server, instant, query, seen, orderUrl;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date(instant), env });
});
beforeEach(async () => {
  instant = '2026-10-23T14:00:00+07:00';
  query = { return_code: 1, is_processing: false, amount: 540000, zp_trans_id: 261207000000001 };
  seen = [];
  orderUrl = checkout;
  await seed(db);
});
after(async () => {
  await server?.close();
  await db?.end();
});
function stub(t) {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const target = new URL(url);
    if (target.origin !== host) return realFetch(url, options);
    const input = JSON.parse(options.body);
    seen.push([target.pathname, input]);
    return Response.json(
      target.pathname === '/v2/create' ? { return_code: 1, order_url: orderUrl } : query,
    );
  });
}
function http(method, path, body, user = 'linh') {
  return server.request(method, path, { token: tokenFor(user), body });
}
const create = (provider = 'zalopay') =>
  http('POST', '/api/payments', { bookingCode: 'GS-1024', type: 'deposit', provider });
const confirm = (reference, user) =>
  http('POST', '/api/payments/zalopay/confirm', { reference }, user);

async function newOrder() {
  const result = await create();
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return { ...result.body, order: seen.findLast(([path]) => path === '/v2/create')[1] };
}

test('R8 lists configured providers and signs a ZaloPay QR order for the agreed deposit', async (t) => {
  stub(t);
  const methods = await http('GET', '/api/payments/providers');
  assert.equal(methods.status, 200);
  assert.deepEqual(methods.body.providers, [
    { id: 'vnpay', available: true },
    { id: 'zalopay', available: true },
  ]);
  assert.equal(seen.length, 0);
  assert.equal((await create('mock')).status, 400);
  const result = await newOrder();
  const o = result.order;
  assert.equal(result.redirectUrl, checkout);
  assert.equal(result.payment.amount, 540000);
  assert.equal(o.amount, 540000);
  assert.equal(o.expire_duration_seconds, 900);
  assert.match(o.app_trans_id, /^\d{6}_[0-9a-f]{32}$/);
  assert.deepEqual(JSON.parse(o.embed_data).preferred_payment_method, ['zalopay_wallet']);
  assert.equal(JSON.parse(o.embed_data).redirecturl, env.ZALOPAY_RETURN_URL);
  assert.equal(
    o.mac,
    sign([o.app_id, o.app_trans_id, o.app_user, o.amount, o.app_time, o.embed_data, o.item]),
  );
  const read = await http('GET', '/api/payments/' + result.payment.id);
  assert.equal(read.body.provider, 'zalopay');
  assert.equal(read.body.redirectUrl, checkout);
  assert.equal(read.body.confirmationUrl, '/ket-qua-thanh-toan?apptransid=' + o.app_trans_id);
});

test('R8 refuses a foreign or malformed ZaloPay result and credits only a verified exact amount once', async (t) => {
  stub(t);
  const { payment, order } = await newOrder();
  const ref = order.app_trans_id;
  assert.equal((await confirm('forged')).status, 400);
  assert.equal((await confirm(ref, 'customer2')).status, 403);
  assert.equal(seen.length, 1);
  query.amount = 1;
  assert.equal((await confirm(ref)).status, 503);
  assert.equal(
    (await http('GET', '/api/payments/' + payment.id)).body.payment.status,
    'Chờ thanh toán',
  );
  query.amount = 540000;
  const settled = await Promise.all([confirm(ref), confirm(ref)]);
  assert.deepEqual(settled.map((x) => x.status).sort(), [200, 409]);
  assert.deepEqual(seen[1], [
    '/v2/query',
    { app_id: 1234, app_trans_id: ref, mac: sign([1234, ref, key]) },
  ]);
  assert.equal((await http('GET', '/api/bookings/GS-1024')).body.booking.status, 'Đã đặt lịch');
  assert.equal(
    (await db.query("SELECT count(*)::int n FROM jobs WHERE booking_code='GS-1024'")).rows[0].n,
    3,
  );
  assert.equal(
    (await db.query("SELECT count(*)::int n FROM reminders WHERE booking_code='GS-1024'")).rows[0]
      .n,
    1,
  );
});

test('R8 keeps a processing ZaloPay order open and records verified money received after expiry separately', async (t) => {
  stub(t);
  const { payment, order } = await newOrder();
  const ref = order.app_trans_id;
  query.return_code = 3;
  const pending = await confirm(ref);
  assert.equal(pending.status, 409);
  assert.equal(pending.body.error.details, undefined);
  instant = payment.expiresAt;
  query.return_code = 1;
  assert.equal((await confirm(ref)).status, 409);
  const row = (
    await db.query('SELECT status, gateway_response FROM payments WHERE id=$1', [payment.id])
  ).rows[0];
  assert.equal(row.status, 'Thất bại');
  assert.equal(row.gateway_response.lateReceipt.amount, 540000);
  assert.equal((await http('GET', '/api/bookings/GS-1024')).body.booking.status, 'Chờ cọc 30%');
});

test('R8 rejects unsafe ZaloPay redirects and prevents applying a result to the other provider', async (t) => {
  stub(t);
  orderUrl = 'https://example.com/pay';
  assert.equal((await create()).status, 503);
  assert.equal((await http('GET', '/api/bookings/GS-1024')).body.booking.payments.length, 0);
  const v = await create('vnpay');
  assert.equal(v.status, 201);
  // Model a pre-PO37 ZaloPay row whose reference passes the VNPay syntax check.
  const legacyId = 'pay-9201';
  const crossProviderRef = 'ZaloPayFixtureOnly';
  const legacy = await db.query(
    `INSERT INTO payments (id, booking_code, type, amount, created_at, expires_at,
       provider, gateway_ref, gateway_expires_at, gateway_response)
     SELECT $2, booking_code, type, amount, created_at, expires_at,
       'zalopay', $3, gateway_expires_at, $4
     FROM payments WHERE id = $1`,
    [v.body.payment.id, legacyId, crossProviderRef, { redirectUrl: checkout }],
  );
  assert.equal(legacy.rowCount, 1);
  assert.equal(
    (
      await http('POST', '/api/payments/vnpay/confirm', {
        parameters: signedReturn(v.body.redirectUrl, { vnp_TxnRef: crossProviderRef }),
      })
    ).status,
    404,
  );
  assert.equal(
    (await http('GET', '/api/payments/' + legacyId)).body.payment.status,
    'Chờ thanh toán',
  );
});

test('R8 uses the same server rules for a verified ZaloPay remaining payment', async (t) => {
  stub(t);
  const input = { bookingCode: 'GS-1024', type: 'remaining', provider: 'zalopay' };
  const blocked = await http('POST', '/api/payments', input);
  assert.equal(blocked.status, 409);
  assert.equal(seen.length, 0);
  await setBookingState(db, 'GS-1024', {
    status: 'Đã đặt lịch',
    shootDone: true,
    photosChosen: true,
  });
  const created = await http('POST', '/api/payments', input);
  assert.equal(created.status, 201);
  assert.equal(created.body.payment.amount, 1260000);
  query.amount = 1260000;
  const settled = await confirm(seen[0][1].app_trans_id);
  assert.equal(settled.status, 200);
  assert.equal(settled.body.booking.status, 'Đã đặt lịch');
  assert.equal(settled.body.payment.status, 'Đã thanh toán');
});

for (const [wire, expected] of [
  ['9007199254740993', '9007199254740993'],
  ['"009007199254740993"', '009007199254740993'],
  ['9223372036854775807', '9223372036854775807'],
]) {
  test('R8 preserves the exact ZaloPay receipt identifier ' + wire, async (t) => {
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      const target = new URL(url);
      if (target.origin !== host) return realFetch(url, options);
      seen.push([target.pathname, JSON.parse(options.body)]);
      if (target.pathname === '/v2/create')
        return Response.json({ return_code: 1, order_url: checkout });
      assert.equal(target.pathname, '/v2/query');
      return new Response(
        '{"return_code":1,"is_processing":false,"amount":540000,"zp_trans_id":' + wire + '}',
      );
    });
    const { payment, order } = await newOrder();
    assert.equal((await confirm(order.app_trans_id)).status, 200);
    const stored = await db.query('SELECT gateway_response FROM payments WHERE id=$1', [
      payment.id,
    ]);
    const ids = [stored.rows[0].gateway_response.transactionId];
    for (const user of ['linh', 'thao']) {
      const result = await http('GET', '/api/bookings/GS-1024/receipts', undefined, user);
      assert.equal(result.status, 200);
      ids.push(result.body.receipts.find((r) => r.paymentId === payment.id).transactionId);
    }
    assert.deepEqual(ids, [expected, expected, expected]);
  });
}
