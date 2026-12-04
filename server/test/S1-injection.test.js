import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer } from './helpers/index.js';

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
});
