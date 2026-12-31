import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import * as tokens from '../src/api/tokenStore.js';

// The browser sends a `storage` event to the other tabs when one tab changes localStorage.
const KEY = 'gradstudio.token';
const stored = new Map();
globalThis.window = Object.assign(new globalThis.EventTarget(), {
  localStorage: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, String(value)),
    removeItem: (key) => stored.delete(key),
  },
});
const changedElsewhere = (key) =>
  globalThis.window.dispatchEvent(Object.assign(new globalThis.Event('storage'), { key }));
let removed;
let stop;

beforeEach(() => {
  stop?.();
  stored.clear();
  tokens.setToken('mine');
  removed = 0;
  stop = tokens.onTokenRemovedElsewhere(() => (removed += 1));
});

test('a tab learns at once that another tab removed the token', () => {
  stored.delete(KEY);
  changedElsewhere(KEY);
  assert.equal(removed, 1);
});

test('a tab learns at once that another tab cleared the whole storage', () => {
  stored.clear();
  changedElsewhere(null);
  assert.equal(removed, 1);
});

test('another key, or a new token already in place, signs nobody out', () => {
  changedElsewhere('gradstudio.other');
  stored.set(KEY, 'new');
  changedElsewhere(KEY);
  assert.equal(removed, 0);
});

test('a tab that stopped listening is not told', () => {
  stop();
  stored.delete(KEY);
  changedElsewhere(KEY);
  assert.equal(removed, 0);
});

test('a tab learns at once that another account signed in in another tab', () => {
  let replaced = 0;
  const stopReplaced = tokens.onTokenReplacedElsewhere(() => (replaced += 1));
  changedElsewhere('gradstudio.other');
  assert.equal(replaced, 0);
  stored.set(KEY, 'new');
  changedElsewhere(KEY);
  assert.equal(replaced, 1);
  stored.delete(KEY);
  changedElsewhere(KEY);
  assert.equal(replaced, 1);
  stopReplaced();
  stored.set(KEY, 'newer');
  changedElsewhere(KEY);
  assert.equal(replaced, 1);
});
