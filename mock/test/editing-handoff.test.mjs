import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const jobPath = '/staff/jobs/job-GS-1020-edit';
const photoIds = ['ph-GS-1020-001', 'ph-GS-1020-003'];
const url = 'https://files.example.org/private-GS-1020-edited';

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
      const match = output.match(/http:\/\/localhost:\d+/);
      if (match) {
        clearTimeout(timer);
        resolve(match[0] + '/api');
      }
    });
    child.once('error', reject);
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
  const detail = async () => (await call('GET', jobPath)).body.job;
  async function prepare({ pay = true, complete = true } = {}) {
    assert.equal(
      (await call('PUT', '/bookings/GS-1020/selection', { photoIds }, 'linh')).status,
      200,
    );
    if (pay) {
      const created = await call(
        'POST',
        '/payments',
        { bookingCode: 'GS-1020', type: 'remaining' },
        'linh',
      );
      assert.equal(created.status, 201);
      assert.equal(
        (
          await call(
            'POST',
            '/payments/' + created.body.payment.id + '/result',
            { outcome: 'success' },
            'linh',
          )
        ).status,
        200,
      );
    }
    let job = await detail();
    if (complete) {
      const changed = await call('PATCH', jobPath + '/editing', {
        version: job.editing.version,
        changes: photoIds.map((photoId) => ({ photoId, status: 'Đã xong' })),
      });
      assert.equal(changed.status, 200);
      job = changed.body.job;
    }
    return job;
  }
  const report = (version, handoffUrl = url, user) =>
    call('POST', jobPath + '/editing/report', { version, handoffUrl }, user);
  const admin = async () =>
    (await call('GET', '/admin/bookings/GS-1020', undefined, 'thao')).body.booking;
  return { call, detail, prepare, report, admin };
}

test('handoff stays internal until Admin explicitly publishes the final link', async (t) => {
  const { call, prepare, report, admin } = await start(t);
  const ready = await prepare();
  assert.equal((await admin()).editingHandoff, undefined);
  const submitted = await report(ready.editing.version, '  ' + url + '  ');
  assert.equal(submitted.status, 200);
  const job = submitted.body.job;
  assert.equal(job.status, 'Hoàn thành');
  assert.deepEqual(job.editing.handoff, { url, at: job.editing.reportedAt, by: 'u-tuan' });
  assert.match(job.editing.handoff.at, /\+07:00$/);
  const internal = await admin();
  assert.deepEqual(internal.editingHandoff, job.editing.handoff);
  assert.equal(internal.finalFileUrl, null);
  assert.equal(internal.status, 'Đã đặt lịch');
  const list = await call('GET', '/admin/bookings', undefined, 'thao');
  assert.deepEqual(
    list.body.bookings.find((b) => b.code === 'GS-1020').editingHandoff,
    job.editing.handoff,
  );
  for (const path of ['/bookings', '/bookings/GS-1020', '/bookings/GS-1020/gallery']) {
    const customer = await call('GET', path, undefined, 'linh');
    assert.equal(customer.status, 200);
    assert.equal(JSON.stringify(customer.body).includes(url), false, path);
    assert.equal(JSON.stringify(customer.body).includes('editingHandoff'), false, path);
    assert.equal(JSON.stringify(customer.body).includes('handoff'), false, path);
  }
  for (const version of [ready.editing.version, job.editing.version]) {
    const retry = await report(version);
    assert.equal(retry.status, 200);
    assert.deepEqual(retry.body.job.editing, job.editing);
  }
  const notifications = await call('GET', '/admin/notifications', undefined, 'thao');
  const notices = notifications.body.notifications.filter(
    (n) => n.kind === 'editingCompleted' && n.bookingCode === 'GS-1020',
  );
  assert.equal(notices.length, 1);
  assert.equal(notices[0].at, job.editing.reportedAt);
  assert.equal(
    (await call('PUT', '/admin/bookings/GS-1020/final-link', { finalFileUrl: url }, 'thao')).status,
    200,
  );
  const gallery = await call('GET', '/bookings/GS-1020/gallery', undefined, 'linh');
  assert.equal(gallery.body.gallery.finalFileUrl, url);
  assert.equal(gallery.body.gallery.canReceive, true);
  assert.equal(gallery.body.gallery.editingHandoff, undefined);
  assert.equal((await report(job.editing.version, url + '-later')).status, 409);
  assert.equal((await call('POST', '/bookings/GS-1020/receive', {}, 'linh')).status, 200);
  assert.equal((await admin()).status, 'Hoàn thành');
});

