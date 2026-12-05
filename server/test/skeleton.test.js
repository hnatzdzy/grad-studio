import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { validateBody } from '../src/middleware/validate.js';
import { seededTestDb, startTestServer, tokenFor, testJwtSecret } from './helpers/index.js';

// Routes that exist only in this file, so the middleware is called over real HTTP before any
// business route exists. They are mounted before the 404 handler by the `mount` option.
function mountProbes(app) {
  const router = express.Router();
  router.get('/api/_probe/me', requireAuth, (req, res) => res.json({ user: req.user }));
  router.get('/api/_probe/admin', requireAuth, requireRole('admin'), (req, res) =>
    res.json({ user: req.user }),
  );
  router.get('/api/_probe/staff-or-admin', requireAuth, requireRole('staff', 'admin'), (req, res) =>
    res.json({ user: req.user }),
  );
  router.post(
    '/api/_probe/echo',
    validateBody({
      title: { type: 'string', required: true, minLength: 1, maxLength: 20 },
      count: { type: 'integer', min: 1, max: 10 },
    }),
    (req, res) => res.status(201).json(req.body),
  );
  router.get('/api/_probe/boom', () => {
    throw new Error('internal detail that must not leave the server');
  });
  app.use(router);
}

describe('skeleton: one error shape', () => {
  let server;
  before(async () => {
    server = await startTestServer({ mount: mountProbes });
  });
  after(() => server.close());

  test('skeleton: a valid body passes validateBody and is answered', async () => {
    const res = await server.request('POST', '/api/_probe/echo', {
      body: { title: 'Graduation', count: 3 },
    });
    assert.equal(res.status, 201);
    assert.deepEqual(res.body, { title: 'Graduation', count: 3 });
  });

  test('skeleton: a body that is not valid JSON gets 400 VALIDATION_FAILED in the error shape', async () => {
    const res = await server.request('POST', '/api/_probe/echo', {
      rawBody: '{"title": "Graduation",',
      headers: { 'Content-Type': 'application/json' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_FAILED');
    assert.equal(res.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
    assert.deepEqual(Object.keys(res.body), ['error']);
  });

  test('skeleton: every error has the same keys: code in UPPER_SNAKE_CASE, a Vietnamese message, optional details', async () => {
    const answers = await Promise.all([
      server.request('GET', '/api/no-such-path'),
      server.request('GET', '/api/_probe/me'),
      server.request('GET', '/api/_probe/boom'),
      server.request('POST', '/api/_probe/echo', { body: {} }),
    ]);
    assert.deepEqual(
      answers.map((a) => a.status),
      [404, 401, 500, 400],
    );
    for (const { body } of answers) {
      assert.deepEqual(Object.keys(body), ['error']);
      const keys = Object.keys(body.error);
      assert.ok(keys.includes('code') && keys.includes('message'));
      assert.ok(
        keys.every((k) => ['code', 'message', 'details'].includes(k)),
        keys.join(),
      );
      assert.match(body.error.code, /^[A-Z]+(_[A-Z]+)*$/);
      assert.equal(typeof body.error.message, 'string');
      assert.ok(body.error.message.length > 0);
    }
  });

  test('skeleton: a path that does not exist gets 404 NOT_FOUND for every method', async () => {
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = await server.request(method, '/api/does-not-exist', { body: {} });
      assert.equal(res.status, 404, method);
      assert.equal(res.body.error.code, 'NOT_FOUND', method);
    }
  });

  test('skeleton: an unexpected error gets 500 INTERNAL with no stack trace and no internal detail', async () => {
    const loggedBefore = server.errors.length;
    const res = await server.request('GET', '/api/_probe/boom');
    assert.equal(res.status, 500);
    assert.equal(res.body.error.code, 'INTERNAL');
    assert.equal(res.body.error.message, 'Có lỗi xảy ra, vui lòng thử lại.');
    assert.doesNotMatch(res.text, /internal detail/);
    assert.doesNotMatch(res.text, /\bat\s.+\(.*:\d+:\d+\)/);
    assert.doesNotMatch(res.text, /\.js:\d+/);
    assert.doesNotMatch(res.text, /stack/i);
    assert.equal(server.errors.length, loggedBefore + 1, 'the error is logged on the server');
    assert.match(server.errors.at(-1).message, /internal detail/);
  });

  test('skeleton: a field that is not in the schema is refused with the field named', async () => {
    const res = await server.request('POST', '/api/_probe/echo', {
      body: { title: 'Graduation', nickname: 'x' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_FAILED');
    assert.equal(res.body.error.message, 'Dữ liệu chưa hợp lệ.');
    assert.deepEqual(res.body.error.details.fields, { nickname: 'Trường này không được hỗ trợ.' });
  });

  test('skeleton: a missing or wrongly typed field gets one message per field', async () => {
    const res = await server.request('POST', '/api/_probe/echo', { body: { count: 'three' } });
    assert.equal(res.status, 400);
    const fields = res.body.error.details.fields;
    assert.deepEqual(Object.keys(fields).sort(), ['count', 'title']);
    assert.equal(fields.title, 'Trường này là bắt buộc.');
    assert.equal(typeof fields.count, 'string');
  });

  test('skeleton: a value outside its limits is refused', async () => {
    const tooLong = await server.request('POST', '/api/_probe/echo', {
      body: { title: 'x'.repeat(21) },
    });
    assert.equal(tooLong.status, 400);
    assert.ok(tooLong.body.error.details.fields.title);
    const tooMany = await server.request('POST', '/api/_probe/echo', {
      body: { title: 'ok', count: 11 },
    });
    assert.equal(tooMany.status, 400);
    assert.ok(tooMany.body.error.details.fields.count);
  });

  test('skeleton: a body that is not an object is refused', async () => {
    const res = await server.request('POST', '/api/_probe/echo', {
      rawBody: '[1,2]',
      headers: { 'Content-Type': 'application/json' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_FAILED');
  });
});

describe('skeleton: requireAuth and requireRole', () => {
  // requireAuth reads the account since F5, so the demo accounts must exist: the seed has them.
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, mount: mountProbes });
  });
  after(async () => {
    await server.close();
    await db.end();
  });

  test('skeleton: a valid token reaches a protected route and req.user comes from the token', async () => {
    const res = await server.request('GET', '/api/_probe/me', { token: tokenFor('linh') });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { user: { id: 'u-linh', role: 'customer' } });
  });

  test('skeleton: no token gets 401 UNAUTHENTICATED', async () => {
    const res = await server.request('GET', '/api/_probe/me');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHENTICATED');
    assert.equal(res.body.error.message, 'Bạn cần đăng nhập.');
  });

  test('skeleton: a header that is not Bearer <token>, or a token that is not a token, gets 401', async () => {
    const token = tokenFor('linh');
    for (const authorization of [
      `Basic ${token}`,
      token,
      'Bearer',
      'Bearer not.a.token',
      'Bearer ',
    ]) {
      const res = await server.request('GET', '/api/_probe/me', {
        headers: { Authorization: authorization },
      });
      assert.equal(res.status, 401, authorization);
      assert.equal(res.body.error.code, 'UNAUTHENTICATED', authorization);
    }
  });

  test('skeleton: a token signed with another key, an expired token and an unsigned token get 401', async () => {
    const payload = { sub: 'u-thao', role: 'admin' };
    const otherKey = randomBytes(32).toString('hex');
    const tokens = [
      jwt.sign(payload, otherKey, { expiresIn: '1h' }),
      jwt.sign(payload, testJwtSecret, { expiresIn: -10 }),
      jwt.sign(payload, '', { algorithm: 'none' }),
      jwt.sign(payload, testJwtSecret),
    ];
    for (const token of tokens) {
      const res = await server.request('GET', '/api/_probe/admin', { token });
      assert.equal(res.status, 401);
      assert.equal(res.body.error.code, 'UNAUTHENTICATED');
    }
  });

  test('skeleton: a signed token with a role the studio does not have gets 401', async () => {
    const token = jwt.sign({ sub: 'u-x', role: 'owner' }, testJwtSecret, { expiresIn: '1h' });
    const res = await server.request('GET', '/api/_probe/me', { token });
    assert.equal(res.status, 401);
  });

  test('skeleton: the wrong role gets 403 FORBIDDEN and the right role gets through', async () => {
    const wrong = await server.request('GET', '/api/_probe/admin', { token: tokenFor('linh') });
    assert.equal(wrong.status, 403);
    assert.equal(wrong.body.error.code, 'FORBIDDEN');
    assert.equal(wrong.body.error.message, 'Bạn không có quyền thực hiện thao tác này.');

    const right = await server.request('GET', '/api/_probe/admin', { token: tokenFor('thao') });
    assert.equal(right.status, 200);
    assert.deepEqual(right.body, { user: { id: 'u-thao', role: 'admin' } });
  });

  test('skeleton: requireRole takes several roles; superadmin is not an admin', async () => {
    for (const name of ['thao', 'mai']) {
      const res = await server.request('GET', '/api/_probe/staff-or-admin', {
        token: tokenFor(name),
      });
      assert.equal(res.status, 200, name);
    }
    for (const name of ['linh', 'superadmin']) {
      const res = await server.request('GET', '/api/_probe/staff-or-admin', {
        token: tokenFor(name),
      });
      assert.equal(res.status, 403, name);
    }
  });

  test('skeleton: the role comes from the token, never from the request', async () => {
    const res = await server.request('GET', '/api/_probe/admin?role=admin', {
      token: tokenFor('linh'),
      headers: { 'X-Role': 'admin' },
    });
    assert.equal(res.status, 403);
  });
});
