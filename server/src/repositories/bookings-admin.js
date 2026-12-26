// SQL of docs/api/bookings-admin.md. Every query takes its values as parameters. The clash check,
// the money rules, the steps of a booking, the jobs and the reminders are Vy's shared functions;
// this file only reads and writes the rows of a booking.
import { paymentExpired } from '../gateway-deadline.js';

/**
 * Locks a conversation for the rest of the transaction, so two creations from it run one after
 * the other. The booking is read by a later statement: under READ COMMITTED that statement sees a
 * booking another transaction committed while this one waited for the lock.
 * @param {import('pg').PoolClient} q
 * @param {string} id
 */
export async function lockConversation(q, id) {
  const conversation = (
    await q.query(
      'SELECT id, customer_id, status, current_proposal_id FROM conversations WHERE id = $1 FOR UPDATE',
      [id],
    )
  ).rows[0];
  if (!conversation) return null;
  const booking = (await q.query('SELECT code FROM bookings WHERE conversation_id = $1', [id]))
    .rows[0];
  return { ...conversation, booking_code: booking?.code ?? null };
}

/** @param {import('pg').PoolClient} q @param {string} id */
export async function proposalById(q, id) {
  return (await q.query('SELECT * FROM proposals WHERE id = $1', [id])).rows[0] ?? null;
}

/**
 * The accounts with these ids and, for staff that can be scheduled, their resource key and jobs.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string[]} ids
 * @returns {Promise<Map<string, { id: string, role: string, resource: string | null,
 *   jobs: string[] }>>}
 */
export async function staffByIds(db, ids) {
  const { rows } = await db.query(
    `SELECT u.id, u.role, r.key AS resource, COALESCE(r.jobs, '{}') AS jobs
     FROM users u LEFT JOIN resources r ON r.user_id = u.id
     WHERE u.id = ANY($1)`,
    [ids],
  );
  return new Map(rows.map((r) => [r.id, r]));
}

/** @returns {Promise<Map<string, string[]>>} the jobs of each resource key */
export async function resourceJobs(db, keys) {
  const { rows } = await db.query('SELECT key, jobs FROM resources WHERE key = ANY($1)', [keys]);
  return new Map(rows.map((r) => [r.key, r.jobs]));
}

/** @returns {Promise<string | null>} the shoot type of a catalogue package */
export async function shootTypeOf(db, packageId) {
  const { rows } = await db.query('SELECT shoot_type FROM packages WHERE id = $1', [packageId]);
  return rows[0]?.shoot_type ?? null;
}

/** Latest persisted extras under the shared conversation lock; null when no request supplies them. */
export async function latestRequestExtras(db, conversationId) {
  const { rows } = await db.query(
    `SELECT request FROM messages WHERE conversation_id = $1 AND kind = 'bookingRequest'
     ORDER BY seq DESC LIMIT 1`,
    [conversationId],
  );
  return rows[0]?.request?.extras ?? null;
}

/** @returns {Promise<string>} the next booking code, `GS-1025` on a fresh seed */
export async function nextBookingCode(q) {
  const { rows } = await q.query(
    "SELECT 'GS-' || lpad(nextval('booking_number_seq')::text, 4, '0') AS code",
  );
  return rows[0].code;
}

/**
 * Inserts a booking in `Chờ cọc 30%` with its milestones, in the order given.
 * @param {import('pg').PoolClient} q
 * @param {object} b
 */
