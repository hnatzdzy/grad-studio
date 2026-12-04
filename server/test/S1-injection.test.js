import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

// S1: request data reaches the database only as query parameters. The markers send these values in
// the sign-in fields and in every search, filter and sort parameter of the contract. Each endpoint
// that takes such a value adds its cases here.
const PAYLOADS = ["' OR '1'='1", "'; DROP TABLE users; --"];

describe('S1 query built from strings', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db });
  });
  after(async () => {
    await server.close();
    await db.end();
  });

  const login = (body) => server.request('POST', '/api/auth/login', { body });

  test('S1 sign-in: injection in the password fails like a wrong password, never 500', async () => {
    for (const password of PAYLOADS) {
      const res = await login({ email: 'linh@gradstudio.test', password });
      assert.equal(res.status, 401, password);
      assert.equal(res.body.error.code, 'UNAUTHENTICATED');
    }
  });

  test('S1 sign-in: injection in an e-mail of a valid form finds no account, never 500', async () => {
    for (const email of [
      "'OR'1'='1@gradstudio.test",
      "x'--@gradstudio.test",
      "a';DROP-TABLE-users;--@x.vn",
    ]) {
      const res = await login({ email, password: 'demo1234' });
      assert.equal(res.status, 401, email);
    }
    for (const email of PAYLOADS) {
      const res = await login({ email, password: 'demo1234' });
      assert.equal(res.status, 400, email);
    }
  });

  test('S1 sign-in: an object instead of a string ({"$ne": null}) is refused by validation', async () => {
    const res = await login({ email: 'linh@gradstudio.test', password: { $ne: null } });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.fields.password);
  });

  test('S1 sign-in: after all of these the users table is intact and linh still signs in', async () => {
    const { rows } = await db.query('SELECT count(*)::int AS n FROM users');
    assert.ok(rows[0].n >= 7);
    const res = await login({ email: 'linh@gradstudio.test', password: 'demo1234' });
    assert.equal(res.status, 200);
  });

  describe('the clash check', () => {
    const on24 = (time) => `2026-10-24T${time}:00+07:00`;
    const check = (items, path = '/api/availability/check') =>
      server.request('POST', path, { token: tokenFor('thao'), body: { items } });

    test('S1 availability: injection in resources, start and end is refused by validation, never 500', async () => {
      for (const value of [...PAYLOADS, { $ne: null }]) {
        const cases = [
          [{ resources: [value], start: on24('13:00'), end: on24('14:00') }],
          [{ resources: ['staff:mai'], start: value, end: on24('14:00') }],
          [{ resources: ['staff:mai'], start: on24('13:00'), end: value }],
          [{ resources: value, start: on24('13:00'), end: on24('14:00') }],
        ];
        for (const items of cases) {
          const res = await check(items);
          assert.equal(res.status, 400, JSON.stringify(items));
          assert.equal(res.body.error.code, 'VALIDATION_FAILED');
        }
      }
    });

    test('S1 availability: a key of the right form that does not exist is 404, and lists show nothing more', async () => {
      const res = await check([
        { resources: ['staff:x-or-1-1'], start: on24('13:00'), end: on24('14:00') },
      ]);
      assert.equal(res.status, 404);
      for (const query of [
        "?mode=' OR '1'='1",
        "?sort='; DROP TABLE users; --",
        '?filter[$ne]=null',
      ]) {
        const list = await server.request('GET', `/api/availability/resources${query}`, {
          token: tokenFor('thao'),
        });
        assert.ok([200, 400].includes(list.status), `${query}: ${list.status}`);
        if (list.status === 200) {
          assert.equal(list.body.staff.length, 2, query);
          assert.equal(list.body.rooms.length, 1, query);
        }
      }
      const run = await check(
        [{ resources: ['staff:mai'], start: on24('13:00'), end: on24('14:00') }],
        "/api/availability/check?mode=' OR '1'='1",
      );
      assert.equal(run.status, 200, 'mode is ignored, whatever its value');
      assert.equal(run.body.available, true);
    });
  });
});
