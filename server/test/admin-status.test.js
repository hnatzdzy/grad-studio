import { before, beforeEach, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';
import { seed } from '../db/seed/index.js';
let db, server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db });
});
beforeEach(() => seed(db));
after(async () => {
  await server.close();
  await db.end();
});
const change = (body, user = 'superadmin') =>
  server.request('PATCH', '/api/admin/accounts/status', {
    body,
    token: user ? tokenFor(user) : undefined,
  });
const statuses = async () =>
  (await db.query("SELECT id,status FROM users WHERE id IN ('u-thao','u-khoi') ORDER BY id")).rows;
test('F11 S4 bulk status requires Superadmin and refuses non-Admin or unknown targets atomically', async () => {
  assert.equal((await change({ ids: ['u-thao'], status: 'locked' }, null)).status, 401);
  for (const user of ['thao', 'linh', 'mai'])
    assert.equal((await change({ ids: ['u-thao'], status: 'locked' }, user)).status, 403);
  const before = await statuses();
  for (const id of ['u-superadmin', 'u-linh', 'u-mai', 'u-nobody']) {
    assert.equal((await change({ ids: ['u-thao', id], status: 'locked' })).status, 404);
    assert.deepEqual(await statuses(), before);
  }
});
test('F11 bulk lock and unlock persist actual Admin status and immediately affect existing tokens and sign-in', async () => {
  const r = await change({ ids: ['u-thao', 'u-khoi'], status: 'locked' });
  assert.equal(r.status, 200);
  assert.equal(r.body.accounts.length, 2);
  assert.ok(r.body.accounts.every((a) => a.status === 'locked' && !('password_hash' in a)));
  assert.equal(
    (await server.request('GET', '/api/availability/resources', { token: tokenFor('thao') }))
      .status,
    401,
  );
  assert.equal(
    (
      await server.request('POST', '/api/auth/login', {
        body: { email: 'thao@gradstudio.test', password: 'demo1234' },
      })
    ).status,
    401,
  );
  assert.equal((await change({ ids: ['u-thao', 'u-khoi'], status: 'active' })).status, 200);
  assert.equal(
    (await server.request('GET', '/api/availability/resources', { token: tokenFor('thao') }))
      .status,
    200,
  );
  assert.equal(
    (
      await server.request('POST', '/api/auth/login', {
        body: { email: 'thao@gradstudio.test', password: 'demo1234' },
      })
    ).status,
    200,
  );
  assert.equal((await change({ ids: ['u-thao'], status: 'active' })).status, 200);
  await server.close();
  server = await startTestServer({ db });
  assert.ok((await statuses()).every((a) => a.status === 'active'));
});
test('F11 bulk status rejects invalid IDs, duplicates, excessive selection and unknown fields without writing', async () => {
  const before = await statuses();
  for (const body of [
    {},
    { ids: [], status: 'locked' },
    { ids: ['u-thao', 'u-thao'], status: 'locked' },
    { ids: ['bad id'], status: 'locked' },
    { ids: Array.from({ length: 101 }, (_, i) => 'u-' + i), status: 'locked' },
    { ids: ['u-thao'], status: 'admin' },
    { ids: ['u-thao'], status: 'locked', role: 'superadmin' },
  ]) {
    assert.equal((await change(body)).status, 400);
    assert.deepEqual(await statuses(), before);
  }
});
