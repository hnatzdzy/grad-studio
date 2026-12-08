// SQL of docs/api/staff-jobs.md: the jobs and the milestones they show. Every value from a request
// is a parameter. `q` is the pool or the client of an open transaction.

/** One job, or null. */
export async function findJob(q, jobId) {
  const { rows } = await q.query(
    'SELECT id, booking_code, type, user_id, status FROM jobs WHERE id = $1',
    [jobId],
  );
  return rows[0] ?? null;
}

/** Locks one job row (after its booking, see repositories/gallery.js) and reads it. */
export async function lockJob(q, jobId) {
  const { rows } = await q.query(
    'SELECT id, booking_code, type, user_id, status FROM jobs WHERE id = $1 FOR UPDATE',
    [jobId],
  );
  return rows[0] ?? null;
}

/** The jobs of one staff member. */
export async function jobsOfUser(q, userId) {
  const { rows } = await q.query(
    'SELECT id, booking_code, type, user_id, status FROM jobs WHERE user_id = $1',
    [userId],
  );
  return rows;
}

export async function setJobStatus(q, jobId, status, at) {
  await q.query('UPDATE jobs SET status = $2, updated_at = $3 WHERE id = $1', [jobId, status, at]);
}

/**
 * The milestones of a booking with their resources: `{ position, start_at, end_at, resources:
 * [{ key, name, user_id }] }`, in order.
 */
export async function milestonesOf(q, code) {
  const { rows } = await q.query(
    `SELECT i.position, i.start_at, i.end_at,
            COALESCE(json_agg(json_build_object('key', r.key, 'name', r.name, 'user_id', r.user_id)
                              ORDER BY r.position) FILTER (WHERE r.key IS NOT NULL), '[]') AS resources
     FROM booking_items i
     LEFT JOIN booking_item_resources ir ON ir.item_id = i.id
     LEFT JOIN resources r ON r.key = ir.resource
     WHERE i.booking_code = $1
     GROUP BY i.id
     ORDER BY i.position`,
    [code],
  );
  return rows;
}
