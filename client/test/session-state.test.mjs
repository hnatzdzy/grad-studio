import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import * as thisTab from '../src/api/tokenStore.js';
import { refusedState } from '../src/auth/sessionState.js';

// Two copies of the token store that share one localStorage stand for two tabs of one browser.
const stored = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, String(value)),
    removeItem: (key) => stored.delete(key),
  },
};
const otherTab = await import('../src/api/tokenStore.js?tab=other');
const signedIn = { status: 'signedIn', user: { role: 'customer' }, error: null };

beforeEach(() => {
  thisTab.clearToken();
  otherTab.clearToken();
  stored.clear();
});

test('a visitor who is not signed in keeps the same state after a 401', () => {
  const visitor = { status: 'signedOut', user: null, error: null };
  assert.equal(refusedState(visitor), visitor);
});

test('a session the server refused is reported as expired, in every tab', () => {
  otherTab.setToken('old');
  otherTab.clearToken();
  const state = refusedState(signedIn);
  assert.equal(state.status, 'signedOut');
  assert.equal(state.user, null);
  assert.equal(state.expired, true);
  assert.equal(state.byUser, undefined);
});

test('after Đăng xuất in another tab this tab is signed out by the user, not expired', () => {
  otherTab.setToken('old');
  otherTab.clearToken({ byUser: true });
  assert.equal(thisTab.getToken(), null);
  const state = refusedState(signedIn);
  assert.equal(state.status, 'signedOut');
  assert.equal(state.byUser, true);
  assert.equal(state.expired, undefined);
});

test('a new sign-in forgets the earlier Đăng xuất, so a later refusal is an expiry', () => {
  otherTab.setToken('old');
  otherTab.clearToken({ byUser: true });
  otherTab.setToken('new');
  otherTab.clearToken();
  assert.equal(refusedState(signedIn).expired, true);
});

test('Đăng xuất in another tab also signs out the tab where the user signed in', () => {
  thisTab.setToken('mine');
  otherTab.clearToken({ byUser: true });
  assert.equal(thisTab.getToken(), null);
  assert.equal(refusedState(signedIn).byUser, true);
});

test('a browser that refuses to store the token keeps it for this tab only', (t) => {
  t.mock.method(globalThis.window.localStorage, 'setItem', () => {
    throw new Error('QuotaExceededError');
  });
  thisTab.setToken('mine');
  assert.equal(thisTab.getToken(), 'mine');
  assert.equal(otherTab.getToken(), null);
  thisTab.clearToken({ byUser: true });
  assert.equal(thisTab.getToken(), null);
});

test('Đăng xuất removes the token even when the browser cannot store the mark', (t) => {
  thisTab.setToken('mine');
  t.mock.method(globalThis.window.localStorage, 'setItem', () => {
    throw new Error('QuotaExceededError');
  });
  thisTab.clearToken({ byUser: true });
  assert.equal(thisTab.getToken(), null);
});
