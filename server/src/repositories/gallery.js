// SQL of docs/api/gallery.md and the parts of docs/api/staff-jobs.md that read the same records:
// previews, the saved choice, the editing record and the remaining payments. Every value from a
// request is a parameter. `q` is the pool or the client of an open transaction.
import { gatewayDeadline, paymentExpired } from '../gateway-deadline.js';

const BOOKING_SELECT = `
  SELECT b.code, b.customer_id, u.name AS customer_name, b.conversation_id, b.status,
         b.package_id, b.package_name, b.shoot_type, b.extras, b.edited_photos, b.remaining,
         b.final_link
  FROM bookings b JOIN users u ON u.id = b.customer_id
  WHERE b.code = $1`;

/** @returns {Promise<object | null>} the booking with its customer's name */
export async function findBooking(q, code) {
  return (await q.query(BOOKING_SELECT, [code])).rows[0] ?? null;
}

/**
 * Locks the booking row for the rest of the transaction, then reads it. Lock order of this
 * resource, always: the booking row first, then its job rows, then its choice and editing rows.
 * @returns {Promise<object | null>}
 */
export async function lockBooking(q, code) {
  const locked = await q.query('SELECT code FROM bookings WHERE code = $1 FOR UPDATE', [code]);
  if (locked.rowCount === 0) return null;
  return findBooking(q, code);
}

/** The booking's previews, oldest first (the number counts uploads). */
export async function listPreviews(q, code) {
  const { rows } = await q.query(
    `SELECT id, booking_code, number, uploaded_at FROM previews
     WHERE booking_code = $1 ORDER BY number`,
    [code],
  );
  return rows;
}

/**
 * The saved choice, or null when none is saved: `{ savedAt, version, photos: [{ photoId, note,
 * editStatus }] }` in the saved order.
 */
export async function readSelection(q, code) {
  const head = (
    await q.query('SELECT saved_at, version FROM photo_selections WHERE booking_code = $1', [code])
  ).rows[0];
  if (!head) return null;
  const { rows } = await q.query(
    `SELECT photo_id, note, edit_status FROM selection_photos
     WHERE booking_code = $1 ORDER BY position`,
    [code],
  );
  return {
    savedAt: head.saved_at,
    version: head.version,
    photos: rows.map((r) => ({ photoId: r.photo_id, note: r.note, editStatus: r.edit_status })),
  };
}

/**
 * Replaces the saved choice as a whole. A new version is counted from the previous one.
 * @param {{ photoId: string, note: string | null, editStatus: string }[]} photos
 */
export async function replaceSelection(q, code, photos, savedAt) {
  await q.query(
    `INSERT INTO photo_selections (booking_code, saved_at, version) VALUES ($1, $2, 1)
     ON CONFLICT (booking_code)
     DO UPDATE SET saved_at = EXCLUDED.saved_at, version = photo_selections.version + 1`,
    [code, savedAt],
  );
  await q.query('DELETE FROM selection_photos WHERE booking_code = $1', [code]);
  for (const [position, p] of photos.entries()) {
    await q.query(
      `INSERT INTO selection_photos (booking_code, photo_id, position, note, edit_status)
       VALUES ($1, $2, $3, $4, $5)`,
      [code, p.photoId, position, p.note, p.editStatus],
    );
  }
}

/**
 * The remaining payments of a booking, oldest first, each with `expired`: whether it is still
 * `Chờ thanh toán` but has reached an expiry condition of payments.md, decided by Vy's
 * `paymentExpired` exactly as the payment endpoints decide it: the business deadline against
 * `now`, the app's clock, and the gateway deadline (the stored one, or for a VNPay attempt without
 * it the deadline of its trusted stored checkout URL) against `realNow`, the actual time the
 * caller captured. At the deadline exactly it is expired. `deadline` is the instant that ends it
 * as the payment side names it (`gatewayDeadline ?? expires_at`). The gateway columns are read
 * only for that decision and are not returned. Nothing is written.
 * @param {import('pg').Pool | import('pg').PoolClient} q
 * @param {string} code
 * @param {Date} now the app's clock
 * @param {Date} realNow the actual time
 */
export async function remainingPayments(q, code, now, realNow) {
  const { rows } = await q.query(
    `SELECT id, booking_code, type, amount, status, created_at, expires_at, settled_at,
       provider, gateway_expires_at, gateway_response
     FROM payments WHERE booking_code = $1 AND type = 'remaining' ORDER BY created_at, id`,
    [code],
  );
  return rows.map(({ provider, gateway_expires_at, gateway_response, ...row }) => {
    const gateway = { provider, gateway_expires_at, gateway_response, expires_at: row.expires_at };
    return {
      ...row,
      expired: row.status === 'Chờ thanh toán' && paymentExpired(gateway, now, realNow),
      deadline: gatewayDeadline(gateway) ?? row.expires_at,
    };
  });
}

