import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const base = '/api/customer/notifications';
let db;
let server;
let anToken;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date('2026-10-23T14:00:00+07:00') });
  const login = await server.request('POST', '/api/auth/login', {
    body: { email: 'an@gradstudio.test', password: 'demo1234' },
  });
  assert.equal(login.status, 200, login.text);
  anToken = login.body.token;
});
after(async () => {
  await server?.close();
  await db?.end();
});
beforeEach(async () => {
  await seed(db);
});
const call = (method, path = '', name = 'linh', body) =>
  server.request(method, base + path, {
    token: name === 'an' ? anToken : name ? tokenFor(name) : undefined,
    body,
  });

test('Customer bell lists real owned reminders without marking them read', async () => {
  for (const [name, id] of [
    ['linh', 'rem-2'],
    ['an', 'rem-1'],
  ]) {
    const response = await call('GET', '', name);
    assert.equal(response.status, 200, response.text);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.body.notifications.length, 1);
    assert.equal(response.body.notifications[0].id, id);
    assert.equal(response.body.notifications[0].readAt, null);
  }
  assert.equal((await db.query('SELECT * FROM customer_notification_reads')).rowCount, 0);
});
test('Customer bell requires customer role on every read and write', async () => {
  for (const [method, path, body] of [
    ['GET', '', undefined],
    ['PUT', '/rem-2/read', undefined],
    ['PUT', '/read', { ids: ['rem-2'] }],
  ]) {
    for (const name of [null, 'thao', 'mai', 'superadmin']) {
      const response = await call(method, path, name, body);
      assert.equal(response.status, name ? 403 : 401, response.text);
      assert.equal(response.body.error.code, name ? 'FORBIDDEN' : 'UNAUTHENTICATED');
    }
    assert.equal((await call(method, path, 'linh', body)).status, 200);
  }
});
test('Customer bell single read is concurrent-safe, durable and private', async () => {
  const results = await Promise.all([call('PUT', '/rem-2/read'), call('PUT', '/rem-2/read')]);
  results.forEach((r) => assert.equal(r.status, 200, r.text));
  const at = results[0].body.notification.readAt;
  assert.ok(at);
  assert.equal(results[1].body.notification.readAt, at);
  assert.equal((await call('GET')).body.notifications[0].readAt, at);
  assert.equal((await call('GET', '', 'an')).body.notifications[0].readAt, null);
  assert.equal((await db.query('SELECT * FROM customer_notification_reads')).rowCount, 1);
  await server.close();
  server = await startTestServer({ db });
  assert.equal((await call('GET')).body.notifications[0].readAt, at);
});
test('Customer bell rejects foreign and hidden IDs atomically without changing email delivery', async () => {
  const original = (await db.query('SELECT * FROM reminders ORDER BY id')).rows;
  const foreign = await call('PUT', '/rem-1/read');
  assert.equal(foreign.status, 404, foreign.text);
  assert.equal(foreign.body.error.code, 'NOT_FOUND');
  const batch = await call('PUT', '/read', 'linh', { ids: ['rem-2', 'rem-1'] });
  assert.equal(batch.status, 404, batch.text);
  assert.equal((await db.query('SELECT * FROM customer_notification_reads')).rowCount, 0);
  await db.query("UPDATE reminders SET replaced_at = now() WHERE id = 'rem-2'");
  assert.equal((await call('PUT', '/rem-2/read')).status, 404);
  assert.deepEqual((await call('GET')).body.notifications, []);
  await db.query("UPDATE reminders SET replaced_at = NULL WHERE id = 'rem-2'");
  assert.equal((await call('PUT', '/read', 'linh', { ids: ['rem-2'] })).status, 200);
  assert.deepEqual((await db.query('SELECT * FROM reminders ORDER BY id')).rows, original);
});
test('Customer bell validates bodies, IDs and queries and supports empty lists', async () => {
  for (const body of [
    {},
    { ids: 'rem-2' },
    { ids: ['rem-2', 'rem-2'] },
    { ids: ['bad'] },
    { ids: [], customerId: 'u-an' },
  ]) {
    const r = await call('PUT', '/read', 'linh', body);
    assert.equal(r.status, 400, r.text);
    assert.equal(r.body.error.code, 'VALIDATION_FAILED');
  }
  for (const [method, path] of [
    ['GET', '?userId=u-an'],
    ['PUT', '/bad/read'],
    ['PUT', '/rem-2/read?x=1'],
  ]) {
    assert.equal((await call(method, path)).status, 400);
  }
  assert.equal((await call('PUT', '/rem-2/read', 'linh', {})).status, 400);
  assert.equal((await call('PUT', '/read', 'linh', { ids: [] })).status, 200);
  assert.deepEqual((await call('GET', '', 'customer2')).body.notifications, []);
});