test('a legacy completed job can add and replace a candidate with versioned retry safety', async (t) => {
  const { call, detail, prepare, report, admin } = await start(t);
  await prepare({ complete: false });
  const legacy = await call('PATCH', jobPath, { status: 'Hoàn thành' });
  assert.equal(legacy.status, 200);
  assert.ok(legacy.body.job.editing.reportedAt);
  assert.equal(legacy.body.job.editing.handoff, null);
  const first = await report(legacy.body.job.editing.version);
  assert.equal(first.status, 200);
  assert.equal(first.body.job.editing.handoff.url, url);
  const nextUrl = url + '-revised';
  const second = await report(first.body.job.editing.version, nextUrl);
  assert.equal(second.status, 200);
  assert.equal(second.body.job.editing.handoff.url, nextUrl);
  assert.equal(second.body.job.editing.version, first.body.job.editing.version + 1);
  assert.equal((await report(first.body.job.editing.version, url)).status, 409);
  assert.deepEqual((await detail()).editing, second.body.job.editing);
  const retry = await report(first.body.job.editing.version, nextUrl);
  assert.equal(retry.status, 200);
  assert.deepEqual(retry.body.job.editing, second.body.job.editing);
  assert.equal((await admin()).finalFileUrl, null);
});

test('invalid links and forbidden callers cannot write a handoff', async (t) => {
  const { call, detail, prepare, report, admin } = await start(t);
  const ready = await prepare();
  for (const value of [
    '',
    '   ',
    'http://example.test/a',
    'javascript:alert(1)',
    '/relative',
    null,
    8,
    'https://example.test/' + 'a'.repeat(2048),
  ]) {
    const failed = await report(ready.editing.version, value);
    assert.equal(failed.status, 400, JSON.stringify(value));
    assert.equal(failed.body.error.code, 'VALIDATION_FAILED');
    assert.ok(failed.body.error.details.fields.handoffUrl);
  }
  for (const [user, status] of [
    ['mai', 403],
    ['linh', 403],
    ['thao', 403],
    [null, 401],
  ])
    assert.equal((await report(ready.editing.version, url, user)).status, status);
  assert.equal(
    (
      await call('POST', jobPath + '/editing/report', {
        version: ready.editing.version,
        handoffUrl: url,
        extra: true,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call('POST', '/staff/jobs/job-GS-9999-edit/editing/report', {
        version: 1,
        handoffUrl: url,
      })
    ).status,
    404,
  );
  assert.equal((await detail()).editing.version, ready.editing.version);
  assert.equal((await admin()).editingHandoff, undefined);
});

test('payment and unfinished-photo rules still gate reporting', async (t) => {
  const { call, detail, prepare, report, admin } = await start(t);
  let job = await prepare({ pay: false, complete: false });
  assert.equal((await report(job.editing.version)).status, 409);
  const payment = await call(
    'POST',
    '/payments',
    { bookingCode: 'GS-1020', type: 'remaining' },
    'linh',
  );
  await call(
    'POST',
    '/payments/' + payment.body.payment.id + '/result',
    { outcome: 'success' },
    'linh',
  );
  job = await detail();
  const unfinished = await report(job.editing.version);
  assert.equal(unfinished.status, 409);
  assert.match(unfinished.body.error.message, /chưa chỉnh xong/);
  assert.equal((await admin()).editingHandoff, undefined);
});

test('due-date changes retain the candidate; reopening removes it and the completion notification', async (t) => {
  const { call, prepare, report, admin } = await start(t);
  const ready = await prepare();
  const sent = (await report(ready.editing.version)).body.job;
  let changed = await call('PATCH', jobPath + '/editing', {
    version: sent.editing.version,
    dueDate: '2026-12-05',
  });
  assert.equal(changed.status, 200);
  assert.deepEqual(changed.body.job.editing.handoff, sent.editing.handoff);
  changed = await call('PATCH', jobPath + '/editing', {
    version: changed.body.job.editing.version,
    changes: [{ photoId: photoIds[0], status: 'Đang chỉnh' }],
  });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.job.editing.handoff, null);
  assert.equal((await admin()).editingHandoff, undefined);
  assert.equal(
    (await call('GET', '/admin/notifications', undefined, 'thao')).body.notifications.some(
      (n) => n.kind === 'editingCompleted' && n.bookingCode === 'GS-1020',
    ),
    false,
  );
  await call('PATCH', jobPath, { status: 'Hoàn thành' });
  const current = (await call('GET', jobPath)).body.job;
  assert.equal((await report(current.editing.version)).status, 200);
  const reopened = await call('PATCH', jobPath, { status: 'Đang làm' });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.body.job.editing.handoff, null);
});

test('cancelled jobs reject later handoffs without changing the saved candidate', async (t) => {
  const { call, prepare, report, admin } = await start(t);
  const ready = await prepare();
  const sent = (await report(ready.editing.version)).body.job;
  assert.equal(
    (await call('POST', '/admin/bookings/GS-1020/cancel', undefined, 'thao')).status,
    200,
  );
  assert.equal((await report(sent.editing.version, url + '-changed')).status, 409);
  assert.deepEqual((await admin()).editingHandoff, sent.editing.handoff);
});

test('simultaneous different candidates commit only one version', async (t) => {
  const { prepare, report, admin } = await start(t);
  const ready = await prepare();
  const responses = await Promise.all([
    report(ready.editing.version, url),
    report(ready.editing.version, url + '-other'),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  assert.deepEqual(
    (await admin()).editingHandoff,
    responses.find((r) => r.status === 200).body.job.editing.handoff,
  );
});
