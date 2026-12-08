import { before, beforeEach, after, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { request as httpRequest } from 'node:http';
import { seededTestDb, startTestServer, tokenFor, setBookingState } from './helpers/index.js';
import { seed } from '../db/seed/index.js';
import { scheduleReminders } from '../src/services/reminder-schedule.js';

let db, server;
const now = () => new Date('2026-10-23T14:00:00+07:00');
const legacy = {
  openingHours: {
    weekday: { open: '08:00', close: '20:00' },
    weekend: { open: '07:30', close: '20:00' },
  },
  reminderLeadHours: 24,
};
const weekly = () =>
  Object.fromEntries(
    ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [
      d,
      { open: '08:00', close: '20:00', closed: d === 'saturday' },
    ]),
  );
const account = { name: 'Phương', email: 'phuong@gradstudio.test', password: 'demo1234' };
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now });
});
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await db?.end();
});
const http = (method, path, body, user = 'superadmin') =>
  server.request(method, '/api/admin/' + path, { body, token: user ? tokenFor(user) : undefined });

test('F11 S4 every endpoint refuses missing authentication and every non-superadmin role before validation', async () => {
  for (const [method, path, body] of [
    ['GET', 'accounts'],
    ['POST', 'accounts', {}],
    ['GET', 'settings'],
    ['PUT', 'settings', {}],
  ]) {
    assert.equal((await http(method, path, body, null)).status, 401);
    for (const user of ['linh', 'customer2', 'thao', 'mai', 'tuan', 'staff3'])
      assert.equal((await http(method, path, body, user)).status, 403);
  }
  assert.equal((await http('GET', 'accounts')).status, 200);
});

