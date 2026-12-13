import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv } from './helpers/f7.js';
import {
  setGatewayDeadline,
  shapeLegacyVnpayAttempt,
  withBookingLockHeld,
} from './fixtures/gallery-expiry-clock-regression.js';

// PO 20–21, bookings-admin.md payment lock and payments.md deadlines: decide after the booking
// lock, using the business clock and the actual gateway clock, including the trusted legacy URL.
// Each case creates its attempt through HTTP (201). SQL only constructs deadline/legacy fixtures
// or holds/observes the competing lock; it never substitutes for the Admin request being tested.
// Equality uses the fixed business clock, and separately node:test's Date-only mock for the exact
// gateway tick. The latter deliberately leaves PostgreSQL's clock untouched to catch implicit DB
// time. Real-clock lock crossing uses no time mock: PostgreSQL and Node are observed before release.
const CODE = 'GS-1024';
const START = '2026-10-23T14:00:00+07:00';
const MOVED = [
  {
    resources: ['staff:mai'],
    start: '2026-10-25T13:00:00+07:00',
    end: '2026-10-25T14:00:00+07:00',
  },
  {
    resources: ['staff:tuan', 'room:phong-b'],
    start: '2026-10-25T14:00:00+07:00',
    end: '2026-10-25T16:00:00+07:00',
  },
];
let db;
let server;
let appNow;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date(appNow), env: gatewayEnv });
});
beforeEach(async () => {
  appNow = START;
  await seed(db);
});
after(async () => {
  await server?.close();
  await db?.end();
});

async function attempt(type) {
  await setBookingState(
    db,
    CODE,
    type === 'deposit'
      ? 'Chờ cọc 30%'
      : { status: 'Đã đặt lịch', photosChosen: true, shootDone: true },
  );
  const res = await server.request('POST', '/api/payments', {
    token: tokenFor('linh'),
    body: { bookingCode: CODE, type },
  });
  assert.equal(res.status, 201, res.text);
  return res.body.payment.id;
}
const payment = async (id) =>
  (await db.query('SELECT * FROM payments WHERE id = $1', [id])).rows[0];
async function snapshot() {
  // Whole tables include the booking, payments, conversation, jobs and reminders: a refusal must
  // not mutate even an expired attempt while rolling back an otherwise rejected operation.
  return Promise.all(
    [
      'SELECT * FROM bookings ORDER BY code',
      'SELECT * FROM booking_items ORDER BY id',
      'SELECT * FROM payments ORDER BY id',
      'SELECT * FROM conversations ORDER BY id',
      'SELECT * FROM jobs ORDER BY id',
      'SELECT * FROM reminders ORDER BY id',
    ].map(async (sql) => (await db.query(sql)).rows),
  );
}
function admin(action) {
  return server.request(
    action === 'schedule' ? 'PATCH' : 'POST',
    `/api/admin/bookings/${CODE}/${action}`,
    {
      token: tokenFor('thao'),
      ...(action === 'schedule' ? { body: { items: MOVED } } : {}),
    },
  );
}
async function observe(action, scenario, id, res) {
  const row = await payment(id);
  console.info(
    JSON.stringify({
      action,
      scenario,
      type: row.type,
      http: res.status,
      body: res.body,
      storedPayment: { status: row.status, settledAt: row.settled_at },
      storedBooking: (await db.query('SELECT status FROM bookings WHERE code = $1', [CODE])).rows[0]
        .status,
    }),
  );
  return row;
}
async function accepted(action, scenario, id, res, type) {
  const row = await observe(action, scenario, id, res);
  assert.equal(res.status, 200, res.text);
  assert.equal(row.status, 'Thất bại', 'expiry is persisted in the same Admin write');
  assert.deepEqual(row.settled_at, row.expires_at);
  assert.equal(res.body.booking.payments.find((p) => p.id === id).status, 'Thất bại');
  assert.equal(
    res.body.booking.status,
    action === 'cancel' ? 'Đã hủy' : type === 'deposit' ? 'Chờ cọc 30%' : 'Đã đặt lịch',
  );
  if (action === 'schedule') {
    assert.deepEqual(
      res.body.booking.items.map(({ resources, start, end }) => ({ resources, start, end })),
      MOVED,
    );
  }
}
async function refused(action, scenario, id) {
  const beforeState = await snapshot();
  const res = await admin(action);
  await observe(action, scenario, id, res);
  assert.deepEqual(await snapshot(), beforeState, 'refusal changes no stored data');
  assert.equal(res.status, 409, res.text);
  assert.equal(res.body.error.code, 'INVALID_STATUS');
  assert.match(
    res.body.error.message,
    new RegExp(
      `^Khách đang thanh toán\\. Bạn có thể ${action === 'schedule' ? 'đổi giờ' : 'hủy booking'} sau \\d{2}:\\d{2} ngày \\d{2}/\\d{2}/\\d{4}\\.$`,
    ),
  );
  if (scenario === 'legacy live') {
    assert.equal(
      res.body.error.message,
      `Khách đang thanh toán. Bạn có thể ${action === 'schedule' ? 'đổi giờ' : 'hủy booking'} sau 09:00 ngày 01/12/2099.`,
      'the refusal names the actual gateway deadline from the legacy URL',
    );
  }
}

