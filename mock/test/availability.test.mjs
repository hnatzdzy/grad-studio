import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// availability.md: the resources list, and opening hours in the check (PO decision 22).
// A fresh mock starts with weekday 08:00–20:00 and weekend 07:30–20:00.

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
const item = (resources, day, from, to) => ({ resources, start: at(day, from), end: at(day, to) });

async function check(call, items) {
  const { status, json } = await call('POST', '/availability/check', { items });
  assert.equal(status, 200, JSON.stringify(json));
  return json;
}

test('the resources list is for the Admin only and names every person and room', async (t) => {
  const { call } = await startMock(t);
  assert.equal((await call('GET', '/availability/resources', undefined, null)).status, 401);
  assert.equal((await call('GET', '/availability/resources', undefined, 'linh')).status, 403);
  assert.equal((await call('GET', '/availability/resources', undefined, 'superadmin')).status, 403);

  const { status, json } = await call('GET', '/availability/resources');
  assert.equal(status, 200);
  assert.deepEqual(json, {
    staff: [
      { resource: 'staff:mai', name: 'Mai', userId: 'u-mai', jobs: ['makeup'] },
      { resource: 'staff:tuan', name: 'Tuấn', userId: 'u-tuan', jobs: ['shoot', 'edit'] },
    ],
    rooms: [{ resource: 'room:phong-b', name: 'Phòng B' }],
  });
});

test('an item before opening or after closing is outside the hours, with the reason in words', async (t) => {
  const { call } = await startMock(t);
  // Saturday 24/10/2026, weekend hours 07:30–20:00. Phòng B and Mai are free at these times.
  const early = await check(call, [item(['staff:mai'], 24, '06:00', '07:00')]);
  assert.equal(early.available, false);
  assert.deepEqual(early.clashes, []);
  assert.deepEqual(early.outsideHours, [
    {
      itemIndex: 0,
      open: '07:30',
      close: '20:00',
      message: 'Lịch 06:00–07:00 ngày 24/10/2026 nằm ngoài giờ mở cửa 07:30–20:00.',
    },
  ]);
  assert.equal(early.suggestion, null);

  const late = await check(call, [item(['room:phong-b'], 24, '19:30', '20:30')]);
  assert.equal(late.available, false);
  assert.equal(
    late.outsideHours[0].message,
    'Lịch 19:30–20:30 ngày 24/10/2026 nằm ngoài giờ mở cửa 07:30–20:00.',
  );

  const atClosing = await check(call, [item(['room:phong-b'], 24, '19:00', '20:00')]);
  assert.deepEqual(atClosing, { available: true, clashes: [], outsideHours: [], suggestion: null });
});

test('weekday and weekend hours differ, and a change of the setting applies to the next check', async (t) => {
  const { call } = await startMock(t);
  const saturday = await check(call, [item(['room:phong-b'], 24, '07:30', '08:00')]);
  assert.equal(saturday.available, true, JSON.stringify(saturday));

  const friday = await check(call, [item(['room:phong-b'], 23, '07:30', '08:00')]);
  assert.equal(friday.available, false);
  assert.deepEqual(friday.outsideHours, [
    {
      itemIndex: 0,
      open: '08:00',
      close: '20:00',
      message: 'Lịch 07:30–08:00 ngày 23/10/2026 nằm ngoài giờ mở cửa 08:00–20:00.',
    },
  ]);

  const changed = await call(
    'PUT',
    '/admin/settings',
    {
      openingHours: {
        weekday: { open: '08:00', close: '20:00' },
        weekend: { open: '07:30', close: '20:30' },
      },
      reminderLeadHours: 24,
    },
    'superadmin',
  );
  assert.equal(changed.status, 200, JSON.stringify(changed.json));
  const later = await check(call, [item(['room:phong-b'], 24, '19:30', '20:30')]);
  assert.equal(later.available, true, JSON.stringify(later));
});

