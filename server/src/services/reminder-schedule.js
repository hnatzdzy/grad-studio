// Shared function, owned by Vy (docs/team/KE-HOACH.md §10.2): when a reminder is due. The e-mail
// itself is Yến's (R9, npm run reminders); the list in the customer's account is Vy's
// (docs/api/reminders.md).
import { inTransaction } from '../db.js';
import { notFound } from '../errors.js';
import { HOUR_MS, DAY_MS, vnIso, vnParts, vnTime } from '../time.js';

const DEFAULT_WINDOW = { start: '07:00', end: '21:00' };

/**
 * When a reminder goes out: the milestone minus the lead hours, kept inside the daily sending
 * window (both ends included). Before the window it moves to the previous day's end; after it, to
 * the same day's end. It never moves later than the nominal time (reminders.md).
 * @param {Date} milestone the earliest milestone of the booking
 * @param {number} leadHours `reminderLeadHours`
 * @param {{ start: string, end: string } | null} window `reminderSendWindow`
 * @returns {Date}
 */
export function sendTimeFor(milestone, leadHours, window) {
  const { start, end } = window ?? DEFAULT_WINDOW;
  const nominal = new Date(milestone.getTime() - leadHours * HOUR_MS);
  const date = vnParts(nominal).isoDate;
  const from = vnTime(date, start);
  const to = vnTime(date, end);
  if (nominal < from) return new Date(to.getTime() - DAY_MS);
  if (nominal > to) return to;
  return nominal;
}

const toReminder = (r) => ({
  id: r.id,
  bookingCode: r.booking_code,
  milestone: r.milestone,
  sendAt: vnIso(r.send_at),
  channels: r.channels,
  emailStatus: r.email_status,
});

/**
 * Creates the reminder of a booking in `Đã đặt lịch`, or replaces it when the booking moved to a
 * new time. It is due `reminderLeadHours` before the **earliest** milestone (13:00 make-up for
 * GS-1024; the shoot when there is no make-up, PO 32), kept inside the sending window. It sends
 * nothing: `npm run reminders` does.
 *
 * - Called again for the same milestone time, it changes nothing and returns the same reminder (a
 *   payment result applied twice, R8). A booking moved back to a time already reminded keeps that
 *   reminder, and the unsent one of the time in between is replaced; if that one was sent too, a
 *   new reminder is added, so the customer's last e-mail names the current time.
 * - After a change of time, an unsent or failed reminder is replaced (`replaced_at`, never sent);
 *   one already sent stays, and a new one is added (PO 30–31).
 * - A booking in `Chờ cọc 30%` gets none; a cancelled one gets none and loses its unsent one.
 * - A changed lead-hours setting applies to reminders made after it (PO 31).
 *
 * Called by: the deposit, R4 (Vy), and rescheduling (Yến), in their own transaction or not.
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient, now: () => Date }} ctx
 * @param {{ code: string }} booking
 * @returns {Promise<{ id: string, bookingCode: string, milestone: string, sendAt: string,
 *   channels: string[], emailStatus: string } | null>} the reminder as reminders.md shows it, or null
 * @throws {AppError} 404 `NOT_FOUND` for an unknown booking
 */
export async function scheduleReminders(ctx, booking) {
  return inTransaction(ctx.db, async (q) => {
    const row = (
      await q.query('SELECT code, status FROM bookings WHERE code = $1 FOR UPDATE', [booking.code])
    ).rows[0];
    if (!row) throw notFound('Không tìm thấy booking này.');
    const now = ctx.now();
    // Every unsent reminder, except those of the milestone time `keep`.
    const dropUnsent = (keep = null) =>
      q.query(
        `UPDATE reminders SET replaced_at = $2
         WHERE booking_code = $1 AND replaced_at IS NULL
           AND email_status IN ('Chưa gửi', 'Gửi lỗi') AND milestone_at IS DISTINCT FROM $3`,
        [row.code, now, keep],
      );

    if (row.status !== 'Đã đặt lịch') {
      if (row.status === 'Đã hủy') await dropUnsent();
      return null;
    }

    const first = (
      await q.query(
        `SELECT label, start_at FROM booking_items WHERE booking_code = $1
         ORDER BY start_at, position LIMIT 1`,
        [row.code],
      )
    ).rows[0];
    // The reminder of a time in between must not go out.
    await dropUnsent(first.start_at);
    // What is left was sent, or is for the current time. Only the latest one counts: when it names
    // another time, the customer was last told that time. With a fixed APP_NOW several reminders have
    // the same created_at, so the number of the id decides.
    const latest = (
      await q.query(
        `SELECT * FROM reminders WHERE booking_code = $1 AND replaced_at IS NULL
         ORDER BY created_at DESC, substring(id FROM '[0-9]+$')::bigint DESC NULLS LAST LIMIT 1`,
        [row.code],
      )
    ).rows[0];
    if (latest?.milestone_at.getTime() === first.start_at.getTime()) return toReminder(latest);

    const settings = (
      await q.query('SELECT reminder_lead_hours, reminder_send_window FROM settings WHERE id = 1')
    ).rows[0];
    const sendAt = sendTimeFor(
      first.start_at,
      settings.reminder_lead_hours,
      settings.reminder_send_window,
    );
    const { time, date } = vnParts(first.start_at);
    const { rows } = await q.query(
      `INSERT INTO reminders (id, booking_code, milestone, milestone_at, send_at, created_at)
       VALUES ('rem-' || nextval('reminder_number_seq'), $1, $2, $3, $4, $5) RETURNING *`,
      [row.code, `${first.label} ${time} ngày ${date}`, first.start_at, sendAt, now],
    );
    return toReminder(rows[0]);
  });
}
