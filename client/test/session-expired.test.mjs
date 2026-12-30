import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { login } from '../src/api/auth.js';
import { request } from '../src/api/client.js';
import { fetchPreview } from '../src/api/gallery.js';
import { uploadStaffPreview } from '../src/api/staffJobs.js';
import * as tokens from '../src/api/tokenStore.js';

// Every protected call that the server refuses with 401 ends the session, once, so the guarded
// screen goes to sign-in instead of offering a Thử lại that can never work.
const refused = () =>
  globalThis.Response.json(
    { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } },
    { status: 401 },
  );
let ended;
let stop;

beforeEach((t) => {
  stop?.();
  ended = 0;
  stop = tokens.onSessionRefused?.(() => (ended += 1));
  tokens.setToken('old');
  t.after?.(() => stop?.());
});

for (const [name, call] of [
  ['a JSON call', () => request('/api/bookings')],
  ['a private preview', () => fetchPreview('ph-GS-1020-001')],
  [
    'a preview upload',
    () => uploadStaffPreview('job-GS-1022-shoot', new globalThis.File(['x'], 'a.jpg')),
  ],
]) {
  test(`a 401 on ${name} ends the session and still rejects`, async (t) => {
    t.mock.method(globalThis, 'fetch', async () => refused());
    await assert.rejects(call(), { status: 401 });
    assert.equal(ended, 1);
    assert.equal(tokens.getToken(), null);
  });
}

test('several refused calls of one screen end the session once', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => refused());
  await Promise.allSettled([request('/api/bookings'), request('/api/reminders')]);
  assert.equal(ended, 1);
});

test('a late 401 for an older token leaves the new session alone', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    tokens.setToken('new');
    return refused();
  });
  await assert.rejects(request('/api/bookings'), { status: 401 });
  assert.equal(ended, 0);
  assert.equal(tokens.getToken(), 'new');
});

test('a wrong password and other errors do not end the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => refused());
  await assert.rejects(login('linh@gradstudio.test', 'wrong-password'), { status: 401 });
  t.mock.method(globalThis, 'fetch', async () => globalThis.Response.json({}, { status: 403 }));
  await assert.rejects(request('/api/bookings'), { status: 403 });
  assert.equal(ended, 0);
  assert.equal(tokens.getToken(), 'old');
});

test('a 401 after another tab removed the token ends the session of this tab too', async (t) => {
  tokens.clearToken();
  t.mock.method(globalThis, 'fetch', async () => refused());
  await assert.rejects(request('/api/bookings'), { status: 401 });
  assert.equal(ended, 1);
});

test('a late 401 for a call without a token leaves a new session alone', async (t) => {
  tokens.clearToken();
  t.mock.method(globalThis, 'fetch', async () => {
    tokens.setToken('new');
    return refused();
  });
  await assert.rejects(request('/api/bookings'), { status: 401 });
  assert.equal(ended, 0);
  assert.equal(tokens.getToken(), 'new');
});
