import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = '/staff/jobs/job-GS-1020-edit';
const ids = ['ph-GS-1020-001', 'ph-GS-1020-003'];

async function start(t) {
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
      stdio: ['ignore', 'pipe', 'inherit'],
      windowsHide: true,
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
    child.once('exit', () => {
      clearTimeout(timer);
      reject(Error('Mock stopped'));
    });
  });
  async function call(method, path, body, user = 'tuan') {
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
  async function detail(path = root) {
    const r = await call('GET', path);
    assert.equal(r.status, 200);
    return r.body.job;
  }
  async function select(photoIds = ids) {
    const r = await call('PUT', '/bookings/GS-1020/selection', { photoIds }, 'linh');
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  async function pay() {
    const p = await call(
      'POST',
      '/payments',
      { bookingCode: 'GS-1020', type: 'remaining' },
      'linh',
    );
    assert.equal(p.status, 201, JSON.stringify(p.body));
    const r = await call(
      'POST',
      '/payments/' + p.body.payment.id + '/result',
      { outcome: 'success' },
      'linh',
    );
    assert.equal(r.status, 200);
  }
  return { call, detail, select, pay };
}

test('selection reconciliation and payment locks use shared customer records', async (t) => {
  const { call, detail, select, pay } = await start(t);
  const empty = await detail();
  assert.equal(empty.editing.counts.total, 0);
  assert.equal(empty.editing.canUpdate, false);
  await select([ids[0]]);
  let job = await detail();
  assert.deepEqual(
    job.editing.photos.map((p) => p.photoId),
    [ids[0]],
  );
  const version = job.editing.version;
  assert.equal(
    (
      await call('PATCH', root + '/editing', {
        version,
        changes: [{ photoId: ids[0], status: 'Đang chỉnh' }],
      })
    ).status,
    409,
  );
  await select([ids[1]]);
  job = await detail();
  assert.ok(job.editing.version > version);
  assert.deepEqual(job.editing.photos, [{ photoId: ids[1], status: 'Chưa chỉnh', note: '' }]);
  const beforePay = job.editing.version;
  await pay();
  job = await detail();
  assert.equal(
    job.editing.version,
    beforePay,
    'payment changes eligibility, not the saved selection',
  );
  assert.equal(job.editing.canUpdate, true);
  assert.equal(
    (await call('PUT', '/bookings/GS-1020/selection', { photoIds: ids }, 'linh')).status,
    409,
  );
  assert.deepEqual((await detail()).selection.photoIds, [ids[1]]);
});

test('batches validate all fields and IDs before writing; deadlines are optional and historical', async (t) => {
  const { call, detail, select, pay } = await start(t);
  await select();
  await pay();
  const before = await detail(),
    version = before.editing.version;
  for (const body of [
    {
      version,
      changes: [
        { photoId: ids[0], status: 'Đã xong' },
        { photoId: 'ph-GS-1022-001', status: 'Đã xong' },
      ],
    },
    { version, changes: [{ photoId: ids[0], note: 'x'.repeat(501) }] },
    { version, changes: [{ photoId: ids[0], status: 'wrong' }] },
    {
      version,
      changes: [
        { photoId: ids[0], status: 'Đã xong' },
        { photoId: ids[0], note: 'duplicate' },
      ],
    },
    { version, dueDate: '2026-02-30' },
    { version, dueDate: 'not-a-date' },
    { version, unknown: true },
    { version, changes: [] },
    { version: 0, dueDate: null },
    { version, changes: [{ photoId: ids[0], unknown: 'x' }] },
  ]) {
    assert.equal((await call('PATCH', root + '/editing', body)).status, 400, JSON.stringify(body));
    assert.deepEqual(
      (await detail()).editing,
      before.editing,
      'a rejected batch changes no photo or metadata',
    );
  }
  const updated = await call('PATCH', root + '/editing', {
    version,
    dueDate: '2020-01-01',
    changes: [{ photoId: ids[0], status: 'Đang chỉnh', note: 'x'.repeat(500) }],
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.job.editing.canUpdate, true);
  assert.equal(updated.body.job.editing.dueDate, '2020-01-01');
  assert.equal(updated.body.job.status, 'Đang làm');
  const cleared = await call('PATCH', root + '/editing', {
    version: updated.body.job.editing.version,
    dueDate: null,
  });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.job.editing.dueDate, null);
});

test('same-version concurrent changes admit one atomic writer and no lost update', async (t) => {
  const { call, detail, select, pay } = await start(t);
  await select();
  await pay();
  const version = (await detail()).editing.version;
  const results = await Promise.all(
    ['first', 'second'].map((note) =>
      call('PATCH', root + '/editing', {
        version,
        changes: ids.map((photoId) => ({ photoId, note })),
      }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const editing = (await detail()).editing;
  assert.equal(editing.version, version + 1);
  assert.equal(editing.photos[0].note, editing.photos[1].note);
  const r = await call('PATCH', root + '/editing', {
    version: editing.version,
    changes: [{ photoId: ids[0], note: editing.photos[0].note }],
  });
  assert.equal(r.body.job.editing.version, editing.version, 'no-op keeps version');
});

test('report is explicit, versioned, idempotent and visible once in the Admin bell', async (t) => {
  const { call, detail, select, pay } = await start(t);
  await select();
  await pay();
  let job = await detail();
  let r = await call('POST', root + '/editing/report', { version: job.editing.version });
  assert.equal(r.status, 409);
  assert.match(r.body.error.message, /chưa chỉnh xong/);
  r = await call('PATCH', root + '/editing', {
    version: job.editing.version,
    changes: ids.map((photoId) => ({ photoId, status: 'Đã xong' })),
  });
  job = r.body.job;
  assert.equal(job.status, 'Đang làm');
  assert.equal(job.editing.reportedAt, null);
  assert.equal(job.editing.canReport, true);
  assert.deepEqual(
    (await call('GET', '/admin/bookings/GS-1020', undefined, 'thao')).body.booking.progress.editing,
    { done: ids.length, total: ids.length },
  );
  assert.equal(
    (await call('GET', '/admin/notifications', undefined, 'thao')).body.notifications.filter(
      (n) => n.kind === 'editingCompleted',
    ).length,
    0,
  );
  const sentVersion = job.editing.version;
  r = await call('POST', root + '/editing/report', { version: sentVersion });
  assert.equal(r.status, 200);
  job = r.body.job;
  assert.equal(job.status, 'Hoàn thành');
  assert.equal(job.editing.reportedBy, 'u-tuan');
  assert.match(job.editing.reportedAt, /\+07:00$/);
  for (const version of [sentVersion, job.editing.version]) {
    const repeated = await call('POST', root + '/editing/report', { version });
    assert.equal(repeated.status, 200);
    assert.deepEqual(repeated.body.job.editing, job.editing);
  }
  let notices = (
    await call('GET', '/admin/notifications', undefined, 'thao')
  ).body.notifications.filter((n) => n.kind === 'editingCompleted');
  assert.equal(notices.length, 1);
  assert.equal(notices[0].bookingCode, 'GS-1020');
  assert.equal(notices[0].at, job.editing.reportedAt);
  r = await call('PATCH', root + '/editing', {
    version: job.editing.version,
    changes: [{ photoId: ids[0], status: 'Chưa chỉnh' }],
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.job.status, 'Đang làm');
  assert.equal(r.body.job.editing.reportedAt, null);
  assert.deepEqual(
    (await call('GET', '/admin/bookings/GS-1020', undefined, 'thao')).body.booking.progress.editing,
    { done: ids.length - 1, total: ids.length },
  );
  notices = (
    await call('GET', '/admin/notifications', undefined, 'thao')
  ).body.notifications.filter((n) => n.kind === 'editingCompleted');
  assert.equal(notices.length, 0);
  assert.equal(
    (await call('POST', root + '/editing/report', { version: sentVersion })).status,
    409,
  );
});

test('PO26 whole-job jumps synchronize photos, reopen reports, and final links lock every mutation', async (t) => {
  const { call, detail, select, pay } = await start(t);
  await select();
  await pay();
  let r = await call('PATCH', root, { status: 'Hoàn thành' });
  assert.equal(r.status, 200);
  assert.equal(r.body.job.editing.counts.done, ids.length);
  assert.ok(r.body.job.editing.reportedAt);
  let repeated = await call('PATCH', root, { status: 'Hoàn thành' });
  assert.deepEqual(repeated.body.job.editing, r.body.job.editing);
  r = await call('PATCH', root, { status: 'Chưa bắt đầu' });
  assert.equal(r.status, 200);
  assert.equal(r.body.job.editing.counts.pending, ids.length);
  assert.equal(r.body.job.editing.reportedAt, null);
  await call('PATCH', root, { status: 'Hoàn thành' });
  r = await call('PATCH', root, { status: 'Đang làm' });
  assert.equal(r.body.job.editing.counts.done, ids.length);
  assert.equal(r.body.job.editing.reportedAt, null);
  await call('PATCH', root, { status: 'Hoàn thành' });
  const linked = await call(
    'PUT',
    '/admin/bookings/GS-1020/final-link',
    { finalFileUrl: 'https://files.example.org/GS-1020' },
    'thao',
  );
  assert.equal(linked.status, 200);
  const job = await detail();
  assert.equal(job.editing.canUpdate, false);
  assert.equal(
    (await call('PATCH', root + '/editing', { version: job.editing.version, dueDate: null }))
      .status,
    409,
  );
  assert.equal(
    (await call('POST', root + '/editing/report', { version: job.editing.version })).status,
    409,
  );
  assert.equal((await call('PATCH', root, { status: 'Đang làm' })).status, 409);
  assert.equal((await detail()).selectedPhotos.length, ids.length);
});

test('cancellation preserves saved photos and blocks every editing mutation', async (t) => {
  const { call, detail, select, pay } = await start(t);
  await select();
  await pay();
  const before = await detail();
  assert.equal(
    (await call('POST', '/admin/bookings/GS-1020/cancel', undefined, 'thao')).status,
    200,
  );
  const cancelled = await detail();
  assert.equal(cancelled.editing.canUpdate, false);
  assert.equal(cancelled.editing.canReport, false);
  assert.deepEqual(cancelled.editing.photos, before.editing.photos);
  for (const [method, suffix, body] of [
    ['PATCH', '/editing', { version: before.editing.version, dueDate: '2026-10-30' }],
    ['POST', '/editing/report', { version: before.editing.version }],
    ['PATCH', '', { status: 'Hoàn thành' }],
  ]) {
    const response = await call(method, root + suffix, body);
    assert.equal(response.status, 409);
    assert.equal(response.body.error.message, 'Booking đã hủy, không cập nhật được việc này.');
  }
  assert.deepEqual((await detail()).editing, cancelled.editing);
  assert.deepEqual((await detail()).selectedPhotos, before.selectedPhotos);
});

test('authentication, ownership, job types, error/empty modes and legacy seed timestamps', async (t) => {
  const { call, detail } = await start(t);
  for (const [user, status] of [
    [null, 401],
    ['linh', 403],
    ['thao', 403],
    ['superadmin', 403],
    ['mai', 403],
  ])
    assert.equal(
      (await call('PATCH', root + '/editing', { version: 1, dueDate: null }, user)).status,
      status,
    );
  assert.equal(
    (await call('POST', '/staff/jobs/job-GS-9999-edit/editing/report', { version: 1 })).status,
    404,
  );
  assert.equal(
    (await call('PATCH', '/staff/jobs/job-GS-1020-shoot/editing', { version: 1, dueDate: null }))
      .status,
    409,
  );
  const seed = await detail('/staff/jobs/job-GS-1022-edit');
  assert.equal(seed.editing.counts.done, seed.selectedPhotos.length);
  assert.equal(seed.editing.reportedAt, null);
  assert.equal(
    (await call('GET', '/admin/notifications', undefined, 'thao')).body.notifications.filter(
      (n) => n.kind === 'editingCompleted',
    ).length,
    0,
  );
  assert.equal((await call('GET', root + '?mode=error')).status, 500);
  const empty = await detail('/staff/jobs/job-GS-1022-edit?mode=empty');
  assert.deepEqual(empty.editing.photos, []);
  assert.deepEqual(empty.selectedPhotos, []);
  assert.equal(
    (await call('PATCH', root + '/editing?unexpected=true', { version: 1, dueDate: null })).status,
    400,
  );
});
