import { before, beforeEach, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { loadConfig } from '../src/config.js';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, setBookingState, tokenFor } from './helpers/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';

const env = {
  ...gatewayEnv,
  VNP_PAYMENT_TTL_SECONDS: '1200',
  ZALOPAY_PAYMENT_TTL_SECONDS: '1800',
  ZALOPAY_APP_ID: '1234',
  ZALOPAY_KEY_ONE: randomBytes(32).toString('hex'),
  ZALOPAY_RETURN_URL: 'http://localhost:4176/ket-qua-thanh-toan',
};
const initial = '2026-10-23T14:00:00+07:00';
const actualFetch = globalThis.fetch;
let db, server, instant, orders;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, env, now: () => new Date(instant) });
});
beforeEach(async () => {
  instant = initial;
  orders = [];
  await seed(db);
});
after(async () => {
  await server?.close();
  await db?.end();
});
function stub(t) {
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (!String(url).startsWith('https://sb-openapi.zalopay.vn/')) return actualFetch(url, opts);
    const body = JSON.parse(opts.body);
    if (String(url).endsWith('/create')) {
      orders.push(body);
      return Response.json({
        return_code: 1,
        order_url: 'https://qcgateway.zalopay.vn/openinapp?order=fixture',
      });
    }
    const order = orders.find((o) => o.app_trans_id === body.app_trans_id);
    return Response.json({
      return_code: 1,
      is_processing: false,
      amount: order.amount,
      zp_trans_id: '2612070001234',
    });
  });
}
function http(method, path, body, user = 'linh') {
  return server.request(method, path, { body, token: tokenFor(user) });
}
async function create(provider, type = 'deposit') {
  const r = await http('POST', '/api/payments', { bookingCode: 'GS-1024', type, provider });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body;
}
function confirm(provider, p, user = 'linh') {
  if (provider === 'vnpay')
    return http(
      'POST',
      '/api/payments/vnpay/confirm',
      { parameters: signedReturn(p.redirectUrl) },
      user,
    );
  return db
    .query('SELECT gateway_ref FROM payments WHERE id=$1', [p.payment.id])
    .then((r) =>
      http('POST', '/api/payments/zalopay/confirm', { reference: r.rows[0].gateway_ref }, user),
    );
}
async function receipt(id) {
  return (await db.query('SELECT status,gateway_response FROM payments WHERE id=$1', [id])).rows[0];
}
async function effects() {
  return (
    await db.query(
      "SELECT b.status, (SELECT count(*)::int FROM jobs WHERE booking_code=b.code) AS jobs, (SELECT count(*)::int FROM reminders WHERE booking_code=b.code) AS reminders, (SELECT count(*)::int FROM payments WHERE booking_code=b.code AND type='remaining' AND status='Đã thanh toán') AS paid_remaining, (SELECT jsonb_agg(s ORDER BY s.position) FROM selection_photos s WHERE s.booking_code=b.code) AS photos FROM bookings b WHERE code='GS-1024'",
    )
  ).rows[0];
}

test('R8 provider lifetimes are independently validated without a shared fifteen minute cap', () => {
  const base = {
    DATABASE_URL: 'postgres://localhost/test',
    JWT_SECRET: randomBytes(32).toString('hex'),
  };
  const c = loadConfig({ ...base, ...env });
  assert.equal(c.gateway.paymentTtlSeconds, 1200);
  assert.equal(c.zalopay.paymentTtlSeconds, 1800);
  for (const value of ['0', 'abc', '-1', '1.5'])
    assert.throws(
      () => loadConfig({ ...base, VNP_PAYMENT_TTL_SECONDS: value }),
      /VNP_PAYMENT_TTL_SECONDS/,
    );
  for (const value of ['299', '2592001', 'abc'])
    assert.throws(
      () => loadConfig({ ...base, ZALOPAY_PAYMENT_TTL_SECONDS: value }),
      /ZALOPAY_PAYMENT_TTL_SECONDS/,
    );
});

