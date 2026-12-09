import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';

let db;
let server;
let now;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date(now) });
});
beforeEach(async () => {
  now = '2026-10-23T14:00:00+07:00';
  await seed(db);
});
after(async () => {
  await server.close();
  await db.end();
});

const at = (day, hour) => `2026-10-${day}T${hour}:00+07:00`;
function schedule(day, makeup = '13:00', shoot = '14:00', end = '16:00') {
  return [
    { resources: ['staff:mai'], start: at(day, makeup), end: at(day, shoot) },
    { resources: ['staff:tuan', 'room:phong-b'], start: at(day, shoot), end: at(day, end) },
  ];
}
const path = (code) => '/api/admin/bookings/' + code;
const admin = (method, url, body) => server.request(method, url, { token: tokenFor('thao'), body });
const move = (code, items) => admin('PATCH', path(code) + '/schedule', { items });
const cancel = (code) => admin('POST', path(code) + '/cancel');

function success(res) {
  assert.equal(res.status, 200, res.text);
  return res.body.booking;
}
function conflict(res, code) {
  assert.equal(res.status, 409, res.text);
  assert.equal(res.body.error.code, code);
  return res.body.error;
}
function assertItems(booking, items) {
  assert.deepEqual(
    booking.items,
    items.map((item, index) => ({ ...item, label: ['Trang điểm', 'Chụp ảnh'][index] })),
  );
}
async function liveReminders(code) {
  return (
    await db.query(
      'SELECT send_at, email_status FROM reminders WHERE booking_code = $1 AND replaced_at IS NULL ORDER BY send_at',
      [code],
    )
  ).rows.map((row) => [row.send_at.toISOString(), row.email_status]);
}
async function jobs(code) {
  return (
    await db.query('SELECT type, user_id FROM jobs WHERE booking_code = $1 ORDER BY type', [code])
  ).rows;
}

test('R7 a clash at the proposed time names Mai and the busy interval and preserves the booking', async () => {
  const error = conflict(
    await move('GS-1023', schedule(24, '08:00', '09:00', '11:00')),
    'SLOT_CLASH',
  );
  assert.equal(error.message, 'Mai bận 08:00–12:00 ngày 24/10/2026.');
  assert.equal(error.details.resource, 'staff:mai');
  assert.equal(error.details.busyFrom, at(24, '08:00'));
  assert.equal(error.details.busyTo, at(24, '12:00'));
  const original = success(await admin('GET', path('GS-1023')));
  assertItems(original, schedule(23));
  assert.equal(original.status, 'Chờ cọc 30%');
  assert.deepEqual(
    original.payments.map((p) => [p.id, p.status, p.amount]),
    [['pay-9003', 'Đã thanh toán', 540000]],
  );
  assert.deepEqual(await jobs('GS-1023'), []);
  assert.deepEqual(await liveReminders('GS-1023'), []);
  assertItems(success(await move('GS-1023', schedule(25))), schedule(25));
});

test('R7 moving into another appointment succeeds while it awaits deposit and clashes once booked', async () => {
  await setBookingState(db, 'GS-1023', 'Chờ cọc 30%');
  const moved = success(await move('GS-1023', schedule(24)));
  assertItems(moved, schedule(24));
  assert.equal(moved.status, 'Chờ cọc 30%');
  assertItems(success(await move('GS-1023', schedule(25))), schedule(25));
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  const error = conflict(await move('GS-1023', schedule(24)), 'SLOT_CLASH');
  assert.match(error.message, /Mai.*13:00.*14:00/);
  assertItems(success(await admin('GET', path('GS-1023'))), schedule(25));
});

test('R7 cancelling releases both staff and the room and keeps jobs, payment and conversation', async () => {
  const booked = success(await move('GS-1023', schedule(25)));
  assert.equal(booked.status, 'Đã đặt lịch');
  async function check() {
    const res = await admin('POST', '/api/availability/check', { items: schedule(25) });
    assert.equal(res.status, 200, res.text);
    return res.body;
  }
  const held = await check();
  assert.equal(held.available, false);
  assert.deepEqual(held.clashes.map((c) => c.resource).sort(), [
    'room:phong-b',
    'staff:mai',
    'staff:tuan',
  ]);
  const cancelled = success(await cancel('GS-1023'));
  assert.equal(cancelled.status, 'Đã hủy');
  assert.deepEqual(cancelled.payments, booked.payments);
  assert.equal(cancelled.conversationId, 'conv-studio-1023');
  assert.equal(
    (await db.query('SELECT status FROM conversations WHERE id = $1', [cancelled.conversationId]))
      .rows[0].status,
    'Đã chốt lịch',
  );
  assert.deepEqual(await jobs('GS-1023'), [
    { type: 'edit', user_id: 'u-tuan' },
    { type: 'makeup', user_id: 'u-mai' },
    { type: 'shoot', user_id: 'u-tuan' },
  ]);
  assert.deepEqual(await liveReminders('GS-1023'), []);
  const released = await check();
  assert.equal(released.available, true);
  assert.deepEqual(released.clashes, []);
  assertItems(success(await move('GS-1024', schedule(25))), schedule(25));
});

