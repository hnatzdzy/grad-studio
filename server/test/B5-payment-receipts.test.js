import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';
let db, server, owner;
const read = (token, code = 'GS-1022') =>
  server.request('GET', '/api/bookings/' + code + '/receipts', { token });
const vn = (id, amount) => ({
  vnp_TxnRef: id,
  vnp_ResponseCode: '00',
  vnp_TransactionStatus: '00',
  vnp_Amount: String(amount * 100),
  vnp_TransactionNo: '123456',
  vnp_SecureHash: 'a'.repeat(128),
});
const zalo = { returnCode: 1, amount: 1260000, transactionId: '982321' };
async function record(id, ref, result, provider = 'vnpay') {
  await db.query('UPDATE payments SET gateway_ref=$2,gateway_response=$3,provider=$4 WHERE id=$1', [
    id,
    ref,
    result,
    provider,
  ]);
}
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db });
  owner = (
    await server.request('POST', '/api/auth/login', {
      body: { email: 'an@gradstudio.test', password: 'demo1234' },
    })
  ).body.token;
  assert.ok(owner);
});
after(async () => {
  await server.close();
  await db.end();
});
test('B5 S4 receipts limit access to owner and Admin and reject invalid requests', async () => {
  for (const who of [null, 'linh', 'customer2', 'mai', 'superadmin']) {
    const r = await read(who ? tokenFor(who) : null);
    assert.equal(r.status, who ? 403 : 401);
    assert.equal(r.body.error.code, who ? 'FORBIDDEN' : 'UNAUTHENTICATED');
  }
  assert.equal((await read(owner, 'GS-98765')).status, 404);
  assert.equal((await read(owner, 'bad')).status, 400);
  assert.equal(
    (await server.request('GET', '/api/bookings/GS-1022/receipts?id=x', { token: owner })).status,
    400,
  );
  assert.deepEqual((await read(owner)).body, { receipts: [] });
});
test('B5 receipts match verified deposit and balance and expose only printable fields', async () => {
  await record('pay-9001', 'V1', vn('V1', 540000));
  await record('pay-9002', 'Z1', zalo, 'zalopay');
  const snapshot = async () =>
    (
      await db.query(
        'SELECT p.*,to_jsonb(b) AS booking FROM payments p JOIN bookings b ON b.code=p.booking_code ORDER BY p.id',
      )
    ).rows;
  const beforeRead = await snapshot();
  const result = await read(owner);
  assert.equal(result.status, 200);
  assert.match(result.headers.get('cache-control'), /no-store/);
  assert.deepEqual((await read(tokenFor('thao'))).body, result.body);
  assert.deepEqual((await read(owner)).body, result.body);
  assert.deepEqual(await snapshot(), beforeRead);
  const entries = result.body.receipts;
  assert.equal(entries.length, 2);
  for (const row of entries) {
    assert.deepEqual(Object.keys(row).sort(), [
      'amount',
      'bookingCode',
      'customerName',
      'notice',
      'packageName',
      'paymentId',
      'provider',
      'receiptId',
      'settledAt',
      'transactionId',
      'type',
    ]);
    assert.equal(row.customerName, 'An');
    assert.equal(row.bookingCode, 'GS-1022');
    assert.equal(row.receiptId, 'BN-' + row.paymentId);
    assert.match(row.settledAt, /\+07:00$/);
    assert.ok(row.packageName);
    assert.equal(row.notice, null);
  }
  assert.deepEqual(
    entries.map((r) => [r.type, r.provider, r.amount, r.transactionId]),
    [
      ['deposit', 'vnpay', 540000, '123456'],
      ['remaining', 'zalopay', 1260000, '982321'],
    ],
  );
});
test('B5 receipts exclude pending, failed, late and inconsistent settlements', async () => {
  await record('pay-9001', 'V1', vn('V1', 100));
  await record('pay-9002', 'Z1', { ...zalo, returnCode: 2 }, 'zalopay');
  assert.deepEqual((await read(owner)).body, { receipts: [] });
  await record('pay-9001', 'V1', vn('V1', 540000));
  await db.query("UPDATE payments SET status='Chờ thanh toán',settled_at=NULL WHERE id='pay-9001'");
  assert.deepEqual((await read(owner)).body, { receipts: [] });
  await db.query(
    "UPDATE payments SET status='Thất bại',settled_at=now(),gateway_response=gateway_response || jsonb_build_object('lateReceipt',true) WHERE id='pay-9001'",
  );
  assert.deepEqual((await read(owner)).body, { receipts: [] });
});
test('B5 PO38 retained deposit survives cancellation as money received only', async () => {
  await record('pay-9003', 'V3', vn('V3', 540000));
  const first = await read(owner, 'GS-1023');
  assert.equal(first.status, 200);
  assert.equal(first.body.receipts[0].notice, 'retained');
  await db.query("UPDATE bookings SET status='Đã hủy',cancelled_at=now() WHERE code='GS-1023'");
  assert.deepEqual((await read(owner, 'GS-1023')).body.receipts, [
    { ...first.body.receipts[0], notice: 'cancelled' },
  ]);
});