export async function insertBooking(q, b) {
  await q.query(
    `INSERT INTO bookings (code, conversation_id, proposal_id, customer_id, created_by, package_id,
       package_name, shoot_type, price, deposit, remaining, edited_photos, extras, headcount,
       makeup_required, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'Chờ cọc 30%', $16)`,
    [
      b.code,
      b.conversationId,
      b.proposalId,
      b.customerId,
      b.createdBy,
      b.packageId,
      b.packageName,
      b.shootType,
      b.price,
      b.deposit,
      b.remaining,
      b.editedPhotos,
      b.extras,
      b.headcount,
      b.makeupRequired,
      b.createdAt,
    ],
  );
  for (const [position, item] of b.items.entries()) {
    const { rows } = await q.query(
      `INSERT INTO booking_items (booking_code, position, label, start_at, end_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [b.code, position, item.label, item.start, item.end],
    );
    for (const resource of item.resources) {
      await q.query('INSERT INTO booking_item_resources (item_id, resource) VALUES ($1, $2)', [
        rows[0].id,
        resource,
      ]);
    }
  }
}

/** Locks a booking row for the rest of the transaction. */
export async function lockBooking(q, code) {
  const { rows } = await q.query('SELECT * FROM bookings WHERE code = $1 FOR UPDATE', [code]);
  return rows[0] ?? null;
}

/**
 * The milestones of some bookings, in order, each with its resources in the order of the
 * resource list (people before rooms, as the availability list gives them).
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string[]} codes
 */
export async function itemsOf(db, codes) {
  const { rows } = await db.query(
    `SELECT i.booking_code, i.position, i.label, i.start_at, i.end_at,
       COALESCE(array_agg(r.resource ORDER BY res.position, r.resource)
         FILTER (WHERE r.resource IS NOT NULL), '{}') AS resources
     FROM booking_items i
     LEFT JOIN booking_item_resources r ON r.item_id = i.id
     LEFT JOIN resources res ON res.key = r.resource
     WHERE i.booking_code = ANY($1)
     GROUP BY i.id
     ORDER BY i.booking_code, i.position`,
    [codes],
  );
  return rows;
}

/**
 * Locks people and rooms for the rest of the transaction, in key order like the deposit's lockItems
 * (repositories/payments.js), so operations competing for one of them run one after the other.
 * NO KEY UPDATE conflicts with itself and with the deposit's FOR UPDATE, but not with the KEY SHARE
 * lock that inserting booking_item_resources takes through its foreign key: a booking creation
 * takes those in milestone order, and FOR UPDATE here could deadlock with it.
 * @param {import('pg').PoolClient} q
 * @param {string[]} keys
 */
export async function lockResources(q, keys) {
  await q.query('SELECT key FROM resources WHERE key = ANY($1) ORDER BY key FOR NO KEY UPDATE', [
    keys,
  ]);
}

/** Moves each milestone of a booking to its new time; position n gets times[n]. */
export async function updateItemTimes(q, code, times) {
  for (const [position, { start, end }] of times.entries()) {
    await q.query(
      'UPDATE booking_items SET start_at = $3, end_at = $4 WHERE booking_code = $1 AND position = $2',
      [code, position, start, end],
    );
  }
}

/** The status of the shoot or edit job of a booking, or null when there is no such job. */
export async function jobStatus(db, code, type) {
  const { rows } = await db.query('SELECT status FROM jobs WHERE booking_code = $1 AND type = $2', [
    code,
    type,
  ]);
  return rows[0]?.status ?? null;
}

/** The payments of a booking, oldest first. */
export async function paymentsOf(db, codes) {
  const { rows } = await db.query(
    `SELECT * FROM payments WHERE booking_code = ANY($1)
     ORDER BY created_at, substring(id from 5)::bigint`,
    [codes],
  );
  return rows;
}

/**
 * payments.md: a payment still `Chờ thanh toán` at its `expiresAt` (story clock) or at its real
 * gateway deadline (actual clock) counts as `Thất bại` from then on, settled at `expiresAt`, the
 * same condition as the payments repository, including its read-only legacy VNPay URL fallback.
 * The caller supplies one actual time captured after the booking lock, never transaction-start
 * CURRENT_TIMESTAMP. Recorded before a schedule or cancel write so stored rows match the answer.
 */
export async function expirePayments(q, code, now, realNow) {
  const expired = (await paymentsOf(q, [code]))
    .filter((p) => p.status === 'Chờ thanh toán' && paymentExpired(p, now, realNow))
    .map((p) => p.id);
  if (expired.length === 0) return;
  await q.query(
    `UPDATE payments SET status = 'Thất bại', settled_at = expires_at
     WHERE booking_code = $1 AND status = 'Chờ thanh toán'
       AND id = ANY($2::text[])`,
    [code, expired],
  );
}

export async function confirmBooking(q, code, now) {
  await q.query("UPDATE bookings SET status = 'Đã đặt lịch', booked_at = $2 WHERE code = $1", [
    code,
    now,
  ]);
}

export async function cancelBooking(q, code, now) {
  await q.query("UPDATE bookings SET status = 'Đã hủy', cancelled_at = $2 WHERE code = $1", [
    code,
    now,
  ]);
}

export async function setFinalLink(q, code, url) {
  await q.query('UPDATE bookings SET final_link = $2 WHERE code = $1', [code, url]);
}

/**
 * Everything a booking object of the contract shows, for one booking or for all of them, sorted by
 * booking number descending.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string | null} code
 */
export async function bookingRows(db, code) {
  const { rows: bookings } = await db.query(
    `SELECT b.*, u.name AS customer_name FROM bookings b JOIN users u ON u.id = b.customer_id
     WHERE $1::text IS NULL OR b.code = $1
     ORDER BY substring(b.code from 4)::bigint DESC`,
    [code],
  );
  const codes = bookings.map((b) => b.code);
  if (codes.length === 0) return { bookings };
  const items = await itemsOf(db, codes);
  const assignments = await db.query(
    'SELECT booking_code, job_type, user_id FROM booking_assignments WHERE booking_code = ANY($1)',
    [codes],
  );
  const jobs = await db.query(
    'SELECT booking_code, type, status FROM jobs WHERE booking_code = ANY($1)',
    [codes],
  );
  const payments = await paymentsOf(db, codes);
  const previews = await db.query(
    'SELECT DISTINCT booking_code FROM previews WHERE booking_code = ANY($1)',
    [codes],
  );
  const handoffs = await db.query(
    `SELECT booking_code, handoff_url, handoff_at, handoff_by FROM editing_records
       WHERE booking_code = ANY($1) AND handoff_url IS NOT NULL`,
    [codes],
  );
  const editing = await db.query(
    `SELECT booking_code, count(*)::int AS total,
            count(*) FILTER (WHERE edit_status = 'Đã xong')::int AS done
       FROM selection_photos WHERE booking_code = ANY($1) GROUP BY booking_code`,
    [codes],
  );
  const names = await db.query('SELECT key, name FROM resources');
  return {
    bookings,
    editing: editing.rows,
    items,
    assignments: assignments.rows,
    jobs: jobs.rows,
    payments,
    previews: previews.rows,
    handoffs: handoffs.rows,
    names: names.rows,
  };
}
