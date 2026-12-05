import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { seededTestDb, startTestServer, testJwtSecret, tokenFor } from './helpers/index.js';

// auth.md (## Changes 2026-12-02): the token of a locked account is not authenticated. requireAuth
// reads the account, so this holds on every protected route, not only on GET /api/auth/me.
function mountProbe(app) {
  const router = express.Router();
  router.get('/api/_probe/admin', requireAuth, requireRole('admin'), (req, res) =>
    res.json({ user: req.user }),
  );
  app.use(router);
}

const sign = (sub, role) => jwt.sign({ sub, role }, testJwtSecret, { expiresIn: '1h' });
const SIGN_IN_FIRST = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };

describe('requireAuth reads the account', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, mount: mountProbe });
  });
  after(async () => {
    await server.close();
    await db.end();
  });

  test('requireAuth: an active Admin gets through', async () => {
    const res = await server.request('GET', '/api/_probe/admin', { token: tokenFor('thao') });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { user: { id: 'u-thao', role: 'admin' } });
  });

  test('requireAuth: the valid token of a locked Admin gets 401 on any protected route', async () => {
    const res = await server.request('GET', '/api/_probe/admin', {
      token: sign('u-khoi', 'admin'),
    });
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, SIGN_IN_FIRST);
  });

  test('requireAuth: the valid token of an account that no longer exists gets 401', async () => {
    const res = await server.request('GET', '/api/_probe/admin', {
      token: sign('u-gone', 'admin'),
    });
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, SIGN_IN_FIRST);
  });

  test('requireAuth: an account locked after its token was made is refused from then on', async () => {
    const token = tokenFor('thao');
    assert.equal((await server.request('GET', '/api/_probe/admin', { token })).status, 200);
    await db.query("UPDATE users SET status = 'locked' WHERE id = 'u-thao'");
    try {
      assert.equal((await server.request('GET', '/api/_probe/admin', { token })).status, 401);
    } finally {
      await db.query("UPDATE users SET status = 'active' WHERE id = 'u-thao'");
    }
  });
});