// This file owns its synchronization. The shared fixture waits for PostgreSQL only; Node's
// millisecond clock can still be behind. Compare Node's ISO value in PostgreSQL so the deadline's
// original microseconds are retained (new Date(deadline) would truncate them).
async function waitForBothClocks(holder, deadline) {
  const limit = performance.now() + 2000;
  let observed;
  for (;;) {
    const nodeObserved = new Date().toISOString();
    observed = (
      await holder.query(
        `SELECT t::text AS pg_observed, $2::text AS node_observed,
           t >= $1::timestamptz AS pg_past, $2::timestamptz >= $1::timestamptz AS node_past
         FROM (SELECT clock_timestamp() AS t) AS clock`,
        [deadline, nodeObserved],
      )
    ).rows[0];
    if (observed.pg_past && observed.node_past) return observed;
    if (performance.now() >= limit) {
      throw new Error(`Both-clock wait timed out: ${JSON.stringify({ deadline, ...observed })}`);
    }
    // Poll an observable condition, never release after an assumed fixed delay.
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

async function afterLockWait(action, id) {
  let pending;
  try {
    await withBookingLockHeld(db, CODE, async (holder) => {
      pending = admin(action).then(
        (res) => ({ res }),
        (error) => ({ error }),
      );
      const limit = Date.now() + 5000;
      let blocked;
      while (!blocked) {
        await holder.query('SELECT pg_stat_clear_snapshot()');
        const { rows } = await holder.query(
          `SELECT pid, xact_start::text AS started FROM pg_stat_activity
           WHERE datname = current_database() AND wait_event_type = 'Lock'
             AND query = $1 AND pg_backend_pid() = ANY(pg_blocking_pids(pid))`,
          ['SELECT * FROM bookings WHERE code = $1 FOR UPDATE'],
        );
        blocked = rows[0];
        if (Date.now() > limit) throw new Error('Admin request did not wait for the booking lock');
        if (!blocked) await new Promise((resolve) => setTimeout(resolve, 5));
      }
      const deadline = await setGatewayDeadline(holder, CODE, id, blocked.started, 500);
      const before = (
        await holder.query(
          `SELECT $1::timestamptz < $2::timestamptz AS started_before,
             clock_timestamp() < $2::timestamptz AS pg_before,
             $3::timestamptz < $2::timestamptz AS node_before`,
          [blocked.started, deadline, new Date().toISOString()],
        )
      ).rows[0];
      assert.ok(
        before.started_before && before.pg_before && before.node_before,
        `request is already waiting before the deadline: ${JSON.stringify({ blocked, deadline, before })}`,
      );
      const observed = await waitForBothClocks(holder, deadline);
      console.info(JSON.stringify({ action, blocked, deadline, observed }));
      assert.ok(observed.pg_past, 'PostgreSQL actual clock also passed before release');
      assert.ok(observed.node_past, 'Node actual clock also passed before release');
    });
  } finally {
    await pending;
  }
  const outcome = await pending;
  if (outcome.error) throw outcome.error;
  return outcome.res;
}

for (const action of ['schedule', 'cancel']) {
  // A newly created remaining attempt requires a completed shoot. Rescheduling then refuses at
  // the shoot guard before the payment lock; do not invent a live remaining attempt on an unshot
  // booking. Cancellation permits that state and exercises both real payment types here.
  for (const type of action === 'schedule' ? ['deposit'] : ['deposit', 'remaining']) {
    const name = `R7 Admin ${action} ${type}`;
    test(`${name} refuses a live gateway attempt without changing data`, async () => {
      const id = await attempt(type);
      await refused(action, 'live', id);
    });
    test(`${name} expires exactly at the business deadline`, async () => {
      const id = await attempt(type);
      await db.query(
        `UPDATE payments SET created_at = $2::timestamptz - interval '15 minutes', expires_at = $2,
           gateway_expires_at = NULL, gateway_response = '{}' WHERE id = $1`,
        [id, START],
      );
      await accepted(action, 'business equality', id, await admin(action), type);
    });
    test(`${name} expires a gateway attempt already past its actual deadline`, async () => {
      const id = await attempt(type);
      await setGatewayDeadline(db, CODE, id, new Date(Date.now() - 60000), 0);
      await accepted(action, 'gateway past', id, await admin(action), type);
    });
    test(`${name} expires exactly at the captured gateway deadline`, async (t) => {
      const id = await attempt(type);
      const boundary = new Date(Math.ceil(Date.now() / 1000) * 1000 + 60000);
      await setGatewayDeadline(db, CODE, id, boundary, 0);
      t.mock.timers.enable({ apis: ['Date'], now: boundary.getTime() });
      assert.equal(Date.now(), (await payment(id)).gateway_expires_at.getTime());
      await accepted(action, 'gateway equality (Date-only mock)', id, await admin(action), type);
    });
    test(`${name} persists expiry after waiting across the gateway deadline`, async () => {
      const id = await attempt(type);
      await accepted(action, 'lock crossing', id, await afterLockWait(action, id), type);
    });
    test(`${name} expires a legacy attempt using its trusted VNPay URL`, async () => {
      const id = await attempt(type);
      await shapeLegacyVnpayAttempt(db, CODE, id, {
        createdAt: START,
        expiresAt: '2026-10-23T14:15:00+07:00',
        expireDate: '20261201090000',
      });
      assert.equal((await payment(id)).gateway_expires_at, null);
      await accepted(action, 'legacy expired', id, await admin(action), type);
      assert.equal((await payment(id)).gateway_expires_at, null, 'no metadata repair');
    });
    test(`${name} refuses a live legacy URL without changing data`, async () => {
      const id = await attempt(type);
      await shapeLegacyVnpayAttempt(db, CODE, id, {
        createdAt: START,
        expiresAt: '2026-10-23T14:15:00+07:00',
        expireDate: '20991201090000',
      });
      await refused(action, 'legacy live', id);
    });
  }
}
