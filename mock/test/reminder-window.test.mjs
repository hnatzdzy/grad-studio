import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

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
      const match = output.match(/http:\/\/localhost:\d+/);
      if (match) {
        clearTimeout(timer);
        resolve(match[0] + '/api');
      }
    });
    child.once('error', reject);
  });
  async function call(method, path, body, user = 'superadmin') {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(user ? { Authorization: 'Bearer token-u-' + user } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }
  return call;
}
const settings = (lead = 24, window = { start: '07:00', end: '21:00' }) => ({
  openingHours: {
    weekday: { open: '08:00', close: '20:00' },
    weekend: { open: '07:30', close: '20:00' },
  },
  reminderLeadHours: lead,
  reminderSendWindow: window,
});
async function confirm(call) {
  let result = await call(
    'POST',
    '/admin/bookings',
    {
      conversationId: 'conv-linh-1024',
      assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    },
    'thao',
  );
  assert.equal(result.status, 201, JSON.stringify(result.body));
  result = await call('POST', '/payments', { bookingCode: 'GS-1024', type: 'deposit' }, 'linh');
  assert.equal(result.status, 201, JSON.stringify(result.body));
  result = await call(
    'POST',
    '/payments/' + result.body.payment.id + '/result',
    { outcome: 'success' },
    'linh',
  );
  assert.equal(result.status, 200, JSON.stringify(result.body));
  return (await call('GET', '/reminders', undefined, 'linh')).body.reminders;
}
for (const [name, lead, expected] of [
  ['GS-1024 unchanged inside the window', 24, '2026-10-23T13:00:00+07:00'],
  ['before start uses preceding day end', 8, '2026-10-23T21:00:00+07:00'],
  ['after end uses same day end', 15, '2026-10-23T21:00:00+07:00'],
  ['start boundary stays valid', 6, '2026-10-24T07:00:00+07:00'],
  ['end boundary stays valid', 16, '2026-10-23T21:00:00+07:00'],
]) {
  test('Reminder sending window: ' + name, async (t) => {
    const call = await start(t);
    const saved = await call('PUT', '/admin/settings', settings(lead));
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    const reminders = await confirm(call);
    const reminder = reminders.find((r) => r.bookingCode === 'GS-1024');
    assert.equal(reminder.sendAt, expected);
    assert.deepEqual(reminder.channels, ['email', 'account']);
    assert.equal(
      reminders.find((r) => r.bookingCode === 'GS-1020').sendAt,
      '2026-10-16T08:30:00+07:00',
    );
  });
}
test('Sending window validation is field-specific and atomic', async (t) => {
  const call = await start(t);
  const initial = (await call('GET', '/admin/settings')).body;
  for (const [window, field] of [
    [null, 'reminderSendWindow'],
    [{ start: '25:00', end: '21:00' }, 'reminderSendWindow.start'],
    [{ start: '07:00' }, 'reminderSendWindow.end'],
    [{ start: '21:00', end: '07:00' }, 'reminderSendWindow.end'],
    [{ start: '07:00', end: '07:00' }, 'reminderSendWindow.end'],
    [{ start: '07:00', end: '21:00', channel: 'email' }, 'reminderSendWindow.channel'],
  ]) {
    const response = await call('PUT', '/admin/settings', settings(24, window));
    assert.equal(response.status, 400);
    assert.equal(typeof response.body.error.details.fields[field], 'string');
    assert.deepEqual((await call('GET', '/admin/settings')).body, initial);
  }
});
test('Legacy settings preserve a saved window and only Superadmin can change it', async (t) => {
  const call = await start(t);
  const body = settings(24, { start: '09:00', end: '18:00' });
  assert.equal((await call('PUT', '/admin/settings', body, 'thao')).status, 403);
  assert.equal((await call('PUT', '/admin/settings', body, null)).status, 401);
  assert.equal((await call('PUT', '/admin/settings', body)).status, 200);
  delete body.reminderSendWindow;
  body.reminderLeadHours = 12;
  assert.equal((await call('PUT', '/admin/settings', body)).status, 200);
  const stored = (await call('GET', '/admin/settings')).body.settings;
  assert.deepEqual(stored.reminderSendWindow, { start: '09:00', end: '18:00' });
  assert.equal(stored.reminderLeadHours, 12);
});
test('Saving a new window does not rewrite existing reminders; rescheduling applies it', async (t) => {
  const call = await start(t);
  const original = await confirm(call);
  assert.equal(
    (await call('PUT', '/admin/settings', settings(24, { start: '14:00', end: '16:00' }))).status,
    200,
  );
  assert.deepEqual((await call('GET', '/reminders', undefined, 'linh')).body.reminders, original);
  const booking = (await call('GET', '/admin/bookings/GS-1024', undefined, 'thao')).body.booking;
  const items = booking.items.map(({ resources, start, end }) => ({
    resources,
    start: start.replace('2026-10-24', '2026-10-25'),
    end: end.replace('2026-10-24', '2026-10-25'),
  }));
  const response = await call('PATCH', '/admin/bookings/GS-1024/schedule', { items }, 'thao');
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const reminder = (await call('GET', '/reminders', undefined, 'linh')).body.reminders.find(
    (r) => r.bookingCode === 'GS-1024',
  );
  assert.equal(reminder.sendAt, '2026-10-23T16:00:00+07:00');
  assert.deepEqual(reminder.channels, ['email', 'account']);
});
