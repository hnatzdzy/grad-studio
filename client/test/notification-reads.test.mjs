import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markUnreadNotificationsRead } from '../src/api/notifications.js';

test('Mark all sends one receipt per unread row in the displayed snapshot', async (t) => {
  const paths = [];
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(options.method, 'PUT');
    paths.push(path);
    return globalThis.Response.json({ readAt: '2026-10-23T14:00:00+07:00' });
  });
  await markUnreadNotificationsRead([
    { id: 'ntf-first', readAt: null },
    { id: 'already-read', readAt: '2026-10-21' },
    { id: 'legacy-mock' },
    { id: 'ntf-second', readAt: null },
  ]);
  assert.deepEqual(paths, [
    '/api/admin/notifications/ntf-first/read',
    '/api/admin/notifications/ntf-second/read',
  ]);
});

test('A failed receipt is reported; another attempt can use the refreshed unread list', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (path) => {
    calls.push(path);
    if (calls.length === 2)
      return globalThis.Response.json({ error: { message: 'Thử lại' } }, { status: 500 });
    return globalThis.Response.json({});
  });
  const notices = ['one', 'two', 'three'].map((id) => ({ id, readAt: null }));
  await assert.rejects(markUnreadNotificationsRead(notices), /Thử lại/);
  await markUnreadNotificationsRead([{ ...notices[0], readAt: '2026-10-23' }, ...notices.slice(1)]);
  assert.deepEqual(
    calls.map((p) => p.split('/').at(-2)),
    ['one', 'two', 'two', 'three'],
  );
});
