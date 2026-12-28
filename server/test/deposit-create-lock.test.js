// The lock a confirmed deposit takes on people and rooms must not deadlock with a booking creation
// (the pair of bookings-admin-reschedule-create-lock.test.js). The creation locks the same rows
// through the foreign key of booking_item_resources, in milestone order (Mai, Tuấn, Phòng B), not in
// key order. A creation holds no slot, so both succeed.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import { gatewayEnv, signedReturn } from './helpers/f7.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const APP_NAME = 'deposit-create-lock';
const reached = Promise.withResolvers();
const resume = Promise.withResolvers();
let pauseNextInsert = false;
let db;
let requests;
let server;

before(async () => {
  db = await seededTestDb();
  requests = new pg.Pool({ ...db.options, max: 4, application_name: APP_NAME });
  requests.on('connect', (client) => {
    const query = client.query.bind(client);
    // Hold the creation right after its first resource row, while it has locked only Mai.
    client.query = (...args) => {
      if (
        !pauseNextInsert ||
        typeof args[0] !== 'string' ||
        !args[0].startsWith('INSERT INTO booking_item_resources')
      ) {
        return query(...args);
      }
      pauseNextInsert = false;
      return query(...args).then(async (result) => {
        reached.resolve();
        await resume.promise;
        return result;
      });
    };
  });
  server = await startTestServer({
    db: requests,
    env: gatewayEnv,
    now: () => new Date('2026-10-23T14:00:00+07:00'),
  });
});
after(async () => {
  resume.resolve();
  await server?.close();
  await requests?.end();
  await db?.end();
});

test(
  'R4 a deposit confirmed during a booking creation with the same people and room succeeds, and so does the creation',
  { timeout: 15000 },
  async () => {
    const payment = await server.request('POST', '/api/payments', {
      token: tokenFor('linh'),
      body: { bookingCode: 'GS-1024', type: 'deposit' },
    });
    assert.equal(payment.status, 201, payment.text);

    pauseNextInsert = true;
    const creating = server.request('POST', '/api/admin/bookings', {
      token: tokenFor('thao'),
      body: {
        conversationId: 'conv-offer-accepted',
        assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
      },
    });
    await Promise.race([
      reached.promise,
      creating.then((res) => {
        throw new Error(`the creation ended before its first resource row: ${res.text}`);
      }),
    ]);

    let finished = false;
    const confirming = server
      .request('POST', '/api/payments/vnpay/confirm', {
        token: tokenFor('linh'),
        body: { parameters: signedReturn(payment.body.redirectUrl) },
      })
      .finally(() => (finished = true));
    // The creation goes on once the deposit has ended or waits for a row lock.
    for (;;) {
      const { rows } = await db.query(
        `SELECT count(*)::int AS n FROM pg_stat_activity
         WHERE application_name = $1 AND wait_event_type = 'Lock'`,
        [APP_NAME],
      );
      if (finished || rows[0].n > 0) break;
      await sleep(5);
    }
    resume.resolve();

    const [created, confirmed] = await Promise.all([creating, confirming]);
    assert.deepEqual(
      [created.status, confirmed.status],
      [201, 200],
      `${created.text}\n${confirmed.text}`,
    );
    const { rows } = await db.query("SELECT status FROM bookings WHERE code = 'GS-1024'");
    assert.deepEqual(rows, [{ status: 'Đã đặt lịch' }]);
  },
);
