import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7, signedReturn } from './helpers/f7.js';

const f = useF7();

test('R8 PO35 uses the verified receipt time rather than the later database processing time', async (t) => {
  const p = await f.create();
  f.instant = new Date(Date.parse(p.payment.createdAt) + 1000).toISOString();
  const query = f.db.query.bind(f.db);
  t.mock.method(f.db, 'query', async (sql, parameters) => {
    const result = await query(sql, parameters);
    if (sql.startsWith('SELECT id, booking_code FROM payments WHERE provider'))
      f.instant = p.payment.expiresAt;
    return result;
  });
  const response = await f.confirm(signedReturn(p.redirectUrl));
  assert.equal(response.status, 200);
  assert.equal(response.body.payment.status, 'Đã thanh toán');
  assert.equal(response.body.booking.status, 'Đã đặt lịch');
  const row = (
    await f.db.query('SELECT gateway_response FROM payments WHERE id=$1', [p.payment.id])
  ).rows[0];
  assert.equal(row.gateway_response.lateReceipt, undefined);
});
