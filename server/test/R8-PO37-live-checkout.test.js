import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';

let db, server, now;
const storyNow = '2026-10-23T14:00:00+07:00';
const fetchHttp = globalThis.fetch;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({
    db,
    now: () => new Date(now),
    env: {
      ...gatewayEnv,
      VNP_PAYMENT_TTL_SECONDS: '1200',
      ZALOPAY_PAYMENT_TTL_SECONDS: '1800',
      ZALOPAY_APP_ID: '1234',
      ZALOPAY_KEY_ONE: randomBytes(32).toString('hex'),
    },
  });
});
beforeEach(async () => {
  now = storyNow;
  await seed(db);
});
after(async () => {
  await server?.close();
  await db?.end();
});

function stubZalo(t) {
  const orders = [];
  let query = { return_code: 3 };
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (!String(url).startsWith('https://sb-openapi.zalopay.vn/')) return fetchHttp(url, opts);
    if (String(url).endsWith('/create')) {
      orders.push(JSON.parse(opts.body));
      return Response.json({
        return_code: 1,
        order_url: 'https://qcgateway.zalopay.vn/openinapp?order=po37-fixture',
      });
    }
    return Response.json(query);
  });
  return {
    orders,
    fail: () => {
      query = { return_code: 2, is_processing: false, sub_return_code: -49 };
    },
  };
}
function http(method, path, body, user = 'linh') {
  return server.request(method, path, { token: tokenFor(user), body });
}
const create = (type, provider, user) =>
  http('POST', '/api/payments', { bookingCode: 'GS-1024', type, provider }, user);
const get = (id) => http('GET', '/api/payments/' + id);

function conflict(response, payment) {
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'INVALID_STATUS');
  assert.match(response.body.error.message, /đến \d\d:\d\d\.$/);
  assert.deepEqual(response.body.error.details, {
    paymentId: payment.id,
    expiresAt: payment.expiresAt,
  });
}

for (const type of ['deposit', 'remaining']) {
  test(
    'R8 PO37 concurrent provider switches serialize one live ' + type + ' checkout',
    async (t) => {
      const { orders } = stubZalo(t);
      if (type === 'remaining') {
        await setBookingState(db, 'GS-1024', {
          status: 'Đã đặt lịch',
          shootDone: true,
          photosChosen: true,
        });
      }
      const attempts = await Promise.all([
        create(type, 'vnpay'),
        create(type, 'zalopay'),
        create(type, 'zalopay'),
      ]);
      assert.deepEqual(attempts.map((r) => r.status).sort(), [201, 409, 409]);
      const { payment, redirectUrl } = attempts.find((r) => r.status === 201).body;
      for (const r of attempts.filter((r) => r.status === 409)) conflict(r, payment);
      const current = (await get(payment.id)).body;
      assert.equal(current.payment.status, 'Chờ thanh toán');
      assert.equal(current.redirectUrl, redirectUrl);
      const lifetime = current.provider === 'vnpay' ? 1200 : 1800;
      assert.equal(Date.parse(payment.expiresAt) - Date.parse(payment.createdAt), lifetime * 1000);
      assert.equal(orders.length, Number(current.provider === 'zalopay'));
      const { rowCount } = await db.query(
        'SELECT id FROM payments WHERE booking_code=$1 AND type=$2',
        ['GS-1024', type],
      );
      assert.equal(rowCount, 1);
      const denied = await create(type, 'zalopay', 'customer2');
      assert.equal(denied.status, 403);
      assert.equal(denied.body.error.details, undefined);
      now = payment.expiresAt;
      const retry = await create(type, current.provider === 'vnpay' ? 'zalopay' : 'vnpay');
      assert.equal(retry.status, 201);
      assert.notEqual(retry.body.payment.id, payment.id);
      assert.equal((await get(payment.id)).body.payment.status, 'Thất bại');
    },
  );
}

test('R8 PO37 a verified terminal result releases checkout, but an unanswered ZaloPay order stays live', async (t) => {
  const { orders, fail } = stubZalo(t);
  const original = await create('deposit', 'zalopay');
  assert.equal(original.status, 201);
  const confirm = () =>
    http('POST', '/api/payments/zalopay/confirm', { reference: orders[0].app_trans_id });
  assert.equal((await confirm()).status, 409);
  conflict(await create('deposit', 'vnpay'), original.body.payment);
  fail();
  assert.equal((await confirm()).status, 402);
  const retry = await create('deposit', 'vnpay');
  assert.equal(retry.status, 201);
  const parameters = signedReturn(retry.body.redirectUrl, {
    vnp_ResponseCode: '24',
    vnp_TransactionStatus: '02',
  });
  assert.equal((await http('POST', '/api/payments/vnpay/confirm', { parameters })).status, 402);
  assert.equal((await create('deposit', 'zalopay')).status, 201);
});
