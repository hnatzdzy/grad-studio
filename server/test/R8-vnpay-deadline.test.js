import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7 } from './helpers/f7.js';

const f = useF7();

test('R8 stores the real VNPay expiry even when APP_NOW is fixed to the October story', async () => {
  const p = await f.create();
  const row = (
    await f.db.query('SELECT gateway_expires_at FROM payments WHERE id = $1', [p.payment.id])
  ).rows[0];
  assert.ok(row.gateway_expires_at instanceof Date);
  assert.ok(row.gateway_expires_at > new Date());
  assert.ok(row.gateway_expires_at.getTime() < Date.now() + 16 * 60000);
});

test('R8 appointment and payment reads expire a real gateway deadline despite the fixed story clock', async () => {
  const p = await f.create();
  await f.db.query(
    "UPDATE payments SET gateway_expires_at = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE id = $1",
    [p.payment.id],
  );
  const list = await f.read('/api/bookings');
  const booking = list.body.bookings.find((b) => b.code === 'GS-1024');
  assert.equal(booking.payments.find((x) => x.id === p.payment.id).status, 'Thất bại');
  assert.equal(booking.status, 'Chờ cọc 30%');
  const detail = await f.read('/api/payments/' + p.payment.id);
  assert.equal(detail.body.payment.status, 'Thất bại');
  assert.equal(detail.body.redirectUrl, null);
  const retry = await f.create();
  assert.notEqual(retry.payment.id, p.payment.id);
  assert.equal(retry.payment.status, 'Chờ thanh toán');
});

test('R8 recovers the deadline of legacy pending VNPay attempts from their persisted gateway URL', async () => {
  const p = await f.create();
  const url = new URL(p.redirectUrl);
  url.searchParams.set('vnp_ExpireDate', '20261201090000');
  await f.db.query(
    'UPDATE payments SET gateway_expires_at = NULL, gateway_response = $2 WHERE id = $1',
    [p.payment.id, { redirectUrl: url.href }],
  );
  const result = await f.read('/api/payments/' + p.payment.id);
  assert.equal(result.body.payment.status, 'Thất bại');
  assert.equal(result.body.redirectUrl, null);
  assert.equal(result.body.booking.status, 'Chờ cọc 30%');
});
