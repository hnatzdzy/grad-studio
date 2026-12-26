// The lock a reschedule takes on people and rooms must not deadlock with a booking creation. The
// creation locks the same rows through the foreign key of booking_item_resources, in milestone
// order (Mai, Tuấn, Phòng B), not in key order. A creation holds no slot, so both succeed.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const APP_NAME = 'reschedule-create-lock';
const on25 = (time) => `2026-10-25T${time}:00+07:00`;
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
  'a reschedule during a booking creation with the same people and room succeeds, and so does the creation',
  { timeout: 15000 },
  async () => {
    const token = tokenFor('thao');
    pauseNextInsert = true;
    const creating = server.request('POST', '/api/admin/bookings', {
      token,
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
    const moving = server
      .request('PATCH', '/api/admin/bookings/GS-1023/schedule', {
        token,
        body: {
          items: [
            { resources: ['staff:mai'], start: on25('13:00'), end: on25('14:00') },
            { resources: ['staff:tuan', 'room:phong-b'], start: on25('14:00'), end: on25('16:00') },
          ],
        },
      })
      .finally(() => (finished = true));
    // The creation goes on once the reschedule has ended or waits for a row lock.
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

    const [created, moved] = await Promise.all([creating, moving]);
    assert.deepEqual([created.status, moved.status], [201, 200], `${created.text}\n${moved.text}`);
    assert.equal(created.body.booking.status, 'Chờ cọc 30%');
    assert.equal(moved.body.booking.status, 'Đã đặt lịch');
    assert.equal(moved.body.booking.items[0].start, on25('13:00'));
  },
);
