// R7 payment lock with real sandbox deadlines (payments.md after PR #76): a real gateway attempt
// carries `gateway_expires_at` on the actual Vietnam clock, while APP_NOW keeps the October story
// clock. An attempt whose gateway deadline has passed in real time no longer locks rescheduling or
// cancelling, and reads as `Thất bại`; one still live at the gateway keeps the lock.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

let db;
let server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date('2026-10-23T14:00:00+07:00') });
});
beforeEach(() => seed(db));
after(async () => {
  await server.close();
  await db.end();
});

const on25 = (hour) => `2026-10-25T${hour}:00+07:00`;
const items = [
  { resources: ['staff:mai'], start: on25('13:00'), end: on25('14:00') },
  { resources: ['staff:tuan', 'room:phong-b'], start: on25('14:00'), end: on25('16:00') },
];
const admin = (method, path, body) =>
  server.request(method, '/api/admin/bookings/' + path, { token: tokenFor('thao'), body });
const act = (operation) =>
  operation === 'cancel'
    ? admin('POST', 'GS-1021/cancel')
    : admin('PATCH', 'GS-1021/schedule', { items });

// pay-9004 as a real sandbox attempt: its deadline is real time, far after the story clock.
async function realAttempt(gatewayDeadline) {
  await db.query(
    `UPDATE payments SET created_at = $2::timestamptz - interval '15 minutes', expires_at = $2,
       gateway_expires_at = $2 WHERE id = $1`,
    ['pay-9004', gatewayDeadline],
  );
}

for (const operation of ['reschedule', 'cancel']) {
  test(`R7 ${operation} is allowed once a real gateway deadline has passed`, async () => {
    await realAttempt(new Date(Date.now() - 60_000));
    const res = await act(operation);
    assert.equal(res.status, 200, res.text);
    const payment = res.body.booking.payments.find((p) => p.id === 'pay-9004');
    assert.equal(payment.status, 'Thất bại');
    assert.equal(payment.settledAt, payment.expiresAt);
    const stored = (await db.query("SELECT status FROM payments WHERE id = 'pay-9004'")).rows[0];
    assert.equal(stored.status, 'Thất bại');
  });

  test(`R7 ${operation} stays locked while the real gateway deadline is ahead`, async () => {
    await realAttempt(new Date(Date.now() + 10 * 60_000));
    const res = await act(operation);
    assert.equal(res.status, 409, res.text);
    assert.equal(res.body.error.code, 'INVALID_STATUS');
    assert.match(res.body.error.message, /Khách đang thanh toán/);
    const detail = await admin('GET', 'GS-1021');
    assert.equal(detail.status, 200, detail.text);
    assert.equal(detail.body.booking.status, 'Chờ cọc 30%');
    assert.equal(
      detail.body.booking.payments.find((p) => p.id === 'pay-9004').status,
      'Chờ thanh toán',
    );
  });
}
