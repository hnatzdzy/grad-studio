import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// The Admin writes check a schedule milestone by milestone: unknown person or room (404), then
// opening hours (409 INVALID_STATUS). Only when every milestone passes are clashes looked for
// (409 SLOT_CLASH). Agreed in the review of PR #20.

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
  async function call(method, path, body, role = 'thao') {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(tokens[role] ? { Authorization: 'Bearer ' + tokens[role] } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json() };
  }
  for (const role of ['linh', 'thao', 'superadmin']) {
    const { json } = await call(
      'POST',
      '/auth/login',
      { email: role + '@gradstudio.test', password: 'demo1234' },
      null,
    );
    tokens[role] = json.token;
  }
  return { call };
}

const at = (day, time) => `2026-10-${day}T${time}:00+07:00`;
const milestone = (label, resources, day, from, to) => ({
  label,
  resources,
  start: at(day, from),
  end: at(day, to),
});
const makeup = (resources, day, from, to) => milestone('Trang điểm', resources, day, from, to);
const shoot = (resources, day, from, to) => milestone('Chụp ảnh', resources, day, from, to);
const tuan = ['staff:tuan', 'room:phong-b'];

// conv-linh-pending is open and has no booking, so a proposal reaches the schedule check.
const propose = (call, items) =>
  call('POST', '/admin/conversations/conv-linh-pending/proposals', {
    packageId: 'pkg-tot-nghiep-premium',
    items,
  });

const outsideMessage = (range, day, hours = '07:30–20:00') =>
  `Lịch ${range} ngày ${day}/10/2026 nằm ngoài giờ mở cửa ${hours}.`;

test('an earlier milestone outside the hours answers before a later unknown resource', async (t) => {
  const { call } = await startMock(t);
  const { status, json } = await propose(call, [
    makeup(['staff:mai'], 24, '06:00', '07:00'),
    shoot(['staff:khong-co', 'room:phong-b'], 24, '09:00', '11:00'),
  ]);
  assert.equal(status, 409);
  assert.deepEqual(json.error, {
    code: 'INVALID_STATUS',
    message: outsideMessage('06:00–07:00', 24),
  });
});

test('an earlier unknown resource answers before a later milestone outside the hours', async (t) => {
  const { call } = await startMock(t);
  const { status, json } = await propose(call, [
    makeup(['staff:khong-co'], 24, '09:00', '10:00'),
    shoot(['staff:mai', 'room:phong-b'], 24, '19:30', '21:00'),
  ]);
  assert.equal(status, 404);
  assert.equal(json.error.code, 'NOT_FOUND');
});

test('one milestone with an unknown resource and outside the hours answers 404', async (t) => {
  const { call } = await startMock(t);
  const { status, json } = await propose(call, [
    makeup(['staff:mai', 'staff:khong-co'], 24, '06:00', '07:00'),
  ]);
  assert.equal(status, 404);
  assert.equal(json.error.code, 'NOT_FOUND');
});

test('an unknown resource or closed hour later on answers before an earlier clash', async (t) => {
  const { call } = await startMock(t);
  // Mai is busy 08:00–12:00 on 24/10, so the first milestone clashes in both requests.
  const busy = makeup(['staff:mai'], 24, '08:00', '09:00');
  const unknown = await propose(call, [busy, shoot(['staff:khong-co'], 24, '09:00', '11:00')]);
  assert.equal(unknown.status, 404);
  const closed = await propose(call, [busy, shoot(tuan, 24, '19:30', '20:30')]);
  assert.equal(closed.status, 409);
  assert.deepEqual(closed.json.error, {
    code: 'INVALID_STATUS',
    message: outsideMessage('19:30–20:30', 24),
  });
});

test('a clash alone answers 409 SLOT_CLASH with the busy block', async (t) => {
  const { call } = await startMock(t);
  const { status, json } = await propose(call, [
    makeup(['staff:mai'], 24, '08:00', '09:00'),
    shoot(tuan, 24, '09:00', '11:00'),
  ]);
  assert.equal(status, 409);
  assert.deepEqual(json.error, {
    code: 'SLOT_CLASH',
    message: 'Mai bận 08:00–12:00 ngày 24/10/2026.',
    details: { resource: 'staff:mai', busyFrom: at(24, '08:00'), busyTo: at(24, '12:00') },
  });
});

test('a proposal and its booking may end exactly at closing time', async (t) => {
  const { call } = await startMock(t);
  const items = [makeup(['staff:mai'], 24, '17:00', '18:00'), shoot(tuan, 24, '18:00', '20:00')];
  assert.equal((await propose(call, items)).status, 201);
  const answer = await call('GET', '/admin/conversations/conv-linh-pending');
  const { proposalId } = answer.json.conversation.currentProposal;
  const accepted = await call(
    'POST',
    '/conversations/conv-linh-pending/proposal-answers',
    { proposalId, decision: 'accepted' },
    'linh',
  );
  assert.equal(accepted.status, 201, JSON.stringify(accepted.json));
  const created = await call('POST', '/admin/bookings', {
    conversationId: 'conv-linh-pending',
    assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.json));
  assert.equal(created.json.booking.items.at(-1).end, at(24, '20:00'));
});

test('creating a booking rechecks the agreed times against the current opening hours', async (t) => {
  const { call } = await startMock(t);
  const changed = await call(
    'PUT',
    '/admin/settings',
    {
      openingHours: {
        weekday: { open: '08:00', close: '20:00' },
        weekend: { open: '07:30', close: '12:00' },
      },
      reminderLeadHours: 24,
    },
    'superadmin',
  );
  assert.equal(changed.status, 200);
  const { status, json } = await call('POST', '/admin/bookings', {
    conversationId: 'conv-linh-1024',
    assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
  });
  assert.equal(status, 409);
  assert.deepEqual(json.error, {
    code: 'INVALID_STATUS',
    message: outsideMessage('13:00–14:00', 24, '07:30–12:00'),
  });
});

test('a booked schedule may move over its own old times but not over another booking', async (t) => {
  const { call } = await startMock(t);
  const created = await call('POST', '/admin/bookings', {
    conversationId: 'conv-linh-1024',
    assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
  });
  assert.equal(created.status, 201);
  const started = await call(
    'POST',
    '/payments',
    { bookingCode: 'GS-1024', type: 'deposit' },
    'linh',
  );
  assert.equal(started.status, 201);
  const paid = await call(
    'POST',
    `/payments/${started.json.payment.id}/result`,
    { outcome: 'success' },
    'linh',
  );
  assert.equal(paid.json.booking.status, 'Đã đặt lịch');

  // Half an hour later: both milestones overlap the slot this booking already holds.
  const later = [
    { resources: ['staff:mai'], start: at(24, '13:30'), end: at(24, '14:30') },
    { resources: tuan, start: at(24, '14:30'), end: at(24, '16:30') },
  ];
  const moved = await call('PATCH', '/admin/bookings/GS-1024/schedule', { items: later });
  assert.equal(moved.status, 200, JSON.stringify(moved.json));
  assert.equal(moved.json.booking.items[0].start, at(24, '13:30'));

  const other = await call('PATCH', '/admin/bookings/GS-1023/schedule', { items: later });
  assert.equal(other.status, 409);
  assert.equal(other.json.error.code, 'SLOT_CLASH');
  assert.deepEqual(other.json.error.details, {
    resource: 'staff:mai',
    busyFrom: at(24, '13:30'),
    busyTo: at(24, '14:30'),
  });
});
