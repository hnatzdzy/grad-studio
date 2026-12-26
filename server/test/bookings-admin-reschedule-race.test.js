// R1 under concurrency (bookings-admin.md, schedule): two operations that reach the clash check of
// the same people and room at the same time must not both hold the slot. A verified deposit and an
// Admin reschedule, or two Admin reschedules, give one 200 and one 409 SLOT_CLASH, and the refused
// booking keeps its own times.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';

const APP_NAME = 'reschedule-race';
const BOOKED = 'Đã đặt lịch';
const WAITING = 'Chờ cọc 30%';
// GS-1024 of the seed: make-up with Mai, then the shoot with Tuấn in Phòng B.
const RESOURCES = ['room:phong-b', 'staff:mai', 'staff:tuan'];
const at = (day, time) => `2026-10-${day}T${time}:00+07:00`;
const slot = (day) => [
  { resources: ['staff:mai'], start: at(day, '13:00'), end: at(day, '14:00') },
  { resources: ['staff:tuan', 'room:phong-b'], start: at(day, '14:00'), end: at(day, '16:00') },
];

let db;
let requests;
let server;
let race = null;

before(async () => {
  db = await seededTestDb();
  requests = new pg.Pool({ ...db.options, max: 6, application_name: APP_NAME });
  requests.on('connect', (client) => {
    const query = client.query.bind(client);
    // The read of the busy times is the decision of the clash check: the answer is held back until
    // the other operation has read them too, or is waiting for a row lock and cannot read them yet.
    client.query = (...args) => {
      const busyRead =
        race && typeof args[0] === 'string' && args[0].includes('FROM busy_blocks')
          ? race.nextRead()
          : null;
      if (!busyRead) return query(...args);
      return query(...args).then(async (result) => {
        await busyRead();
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
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await requests?.end();
  await db?.end();
});

async function someoneWaitsForALock() {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n FROM pg_stat_activity
     WHERE application_name = $1 AND wait_event_type = 'Lock'`,
    [APP_NAME],
  );
  return rows[0].n > 0;
}

/**
 * Starts `first`, and `second` once `first` has read the busy times; `first` goes on only when
 * `second` has read them as well or is blocked. So the two always overlap, and `first` always wins
 * when the operations are serialized.
 */
async function overlap(first, second) {
  const firstRead = Promise.withResolvers();
  const secondRead = Promise.withResolvers();
  let reads = 0;
  race = {
    nextRead() {
      reads += 1;
      if (reads === 2) return async () => secondRead.resolve('read');
      if (reads > 2) return null;
      return async () => {
        firstRead.resolve();
        const deadline = Date.now() + 5000;
        let state = 'running';
        secondRead.promise.then((value) => (state = value));
        while (state === 'running') {
          if (await someoneWaitsForALock()) state = 'blocked';
          else if (Date.now() > deadline) throw new Error('the second operation never overlapped');
          else await sleep(5);
        }
      };
    },
  };
  try {
    const one = first();
    await Promise.race([
      firstRead.promise,
      one.then((res) => {
        throw new Error(`the first operation ended before its clash check: ${res.text}`);
      }),
    ]);
    const two = second();
    return await Promise.all([one, two]);
  } finally {
    race = null;
  }
}

const reschedule = (code, items) =>
  server.request('PATCH', `/api/admin/bookings/${code}/schedule`, {
    token: tokenFor('thao'),
    body: { items },
  });

async function startDeposit() {
  const created = await server.request('POST', '/api/payments', {
    token: tokenFor('linh'),
    body: { bookingCode: 'GS-1024', type: 'deposit' },
  });
  assert.equal(created.status, 201, created.text);
  return () =>
    server.request('POST', '/api/payments/vnpay/confirm', {
      token: tokenFor('linh'),
      body: { parameters: signedReturn(created.body.redirectUrl) },
    });
}

const statusOf = async (code) =>
  (await db.query('SELECT status FROM bookings WHERE code = $1', [code])).rows[0].status;
const timesOf = async (code) =>
  (
    await db.query(
      'SELECT position, start_at, end_at FROM booking_items WHERE booking_code = $1 ORDER BY position',
      [code],
    )
  ).rows;

// Who holds each person and the room during the slot, as stored.
async function holders(day) {
  const { rows } = await db.query(
    `SELECT r.resource, array_agg(DISTINCT b.code ORDER BY b.code) AS codes
     FROM bookings b
     JOIN booking_items i ON i.booking_code = b.code
     JOIN booking_item_resources r ON r.item_id = i.id
     WHERE b.status = 'Đã đặt lịch' AND i.start_at < $2 AND i.end_at > $1
     GROUP BY r.resource ORDER BY r.resource`,
    [at(day, '13:00'), at(day, '16:00')],
  );
  return Object.fromEntries(rows.map((r) => [r.resource, r.codes]));
}

// The answers and the stored bookings are compared together, so a failure shows both.
async function assertOneWinner([won, refused], { winner, day }) {
  assert.deepEqual(
    {
      answers: [won, refused].map((res) => [res.status, res.body.error?.code ?? null]),
      holders: await holders(day),
    },
    {
      answers: [
        [200, null],
        [409, 'SLOT_CLASH'],
      ],
      holders: Object.fromEntries(RESOURCES.map((key) => [key, [winner]])),
    },
  );
}

test('R1 a reschedule waits for a deposit confirmed on the same slot, then is refused', async () => {
  const confirm = await startDeposit();
  const before = await timesOf('GS-1023');
  const answers = await overlap(confirm, () => reschedule('GS-1023', slot('24')));
  await assertOneWinner(answers, { winner: 'GS-1024', day: '24' });
  assert.equal(await statusOf('GS-1023'), WAITING);
  assert.deepEqual(await timesOf('GS-1023'), before, 'the refused booking keeps its times');
});

test('R1 a deposit waits for a reschedule to the same slot, then is kept without the slot', async () => {
  const confirm = await startDeposit();
  const before = await timesOf('GS-1024');
  const answers = await overlap(() => reschedule('GS-1023', slot('24')), confirm);
  await assertOneWinner(answers, { winner: 'GS-1023', day: '24' });
  assert.equal(await statusOf('GS-1024'), WAITING);
  assert.deepEqual(await timesOf('GS-1024'), before, 'the refused booking keeps its times');
  const { rows } = await db.query(
    "SELECT status FROM payments WHERE booking_code = 'GS-1024' AND type = 'deposit'",
  );
  assert.deepEqual(rows, [{ status: 'Đã thanh toán' }], 'the received deposit stays recorded');
});

for (const [winner, loser] of [
  ['GS-1023', 'GS-1024'],
  ['GS-1024', 'GS-1023'],
]) {
  test(`R1 of two booked bookings moved to one slot together, ${winner} gets it and ${loser} keeps its times`, async () => {
    await setBookingState(db, 'GS-1023', BOOKED);
    await setBookingState(db, 'GS-1024', BOOKED);
    const before = await timesOf(loser);
    const answers = await overlap(
      () => reschedule(winner, slot('25')),
      () => reschedule(loser, slot('25')),
    );
    await assertOneWinner(answers, { winner, day: '25' });
    assert.equal(await statusOf(loser), BOOKED);
    assert.deepEqual(await timesOf(loser), before, 'the refused booking keeps its times');
  });
}
