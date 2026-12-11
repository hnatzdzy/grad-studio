import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { makePng, readPreview, upload } from './fixtures/staff-gallery.js';

// Coverage additions for the rubric's exact actors and GS-1024. Existing cases remain intact.
let db, server, directory;
const now = () => new Date('2026-10-23T14:00:00+07:00');
before(async () => {
  db = await seededTestDb();
  directory = await mkdtemp(join(tmpdir(), 'gradstudio-s4-audit-'));
  server = await startTestServer({ db, now, env: { UPLOAD_DIR: directory } });
});
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await db?.end();
  if (directory) {
    assert.equal(dirname(directory), resolve(tmpdir()));
    assert.ok(basename(directory).startsWith('gradstudio-s4-audit-'));
    await rm(directory, { recursive: true });
  }
});
const send = (user, method, path, body) =>
  server.request(method, path, { token: user ? tokenFor(user) : undefined, body });
async function snapshot() {
  const result = await db.query(`
    SELECT jsonb_build_object(
      'bookings', (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.code) FROM bookings b),
      'jobs', (SELECT jsonb_agg(to_jsonb(j) ORDER BY j.id) FROM jobs j),
      'previews', (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) FROM previews p),
      'selection', (SELECT jsonb_agg(to_jsonb(s) ORDER BY s.booking_code) FROM photo_selections s),
      'choices', (SELECT jsonb_agg(to_jsonb(s) ORDER BY s.booking_code, s.position) FROM selection_photos s),
      'payments', (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) FROM payments p),
      'reminders', (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id) FROM reminders r),
      'editing', (SELECT jsonb_agg(to_jsonb(e) ORDER BY e.booking_code) FROM editing_records e)
    ) AS state
  `);
  return { data: result.rows[0].state, files: (await readdir(directory)).sort() };
}
const parts = () => [{ name: 'photo', filename: 'proof.png', type: 'image/png', data: makePng() }];

test('S4 staff3 cannot update GS-1024 while its actual assignee succeeds', async () => {
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  const path = '/api/staff/jobs/job-GS-1024-shoot';
  const state = await snapshot();
  const denied = await send('staff3', 'PATCH', path, { status: 'Đang làm' });
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, 'FORBIDDEN');
  assert.deepEqual(await snapshot(), state);
  const owner = await send('tuan', 'PATCH', path, { status: 'Đang làm' });
  assert.equal(owner.status, 200, owner.text);
  assert.equal(owner.body.job.status, 'Đang làm');
});

test('S4 staff3 cannot upload to GS-1024 or create a file while the assignee can', async () => {
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  const state = await snapshot();
  const denied = await upload(server.url, 'job-GS-1024-shoot', {
    token: tokenFor('staff3'),
    parts: parts(),
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, 'FORBIDDEN');
  assert.deepEqual(await snapshot(), state);
  const owner = await upload(server.url, 'job-GS-1024-shoot', {
    token: tokenFor('tuan'),
    parts: parts(),
  });
  assert.equal(owner.status, 201, owner.text);
  assert.equal(owner.body.photo.photoId, 'ph-GS-1024-001');
});

test('S4 an existing GS-1024 preview is private to its customer and assignees', async () => {
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  const uploaded = await upload(server.url, 'job-GS-1024-shoot', {
    token: tokenFor('tuan'),
    parts: parts(),
  });
  assert.equal(uploaded.status, 201, uploaded.text);
  const id = uploaded.body.photo.photoId;
  const state = await snapshot();
  const anonymous = await readPreview(server.url, id);
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.body.error.code, 'UNAUTHENTICATED');
  for (const user of ['customer2', 'staff3']) {
    const denied = await readPreview(server.url, id, { token: tokenFor(user) });
    assert.equal(denied.status, 404);
    assert.equal(denied.body.error.code, 'NOT_FOUND');
  }
  assert.deepEqual(await snapshot(), state);
  const owner = await readPreview(server.url, id, { token: tokenFor('linh') });
  assert.equal(owner.status, 200);
  assert.equal(owner.headers.get('content-type'), 'image/png');
  assert.deepEqual(owner.bytes, makePng());
  const assignee = await readPreview(server.url, id, { token: tokenFor('tuan') });
  assert.equal(assignee.status, 200);
  assert.equal(assignee.headers.get('content-type'), 'image/png');
  assert.deepEqual(assignee.bytes, makePng());
  const admin = await readPreview(server.url, id, { token: tokenFor('thao') });
  assert.equal(admin.status, 403);
  assert.equal(admin.body.error.code, 'FORBIDDEN');
  assert.deepEqual(await snapshot(), state);
});

