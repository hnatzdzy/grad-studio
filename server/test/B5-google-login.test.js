import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { seededTestDb, startTestServer } from './helpers/index.js';

const path = '/api/auth/google';
const clientId = 'demo-login.apps.googleusercontent.com';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
let db, server;
const keys = async () =>
  Response.json(
    { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256', use: 'sig' }] },
    { headers: { 'cache-control': 'public, max-age=300' } },
  );
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, env: { GOOGLE_LOGIN_CLIENT_ID: clientId } });
  server.app.locals.config.googleKeysFetch = keys;
});
after(async () => {
  await server.close();
  await db.end();
});

async function challenge() {
  const res = await server.request('GET', path);
  assert.equal(res.status, 200);
  assert.equal(res.body.clientId, clientId);
  assert.ok(res.body.nonce);
  const cookie = res.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  return { nonce: res.body.nonce, headers: { cookie: cookie.split(';')[0] } };
}
function credential(nonce, fields = {}, key = privateKey) {
  return jwt.sign(
    {
      iss: 'https://accounts.google.com',
      aud: clientId,
      sub: 'customer-1',
      email: 'new@gradstudio.test',
      email_verified: true,
      nonce,
      exp: Math.floor(Date.now() / 1000) + 300,
      ...fields,
    },
    key,
    { algorithm: 'RS256', keyid: 'test' },
  );
}
const send = (headers, token, body = {}) =>
  server.request('POST', path, { headers, body: { credential: token, ...body } });
test('B5 Google disabled offline and invalid input never start sign-in', async () => {
  const off = await startTestServer({ db, env: { GOOGLE_LOGIN_CLIENT_ID: '' } });
  try {
    assert.deepEqual((await off.request('GET', path)).body, { enabled: false });
    assert.equal((await off.request('POST', path, { body: {} })).status, 400);
    assert.equal((await send({}, 'x')).status, 401);
    assert.equal((await send({}, 'x', { role: 'admin' })).status, 400);
  } finally {
    await off.close();
  }
});
test('B5 Google new profile, concurrent completion, session and stable subject after email change', async () => {
  const { headers, nonce } = await challenge(),
    token = credential(nonce);
  assert.deepEqual((await send(headers, token)).body, { step: 'profile' });
  assert.equal((await send(headers, token, { name: 'Ngọc', phone: 'bad' })).status, 400);
  const complete = () => send(headers, token, { name: 'Ngọc', phone: '0912345678' });
  const results = await Promise.all([complete(), complete()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 401]);
  const ok = results.find((r) => r.status === 200).body;
  assert.equal(ok.user.role, 'customer');
  assert.equal(
    (await server.request('GET', '/api/auth/me', { token: ok.token })).body.user.id,
    ok.user.id,
  );
  assert.equal((await send(headers, token)).status, 401);
  const other = await challenge();
  const again = await send(
    other.headers,
    credential(other.nonce, { email: 'changed@gradstudio.test' }),
  );
  assert.deepEqual(again.body.user, ok.user);
  assert.equal(
    (await db.query('SELECT phone FROM users WHERE id=$1', [ok.user.id])).rows[0].phone,
    '0912345678',
  );
});
test('B5 Google existing customer must prove password and retains password login', async () => {
  const { headers, nonce } = await challenge();
  const token = credential(nonce, { sub: 'existing', email: 'LINH@gradstudio.test' });
  assert.deepEqual((await send(headers, token)).body, { step: 'link' });
  assert.equal((await send(headers, token, { password: 'wrong' })).status, 401);
  const proof = await challenge();
  const ok = await send(
    proof.headers,
    credential(proof.nonce, { sub: 'existing', email: 'linh@gradstudio.test' }),
    { password: 'demo1234' },
  );
  assert.equal(ok.body.user.id, 'u-linh');
  assert.equal(
    (
      await server.request('POST', '/api/auth/login', {
        body: { email: 'linh@gradstudio.test', password: 'demo1234' },
      })
    ).status,
    200,
  );
  const duplicate = await challenge();
  assert.equal(
    (
      await send(
        duplicate.headers,
        credential(duplicate.nonce, { sub: 'unrelated', email: 'linh@gradstudio.test' }),
        { password: 'demo1234' },
      )
    ).status,
    401,
  );
});
test('B5 Google rejects staff, privileged and locked customers, even with password', async () => {
  await db.query("UPDATE users SET status='locked' WHERE id='u-customer2'");
  for (const role of ['thao', 'mai', 'superadmin', 'customer2']) {
    const { headers, nonce } = await challenge();
    const result = await send(
      headers,
      credential(nonce, { sub: 'sub-' + role, email: role + '@gradstudio.test' }),
      { password: 'demo1234' },
    );
    assert.equal(result.status, 401);
    assert.equal(result.body.error.code, 'UNAUTHENTICATED');
  }
});
test('B5 Google rejects signature, claim and browser substitution offline', async () => {
  const { headers, nonce } = await challenge();
  const forged = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  for (const token of [
    credential(nonce, {}, forged),
    ...[
      { exp: 1 },
      { iss: 'other' },
      { aud: 'calendar' },
      { email_verified: false },
      { sub: '' },
      { nonce: 'foreign' },
    ].map((claims) => credential(nonce, claims)),
  ]) {
    assert.equal((await send(headers, token)).status, 401);
  }
  const other = await challenge();
  assert.equal((await send(other.headers, credential(nonce))).status, 401);
});
test('B5 Google key service outage fails closed', async () => {
  const isolated = await startTestServer({ db, env: { GOOGLE_LOGIN_CLIENT_ID: clientId } });
  isolated.app.locals.config.googleKeysFetch = async () => {
    throw new Error('offline');
  };
  try {
    const { headers, nonce } = await challenge();
    const r = await isolated.request('POST', path, {
      headers,
      body: { credential: credential(nonce) },
    });
    assert.equal(r.status, 503);
    assert.equal(r.body.error.code, 'INTERNAL');
  } finally {
    await isolated.close();
  }
});

