import { before, beforeEach, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seededTestDb } from './helpers/db.js';
import { seed } from '../db/seed/index.js';
import { migrate } from '../src/db.js';
import { expireOne, expireOwned } from '../src/repositories/payments.js';

let db;
const migration = '010-backfill-gateway-deadlines.sql';
const appNow = new Date('2026-10-23T07:00:00Z');
const actualBefore = new Date('2026-12-01T01:59:59Z');
const deadline = new Date('2026-12-01T02:00:00Z');
const url = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_ExpireDate=20261201090000';
before(async () => {
  db = await seededTestDb();
});
beforeEach(async () => {
  await seed(db);
});
after(async () => {
  await db?.end();
});

async function insert(
  id,
  {
    provider = 'vnpay',
    gateway = deadline,
    status = 'Chờ thanh toán',
    response = { redirectUrl: url },
    expires = deadline,
  } = {},
) {
  await db.query(
    'INSERT INTO payments (id,booking_code,type,amount,status,created_at,expires_at,settled_at,provider,gateway_expires_at,gateway_response) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
    [
      id,
      'GS-1024',
      'deposit',
      540000,
      status,
      new Date('2026-10-23T06:00:00Z'),
      expires,
      status === 'Chờ thanh toán' ? null : appNow,
      provider,
      gateway,
      response,
    ],
  );
}
async function row(id) {
  return (await db.query('SELECT * FROM payments WHERE id=$1', [id])).rows[0];
}

for (const provider of ['vnpay', 'zalopay']) {
  test(
    'R8 ' + provider + ' expiry uses the supplied real clock, not the database wall clock',
    async () => {
      await insert('pay-9101', { provider });
      assert.equal(await expireOne(db, 'pay-9101', appNow, actualBefore), undefined);
      await expireOwned(db, 'u-linh', appNow, actualBefore);
      assert.equal((await row('pay-9101')).status, 'Chờ thanh toán');
      await expireOne(db, 'pay-9101', appNow, deadline);
      const ended = await row('pay-9101');
      assert.equal(ended.status, 'Thất bại');
      assert.equal(ended.settled_at.getTime(), deadline.getTime());
      await expireOne(db, 'pay-9101', appNow, actualBefore);
      assert.deepEqual(await row('pay-9101'), ended, 'a retry never revives a processed attempt');
    },
  );
}

test('R8 no-gateway seed expiry keeps APP_NOW and owned expiry never changes another customer', async () => {
  await insert('pay-9101', { gateway: null, response: null, expires: appNow });
  await expireOwned(db, 'u-customer2', deadline, deadline);
  assert.equal((await row('pay-9101')).status, 'Chờ thanh toán');
  await expireOne(db, 'pay-9101', new Date(appNow.getTime() - 1), deadline);
  assert.equal((await row('pay-9101')).status, 'Chờ thanh toán');
  await expireOne(db, 'pay-9101', appNow, actualBefore);
  assert.equal((await row('pay-9101')).status, 'Thất bại');
});

test('R8 legacy URL recognition does not repair stored metadata during a read', async () => {
  await insert('pay-9101', { gateway: null });
  await expireOne(db, 'pay-9101', appNow, actualBefore);
  assert.equal((await row('pay-9101')).gateway_expires_at, null);
  await expireOne(db, 'pay-9101', appNow, deadline);
  assert.equal((await row('pay-9101')).status, 'Thất bại');
  assert.equal((await row('pay-9101')).gateway_expires_at, null);
});

test('R8 migration 010 backfills old pending deadlines once and preserves terminal reconciliation', async () => {
  const oldExpiry = new Date('2026-10-23T07:15:00Z');
  await insert('pay-9101', { gateway: null, expires: oldExpiry });
  await insert('pay-9102', { provider: 'zalopay', expires: oldExpiry });
  await insert('pay-9103', {
    gateway: null,
    status: 'Thất bại',
    expires: oldExpiry,
    response: { redirectUrl: url, lateReceipt: { amount: 540000, label: 'nhận sau hạn' } },
  });
  await insert('pay-9104', { gateway: null, status: 'Đã thanh toán', expires: oldExpiry });
  await insert('pay-9105', {
    gateway: null,
    response: { redirectUrl: url.replace('20261201090000', '20261399090000') },
    expires: oldExpiry,
  });
  await insert('pay-9106', {
    gateway: null,
    response: { redirectUrl: url.replace('sandbox.vnpayment.vn', 'evil.example') },
    expires: oldExpiry,
  });
  const untouched = await Promise.all(['pay-9103', 'pay-9104', 'pay-9105', 'pay-9106'].map(row));
  await db.query('DELETE FROM schema_migrations WHERE name=$1', [migration]);
  assert.ok((await migrate(db)).includes(migration));
  for (const id of ['pay-9101', 'pay-9102']) {
    const p = await row(id);
    assert.equal(p.gateway_expires_at.getTime(), deadline.getTime());
    assert.equal(p.expires_at.getTime(), deadline.getTime());
    assert.equal(p.status, 'Chờ thanh toán');
  }
  assert.deepEqual(
    await Promise.all(['pay-9103', 'pay-9104', 'pay-9105', 'pay-9106'].map(row)),
    untouched,
  );
  const snapshot = (await db.query('SELECT * FROM payments ORDER BY id')).rows;
  assert.deepEqual(await migrate(db), []);
  await db.query(await readFile(new URL('../db/migrations/' + migration, import.meta.url), 'utf8'));
  assert.deepEqual((await db.query('SELECT * FROM payments ORDER BY id')).rows, snapshot);
});
