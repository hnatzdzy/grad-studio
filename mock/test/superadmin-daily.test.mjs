import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const weekly = () => ({
  openingHours: Object.fromEntries(
    days.map((day, i) => [day, { open: i < 5 ? '08:00' : '07:30', close: '20:00', closed: false }]),
  ),
  reminderLeadHours: 24,
});
const item = (date, start, end, resources = ['staff:tuan', 'room:phong-b']) => ({
  label: 'Chụp ảnh',
  resources,
  start: `${date}T${start}:00+07:00`,
  end: `${date}T${end}:00+07:00`,
});
const agreed = [
  item('2026-10-24', '13:00', '14:00', ['staff:mai']),
  item('2026-10-24', '14:00', '16:00'),
];
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };

async function start(t) {
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  const exit = once(child, 'exit');
  t.after(async () => {
    child.kill();
    await exit;
  });
  const base = await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(Error('Mock startup timeout')), 10000);
    child.stdout.on('data', (chunk) => {
      output += chunk;
      const found = output.match(/http:\/\/localhost:\d+/);
      if (found) {
        clearTimeout(timer);
        resolve(found[0] + '/api');
      }
    });
    child.once('error', reject);
  });
  async function call(method, path, body, user = 'superadmin') {
    const r = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(user ? { Authorization: 'Bearer token-u-' + user } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: await r.json() };
  }
  const save = (settings) => call('PUT', '/admin/settings', settings);
  const check = async (items) => {
    const bare = items.map(({ label: _label, ...range }) => range);
    return call('POST', '/availability/check', { items: bare }, 'thao');
  };
  return { call, save, check };
}

