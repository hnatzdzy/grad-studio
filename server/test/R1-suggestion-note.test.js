import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

let db, server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db });
});
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await db?.end();
});

const on24 = (time) => `2026-10-24T${time}:00+07:00`;
const item = (resources, start, end) => ({ resources, start: on24(start), end: on24(end) });
const check = (items) =>
  server.request('POST', '/api/availability/check', { token: tokenFor('thao'), body: { items } });
const morning = [
  item(['staff:mai'], '08:00', '09:00'),
  item(['staff:tuan', 'room:phong-b'], '09:00', '11:00'),
];

test('R1 the suggestion explains the make-up and shoot phases as in the strict contract', async () => {
  const res = await check(morning);
  assert.equal(res.status, 200);
  assert.equal(res.body.clashes[0].message, 'Mai bận 08:00–12:00 ngày 24/10/2026.');
  assert.deepEqual(res.body.suggestion.items, [
    item(['staff:mai'], '13:00', '14:00'),
    item(['staff:tuan', 'room:phong-b'], '14:00', '16:00'),
  ]);
  assert.equal(
    res.body.suggestion.note,
    'Mai bận đến 12:00. Giờ trống cho cả ba: trang điểm 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B.',
  );
});

test('R1 the activity note follows the current resource names and actual conflict and suggestion times', async () => {
  await db.query('UPDATE resources SET name = $1 WHERE key = $2', ['Lan', 'staff:mai']);
  await db.query('UPDATE resources SET name = $1 WHERE key = $2', ['Bình', 'staff:tuan']);
  await db.query('UPDATE resources SET name = $1 WHERE key = $2', ['Phòng C', 'room:phong-b']);
  await db.query('UPDATE busy_blocks SET end_at = $1 WHERE resource = $2', [
    on24('14:30'),
    'staff:mai',
  ]);
  const res = await check(morning);
  assert.equal(res.status, 200);
  assert.equal(res.body.clashes[0].message, 'Lan bận 08:00–14:30 ngày 24/10/2026.');
  assert.equal(
    res.body.suggestion.note,
    'Lan bận đến 14:30. Giờ trống cho cả ba: trang điểm 14:30–15:30 với Lan, chụp 15:30–17:30 với Bình ở Phòng C.',
  );
  assert.equal((await check(res.body.suggestion.items)).body.available, true);
});

test('R1 a room-only suggestion still names the actual room, date and time interval', async () => {
  const res = await check([item(['room:phong-b'], '11:30', '12:00')]);
  assert.equal(res.status, 200);
  assert.equal(
    res.body.suggestion.note,
    'Phòng B bận đến 14:00. Giờ trống: Phòng B 14:00–14:30 ngày 24/10/2026.',
  );
  assert.equal((await check(res.body.suggestion.items)).body.available, true);
});
