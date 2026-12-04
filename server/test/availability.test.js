import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { AppError } from '../src/errors.js';
import { checkClash } from '../src/services/availability.js';
import { seededTestDb, setBookingState } from './helpers/index.js';

const at = (date, time) => `${date}T${time}:00+07:00`;
const on24 = (time) => at('2026-10-24', time);
const item = (resources, start, end) => ({ resources, start, end });

describe('checkClash', () => {
  let db;
  let ctx;
  before(async () => {
    db = await seededTestDb();
    ctx = { db };
  });
  beforeEach(() => seed(db));
  after(() => db.end());

  test('checkClash: make-up with Mai at 08:00 clashes, names Mai 08:00–12:00 and offers make-up 13:00, shoot 14:00', async () => {
    const answer = await checkClash(ctx, {
      items: [
        item(['staff:mai'], on24('08:00'), on24('09:00')),
        item(['staff:tuan', 'room:phong-b'], on24('09:00'), on24('11:00')),
      ],
    });
    assert.equal(answer.available, false);
    assert.deepEqual(answer.clashes, [
      {
        itemIndex: 0,
        resource: 'staff:mai',
        busyFrom: on24('08:00'),
        busyTo: on24('12:00'),
        otherItemIndex: null,
        message: 'Mai bận 08:00–12:00 ngày 24/10/2026.',
      },
    ]);
    assert.deepEqual(answer.outsideHours, []);
    assert.deepEqual(answer.suggestion.items, [
      item(['staff:mai'], on24('13:00'), on24('14:00')),
      item(['staff:tuan', 'room:phong-b'], on24('14:00'), on24('16:00')),
    ]);
    assert.match(answer.suggestion.note, /Mai/);
    assert.match(answer.suggestion.note, /13:00–14:00/);
  });

  test('checkClash: make-up with Mai at 09:00 clashes and the free time offered starts when she is free', async () => {
    const answer = await checkClash(ctx, {
      items: [item(['staff:mai'], on24('09:00'), on24('10:00'))],
    });
    assert.equal(answer.available, false);
    assert.equal(answer.clashes[0].message, 'Mai bận 08:00–12:00 ngày 24/10/2026.');
    assert.deepEqual(answer.suggestion.items, [item(['staff:mai'], on24('12:00'), on24('13:00'))]);
  });

  test('checkClash: make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free', async () => {
    const answer = await checkClash(ctx, {
      items: [
        item(['staff:mai'], on24('13:00'), on24('14:00')),
        item(['staff:tuan', 'room:phong-b'], on24('14:00'), on24('16:00')),
      ],
    });
    assert.deepEqual(answer, { available: true, clashes: [], outsideHours: [], suggestion: null });
  });

  test('checkClash: ranges are half-open, so 12:00–13:00 does not clash with 08:00–12:00', async () => {
    const answer = await checkClash(ctx, {
      items: [item(['staff:mai'], on24('12:00'), on24('13:00'))],
    });
    assert.equal(answer.available, true);
    const before = await checkClash(ctx, {
      items: [item(['staff:mai'], on24('07:30'), on24('08:00'))],
    });
    assert.equal(before.available, true);
  });

  test('checkClash: a booking in Đã đặt lịch blocks its people and room; one in Chờ cọc 30% does not', async () => {
    // GS-1022 (Đã đặt lịch) on 22/10, GS-1023 (Chờ cọc 30%) on 23/10, both 13:00–16:00.
    const booked = await checkClash(ctx, {
      items: [item(['room:phong-b'], at('2026-10-22', '15:00'), at('2026-10-22', '15:30'))],
    });
    assert.deepEqual(booked.clashes, [
      {
        itemIndex: 0,
        resource: 'room:phong-b',
        busyFrom: at('2026-10-22', '14:00'),
        busyTo: at('2026-10-22', '16:00'),
        otherItemIndex: null,
        message: 'Phòng B bận 14:00–16:00 ngày 22/10/2026.',
      },
    ]);
    const waiting = await checkClash(ctx, {
      items: [item(['staff:mai'], at('2026-10-23', '13:00'), at('2026-10-23', '14:00'))],
    });
    assert.equal(waiting.available, true);
  });

  test('checkClash: GS-1024 holds its slot once booked, and frees it once cancelled', async () => {
    const makeup = { items: [item(['staff:mai'], on24('13:00'), on24('14:00'))] };
    assert.equal((await checkClash(ctx, makeup)).available, true);
    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
    const held = await checkClash(ctx, makeup);
    assert.equal(held.available, false);
    assert.equal(held.clashes[0].message, 'Mai bận 13:00–14:00 ngày 24/10/2026.');
    await setBookingState(db, 'GS-1024', 'Đã hủy');
    assert.equal((await checkClash(ctx, makeup)).available, true);
  });

  test('checkClash: excludeBookingId leaves out the blocks of the booking being moved', async () => {
    const answer = await checkClash(ctx, {
      items: [item(['staff:mai'], at('2026-10-22', '13:00'), at('2026-10-22', '14:00'))],
      excludeBookingId: 'GS-1022',
    });
    assert.equal(answer.available, true);
  });

  test('checkClash: two items of one request that overlap clash once, on the later item, with no suggestion', async () => {
    const answer = await checkClash(ctx, {
      items: [
        item(['staff:tuan', 'room:phong-b'], on24('14:00'), on24('16:00')),
        item(['staff:tuan'], on24('15:00'), on24('17:00')),
      ],
    });
    assert.deepEqual(answer, {
      available: false,
      clashes: [
        {
          itemIndex: 1,
          resource: 'staff:tuan',
          busyFrom: on24('14:00'),
          busyTo: on24('16:00'),
          otherItemIndex: 0,
          message: 'Tuấn được xếp hai việc trùng nhau: 14:00–16:00 và 15:00–17:00 ngày 24/10/2026.',
        },
      ],
      outsideHours: [],
      suggestion: null,
    });
  });

  test('checkClash: an item outside the opening hours is reported in words, with no suggestion', async () => {
    const answer = await checkClash(ctx, {
      items: [item(['staff:mai'], on24('06:00'), on24('07:00'))],
    });
    assert.deepEqual(answer, {
      available: false,
      clashes: [],
      outsideHours: [
        {
          itemIndex: 0,
          open: '07:30',
          close: '20:00',
          message: 'Lịch 06:00–07:00 ngày 24/10/2026 nằm ngoài giờ mở cửa 07:30–20:00.',
        },
      ],
      suggestion: null,
    });
    const endsAtClose = await checkClash(ctx, {
      items: [item(['room:phong-b'], on24('19:00'), on24('20:00'))],
    });
    assert.equal(endsAtClose.available, true);
  });

  test('checkClash: when items clash with each other and with a busy block, no free time is offered', async () => {
    // Moving both items keeps them overlapping, so every later time would still clash.
    const answer = await checkClash(ctx, {
      items: [
        item(['staff:mai'], on24('09:00'), on24('10:00')),
        item(['staff:mai'], on24('09:30'), on24('10:30')),
      ],
    });
    assert.equal(answer.available, false);
    assert.deepEqual(
      answer.clashes.map((c) => [c.itemIndex, c.otherItemIndex]),
      [
        [0, null],
        [1, null],
        [1, 0],
      ],
    );
    assert.equal(answer.suggestion, null);
  });

  test('checkClash: the weekly opening hours of admin.md apply, and a closed day is outside', async () => {
    const day = { open: '09:00', close: '18:00', closed: false };
    const weekly = {
      monday: day,
      tuesday: day,
      wednesday: day,
      thursday: day,
      friday: day,
      saturday: { open: '09:00', close: '17:00', closed: true },
      sunday: day,
    };
    await db.query('UPDATE settings SET opening_hours = $1', [JSON.stringify(weekly)]);
    const saturday = await checkClash(ctx, {
      items: [item(['staff:mai'], on24('13:00'), on24('14:00'))],
    });
    assert.equal(saturday.available, false);
    assert.equal(saturday.outsideHours[0].itemIndex, 0);
    const monday = await checkClash(ctx, {
      items: [item(['staff:mai'], at('2026-10-26', '08:00'), at('2026-10-26', '09:00'))],
    });
    assert.equal(monday.outsideHours[0].open, '09:00');
  });

  test('checkClash: a resource that does not exist is 404 NOT_FOUND naming it', async () => {
    await assert.rejects(
      checkClash(ctx, { items: [item(['staff:nobody'], on24('13:00'), on24('14:00'))] }),
      (err) =>
        err instanceof AppError &&
        err.status === 404 &&
        err.code === 'NOT_FOUND' &&
        err.details.resource === 'staff:nobody',
    );
  });
});