test('Admin status and last login are real, locked credentials and tokens are refused', async (t) => {
  const { call } = await start(t);
  let accounts = (await call('GET', '/admin/accounts')).body.accounts;
  assert.deepEqual(new Set(accounts.map((a) => a.status)), new Set(['active', 'locked']));
  assert.ok(
    accounts.every((a) => a.jobTitle && a.role === 'admin' && !Object.hasOwn(a, 'password')),
  );
  assert.equal(accounts.find((a) => a.id === 'u-thao').lastLoginAt, null);
  const login = await call(
    'POST',
    '/auth/login',
    { email: 'thao@gradstudio.test', password: 'demo1234' },
    null,
  );
  assert.equal(login.status, 200);
  assert.deepEqual(Object.keys(login.body.user).sort(), ['id', 'name', 'role']);
  accounts = (await call('GET', '/admin/accounts')).body.accounts;
  assert.match(accounts.find((a) => a.id === 'u-thao').lastLoginAt, /\+07:00$/);
  assert.equal(
    (
      await call(
        'POST',
        '/auth/login',
        { email: 'khoi@gradstudio.test', password: 'demo1234' },
        null,
      )
    ).status,
    401,
  );
  assert.equal((await call('GET', '/auth/me', undefined, 'khoi')).status, 401);
  assert.equal((await call('GET', '/admin/bookings', undefined, 'khoi')).status, 401);
  const created = await call('POST', '/admin/accounts', {
    name: 'An Admin',
    email: 'daily-admin@example.test',
    password: 'demo1234',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.account.status, 'active');
  assert.equal(created.body.account.lastLoginAt, null);
  assert.equal(
    (
      await call(
        'POST',
        '/auth/login',
        { email: 'daily-admin@example.test', password: 'demo1234' },
        null,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await call('POST', '/admin/accounts', {
        name: 'Bad',
        email: 'bad@example.test',
        password: 'demo1234',
        status: 'locked',
      })
    ).status,
    400,
  );
});

test('only Superadmin reads account metadata and changes weekly settings', async (t) => {
  const { call } = await start(t);
  for (const user of [null, 'thao', 'linh', 'tuan']) {
    const status = user ? 403 : 401;
    assert.equal((await call('GET', '/admin/accounts', undefined, user)).status, status);
    assert.equal((await call('PUT', '/admin/settings', weekly(), user)).status, status);
  }
});

test('daily settings persist independently, past dates work and closing is half-open', async (t) => {
  const { call, save, check } = await start(t);
  const settings = weekly();
  settings.openingHours.saturday = { open: '09:00', close: '12:00', closed: false };
  settings.openingHours.sunday = { open: '14:00', close: '16:00', closed: false };
  settings.openingHours.monday.closed = true;
  assert.deepEqual((await save(settings)).body.settings, settings);
  assert.deepEqual((await call('GET', '/admin/settings')).body.settings, settings);
  assert.equal((await check([item('2026-10-24', '09:00', '12:00')])).body.available, true);
  assert.equal((await check([item('2026-10-24', '09:00', '12:01')])).body.available, false);
  assert.equal((await check([item('2026-10-25', '09:00', '10:00')])).body.available, false);
  assert.equal((await check([item('2026-10-25', '14:00', '16:00')])).body.available, true);
  const closed = await check([item('2026-10-26', '09:00', '10:00')]);
  assert.equal(closed.status, 200);
  assert.equal(closed.body.available, false);
  assert.match(closed.body.outsideHours[0].message, /Studio đóng cửa ngày 26\/10\/2026/);
  assert.equal(closed.body.suggestion, null);
});

test('suggestions, proposals and booking creation all honor the saved Saturday rule', async (t) => {
  const { call, save, check } = await start(t);
  const settings = weekly();
  settings.openingHours.saturday.close = '12:00';
  await save(settings);
  const request = [
    item('2026-10-24', '08:00', '09:00', ['staff:mai']),
    item('2026-10-24', '09:00', '11:00'),
  ];
  const clash = await check(request);
  assert.ok(clash.body.clashes.length);
  assert.equal(clash.body.suggestion, null);
  const proposal = await call(
    'POST',
    '/admin/conversations/conv-linh-pending/proposals',
    { packageId: 'pkg-tot-nghiep-premium', items: agreed },
    'thao',
  );
  assert.equal(proposal.status, 409);
  const create = await call(
    'POST',
    '/admin/bookings',
    { conversationId: 'conv-linh-1024', assignments },
    'thao',
  );
  assert.equal(create.status, 409);
  assert.equal((await call('GET', '/admin/bookings/GS-1024', undefined, 'thao')).status, 404);
});

test('closing a day keeps booked data but refuses rescheduling into that closed day', async (t) => {
  const { call, save } = await start(t);
  assert.equal(
    (
      await call(
        'POST',
        '/admin/bookings',
        { conversationId: 'conv-linh-1024', assignments },
        'thao',
      )
    ).status,
    201,
  );
  const payment = await call(
    'POST',
    '/payments',
    { bookingCode: 'GS-1024', type: 'deposit' },
    'linh',
  );
  assert.equal(
    (
      await call(
        'POST',
        '/payments/' + payment.body.payment.id + '/result',
        { outcome: 'success' },
        'linh',
      )
    ).status,
    200,
  );
  const before = (await call('GET', '/admin/bookings/GS-1024', undefined, 'thao')).body.booking;
  const settings = weekly();
  settings.openingHours.saturday.closed = true;
  await save(settings);
  const items = before.items.map(({ label: _label, ...range }) => range);
  const move = await call('PATCH', '/admin/bookings/GS-1024/schedule', { items }, 'thao');
  assert.equal(move.status, 409);
  assert.match(move.body.error.message, /đóng cửa/);
  assert.deepEqual(
    (await call('GET', '/admin/bookings/GS-1024', undefined, 'thao')).body.booking,
    before,
  );
});

test('weekly validation rejects partial, mixed and malformed data atomically', async (t) => {
  const { call, save } = await start(t);
  const valid = weekly();
  await save(valid);
  const missing = weekly();
  delete missing.openingHours.thursday;
  const badFlag = weekly();
  badFlag.openingHours.monday.closed = 'yes';
  const mixed = weekly();
  mixed.openingHours.weekday = { open: '08:00', close: '20:00' };
  const wrongTime = weekly();
  wrongTime.openingHours.friday.close = '07:00';
  const unknown = weekly();
  unknown.openingHours.monday.extra = true;
  for (const settings of [missing, badFlag, mixed, wrongTime, unknown]) {
    const r = await save(settings);
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'VALIDATION_FAILED');
    assert.deepEqual((await call('GET', '/admin/settings')).body.settings, valid);
  }
});

test('legacy settings still roundtrip and replace the weekly configuration deliberately', async (t) => {
  const { call, save, check } = await start(t);
  await save(weekly());
  const legacy = {
    openingHours: {
      weekday: { open: '08:00', close: '20:00' },
      weekend: { open: '07:30', close: '12:00' },
    },
    reminderLeadHours: 12,
  };
  assert.deepEqual((await save(legacy)).body.settings, legacy);
  assert.deepEqual((await call('GET', '/admin/settings')).body.settings, legacy);
  assert.equal((await check([item('2026-10-24', '10:00', '12:00')])).body.available, true);
  assert.equal((await check([item('2026-10-25', '14:00', '16:00')])).body.available, false);
  assert.deepEqual((await call('GET', '/admin/accounts?mode=empty')).body.accounts, []);
  assert.equal((await call('GET', '/admin/settings?mode=error')).status, 500);
});
