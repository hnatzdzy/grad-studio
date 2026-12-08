/* global fetch, URLSearchParams, console */
import fs from 'node:fs/promises';
import { createDb } from '../../server/src/db.js';

const db = createDb('postgres://postgres@127.0.0.1:55427/gradstudio_f7_demo');
const token = (
  await (
    await fetch('http://localhost:4317/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'linh@gradstudio.test', password: 'demo1234' }),
    })
  ).json()
).token;
const row = (await db.query('SELECT gateway_response FROM payments WHERE id = $1', ['pay-1']))
  .rows[0];
const counts = async () =>
  (
    await db.query(
      'SELECT (SELECT count(*)::int FROM jobs WHERE booking_code = $1) jobs, (SELECT count(*)::int FROM reminders WHERE booking_code = $1) reminders',
      ['GS-1024'],
    )
  ).rows[0];
const before = await counts();
const replay = await fetch('http://localhost:4317/api/payments/vnpay/confirm', {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  body: JSON.stringify({ parameters: new URLSearchParams(row.gateway_response).toString() }),
});
const record = {
  checkedAt: new Date().toISOString(),
  payment: (
    await (
      await fetch('http://localhost:4317/api/payments/pay-1', {
        headers: { Authorization: 'Bearer ' + token },
      })
    ).json()
  ).payment,
  verifiedSandboxResponse: {
    responseCode: row.gateway_response.vnp_ResponseCode,
    transactionStatus: row.gateway_response.vnp_TransactionStatus,
    payDate: row.gateway_response.vnp_PayDate,
  },
  replayStatus: replay.status,
  before,
  after: await counts(),
  note: 'Actual NCB sandbox test-card deposit. Merchant credentials and signed return fields omitted. Shoot/selection were later prepared with a test helper for the remaining-payment check.',
};
await fs.mkdir('checks/f7-real-payments', { recursive: true });
await fs.writeFile(
  'checks/f7-real-payments/sandbox-deposit.json',
  JSON.stringify(record, null, 2) + '\n',
);
console.info({ replayStatus: record.replayStatus, before: record.before, after: record.after });
await db.end();
