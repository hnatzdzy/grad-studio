// docs/api/README.md: PostgreSQL cannot store the NUL character, so a text holding one is the
// sender's mistake: 400 VALIDATION_FAILED, nothing saved, never a 500.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const REFUSED = {
  error: {
    code: 'VALIDATION_FAILED',
    message: 'Nội dung gửi lên chứa ký tự không hợp lệ.',
    details: { fields: {} },
  },
};
let db;
let server;

before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db });
});
after(async () => {
  await server?.close();
  await db?.end();
});

const counts = async () =>
  (
    await db.query(
      'SELECT (SELECT count(*)::int FROM users) AS users, (SELECT count(*)::int FROM messages) AS messages',
    )
  ).rows[0];

for (const [name, method, path, who, body] of [
  [
    'sign-in',
    'POST',
    '/api/auth/login',
    null,
    { email: 'linh\u0000@gradstudio.test', password: 'demo1234' },
  ],
  [
    'registration',
    'POST',
    '/api/auth/register',
    null,
    {
      name: 'An\u0000',
      email: 'an.nul@example.test',
      phone: '0912345678',
      password: 'kyyeu2026',
    },
  ],
  [
    'customer message',
    'POST',
    '/api/conversations/messages',
    'linh',
    { kind: 'text', conversationId: 'conv-linh-1024', text: 'Chào\u0000 studio' },
  ],
  [
    'Admin reply',
    'POST',
    '/api/admin/conversations/conv-linh-1024/messages',
    'thao',
    { text: 'Chào\u0000 Linh' },
  ],
  [
    'new Admin account',
    'POST',
    '/api/admin/accounts',
    'superadmin',
    { name: 'Phương\u0000', email: 'phuong@gradstudio.test', password: 'demo1234' },
  ],
  ['package in the path', 'GET', '/api/catalogue/packages/pkg%00x', null, undefined],
]) {
  test(`NUL in ${name} is 400 and saves nothing`, async () => {
    const stored = await counts();
    const res = await server.request(method, path, { token: who && tokenFor(who), body });
    assert.equal(res.status, 400, res.text);
    assert.deepEqual(res.body, REFUSED);
    assert.deepEqual(await counts(), stored);
  });
}

test('NUL does not come before the token check', async () => {
  const res = await server.request('POST', '/api/conversations/messages', {
    body: { kind: 'text', conversationId: 'conv-linh-1024', text: 'a\u0000' },
  });
  assert.equal(res.status, 401, res.text);
});
