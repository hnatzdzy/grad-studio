import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { makeNow } from '../src/clock.js';
import { sendReminders } from '../src/services/reminder-mail.js';
import { scheduleReminders } from '../src/services/reminder-schedule.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';

describe('shared reminder replacement after rescheduling or cancellation (PO 30–31)', () => {
  let db;
  let server;
  let ctx;
  before(async () => {
    db = await seededTestDb();
    ctx = { db, now: makeNow('2026-10-23T14:00') };
    server = await startTestServer(ctx);
  });
  beforeEach(async () => {
    await seed(db);
    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  });
  after(async () => {
    await server.close();
    await db.end();
  });

  async function list() {
    const response = await server.request('GET', '/api/reminders', { token: tokenFor('linh') });
    assert.equal(response.status, 200);
    return response.body.reminders;
  }

  async function initial(status) {
    const reminder = await scheduleReminders(ctx, { code: 'GS-1024' });
    await db.query('UPDATE reminders SET email_status = $2, sent_at = $3 WHERE id = $1', [
      reminder.id,
      status,
      status === 'Đã gửi' ? ctx.now() : null,
    ]);
    assert.equal((await list()).find((r) => r.id === reminder.id).emailStatus, status);
    return reminder;
  }

  for (const between of ['Chưa gửi', 'Gửi lỗi']) {
    test(`PO 30 moving back to a time already reminded drops the ${between} reminder in between`, async () => {
      const first = await initial('Đã gửi');
      const move = (by) =>
        db.query(
          `UPDATE booking_items SET start_at = start_at + $1::interval,
           end_at = end_at + $1::interval WHERE booking_code = 'GS-1024'`,
          [by],
        );
      await move('1 day');
      const second = await initial(between);
      assert.notEqual(second.id, first.id);
      await move('-1 day');
      for (let call = 0; call < 2; call += 1) {
        const back = await scheduleReminders(ctx, { code: 'GS-1024' });
        assert.equal(back.id, first.id, 'the sent reminder of this time is kept, none is added');
      }
      const visible = (await list()).filter((r) => r.bookingCode === 'GS-1024');
      assert.deepEqual(
        visible.map((r) => r.id),
        [first.id],
      );
      const { rows } = await db.query('SELECT replaced_at FROM reminders WHERE id = $1', [
        second.id,
      ]);
      assert.equal(rows[0].replaced_at.getTime(), ctx.now().getTime());
    });
  }

  test('PO 30 moving back after both reminders were sent adds one more for the current time', async () => {
    const move = (by) =>
      db.query(
        `UPDATE booking_items SET start_at = start_at + $1::interval,
         end_at = end_at + $1::interval WHERE booking_code = 'GS-1024'`,
        [by],
      );
    const mails = [];
    const send = () =>
      sendReminders({
        db,
        now: makeNow('2026-10-24T14:00'),
        mailer: { send: async (mail) => mails.push(mail.text) },
      });

    const first = await scheduleReminders(ctx, { code: 'GS-1024' });
    await send();
    await move('1 day');
    const second = await scheduleReminders(ctx, { code: 'GS-1024' });
    await send();
    await move('-1 day');
    const third = await scheduleReminders(ctx, { code: 'GS-1024' });
    assert.ok(![first.id, second.id].includes(third.id), 'the last e-mail named the other time');
    assert.equal(third.milestone, first.milestone);
    assert.equal(third.emailStatus, 'Chưa gửi');
    assert.deepEqual(await scheduleReminders(ctx, { code: 'GS-1024' }), third);

    await send();
    await send();
    assert.equal(mails.length, 3, 'one e-mail per change of time, never repeated');
    assert.match(mails[1], /25\/10\/2026/);
    assert.match(mails[2], /24\/10\/2026/);
    assert.equal((await scheduleReminders(ctx, { code: 'GS-1024' })).id, third.id);
    assert.deepEqual(
      (await list()).filter((r) => r.bookingCode === 'GS-1024').map((r) => r.emailStatus),
      ['Đã gửi', 'Đã gửi', 'Đã gửi'],
    );
  });

  for (const status of ['Chưa gửi', 'Gửi lỗi', 'Đã gửi']) {
    test(`PO 30–31 rescheduling replaces ${status} only if it was not sent and keeps one new reminder`, async () => {
      const first = await initial(status);
      await db.query(
        `UPDATE booking_items SET start_at = start_at + interval '2 hours',
         end_at = end_at + interval '2 hours' WHERE booking_code = $1`,
        ['GS-1024'],
      );
      const second = await scheduleReminders(ctx, { code: 'GS-1024' });
      assert.notEqual(second.id, first.id);
      assert.equal(second.milestone, 'Trang điểm 15:00 ngày 24/10/2026');
      assert.equal(second.sendAt, '2026-10-23T15:00:00+07:00');
      assert.deepEqual(await scheduleReminders(ctx, { code: 'GS-1024' }), second);
      const { rows } = await db.query(
        'SELECT * FROM reminders WHERE booking_code = $1 ORDER BY milestone_at',
        ['GS-1024'],
      );
      assert.equal(rows.length, 2, 'repeated scheduling must not add another reminder');
      assert.equal(rows[0].id, first.id);
      assert.equal(rows[0].email_status, status, 'preserve the original delivery record');
      assert.equal(
        rows[0].sent_at?.getTime() ?? null,
        status === 'Đã gửi' ? ctx.now().getTime() : null,
      );
      assert.equal(
        rows[0].replaced_at?.getTime() ?? null,
        status === 'Đã gửi' ? null : ctx.now().getTime(),
      );
      assert.equal(rows[1].replaced_at, null);
      const visible = (await list()).filter((r) => r.bookingCode === 'GS-1024');
      assert.deepEqual(
        visible.map((r) => r.id),
        status === 'Đã gửi' ? [first.id, second.id] : [second.id],
      );
      assert.equal((await list()).find((r) => r.bookingCode === 'GS-1020').emailStatus, 'Đã gửi');
    });

    test(`PO 30–31 cancellation replaces ${status} only if it was not sent and creates no reminder`, async () => {
      const first = await initial(status);
      await setBookingState(db, 'GS-1024', 'Đã hủy');
      assert.equal(await scheduleReminders(ctx, { code: 'GS-1024' }), null);
      assert.equal(await scheduleReminders(ctx, { code: 'GS-1024' }), null);
      const { rows } = await db.query('SELECT * FROM reminders WHERE booking_code = $1', [
        'GS-1024',
      ]);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].id, first.id);
      assert.equal(rows[0].email_status, status);
      assert.equal(
        rows[0].sent_at?.getTime() ?? null,
        status === 'Đã gửi' ? ctx.now().getTime() : null,
      );
      assert.equal(
        rows[0].replaced_at?.getTime() ?? null,
        status === 'Đã gửi' ? null : ctx.now().getTime(),
      );
      assert.deepEqual(
        (await list()).filter((r) => r.bookingCode === 'GS-1024'),
        [],
      );
      assert.equal((await list()).find((r) => r.bookingCode === 'GS-1020').emailStatus, 'Đã gửi');
    });
  }
});
