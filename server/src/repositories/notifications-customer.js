import { ownReminders } from './reminders.js';
import { vnIso } from '../time.js';

export async function list(db, customerId) {
  const reminders = await ownReminders(db, customerId);
  const { rows } = await db.query(
    'SELECT reminder_id, read_at FROM customer_notification_reads WHERE customer_id = $1',
    [customerId],
  );
  const reads = new Map(rows.map((row) => [row.reminder_id, vnIso(row.read_at)]));
  return reminders
    .map((r) => ({
      id: r.id,
      bookingCode: r.bookingCode,
      message: r.milestone,
      at: r.sendAt,
      readAt: reads.get(r.id) ?? null,
    }))
    .sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}

// Lock the owned booking/reminder rows so cancel/replacement cannot race a read receipt.
export async function lockVisible(q, customerId, ids) {
  const { rows } = await q.query(
    `SELECT r.id FROM reminders r JOIN bookings b ON b.code = r.booking_code
     WHERE b.customer_id = $1 AND b.status <> 'Đã hủy' AND r.replaced_at IS NULL
       AND r.id = ANY($2::text[]) ORDER BY b.code, r.id FOR UPDATE OF b, r`,
    [customerId, ids],
  );
  return rows;
}
export async function mark(q, customerId, ids, at) {
  await q.query(
    `INSERT INTO customer_notification_reads (customer_id, reminder_id, read_at)
     SELECT $1, unnest($2::text[]), $3 ON CONFLICT DO NOTHING`,
    [customerId, ids, at],
  );
}
