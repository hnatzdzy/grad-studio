import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ids = ['ph-GS-1020-001', 'ph-GS-1020-003'];
const selection = '/bookings/GS-1020/selection';
const edit = '/staff/jobs/job-GS-1020-edit';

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
    let log = '';
    const timer = setTimeout(() => reject(Error('Mock startup timeout')), 10000);
    child.stdout.on('data', (b) => {
      log += b;
      const match = log.match(/http:\/\/localhost:\d+/);
      if (match) {
        clearTimeout(timer);
        resolve(match[0] + '/api');
      }
    });
    child.once('error', reject);
    child.once('exit', () => {
      clearTimeout(timer);
      reject(Error('Mock stopped'));
    });
  });
  async function call(method, path, body, user = 'linh') {
    const r = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(user ? { Authorization: 'Bearer token-u-' + user } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, data: await r.json() };
  }
  return { call, read: async () => (await call('GET', '/bookings/GS-1020/gallery')).data.gallery };
}

test('only customer-saved notes appear on the assigned editing photos', async (t) => {
  const { call, read } = await start(t);
  const note = 'Làm mịn da nhẹ, giữ tông tự nhiên.';
  const saved = await call('PUT', selection, {
    photoIds: ids,
    notes: { [ids[0]]: '  ' + note + '  ' },
  });
  assert.equal(saved.status, 200);
  assert.deepEqual((await read()).selection.notes, { [ids[0]]: note });
  const job = (await call('GET', edit, undefined, 'tuan')).data.job;
  assert.deepEqual(
    job.editing.photos.map((p) => p.note),
    [note, ''],
  );
  assert.equal(job.editing.canUpdate, false, 'reading customer requests does not bypass payment');
  const denied = await call(
    'PATCH',
    edit + '/editing',
    {
      version: job.editing.version,
      changes: [{ photoId: ids[0], status: 'Đang chỉnh', note: 'staff overwrite' }],
    },
    'tuan',
  );
  assert.equal(denied.status, 400);
  assert.equal(
    denied.data.error.details.fields['changes[0].note'],
    'Trường này không được hỗ trợ.',
  );
  assert.deepEqual((await read()).selection.notes, { [ids[0]]: note });
  assert.equal((await call('GET', edit, undefined, 'mai')).status, 403);
});

test('invalid notes reject the entire selection and the exact 500-character limit is allowed', async (t) => {
  const { call, read } = await start(t);
  await call('PUT', selection, { photoIds: ids, notes: { [ids[0]]: 'Original' } });
  const before = (await read()).selection;
  for (const notes of [
    null,
    [],
    'bad',
    { [ids[0]]: 1 },
    { [ids[0]]: 'x'.repeat(501) },
    { 'ph-GS-1022-001': 'foreign' },
  ]) {
    const r = await call('PUT', selection, { photoIds: ids, notes });
    assert.equal(r.status, 400, JSON.stringify(notes));
    assert.deepEqual((await read()).selection, before);
  }
  assert.equal(
    (await call('PUT', selection, { photoIds: ids, notes: { [ids[0]]: 'x'.repeat(500) } })).status,
    200,
  );
  assert.equal((await read()).selection.notes[ids[0]].length, 500);
});

test('legacy saves retain kept notes, removed photos lose notes, and explicit empty notes clear them', async (t) => {
  const { call, read } = await start(t);
  await call('PUT', selection, { photoIds: ids, notes: { [ids[0]]: 'One', [ids[1]]: 'Two' } });
  const first = (await call('GET', edit, undefined, 'tuan')).data.job.editing;
  await call('PUT', selection, { photoIds: [ids[0]] });
  assert.deepEqual((await read()).selection.notes, { [ids[0]]: 'One' });
  await call('PUT', selection, { photoIds: [ids[0]], notes: { [ids[0]]: 'Changed' } });
  const changed = (await call('GET', edit, undefined, 'tuan')).data.job.editing;
  assert.ok(changed.version > first.version);
  assert.equal(changed.photos[0].note, 'Changed');
  await call('PUT', selection, { photoIds: [ids[0]], notes: {} });
  assert.equal((await read()).selection.notes, undefined);
  assert.equal((await call('GET', edit, undefined, 'tuan')).data.job.editing.photos[0].note, '');
});

test('the latest customer notes lock with the paid selection and obey authentication and ownership', async (t) => {
  const { call, read } = await start(t);
  for (const [user, status] of [
    [null, 401],
    ['tuan', 403],
    ['thao', 403],
  ])
    assert.equal((await call('PUT', selection, { photoIds: ids, notes: {} }, user)).status, status);
  assert.equal(
    (await call('PUT', '/bookings/GS-1022/selection', { photoIds: ['ph-GS-1022-001'], notes: {} }))
      .status,
    403,
  );
  await call('PUT', selection, { photoIds: ids, notes: { [ids[0]]: 'Before payment' } });
  const p = await call('POST', '/payments', { bookingCode: 'GS-1020', type: 'remaining' });
  assert.equal(p.status, 201);
  await call('PUT', selection, { photoIds: ids, notes: { [ids[0]]: 'Last saved request' } });
  assert.equal(
    (await call('POST', '/payments/' + p.data.payment.id + '/result', { outcome: 'success' }))
      .status,
    200,
  );
  const before = (await read()).selection;
  assert.equal(before.locked, true);
  assert.equal((await call('PUT', selection, { photoIds: ids, notes: {} })).status, 409);
  assert.deepEqual((await read()).selection, before);
  const job = (await call('GET', edit, undefined, 'tuan')).data.job;
  const r = await call(
    'PATCH',
    edit + '/editing',
    { version: job.editing.version, changes: [{ photoId: ids[0], status: 'Đang chỉnh' }] },
    'tuan',
  );
  assert.equal(r.status, 200);
  assert.equal(r.data.job.editing.photos[0].note, 'Last saved request');
});