for (const provider of ['vnpay', 'zalopay']) {
  test(
    'R8 ' +
      provider +
      ' persists exactly its provider timestamps and remains usable after fifteen minutes',
    async (t) => {
      stub(t);
      const p = await create(provider);
      const seconds = provider === 'vnpay' ? 1200 : 1800;
      assert.equal(
        Date.parse(p.payment.expiresAt) - Date.parse(p.payment.createdAt),
        seconds * 1000,
      );
      const row = (
        await db.query('SELECT gateway_expires_at FROM payments WHERE id=$1', [p.payment.id])
      ).rows[0];
      assert.equal(row.gateway_expires_at.getTime(), Date.parse(p.payment.expiresAt));
      if (provider === 'zalopay') assert.equal(orders[0].expire_duration_seconds, 1800);
      else {
        const stamp = new URL(p.redirectUrl).searchParams.get('vnp_ExpireDate');
        assert.equal(p.payment.expiresAt.replace(/[-:T]/g, '').slice(0, 14), stamp);
      }
      instant = new Date(Date.parse(p.payment.createdAt) + 16 * 60000).toISOString();
      assert.equal(
        (await http('GET', '/api/payments/' + p.payment.id)).body.payment.status,
        'Chờ thanh toán',
      );
      assert.equal((await confirm(provider, p)).status, 200);
    },
  );
  test(
    'R8 PO35 ' + provider + ' records a late deposit once even after another attempt has paid',
    async (t) => {
      stub(t);
      const old = await create(provider);
      instant = old.payment.expiresAt;
      assert.equal(
        (await http('GET', '/api/payments/' + old.payment.id)).body.payment.status,
        'Thất bại',
      );
      instant = initial;
      const fresh = await create(provider);
      assert.equal((await confirm(provider, fresh)).status, 200);
      const before = await effects();
      instant = old.payment.expiresAt;
      assert.equal((await confirm(provider, old, 'customer2')).status, 403);
      assert.equal((await receipt(old.payment.id)).gateway_response.lateReceipt, undefined);
      assert.equal((await confirm(provider, old)).status, 409);
      const saved = await receipt(old.payment.id);
      assert.equal(saved.status, 'Thất bại');
      assert.equal(saved.gateway_response.lateReceipt.amount, 540000);
      assert.equal(saved.gateway_response.lateReceipt.provider, provider);
      assert.equal(saved.gateway_response.lateReceipt.label, 'nhận sau hạn');
      assert.ok(saved.gateway_response.lateReceipt.transactionId);
      assert.ok(saved.gateway_response.lateReceipt.receivedAt);
      assert.deepEqual(await effects(), before);
      assert.equal((await confirm(provider, old)).status, 409);
      assert.deepEqual(await receipt(old.payment.id), saved);
    },
  );
  test(
    'R8 PO35 ' +
      provider +
      ' late remaining payment never pays or locks photos and allows a new attempt',
    async (t) => {
      stub(t);
      await setBookingState(db, 'GS-1024', {
        status: 'Đã đặt lịch',
        shootDone: true,
        photosChosen: true,
      });
      const p = await create(provider, 'remaining');
      const before = await effects();
      instant = p.payment.expiresAt;
      assert.equal((await confirm(provider, p)).status, 409);
      assert.equal((await receipt(p.payment.id)).gateway_response.lateReceipt.amount, 1260000);
      assert.deepEqual(await effects(), before);
      instant = initial;
      const next = await create(provider, 'remaining');
      assert.notEqual(next.payment.id, p.payment.id);
    },
  );
  test(
    'R8 PO35 ' + provider + ' late success does not resurrect a cancelled booking',
    async (t) => {
      stub(t);
      const p = await create(provider);
      await setBookingState(db, 'GS-1024', 'Đã hủy');
      const before = await effects();
      instant = p.payment.expiresAt;
      assert.equal((await confirm(provider, p)).status, 409);
      assert.equal((await receipt(p.payment.id)).status, 'Thất bại');
      assert.equal((await receipt(p.payment.id)).gateway_response.lateReceipt.amount, 540000);
      assert.deepEqual(await effects(), before);
    },
  );
}

test('R8 PO35 forged and wrong amount VNPay returns never create a late receipt', async () => {
  const p = await create('vnpay');
  instant = p.payment.expiresAt;
  for (const parameters of [
    signedReturn(p.redirectUrl, {}, randomBytes(32).toString('hex')),
    signedReturn(p.redirectUrl, { vnp_Amount: '100' }),
  ]) {
    assert.equal((await http('POST', '/api/payments/vnpay/confirm', { parameters })).status, 400);
    assert.equal((await receipt(p.payment.id)).gateway_response.lateReceipt, undefined);
  }
});

test('R8 PO34 F7 eligibility is recomputed after shoot rollback and API refuses remaining checkout', async (t) => {
  stub(t);
  await setBookingState(db, 'GS-1024', {
    status: 'Đã đặt lịch',
    shootDone: true,
    photosChosen: true,
  });
  assert.equal(
    (await http('GET', '/api/bookings/GS-1024')).body.booking.progress.canPayRemaining,
    true,
  );
  await db.query("UPDATE jobs SET status='Đang làm' WHERE booking_code=$1 AND type='shoot'", [
    'GS-1024',
  ]);
  assert.equal(
    (await http('GET', '/api/bookings/GS-1024')).body.booking.progress.canPayRemaining,
    false,
  );
  assert.equal(
    (
      await http('POST', '/api/payments', {
        bookingCode: 'GS-1024',
        type: 'remaining',
        provider: 'zalopay',
      })
    ).status,
    409,
  );
  assert.equal(orders.length, 0);
  await db.query("UPDATE jobs SET status='Hoàn thành' WHERE booking_code=$1 AND type='shoot'", [
    'GS-1024',
  ]);
  const p = await create('zalopay', 'remaining');
  assert.equal((await confirm('zalopay', p)).status, 200);
  assert.equal(
    (await http('GET', '/api/bookings/GS-1024')).body.booking.progress.canPayRemaining,
    false,
  );
});