test('F11 lists Admins only, creates a hashed Admin that signs in, and records its actual last login', async () => {
  const list = await http('GET', 'accounts');
  assert.equal(list.status, 200);
  assert.equal(list.body.accounts[0].id, 'u-thao');
  assert.ok(list.body.accounts.every((a) => a.role === 'admin'));
  assert.ok(list.body.accounts.some((a) => a.status === 'locked'));
  assert.equal(JSON.stringify(list.body).includes('password'), false);
  const r = await http('POST', 'accounts', account);
  assert.equal(r.status, 201);
  assert.equal(r.body.account.role, 'admin');
  assert.equal(r.body.account.lastLoginAt, null);
  const row = (await db.query('SELECT password_hash FROM users WHERE id=$1', [r.body.account.id]))
    .rows[0];
  assert.notEqual(row.password_hash, account.password);
  assert.equal(await bcrypt.compare(account.password, row.password_hash), true);
  const login = await server.request('POST', '/api/auth/login', {
    body: { email: account.email, password: account.password },
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'admin');
  const saved = (await http('GET', 'accounts')).body.accounts.find(
    (a) => a.id === r.body.account.id,
  );
  assert.equal(saved.lastLoginAt, '2026-10-23T14:00:00+07:00');
  assert.equal(
    (await server.request('GET', '/api/admin/settings', { token: login.body.token })).status,
    403,
  );
});

test('F11 rejects invalid and unknown account fields including prototype names and duplicate email races', async () => {
  for (const body of [
    { name: '', email: 'bad', password: '123' },
    { ...account, role: 'superadmin' },
    JSON.parse('{"__proto__":true}'),
    { ...account, email: 'linh@gradstudio.test' },
    { ...account, name: 'x'.repeat(101) },
    { ...account, password: 'x'.repeat(101) },
  ])
    assert.equal((await http('POST', 'accounts', body)).status, 400);
  const results = await Promise.all([
    http('POST', 'accounts', account),
    http('POST', 'accounts', { ...account, email: account.email.toUpperCase() }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);
  assert.equal(
    results.find((r) => r.status === 400).body.error.details.fields.email,
    'E-mail này đã được dùng.',
  );
  assert.equal(
    (await db.query('SELECT count(*)::int n FROM users WHERE email=$1', [account.email])).rows[0].n,
    1,
  );
});

test('F11 settings retain legacy and seven-day shapes, replace weekly overrides and preserve omitted windows', async () => {
  assert.deepEqual((await http('GET', 'settings')).body.settings, legacy);
  const value = {
    openingHours: weekly(),
    reminderLeadHours: 2,
    reminderSendWindow: { start: '08:00', end: '20:00' },
  };
  assert.deepEqual((await http('PUT', 'settings', value)).body.settings, value);
  const replaced = { ...legacy, reminderLeadHours: 12 };
  assert.deepEqual((await http('PUT', 'settings', replaced)).body.settings, {
    ...replaced,
    reminderSendWindow: value.reminderSendWindow,
  });
  assert.equal(
    (await db.query('SELECT updated_by FROM settings WHERE id=1')).rows[0].updated_by,
    'u-superadmin',
  );
});

test('F11 rejects malformed, partial, mixed, nested unknown and invalid settings without partial writes', async () => {
  const baseline = (await http('GET', 'settings')).body;
  const values = [
    {},
    null,
    [],
    { ...legacy, reminderLeadHours: 0 },
    { ...legacy, reminderLeadHours: '24' },
    { ...legacy, reminderLeadHours: 169 },
    { ...legacy, openingHours: { weekday: { open: '20:00', close: '08:00' } } },
    { ...legacy, openingHours: { ...weekly(), weekday: legacy.openingHours.weekday } },
    {
      ...legacy,
      openingHours: { ...weekly(), monday: { open: '08:00', close: '20:00', closed: 'no' } },
    },
    { ...legacy, reminderSendWindow: { start: '21:00', end: '07:00' } },
    { ...legacy, reminderSendWindow: { start: '07:00', end: '21:00', channels: ['email'] } },
    { ...legacy, openingHours: JSON.parse('{"__proto__":{}}') },
  ];
  for (const body of values) {
    assert.equal((await http('PUT', 'settings', body)).status, 400);
    assert.deepEqual((await http('GET', 'settings')).body, baseline);
  }
  assert.equal((await http('GET', 'settings?role=superadmin')).status, 400);
  const payload = JSON.stringify({ extra: 1 });
  const getStatus = await new Promise((resolve, reject) => {
    const request = httpRequest(
      server.url + '/api/admin/accounts',
      {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + tokenFor('superadmin'),
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (response) => {
        response.resume();
        response.on('end', () => resolve(response.statusCode));
      },
    );
    request.on('error', reject);
    request.end(payload);
  });
  assert.equal(getStatus, 400);
  const broken = await server.request('PUT', '/api/admin/settings', {
    token: tokenFor('superadmin'),
    rawBody: '{',
    headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(broken.status, 400);
});

test('F11 saves affect future reminder scheduling through the existing R9 fields without rewriting history', async () => {
  const before = (await db.query('SELECT * FROM reminders ORDER BY id')).rows;
  assert.equal(
    (
      await http('PUT', 'settings', {
        ...legacy,
        reminderLeadHours: 2,
        reminderSendWindow: { start: '08:00', end: '20:00' },
      })
    ).status,
    200,
  );
  assert.deepEqual((await db.query('SELECT * FROM reminders ORDER BY id')).rows, before);
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  const reminder = await scheduleReminders({ db, now }, { code: 'GS-1024' });
  assert.equal(reminder.sendAt, '2026-10-24T11:00:00+07:00');
  assert.deepEqual(reminder.channels, ['email', 'account']);
});

test('F11 saved accounts and settings survive closing and rebuilding the HTTP application', async () => {
  assert.equal((await http('POST', 'accounts', account)).status, 201);
  const value = { ...legacy, reminderLeadHours: 48 };
  assert.equal((await http('PUT', 'settings', value)).status, 200);
  await server.close();
  server = await startTestServer({ db, now });
  assert.deepEqual((await http('GET', 'settings')).body.settings, value);
  assert.ok((await http('GET', 'accounts')).body.accounts.some((a) => a.email === account.email));
});