test('R7 a paid deposit confirms the new slot once and moves the unsent reminder', async () => {
  const moved = success(await move('GS-1023', schedule(25)));
  assert.equal(moved.status, 'Đã đặt lịch');
  assertItems(moved, schedule(25));
  assert.deepEqual(
    moved.payments.map((p) => [p.id, p.status]),
    [['pay-9003', 'Đã thanh toán']],
  );
  const assignments = await jobs('GS-1023');
  assert.deepEqual(assignments, [
    { type: 'edit', user_id: 'u-tuan' },
    { type: 'makeup', user_id: 'u-mai' },
    { type: 'shoot', user_id: 'u-tuan' },
  ]);
  assert.deepEqual(await liveReminders('GS-1023'), [
    [new Date(at(24, '13:00')).toISOString(), 'Chưa gửi'],
  ]);
  // This overlaps the booking's own previous time.
  const again = success(await move('GS-1023', schedule(25, '13:30', '14:30', '16:30')));
  assertItems(again, schedule(25, '13:30', '14:30', '16:30'));
  assert.deepEqual(again.payments, moved.payments);
  assert.deepEqual(await jobs('GS-1023'), assignments);
  assert.deepEqual(await liveReminders('GS-1023'), [
    [new Date(at(24, '13:30')).toISOString(), 'Chưa gửi'],
  ]);
});

test('R7 moving a booked appointment keeps its sent reminder and uses the current lead hours', async () => {
  success(await move('GS-1023', schedule(25)));
  await db.query(
    "UPDATE reminders SET email_status = 'Đã gửi', sent_at = send_at WHERE booking_code = 'GS-1023'",
  );
  await db.query('UPDATE settings SET reminder_lead_hours = 48');
  success(await move('GS-1023', schedule(28)));
  assert.deepEqual(await liveReminders('GS-1023'), [
    [new Date(at(24, '13:00')).toISOString(), 'Đã gửi'],
    [new Date(at(26, '13:00')).toISOString(), 'Chưa gửi'],
  ]);
});

for (const operation of ['reschedule', 'cancel']) {
  for (const part of ['deposit', 'remaining']) {
    test(`R7 ${operation} locks a live ${part} until its local expiry`, async () => {
      if (part === 'remaining') {
        await setBookingState(db, 'GS-1021', {
          status: 'Đã đặt lịch',
          photosChosen: true,
        });
        await db.query(
          "UPDATE payments SET type = 'remaining', amount = 1260000 WHERE id = 'pay-9004'",
        );
      }
      const act = () =>
        operation === 'cancel' ? cancel('GS-1021') : move('GS-1021', schedule(25));
      const error = conflict(await act(), 'INVALID_STATUS');
      assert.match(error.message, operation === 'cancel' ? /hủy booking/ : /đổi giờ/);
      assert.match(error.message, /14:10.*23\/10\/2026/);
      now = at(23, '14:10');
      const allowed = success(await act());
      assert.equal(allowed.payments.find((p) => p.id === 'pay-9004').status, 'Thất bại');
      if (operation === 'cancel') assert.equal(allowed.status, 'Đã hủy');
      else assertItems(allowed, schedule(25));
    });
  }
}

test('R7 outside-hours moves identify the interval and hours and allow an in-hours past date', async () => {
  const error = conflict(
    await move('GS-1024', schedule(25, '06:00', '07:00', '09:00')),
    'INVALID_STATUS',
  );
  assert.match(error.message, /06:00.*07:00/);
  assert.match(error.message, /07:30.*20:00/);
  assertItems(success(await move('GS-1024', schedule(18))), schedule(18));
});

for (const status of ['Đang làm', 'Hoàn thành']) {
  test(`R7 a shoot marked ${status} prevents rescheduling`, async () => {
    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
    await db.query(
      "UPDATE jobs SET status = $1 WHERE booking_code = 'GS-1024' AND type = 'shoot'",
      [status],
    );
    conflict(await move('GS-1024', schedule(25)), 'INVALID_STATUS');
    assertItems(success(await admin('GET', path('GS-1024'))), schedule(24));
  });
}
for (const status of ['Đã hủy', 'Hoàn thành']) {
  test(`R7 a booking marked ${status} refuses a move and a cancellation`, async () => {
    await setBookingState(db, 'GS-1024', status);
    conflict(await move('GS-1024', schedule(25)), 'INVALID_STATUS');
    conflict(await cancel('GS-1024'), 'INVALID_STATUS');
    assert.equal(success(await admin('GET', path('GS-1024'))).status, status);
  });
}

for (const operation of ['reschedule', 'cancel']) {
  test(`R7 ${operation} ignores an abandoned attempt when the deposit is already paid`, async () => {
    await setBookingState(db, 'GS-1021', 'Đã đặt lịch');
    const booking = success(
      operation === 'cancel' ? await cancel('GS-1021') : await move('GS-1021', schedule(25)),
    );
    assert.equal(
      booking.payments.filter((p) => p.type === 'deposit' && p.status === 'Đã thanh toán').length,
      1,
    );
    if (operation === 'cancel') assert.equal(booking.status, 'Đã hủy');
    else assertItems(booking, schedule(25));
  });
}
