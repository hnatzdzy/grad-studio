import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';
import { seed } from '../db/seed/index.js';

let db, server, instant;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date(instant) });
});
beforeEach(async () => {
  instant = '2026-10-23T14:00:00+07:00';
  await seed(db);
});
after(async () => {
  await server?.close();
  await db?.end();
});
const get = (user) =>
  server.request('GET', '/api/admin/notifications', { token: user && tokenFor(user) });
async function feed() {
  const r = await get('thao');
  assert.equal(r.status, 200);
  return r.body.notifications;
}

test('Only authenticated Admins may read the studio feed', async () => {
  assert.equal((await get()).status, 401);
  for (const user of ['linh', 'mai', 'superadmin']) assert.equal((await get(user)).status, 403);
  await feed();
});
test('Fresh events retain stable IDs, ties, booking links and actual amounts', async () => {
  const rows = await feed();
  assert.deepEqual(rows, await feed());
  assert.deepEqual(
    rows,
    [...rows].sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || (a.id < b.id ? -1 : 1)),
  );
  assert.equal(rows.length, new Set(rows.map((r) => r.id)).size);
  for (const kind of [
    'conversationUnanswered',
    'proposalAccepted',
    'proposalDeclined',
    'depositPaid',
    'remainingPaid',
    'depositPaidSlotTaken',
    'previewsUploaded',
  ])
    assert.ok(
      rows.some((r) => r.kind === kind),
      kind,
    );
  assert.equal(rows.find((r) => r.id === 'ntf-msg-linh-1024-3').bookingCode, 'GS-1024');
  assert.equal(
    rows.find((r) => r.id === 'ntf-previews-GS-1022').message,
    'Tuấn đã đăng 3 ảnh xem trước cho booking GS-1022.',
  );
  assert.ok(!rows.some((r) => r.id === 'ntf-pay-9004'));
  instant = '2026-10-23T14:10:00+07:00';
  const expired = (await feed()).find((r) => r.id === 'ntf-pay-9004');
  assert.equal(expired.kind, 'paymentFailed');
  assert.equal(expired.at, instant);
});
test('The editing report appears once with its author, count and timestamp and disappears on reopen', async () => {
  const lookup = async () => (await feed()).filter((r) => r.kind === 'editingCompleted');
  assert.deepEqual(await lookup(), []);
  await db.query(
    "INSERT INTO editing_records (booking_code,reported_at,reported_by) VALUES ('GS-1022',$1,'u-tuan')",
    [instant],
  );
  const expected = [
    {
      id: 'ntf-editing-job-GS-1022-edit',
      kind: 'editingCompleted',
      message: 'Tuấn đã chỉnh xong 2 ảnh cho booking GS-1022.',
      at: instant,
      bookingCode: 'GS-1022',
      conversationId: null,
    },
  ];
  assert.deepEqual(await lookup(), expected);
  assert.deepEqual(await lookup(), expected);
  await db.query("UPDATE editing_records SET reported_at=NULL WHERE booking_code='GS-1022'");
  assert.deepEqual(await lookup(), []);
});
