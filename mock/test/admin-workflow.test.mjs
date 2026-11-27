import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { data } from '../schedule.mjs';
import { bookingRoutes, payments, reminders } from '../bookings-admin.mjs';

const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const createBody = (conversationId) => ({ conversationId, assignments });
const bookingPath = '/admin/bookings';
const threadPath = '/admin/conversations';
const code = 'GS-1024';

function changeDay(items, day) {
  return items.map(({ resources, start, end }) => ({
    resources,
    start: start.replace(/2026-10-\d\d/, day),
    end: end.replace(/2026-10-\d\d/, day),
  }));
}

async function startMock(t) {
  const server = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  const exited = once(server, 'exit');
  t.after(async () => {
    server.kill();
    await exited;
  });
  const first = await Promise.race([
    once(server.stdout, 'data'),
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  const base = /http:\/\/localhost:\d+/.exec(first[0].toString())[0] + '/api';
  server.stdout.resume();

  const tokens = {};
  async function call(method, path, body, role = 'thao', expected = 200) {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(tokens[role] ? { Authorization: 'Bearer ' + tokens[role] } : {}),
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    assert.equal(response.status, expected, method + ' ' + path + ' ' + JSON.stringify(result));
    return result;
  }
  for (const role of ['linh', 'thao']) {
    const { token } = await call(
      'POST',
      '/auth/login?mode=error',
      { email: role + '@gradstudio.test', password: 'demo1234' },
      null,
    );
    tokens[role] = token;
  }
  return { call, base, tokens };
}

test(
  'a fresh mock links Linh’s accepted conversation to exactly one paid booking and reminder',
  { timeout: 60000 },
  async (t) => {
    const { call, base, tokens } = await startMock(t);
    assert.equal(
      (await call('GET', threadPath + '/conv-linh-1024')).conversation.bookingCode,
      null,
    );
    assert.equal(
      (await call('GET', threadPath + '/conv-linh-1024')).conversation.currentProposal.status,
      'accepted',
    );
    assert.deepEqual(
      (await call('GET', bookingPath)).bookings.map((b) => b.code),
      ['GS-1023', 'GS-1022', 'GS-1021'],
    );
    await call('GET', bookingPath + '/' + code, undefined, 'thao', 404);
    const paymentBody = { bookingCode: code, type: 'deposit' };
    await call('POST', '/payments', paymentBody, 'linh', 404);
    const pending = await call('POST', bookingPath, createBody('conv-linh-pending'), 'thao', 409);
    assert.equal(pending.error.code, 'NOT_AGREED');
    await call('GET', bookingPath, undefined, null, 401);
    await call('GET', bookingPath, undefined, 'linh', 403);
    await call('GET', bookingPath + '?unexpected=yes', undefined, 'thao', 400);

    // Concurrent retries must share the same agreement and booking code.
    const responses = await Promise.all(
      [1, 2].map(() =>
        fetch(base + bookingPath, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + tokens.thao, 'Content-Type': 'application/json' },
          body: JSON.stringify(createBody('conv-linh-1024')),
        }),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    const { booking } = await responses.find((r) => r.status === 201).json();
    assert.equal(
      (await responses.find((r) => r.status === 409).json()).error.code,
      'INVALID_STATUS',
    );
    assert.equal(booking.code, code);
    assert.equal(booking.createdBy, 'u-thao');
    assert.deepEqual(booking.assignments, assignments);
    assert.equal(
      (await call('GET', threadPath + '/conv-linh-1024')).conversation.bookingCode,
      code,
    );
    const path = bookingPath + '/' + code;
    const items = booking.items.map(({ resources, start, end }) => ({ resources, start, end }));
    assert.equal((await call('POST', '/availability/check', { items })).available, true);
    assert.deepEqual((await call('GET', '/reminders', undefined, 'linh')).reminders, []);
    const { payment } = await call('POST', '/payments', paymentBody, 'linh', 201);
    assert.equal(payment.bookingCode, code);
    assert.equal(payment.amount, 540000);
    for (const [method, suffix, body] of [
      ['PATCH', '/schedule', { items }],
      ['POST', '/cancel', undefined],
    ]) {
      const locked = await call(method, path + suffix, body, 'thao', 409);
      assert.match(locked.error.message, /đang thanh toán/);
    }
    const result = await call(
      'POST',
      '/payments/' + payment.id + '/result',
      { outcome: 'success' },
      'linh',
    );
    assert.equal(result.booking.status, 'Đã đặt lịch');
    assert.deepEqual((await call('GET', path)).booking.payments, [result.payment]);
    assert.equal((await call('POST', '/availability/check', { items })).available, false);
    const [reminder] = (await call('GET', '/reminders', undefined, 'linh')).reminders;
    assert.equal(reminder.bookingCode, code);
    assert.equal(reminder.sendAt, '2026-10-23T13:00:00+07:00');
    const moved = changeDay(items, '2026-10-25');
    await call('PATCH', path + '/schedule', { items: moved });
    const afterMove = (await call('GET', '/reminders', undefined, 'linh')).reminders;
    assert.equal(afterMove.length, 1);
    assert.notEqual(afterMove[0].id, reminder.id);
    assert.equal(afterMove[0].sendAt, '2026-10-24T13:00:00+07:00');

    await call('GET', path + '?mode=error', undefined, 'thao', 500);
    const empty = await call('GET', path + '?mode=empty');
    assert.equal(empty.booking.code, code);
    assert.deepEqual(empty.booking.payments, []);
    assert.deepEqual(empty.booking.items, []);
    const before = performance.now();
    const slow = await call('GET', path + '?mode=slow');
    assert.ok(performance.now() - before >= 1900);
    assert.equal(slow.booking.status, 'Đã đặt lịch');
    assert.deepEqual((await call('GET', path + '?mode=normal')).booking.payments, [result.payment]);
    await call('POST', path + '/cancel', undefined, 'thao');
    assert.equal((await call('POST', '/availability/check', { items: moved })).available, true);
    assert.deepEqual((await call('GET', '/reminders', undefined, 'linh')).reminders, []);
  },
);

test('a slot taken during payment keeps the deposit for a new time on the same booking', async (t) => {
  const { call } = await startMock(t);
  const { booking } = await call('POST', bookingPath, createBody('conv-linh-1024'), 'thao', 201);
  const body = { bookingCode: booking.code, type: 'deposit' };
  const { payment } = await call('POST', '/payments', body, 'linh', 201);
  await call('PATCH', bookingPath + '/GS-1023/schedule', {
    items: changeDay(booking.items, '2026-10-24'),
  });
  const failure = await call(
    'POST',
    '/payments/' + payment.id + '/result',
    { outcome: 'success' },
    'linh',
    409,
  );
  assert.equal(failure.error.code, 'SLOT_CLASH');
  const path = bookingPath + '/' + booking.code;
  const waiting = (await call('GET', path)).booking;
  assert.equal(waiting.status, 'Chờ cọc 30%');
  assert.equal(waiting.payments[0].status, 'Đã thanh toán');
  await call('POST', '/payments', body, 'linh', 409);
  const { booking: moved } = await call('PATCH', path + '/schedule', {
    items: changeDay(booking.items, '2026-10-25'),
  });
  assert.equal(moved.status, 'Đã đặt lịch');
  assert.deepEqual(moved.payments, waiting.payments);
  const { reminders } = await call('GET', '/reminders', undefined, 'linh');
  assert.deepEqual(
    reminders.map((r) => r.bookingCode),
    [booking.code],
  );
});

test('an abandoned deposit attempt does not lock the booking once another attempt pays', async (t) => {
  const { call } = await startMock(t);
  const { booking } = await call('POST', bookingPath, createBody('conv-linh-1024'), 'thao', 201);
  const body = { bookingCode: booking.code, type: 'deposit' };
  // Linh leaves the first test payment page without an outcome, then pays with a new attempt.
  const { payment: abandoned } = await call('POST', '/payments', body, 'linh', 201);
  const { payment: second } = await call('POST', '/payments', body, 'linh', 201);
  await call('POST', '/payments/' + second.id + '/result', { outcome: 'success' }, 'linh');
  const path = bookingPath + '/' + booking.code;
  const booked = (await call('GET', path)).booking;
  assert.equal(booked.status, 'Đã đặt lịch');
  assert.equal(booked.payments.find((p) => p.id === abandoned.id).status, 'Chờ thanh toán');
  const { booking: moved } = await call('PATCH', path + '/schedule', {
    items: changeDay(booking.items, '2026-10-25'),
  });
  assert.equal(moved.status, 'Đã đặt lịch');
  const { booking: cancelled } = await call('POST', path + '/cancel', undefined);
  assert.equal(cancelled.status, 'Đã hủy');
});

// These states have no staff, gateway-expiry or mail-worker endpoint on main yet.
test('a stored payment deadline controls both writes and an expired attempt releases the lock', () => {
  const code = 'GS-1021',
    params = { code },
    url = new URL('http://localhost/');
  const cancel = bookingRoutes.find((r) => r.path.endsWith('/cancel')).handler;
  const schedule = bookingRoutes.find((r) => r.path.endsWith('/schedule')).handler;
  const booking = data.bookings.bookings.find((b) => b.code === code);
  const args = { params, url },
    body = { items: changeDay(booking.items, '2026-10-27') };
  for (const response of [cancel(args), schedule({ ...args, body })]) {
    assert.equal(response.status, 409);
    assert.match(response.body.error.message, /đang thanh toán.*\d{2}:\d{2} ngày/);
  }
  const attempt = payments.find((p) => p.bookingCode === code);
  attempt.expiresAt = '2020-01-01T12:00:00+07:00';
  assert.equal(schedule({ ...args, body }).status, 200);
  assert.equal(attempt.status, 'Thất bại');
  assert.equal(cancel(args).status, 200);
});

test('a retained deposit confirms the new slot, preserves sent reminders and keeps cancelled jobs', () => {
  const code = 'GS-1023',
    params = { code },
    url = new URL('http://localhost/');
  const booking = data.bookings.bookings.find((b) => b.code === code);
  const move = bookingRoutes.find((r) => r.path.endsWith('/schedule')).handler;
  const cancel = bookingRoutes.find((r) => r.path.endsWith('/cancel')).handler;
  const moveTo = (day) => move({ params, url, body: { items: changeDay(booking.items, day) } });
  assert.equal(moveTo('2026-10-25').body.booking.status, 'Đã đặt lịch');
  assert.deepEqual(
    booking.jobs.map((j) => [j.type, j.assigneeId]),
    Object.entries(assignments),
  );
  const sent = reminders.find((r) => r.bookingCode === code);
  sent.emailStatus = 'Đã gửi';
  const shoot = booking.jobs.find((j) => j.type === 'shoot');
  for (const state of ['Đang làm', 'Hoàn thành']) {
    shoot.status = state;
    assert.equal(moveTo('2026-10-26').status, 409);
  }
  shoot.status = 'Chưa bắt đầu';
  assert.equal(moveTo('2026-10-26').status, 200);
  assert.equal(shoot.start, '2026-10-26T14:00:00+07:00');
  assert.deepEqual(
    reminders.filter((r) => r.bookingCode === code).map((r) => r.emailStatus),
    ['Đã gửi', 'Chưa gửi'],
  );
  assert.equal(cancel({ params, url }).status, 200);
  assert.deepEqual(
    reminders.filter((r) => r.bookingCode === code),
    [sent],
  );
  assert.equal(booking.jobs.length, 3);
  assert.ok(booking.jobs.every((j) => j.readOnly && j.notice === 'Booking đã hủy'));
});

test('the list and detail expose display names and persisted photo progress on a fresh mock', async (t) => {
  const { call } = await startMock(t);
  const { booking } = await call('GET', bookingPath + '/GS-1022');
  assert.deepEqual(booking.resourceDetails, [
    { id: 'staff:mai', name: 'Mai' },
    { id: 'staff:tuan', name: 'Tuấn' },
    { id: 'room:phong-b', name: 'Phòng B' },
  ]);
  assert.deepEqual(booking.progress, {
    shootStatus: 'Hoàn thành',
    editStatus: 'Hoàn thành',
    previewsUploaded: true,
    editing: { done: 30, total: 30 },
  });
  const { bookings } = await call('GET', bookingPath);
  assert.deepEqual(bookings.find((b) => b.code === booking.code).progress, booking.progress);
  const waiting = bookings.find((b) => b.code === 'GS-1021');
  assert.deepEqual(waiting.progress, {
    shootStatus: null,
    editStatus: null,
    previewsUploaded: null,
    editing: null,
  });
  assert.equal(Object.hasOwn(booking, 'jobs'), false);
});

test('editing counts and job states reflect stored work rather than the appointment date', () => {
  const booking = data.bookings.bookings.find((b) => b.code === 'GS-1022');
  const detail = bookingRoutes.find((r) => r.method === 'GET' && r.path.endsWith('/:code')).handler;
  const before = structuredClone({ editing: booking.editing, jobs: booking.jobs });
  try {
    booking.editing = { done: 12, total: 20 };
    booking.jobs.find((j) => j.type === 'edit').status = 'Đang làm';
    const result = detail({ params: { code: booking.code }, url: new URL('http://localhost/') });
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.booking.progress.editing, { done: 12, total: 20 });
    assert.equal(result.body.booking.progress.editStatus, 'Đang làm');
    assert.equal(result.body.booking.progress.shootStatus, 'Hoàn thành');
  } finally {
    booking.editing = before.editing;
    booking.jobs = before.jobs;
  }
});