/** The jobs of a booking: `{ id, type, user_id, status }`. */
export async function jobsOf(q, code) {
  const { rows } = await q.query(
    'SELECT id, type, user_id, status FROM jobs WHERE booking_code = $1 ORDER BY type',
    [code],
  );
  return rows;
}

/** The editing record, with the due date as `YYYY-MM-DD`, or null. */
export async function readEditing(q, code) {
  const { rows } = await q.query(
    `SELECT to_char(due_date, 'YYYY-MM-DD') AS due_date, reported_at, reported_by, handoff_url,
            handoff_at, handoff_by, report_version
     FROM editing_records WHERE booking_code = $1`,
    [code],
  );
  return rows[0] ?? null;
}

/** Makes sure the editing record exists, so the next update has a row. */
async function ensureEditing(q, code) {
  await q.query(
    'INSERT INTO editing_records (booking_code) VALUES ($1) ON CONFLICT (booking_code) DO NOTHING',
    [code],
  );
}

export async function setDueDate(q, code, dueDate) {
  await ensureEditing(q, code);
  await q.query('UPDATE editing_records SET due_date = $2 WHERE booking_code = $1', [
    code,
    dueDate,
  ]);
}

/**
 * Clears the completion report, its version and the hand-off candidate (a reopening or a changed
 * choice).
 */
export async function clearReport(q, code) {
  await q.query(
    `UPDATE editing_records SET reported_at = NULL, reported_by = NULL, handoff_url = NULL,
       handoff_at = NULL, handoff_by = NULL, report_version = NULL
     WHERE booking_code = $1`,
    [code],
  );
}

/**
 * Records the completion report, and the hand-off candidate when one is given. `version` is the
 * version of the editing data once this report is written (the caller counts it in the same
 * transaction), kept so a later retry can prove nothing changed after the report.
 */
export async function recordReport(q, code, { at, by, handoffUrl, version }) {
  await ensureEditing(q, code);
  if (handoffUrl === undefined) {
    await q.query(
      `UPDATE editing_records SET reported_at = $2, reported_by = $3, report_version = $4
       WHERE booking_code = $1`,
      [code, at, by, version],
    );
  } else {
    await q.query(
      `UPDATE editing_records SET reported_at = $2, reported_by = $3, report_version = $4,
         handoff_url = $5, handoff_at = $2, handoff_by = $3
       WHERE booking_code = $1`,
      [code, at, by, version, handoffUrl],
    );
  }
}

/** Sets the editing status of each chosen photo given as `{ photoId, status }`. */
export async function setEditStatuses(q, code, changes) {
  for (const { photoId, status } of changes) {
    await q.query(
      'UPDATE selection_photos SET edit_status = $3 WHERE booking_code = $1 AND photo_id = $2',
      [code, photoId, status],
    );
  }
}

/** Sets one editing status on every chosen photo of a booking (PO 26 whole-job moves). */
export async function setAllEditStatuses(q, code, status) {
  await q.query('UPDATE selection_photos SET edit_status = $2 WHERE booking_code = $1', [
    code,
    status,
  ]);
}

/** Counts one more version of the editing data (kept on the choice record). */
export async function bumpVersion(q, code) {
  await q.query('UPDATE photo_selections SET version = version + 1 WHERE booking_code = $1', [
    code,
  ]);
}

/** `Nhận ảnh`: the booking is completed. The conversation is moved by Vy's core in the same step. */
export async function completeBooking(q, code, at) {
  await q.query("UPDATE bookings SET status = 'Hoàn thành', completed_at = $2 WHERE code = $1", [
    code,
    at,
  ]);
}

/** One preview with the customer of its booking, or null. */
export async function findPreview(q, photoId) {
  const { rows } = await q.query(
    `SELECT p.id, p.booking_code, p.file_name, p.content_type, p.size_bytes, b.customer_id
     FROM previews p JOIN bookings b ON b.code = p.booking_code WHERE p.id = $1`,
    [photoId],
  );
  return rows[0] ?? null;
}

/** Whether a staff member holds the shoot or the edit job of a booking. */
export async function holdsShootOrEdit(q, code, userId) {
  const { rowCount } = await q.query(
    `SELECT 1 FROM jobs WHERE booking_code = $1 AND user_id = $2 AND type IN ('shoot', 'edit')`,
    [code, userId],
  );
  return rowCount > 0;
}

/** The next preview number of a booking. Call with the booking locked. */
export async function nextPreviewNumber(q, code) {
  const { rows } = await q.query(
    'SELECT COALESCE(MAX(number), 0) + 1 AS next FROM previews WHERE booking_code = $1',
    [code],
  );
  return rows[0].next;
}

export async function insertPreview(q, preview) {
  const { rows } = await q.query(
    `INSERT INTO previews (id, booking_code, number, file_name, content_type, size_bytes,
       uploaded_by, uploaded_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, booking_code, number, uploaded_at`,
    [
      preview.id,
      preview.code,
      preview.number,
      preview.fileName,
      preview.contentType,
      preview.size,
      preview.uploadedBy,
      preview.uploadedAt,
    ],
  );
  return rows[0];
}