test('S4 payment provider discovery requires a customer session and has a successful control', async () => {
  const path = '/api/payments/providers';
  const state = await snapshot();
  const anonymous = await send(null, 'GET', path);
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.body.error.code, 'UNAUTHENTICATED');
  for (const user of ['thao', 'tuan', 'superadmin']) {
    const denied = await send(user, 'GET', path);
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.code, 'FORBIDDEN', user);
  }
  assert.deepEqual(await snapshot(), state);
  const owner = await send('linh', 'GET', path);
  assert.equal(owner.status, 200);
  assert.ok(Array.isArray(owner.body.providers));
  assert.deepEqual(
    owner.body.providers.map((provider) => provider.id),
    ['vnpay', 'zalopay'],
  );
  assert.deepEqual(await snapshot(), state);
});

test('S4 customer2 cannot choose GS-1024 photos while Linh saves the same valid choice', async () => {
  await setBookingState(db, 'GS-1024', { status: 'Đã đặt lịch', shootDone: true });
  const uploaded = await upload(server.url, 'job-GS-1024-shoot', {
    token: tokenFor('tuan'),
    parts: parts(),
  });
  assert.equal(uploaded.status, 201, uploaded.text);
  const path = '/api/bookings/GS-1024/selection';
  const body = { photoIds: [uploaded.body.photo.photoId] };
  const state = await snapshot();
  const denied = await send('customer2', 'PUT', path, body);
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, 'FORBIDDEN');
  assert.deepEqual(await snapshot(), state);
  const owner = await send('linh', 'PUT', path, body);
  assert.equal(owner.status, 200, owner.text);
  assert.deepEqual(owner.body.gallery.selection.photoIds, body.photoIds);
});

test('S4 ZaloPay confirmation rejects unauthenticated and wrong-role callers before validation', async () => {
  // Valid confirmation and cross-customer controls use a real mocked gateway in R8-zalopay.test.js.
  const path = '/api/payments/zalopay/confirm';
  const state = await snapshot();
  const anonymous = await send(null, 'POST', path, {});
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.body.error.code, 'UNAUTHENTICATED');
  for (const user of ['thao', 'tuan', 'superadmin']) {
    const denied = await send(user, 'POST', path, {});
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.code, 'FORBIDDEN', user);
  }
  assert.deepEqual(await snapshot(), state);
  const customer = await send('linh', 'POST', path, {});
  assert.equal(customer.status, 400);
  assert.equal(customer.body.error.code, 'VALIDATION_FAILED');
});

test('S4 editing reports require the assigned staff and have a successful report control', async () => {
  const path = '/api/staff/jobs/job-GS-1022-edit/editing/report';
  const body = { version: 1 };
  const state = await snapshot();
  const anonymous = await send(null, 'POST', path, body);
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.body.error.code, 'UNAUTHENTICATED');
  for (const user of ['linh', 'thao', 'superadmin', 'staff3']) {
    const denied = await send(user, 'POST', path, body);
    assert.equal(denied.status, 403, user);
    assert.equal(denied.body.error.code, 'FORBIDDEN', user);
  }
  assert.deepEqual(await snapshot(), state);
  const owner = await send('tuan', 'POST', path, body);
  assert.equal(owner.status, 200, owner.text);
  assert.equal(owner.body.job.editing.reportedBy, 'u-tuan');
});
