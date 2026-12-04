// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): the jobs of the staff. Hằng's
// staff-jobs endpoints only change the status of a job and add previews; they never create a job.
import { inTransaction } from '../db.js';
import { AppError, notFound } from '../errors.js';

/**
 * @typedef {object} Assignments staff account ids, as `POST /api/admin/bookings` takes them
 * @property {string} [makeup] only when the booking has make-up, for example `u-mai`
 * @property {string} shoot for example `u-tuan`
 * @property {string} edit for example `u-tuan`
 */

const JOB_TYPES = ['makeup', 'shoot', 'edit'];

const toJob = (r) => ({
  jobId: r.id,
  bookingCode: r.booking_code,
  type: r.type,
  userId: r.user_id,
  status: r.status,
});

async function lockBooking(q, code) {
  const row = (
    await q.query('SELECT code, status FROM bookings WHERE code = $1 FOR UPDATE', [code])
  ).rows[0];
  if (!row) throw notFound('Không tìm thấy booking này.');
  return row;
}

async function createJobs(q, code, now) {
  await q.query(
    `INSERT INTO jobs (id, booking_code, type, user_id, created_at, updated_at)
     SELECT 'job-' || booking_code || '-' || job_type, booking_code, job_type, user_id, $2, $2
     FROM booking_assignments WHERE booking_code = $1
     ON CONFLICT (booking_code, type) DO NOTHING`,
    [code, now],
  );
  const { rows } = await q.query('SELECT * FROM jobs WHERE booking_code = $1 ORDER BY type', [
    code,
  ]);
  return rows.map(toJob);
}

/**
 * Stores the staff chosen for a booking, replacing an earlier choice: one row per job type given
 * (no `makeup` for a booking without make-up, PO 32). The endpoint has checked who may do which
 * job. Jobs are only created once the booking is `Đã đặt lịch`: for a booking waiting for its
 * deposit this creates none; for a booked one it also creates the missing jobs.
 *
 * Called by: booking creation (Yến).
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient, now?: () => Date }} ctx
 * @param {{ code: string }} booking
 * @param {Assignments} assignments
 * @returns {Promise<object[]>} the jobs of the booking (`jobId`, `bookingCode`, `type`, `userId`,
 *   `status`), `[]` while it waits for its deposit
 * @throws {AppError} 404 `NOT_FOUND` for an unknown booking
 */
export async function createJobsForBooking(ctx, booking, assignments) {
  return inTransaction(ctx.db, async (q) => {
    const row = await lockBooking(q, booking.code);
    await q.query('DELETE FROM booking_assignments WHERE booking_code = $1', [row.code]);
    for (const type of JOB_TYPES.filter((t) => assignments[t])) {
      await q.query(
        'INSERT INTO booking_assignments (booking_code, job_type, user_id) VALUES ($1, $2, $3)',
        [row.code, type, assignments[type]],
      );
    }
    if (row.status !== 'Đã đặt lịch') return [];
    return createJobs(q, row.code, ctx.now?.() ?? new Date());
  });
}

/**
 * Called when the deposit succeeds and the booking becomes `Đã đặt lịch` (R4): gives each person
 * chosen at booking creation their job, status `Chưa bắt đầu`, so that it shows in "Việc của tôi".
 * Safe to call twice: a job that exists is not created again (a payment result applied twice, R8).
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient, now?: () => Date }} ctx
 * @param {{ code: string }} booking
 * @returns {Promise<object[]>} the jobs of the booking
 * @throws {AppError} 404 `NOT_FOUND`; 409 `INVALID_STATUS` unless the booking is `Đã đặt lịch`
 */
export async function assignStaff(ctx, booking) {
  return inTransaction(ctx.db, async (q) => {
    const row = await lockBooking(q, booking.code);
    if (row.status !== 'Đã đặt lịch') {
      throw new AppError(409, 'INVALID_STATUS', 'Chỉ giao việc khi booking đã đặt lịch.');
    }
    return createJobs(q, row.code, ctx.now?.() ?? new Date());
  });
}
