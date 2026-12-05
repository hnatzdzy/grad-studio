import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';

// R1 — clash check by person and room, sent straight to the API as the Admin.
const on24 = (time) => `2026-10-24T${time}:00+07:00`;
const item = (resources, start, end) => ({ resources, start, end });

describe('R1 clash check by person and room', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db });
  });
  beforeEach(() => seed(db));
  after(async () => {
    await server.close();
    await db.end();
  });

  const check = (items) =>
    server.request('POST', '/api/availability/check', { token: tokenFor('thao'), body: { items } });

  test('R1 make-up with Mai at 09:00 on 24/10/2026 clashes, names Mai and 08:00–12:00, and offers a free time', async () => {
    const res = await check([
      item(['staff:mai'], on24('09:00'), on24('10:00')),
      item(['staff:tuan', 'room:phong-b'], on24('10:00'), on24('12:00')),
    ]);
    assert.equal(res.status, 200);
    assert.equal(res.body.available, false);
    const [clash] = res.body.clashes;
    assert.equal(clash.resource, 'staff:mai');
    assert.equal(clash.busyFrom, on24('08:00'));
    assert.equal(clash.busyTo, on24('12:00'));
    assert.match(clash.message, /Mai/);
    assert.match(clash.message, /08:00–12:00/);
    assert.ok(res.body.suggestion, 'a free time is offered');
    const again = await check(res.body.suggestion.items);
    assert.equal(again.body.available, true, 'the time offered is free');
  });

  test('R1 make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free', async () => {
    const res = await check([
      item(['staff:mai'], on24('13:00'), on24('14:00')),
      item(['staff:tuan', 'room:phong-b'], on24('14:00'), on24('16:00')),
    ]);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      available: true,
      clashes: [],
      outsideHours: [],
      suggestion: null,
    });
  });

  test('R1 12:00–13:00 does not clash with Mai’s 08:00–12:00 (half-open ranges)', async () => {
    const res = await check([item(['staff:mai'], on24('12:00'), on24('13:00'))]);
    assert.equal(res.body.available, true);
  });

  test('R1 a booking in Đã đặt lịch blocks its people and room; one in Chờ cọc 30% does not', async () => {
    const gs1024 = [
      item(['staff:mai'], on24('13:00'), on24('14:00')),
      item(['staff:tuan', 'room:phong-b'], on24('14:00'), on24('16:00')),
    ];
    // GS-1024 is seeded in Chờ cọc 30%: its slot is still free.
    assert.equal((await check(gs1024)).body.available, true);

    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
    const held = await check(gs1024);
    assert.equal(held.body.available, false);
    assert.deepEqual(
      held.body.clashes.map((c) => [c.itemIndex, c.resource]),
      [
        [0, 'staff:mai'],
        [1, 'staff:tuan'],
        [1, 'room:phong-b'],
      ],
    );
    assert.equal(held.body.clashes[0].message, 'Mai bận 13:00–14:00 ngày 24/10/2026.');

    const roomOnly = await check([item(['room:phong-b'], on24('15:00'), on24('15:30'))]);
    assert.equal(roomOnly.body.clashes[0].message, 'Phòng B bận 14:00–16:00 ngày 24/10/2026.');
  });
});
