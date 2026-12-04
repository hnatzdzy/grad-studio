// Put a booking or a conversation in a given state without going through the endpoints that lead
// there, so that a test of one rule does not wait for the code of another rule. Test code only:
// the server never calls these.
import { makeNow } from '../../src/clock.js';
import { inTransaction } from '../../src/db.js';
import { assignStaff } from '../../src/services/jobs-core.js';

const BOOKING_STATUSES = ['Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];
const CONVERSATION_STATUSES = ['Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành'];

// The story's "now", as in .env.example: the rows a test adds are dated in October 2026.
const storyNow = makeNow(process.env.APP_NOW || '2026-10-23T14:00');

async function addPayment(q, code, type, amount, now) {
  await q.query(
    `INSERT INTO payments (id, booking_code, type, amount, status, created_at, expires_at, settled_at)
     VALUES ('pay-' || nextval('payment_number_seq'), $1, $2, $3, 'Đã thanh toán', $4,
             $4::timestamptz + interval '15 minutes', $4)`,
    [code, type, amount, now],
  );
}

async function isPaid(q, code, type) {
  const { rowCount } = await q.query(
    "SELECT 1 FROM payments WHERE booking_code = $1 AND type = $2 AND status = 'Đã thanh toán'",
    [code, type],
  );
  return rowCount > 0;
}

// A saved choice of the first previews of the booking (up to 3), adding preview rows without files
// when the booking has none.
async function choosePhotos(q, code, now) {
  if ((await q.query('SELECT 1 FROM photo_selections WHERE booking_code = $1', [code])).rowCount)
    return;
  let previews = (
    await q.query('SELECT id FROM previews WHERE booking_code = $1 ORDER BY number', [code])
  ).rows;
  if (previews.length === 0) {
    for (const number of [1, 2, 3]) {
      const id = `ph-${code}-${String(number).padStart(3, '0')}`;
      await q.query(
        `INSERT INTO previews (id, booking_code, number, file_name, content_type, size_bytes, uploaded_at)
         VALUES ($1, $2, $3, $4, 'image/jpeg', 1, $5)`,
        [id, code, number, `test-${id}.jpg`, now],
      );
    }
    previews = (
      await q.query('SELECT id FROM previews WHERE booking_code = $1 ORDER BY number', [code])
    ).rows;
  }
  await q.query('INSERT INTO photo_selections (booking_code, saved_at) VALUES ($1, $2)', [
    code,
    now,
  ]);
  for (const [position, { id }] of previews.slice(0, 3).entries()) {
    await q.query(
      'INSERT INTO selection_photos (booking_code, photo_id, position) VALUES ($1, $2, $3)',
      [code, id, position],
    );
  }
}

/**
 * Puts a booking in a status, with what that status implies:
 * - `Chờ cọc 30%`: no job, no reminder, no payment.
 * - `Đã đặt lịch`: a paid deposit (added if missing) and the jobs of the chosen staff.
 * - `Hoàn thành`: the same, then completed.
 * - `Đã hủy`: cancelled; jobs and payments stay.
 * The steps of R6 can be added as flags: `shootDone` (the shoot job is `Hoàn thành`),
 * `photosChosen` (a saved choice of up to 3 previews), `remainingPaid` (a paid remaining payment),
 * `finalLink` (a link, or `true` for an example link). No reminder is made: call scheduleReminders.
 * What it adds is dated at the story's "now": APP_NOW, or 2026-10-23T14:00 when it is not set.
 *
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string} code the booking code, for example `GS-1024`
 * @param {'Chờ cọc 30%' | 'Đã đặt lịch' | 'Hoàn thành' | 'Đã hủy' | { status: string,
 *   shootDone?: boolean, photosChosen?: boolean, remainingPaid?: boolean,
 *   finalLink?: string | true }} state
 * @param {{ now?: () => Date }} [options] another clock, for example the test server's
 * @returns {Promise<void>}
 */
export async function setBookingState(db, code, state, { now: clock = storyNow } = {}) {
  const spec = typeof state === 'string' ? { status: state } : state;
  if (!BOOKING_STATUSES.includes(spec.status)) {
    throw new Error(`setBookingState: unknown status "${spec.status}"`);
  }
  await inTransaction(db, async (q) => {
    const booking = (await q.query('SELECT * FROM bookings WHERE code = $1 FOR UPDATE', [code]))
      .rows[0];
    if (!booking) throw new Error(`setBookingState: no booking ${code}`);
    const now = clock();

    if (spec.status === 'Chờ cọc 30%') {
      for (const sql of [
        'DELETE FROM jobs WHERE booking_code = $1',
        'DELETE FROM reminders WHERE booking_code = $1',
        'DELETE FROM payments WHERE booking_code = $1',
      ]) {
        await q.query(sql, [code]);
      }
      await q.query(
        `UPDATE bookings SET status = 'Chờ cọc 30%', booked_at = NULL, completed_at = NULL,
           cancelled_at = NULL WHERE code = $1`,
        [code],
      );
    } else if (spec.status === 'Đã hủy') {
      await q.query(
        "UPDATE bookings SET status = 'Đã hủy', completed_at = NULL, cancelled_at = $2 WHERE code = $1",
        [code, now],
      );
    } else {
      if (!(await isPaid(q, code, 'deposit')))
        await addPayment(q, code, 'deposit', booking.deposit, now);
      await q.query(
        `UPDATE bookings SET status = 'Đã đặt lịch', booked_at = COALESCE(booked_at, $2),
           completed_at = NULL, cancelled_at = NULL WHERE code = $1`,
        [code, now],
      );
      await assignStaff({ db: q, now: () => now }, { code });
      if (spec.status === 'Hoàn thành') {
        await q.query(
          "UPDATE bookings SET status = 'Hoàn thành', completed_at = $2 WHERE code = $1",
          [code, now],
        );
      }
    }

    if (spec.shootDone) {
      await q.query(
        "UPDATE jobs SET status = 'Hoàn thành', updated_at = $2 WHERE booking_code = $1 AND type = 'shoot'",
        [code, now],
      );
    }
    if (spec.photosChosen) await choosePhotos(q, code, now);
    if (spec.remainingPaid && !(await isPaid(q, code, 'remaining'))) {
      await addPayment(q, code, 'remaining', booking.remaining, now);
    }
    if (spec.finalLink) {
      const link =
        spec.finalLink === true ? `https://example.com/anh-cuoi/${code}` : spec.finalLink;
      await q.query('UPDATE bookings SET final_link = $2 WHERE code = $1', [code, link]);
    }
  });
}

/**
 * Puts a conversation in a status. `Đã chốt lịch` accepts its current proposal (there must be
 * one); `Đang tư vấn` puts the current proposal, if any, back to `pending`.
 *
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string} id the conversation id, for example `conv-linh-pending`
 * @param {'Chưa trả lời' | 'Đang tư vấn' | 'Đã chốt lịch' | 'Hoàn thành'} state
 * @returns {Promise<void>}
 */
export async function setConversationState(db, id, state) {
  if (!CONVERSATION_STATUSES.includes(state)) {
    throw new Error(`setConversationState: unknown status "${state}"`);
  }
  await inTransaction(db, async (q) => {
    const c = (await q.query('SELECT * FROM conversations WHERE id = $1 FOR UPDATE', [id])).rows[0];
    if (!c) throw new Error(`setConversationState: no conversation ${id}`);
    if (state === 'Đã chốt lịch') {
      if (!c.current_proposal_id) {
        throw new Error(`setConversationState: ${id} has no proposal to accept`);
      }
      await q.query("UPDATE proposals SET status = 'accepted', answered_at = now() WHERE id = $1", [
        c.current_proposal_id,
      ]);
    }
    if (state === 'Đang tư vấn' && c.current_proposal_id) {
      await q.query("UPDATE proposals SET status = 'pending', answered_at = NULL WHERE id = $1", [
        c.current_proposal_id,
      ]);
    }
    await q.query('UPDATE conversations SET status = $2 WHERE id = $1', [id, state]);
  });
}
