import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { makeNow } from '../src/clock.js';
import { scheduleReminders } from '../src/services/reminder-schedule.js';
import { seededTestDb, setBookingState } from './helpers/index.js';

const vn = (date) => new Date(date).toISOString();

async function reminders(db, code) {
  const { rows } = await db.query(
    `SELECT id, milestone, send_at, email_status, replaced_at
     FROM reminders WHERE booking_code = $1 ORDER BY created_at, id`,
    [code],
  );
  return rows;
}

// Moves the milestones of a booking by a number of hours, as a change of time does.
async function moveBooking(db, code, hours) {
  await db.query(
    `UPDATE booking_items SET start_at = start_at + make_interval(hours => $2),
       end_at = end_at + make_interval(hours => $2) WHERE booking_code = $1`,
    [code, hours],
  );
}

describe('scheduleReminders', () => {
  let db;
  let ctx;
  before(async () => {
    db = await seededTestDb();
    ctx = { db, now: makeNow('2026-10-23T14:00') };
  });
  beforeEach(async () => {
    await seed(db);
    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  });
  after(() => db.end());

  test('scheduleReminders: GS-1024 is reminded 24 hours before the 13:00 make-up, not the 14:00 shoot', async () => {
    const reminder = await scheduleReminders(ctx, { code: 'GS-1024' });
    assert.deepEqual(
      { ...reminder, id: undefined },
      {
        id: undefined,
        bookingCode: 'GS-1024',
        milestone: 'Trang điểm 13:00 ngày 24/10/2026',
        sendAt: '2026-10-23T13:00:00+07:00',
        channels: ['email', 'account'],
        emailStatus: 'Chưa gửi',
      },
    );
    assert.match(reminder.id, /^rem-\d+$/);
  });

  test('scheduleReminders: the lead hours come from the settings', async () => {
    await db.query('UPDATE settings SET reminder_lead_hours = 48');
    const reminder = await scheduleReminders(ctx, { code: 'GS-1024' });
    assert.equal(reminder.sendAt, '2026-10-22T13:00:00+07:00');
  });

  test('scheduleReminders: a time outside the sending window moves earlier, never later', async () => {
    // Make-up at 06:00 on 24/10 → nominal 06:00 on 23/10, before 07:00 → 21:00 on 22/10.
    await moveBooking(db, 'GS-1024', -7);
    assert.equal(
      (await scheduleReminders(ctx, { code: 'GS-1024' })).sendAt,
      '2026-10-22T21:00:00+07:00',
    );
    // Make-up at 22:00 on 24/10 → nominal 22:00 on 23/10, after 21:00 → 21:00 on 23/10.
    await moveBooking(db, 'GS-1024', 16);
    assert.equal(
      (await scheduleReminders(ctx, { code: 'GS-1024' })).sendAt,
      '2026-10-23T21:00:00+07:00',
    );
  });

  test('scheduleReminders: calling it twice for the same time keeps one reminder', async () => {
    const first = await scheduleReminders(ctx, { code: 'GS-1024' });
    const second = await scheduleReminders(ctx, { code: 'GS-1024' });
    assert.deepEqual(second, first);
    assert.equal((await reminders(db, 'GS-1024')).length, 1);
  });

  test('scheduleReminders: a change of time replaces the reminder not sent yet (PO 30)', async () => {
    const first = await scheduleReminders(ctx, { code: 'GS-1024' });
    await moveBooking(db, 'GS-1024', 2);
    const second = await scheduleReminders(ctx, { code: 'GS-1024' });
    assert.notEqual(second.id, first.id);
    assert.equal(second.milestone, 'Trang điểm 15:00 ngày 24/10/2026');
    const rows = await reminders(db, 'GS-1024');
    assert.equal(rows.length, 2);
    assert.equal(rows[0].id, first.id);
    assert.equal(
      vn(rows[0].replaced_at),
      vn('2026-10-23T14:00:00+07:00'),
      'replaced, so never sent',
    );
    assert.equal(rows[1].replaced_at, null);
  });

  test('scheduleReminders: after a change of time, a reminder already sent stays and a new one is added (PO 30)', async () => {
    const first = await scheduleReminders(ctx, { code: 'GS-1024' });
    await db.query(
      "UPDATE reminders SET email_status = 'Đã gửi', sent_at = send_at WHERE id = $1",
      [first.id],
    );
    await moveBooking(db, 'GS-1024', 2);
    const second = await scheduleReminders(ctx, { code: 'GS-1024' });
    const rows = await reminders(db, 'GS-1024');
    assert.deepEqual(
      rows.map((r) => [r.id, r.email_status, r.replaced_at]),
      [
        [first.id, 'Đã gửi', null],
        [second.id, 'Chưa gửi', null],
      ],
    );
  });

  test('scheduleReminders: a booking waiting for its deposit or cancelled gets none, and a cancel drops the unsent one', async () => {
    const reminder = await scheduleReminders(ctx, { code: 'GS-1024' });
    await setBookingState(db, 'GS-1024', 'Đã hủy');
    assert.equal(await scheduleReminders(ctx, { code: 'GS-1024' }), null);
    const rows = await reminders(db, 'GS-1024');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, reminder.id);
    assert.notEqual(rows[0].replaced_at, null);

    assert.equal(
      await scheduleReminders(ctx, { code: 'GS-1023' }),
      null,
      'GS-1023 waits for its deposit',
    );
    assert.equal((await reminders(db, 'GS-1023')).length, 0);
  });
});
