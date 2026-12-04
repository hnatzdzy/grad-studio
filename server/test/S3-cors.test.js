import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const ATTACKER = 'http://attacker.example';
const FRONT_END = 'http://localhost:5173';

function assertNoCors(res, label) {
  const allowed = res.headers.get('access-control-allow-origin');
  assert.notEqual(allowed, '*', label);
  assert.notEqual(allowed, ATTACKER, label);
  assert.equal(allowed, null, label);
}

describe('S3 cors open to every origin', () => {
  let db;
  before(async () => {
    db = await seededTestDb();
  });
  after(() => db.end());

  describe('without CORS_ORIGIN (the Vite proxy needs no CORS)', () => {
    let server;
    before(async () => {
      server = await startTestServer({ db, env: { CORS_ORIGIN: '' } });
    });
    after(() => server.close());

    test('S3 a request from another origin gets no Access-Control-Allow-Origin, and still works', async () => {
      const headers = { Origin: ATTACKER };
      const signIn = await server.request('POST', '/api/auth/login', {
        headers,
        body: { email: 'linh@gradstudio.test', password: 'demo1234' },
      });
      assert.equal(signIn.status, 200, 'the request itself is answered');
      assertNoCors(signIn, 'login');
      const me = await server.request('GET', '/api/auth/me', { headers, token: tokenFor('linh') });
      assert.equal(me.status, 200);
      assertNoCors(me, 'me');
      const missing = await server.request('GET', '/api/nothing-here', { headers });
      assertNoCors(missing, '404');
    });

    test('S3 a preflight from another origin is not allowed', async () => {
      const res = await server.request('OPTIONS', '/api/auth/login', {
        headers: { Origin: ATTACKER, 'Access-Control-Request-Method': 'POST' },
      });
      assertNoCors(res, 'preflight');
      assert.equal(res.headers.get('access-control-allow-methods'), null);
    });
  });

  describe('with CORS_ORIGIN set', () => {
    let server;
    before(async () => {
      server = await startTestServer({ db, env: { CORS_ORIGIN: FRONT_END } });
    });
    after(() => server.close());

    test('S3 only the origin in CORS_ORIGIN is allowed, by name, never *', async () => {
      const allowed = await server.request('GET', '/api/auth/me', {
        headers: { Origin: FRONT_END },
        token: tokenFor('linh'),
      });
      assert.equal(allowed.status, 200);
      assert.equal(allowed.headers.get('access-control-allow-origin'), FRONT_END);
      assert.match(allowed.headers.get('vary') ?? '', /Origin/);

      const preflight = await server.request('OPTIONS', '/api/auth/login', {
        headers: { Origin: FRONT_END, 'Access-Control-Request-Method': 'POST' },
      });
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get('access-control-allow-origin'), FRONT_END);

      const other = await server.request('GET', '/api/auth/me', {
        headers: { Origin: ATTACKER },
        token: tokenFor('linh'),
      });
      assertNoCors(other, 'attacker with CORS_ORIGIN set');
    });
  });
});
