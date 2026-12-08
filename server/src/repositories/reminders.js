import { vnIso } from '../time.js';
export async function ownReminders(db, customerId) {
  const { rows } = await db.query(
    "SELECT r.* FROM reminders r JOIN bookings b ON b.code = r.booking_code WHERE b.customer_id = $1 AND b.status <> 'Đã hủy' AND r.replaced_at IS NULL ORDER BY r.send_at, r.id",
    [customerId],
  );
  return rows.map((r) => ({
    id: r.id,
    bookingCode: r.booking_code,
    milestone: r.milestone,
    sendAt: vnIso(r.send_at),
    channels: r.channels,
    emailStatus: r.email_status,
  }));
}
