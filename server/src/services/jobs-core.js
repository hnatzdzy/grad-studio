// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): the jobs of the staff. Only the
// signatures exist in V1; the bodies are written in V2. Hằng's staff-jobs endpoints only change
// the status of a job and add previews; they never create a job.

/**
 * @typedef {object} Assignments staff account ids, as `POST /api/admin/bookings` takes them
 * @property {string} [makeup] only when the booking has make-up, for example `u-mai`
 * @property {string} shoot for example `u-tuan`
 * @property {string} edit for example `u-tuan`
 */

/**
 * Creates one job per assignment, status `Chưa bắt đầu`, with the milestone of that person. It is
 * safe to call twice: a job that exists is not created again.
 *
 * Called by: booking creation, to store the choices (Yến), and the deposit (through assignStaff).
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient }} ctx
 * @param {{ code: string }} booking
 * @param {Assignments} assignments
 * @returns {Promise<object[]>} the jobs, as docs/api/staff-jobs.md shows them
 */
export async function createJobsForBooking(_ctx, _booking, _assignments) {
  throw new Error('not implemented');
}

/**
 * Called when the deposit succeeds and the booking becomes `Đã đặt lịch` (R4): puts the staff
 * chosen at booking creation on their jobs, so that each of them sees the job in "Việc của tôi".
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient }} ctx
 * @param {{ code: string }} booking
 * @returns {Promise<object[]>} the jobs of the booking
 */
export async function assignStaff(_ctx, _booking) {
  throw new Error('not implemented');
}