test('B5 Google concurrent key outage maps both waiters to 503 and permits recovery', async () => {
  const isolated = await startTestServer({ db, env: { GOOGLE_LOGIN_CLIENT_ID: clientId } });
  let requests = 0;
  isolated.app.locals.config.googleKeysFetch = async () => {
    requests++;
    await new Promise((resolve) => setTimeout(resolve, 150));
    throw new TypeError('fetch failed');
  };
  try {
    const attempts = await Promise.all([challenge(), challenge()]);
    const attempt = ({ headers, nonce }) =>
      isolated.request('POST', path, {
        headers,
        body: {
          credential: credential(nonce, { sub: 'recovery', email: 'recovery@gradstudio.test' }),
        },
      });
    const replies = await Promise.all(attempts.map(attempt));
    assert.equal(requests, 1);
    assert.deepEqual(
      replies.map((r) => r.status),
      [503, 503],
    );
    assert.deepEqual(
      replies.map((r) => r.body.error.code),
      ['INTERNAL', 'INTERNAL'],
    );
    assert.equal(isolated.errors.length, 0);
    isolated.app.locals.config.googleKeysFetch = keys;
    assert.deepEqual((await attempt(attempts[0])).body, { step: 'profile' });
  } finally {
    await isolated.close();
  }
});
test('B5 Google link reports wrong password and reuses the verified challenge for correction', async () => {
  const { headers, nonce } = await challenge();
  const token = credential(nonce, { sub: 'an-proof', email: 'an@gradstudio.test' });
  assert.deepEqual((await send(headers, token)).body, { step: 'link' });
  const wrong = await send(headers, token, { password: 'wrong' });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error.code, 'UNAUTHENTICATED');
  assert.equal(wrong.body.error.details?.fields?.password, 'Mật khẩu không đúng.');
  const ok = await send(headers, token, { password: 'demo1234' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.id, 'u-an');
  assert.equal((await send(headers, token)).status, 401);
});