test('24/10/2026 is checked like any day, and clashes and opening hours are both reported', async (t) => {
  const { call } = await startMock(t);
  // GS-1024: make-up 13:00–14:00 with Mai, shoot 14:00–16:00 with Tuấn in Phòng B. In the past
  // when marked, but not refused for that.
  const gs1024 = await check(call, [
    item(['staff:mai'], 24, '13:00', '14:00'),
    item(['staff:tuan', 'room:phong-b'], 24, '14:00', '16:00'),
  ]);
  assert.deepEqual(gs1024, { available: true, clashes: [], outsideHours: [], suggestion: null });

  // Item 0 clashes with Mai's busy block; item 1 is before opening.
  const both = await check(call, [
    item(['staff:mai'], 24, '08:00', '09:00'),
    item(['room:phong-b'], 24, '06:00', '07:00'),
  ]);
  assert.equal(both.available, false);
  assert.deepEqual(
    both.clashes.map((c) => [c.itemIndex, c.resource]),
    [[0, 'staff:mai']],
  );
  assert.deepEqual(
    both.outsideHours.map((o) => o.itemIndex),
    [1],
  );
  assert.equal(both.suggestion, null);
});

const morningRequest = () => [
  item(['staff:mai'], 24, '08:00', '09:00'),
  item(['staff:tuan', 'room:phong-b'], 24, '09:00', '11:00'),
];

async function setWeekendClosing(call, close) {
  const answer = await call(
    'PUT',
    '/admin/settings',
    {
      openingHours: {
        weekday: { open: '08:00', close: '20:00' },
        weekend: { open: '07:30', close },
      },
      reminderLeadHours: 24,
    },
    'superadmin',
  );
  assert.equal(answer.status, 200, JSON.stringify(answer.json));
}

test('suggestion hours: omit a free afternoon outside the current weekend hours', async (t) => {
  const { call } = await startMock(t);
  await setWeekendClosing(call, '12:00');
  const answer = await check(call, morningRequest());
  assert.equal(answer.available, false);
  assert.deepEqual(answer.outsideHours, []);
  assert.deepEqual(
    answer.clashes.map(({ itemIndex, resource, message }) => ({ itemIndex, resource, message })),
    [
      {
        itemIndex: 0,
        resource: 'staff:mai',
        message: 'Mai bận 08:00–12:00 ngày 24/10/2026.',
      },
    ],
  );
  assert.equal(answer.suggestion, null);
  const atClosing = await check(call, [item(['room:phong-b'], 24, '11:00', '12:00')]);
  assert.deepEqual(atClosing, { available: true, clashes: [], outsideHours: [], suggestion: null });
});

test('suggestion hours: the afternoon becomes usable when settings reopen until 20:00', async (t) => {
  const { call } = await startMock(t);
  await setWeekendClosing(call, '12:00');
  await setWeekendClosing(call, '20:00');
  const answer = await check(call, morningRequest());
  assert.equal(answer.available, false);
  assert.deepEqual(answer.outsideHours, []);
  assert.ok(answer.suggestion);
  assert.equal(typeof answer.suggestion.note, 'string');
  assert.deepEqual(answer.suggestion.items, [
    item(['staff:mai'], 24, '13:00', '14:00'),
    item(['staff:tuan', 'room:phong-b'], 24, '14:00', '16:00'),
  ]);
  assert.deepEqual(await check(call, answer.suggestion.items), {
    available: true,
    clashes: [],
    outsideHours: [],
    suggestion: null,
  });
});

test('suggestion hours: an alternative ending exactly at closing time remains valid', async (t) => {
  const { call } = await startMock(t);
  await setWeekendClosing(call, '16:00');
  const answer = await check(call, morningRequest());
  assert.ok(answer.suggestion);
  assert.equal(answer.suggestion.items.at(-1).end, at(24, '16:00'));
  assert.deepEqual(await check(call, answer.suggestion.items), {
    available: true,
    clashes: [],
    outsideHours: [],
    suggestion: null,
  });
});
