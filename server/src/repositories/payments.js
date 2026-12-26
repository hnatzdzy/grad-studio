import { vnIso } from '../time.js';
import { vnpayDeadline, paymentExpired } from '../gateway-deadline.js';

export const toPayment = (p) => ({
  id: p.id,
  bookingCode: p.booking_code,
  type: p.type,
  amount: p.amount,
  status: p.status,
  createdAt: vnIso(p.created_at),
  expiresAt: vnIso(p.expires_at),
  settledAt: p.settled_at ? vnIso(p.settled_at) : null,
});

export async function lockBooking(db, code) {
  return (await db.query('SELECT * FROM bookings WHERE code = $1 FOR UPDATE', [code])).rows[0];
}
export async function findPayment(db, id) {
  return (
    await db.query(
      'SELECT p.*, b.customer_id, b.status AS booking_status FROM payments p JOIN bookings b ON b.code = p.booking_code WHERE p.id = $1',
      [id],
    )
  ).rows[0];
}
export async function byReference(db, provider, reference) {
  return (
    await db.query(
      'SELECT id, booking_code FROM payments WHERE provider = $1 AND gateway_ref = $2',
      [provider, reference],
    )
  ).rows[0];
}
export async function lockPayment(db, id) {
  return (await db.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [id])).rows[0];
}

// The caller holds the booking lock until it commits the new attempt.
export async function liveAttempt(db, bookingCode, type, appNow, realNow) {
  const { rows } = await db.query(
    "SELECT * FROM payments WHERE booking_code = $1 AND type = $2 AND status = 'Chờ thanh toán' ORDER BY created_at DESC, id DESC",
    [bookingCode, type],
  );
  return rows.find((payment) => !paymentExpired(payment, appNow, realNow));
}
export async function expireOwned(db, userId, now, realNow = new Date()) {
  const { rows } = await db.query(
    "SELECT p.* FROM payments p JOIN bookings b ON b.code = p.booking_code WHERE b.customer_id = $1 AND p.status = 'Chờ thanh toán'",
    [userId],
  );
  const ids = rows.filter((p) => paymentExpired(p, now, realNow)).map((p) => p.id);
  if (!ids.length) return;
  await db.query(
    "UPDATE payments p SET status = 'Thất bại', settled_at = p.expires_at FROM bookings b WHERE b.code = p.booking_code AND b.customer_id = $1 AND p.status = 'Chờ thanh toán' AND p.id = ANY($2::text[])",
    [userId, ids],
  );
}
export async function expireOne(db, id, now, realNow = new Date()) {
  const payment = (await db.query('SELECT * FROM payments WHERE id = $1', [id])).rows[0];
  if (!payment || payment.status !== 'Chờ thanh toán' || !paymentExpired(payment, now, realNow))
    return;
  return (
    await db.query(
      "UPDATE payments SET status = 'Thất bại', settled_at = expires_at WHERE id = $1 AND status = 'Chờ thanh toán' RETURNING *",
      [id],
    )
  ).rows[0];
}
export async function create(db, booking, type, amount, order, now) {
  const deadline = order.gatewayExpiresAt ?? vnpayDeadline(order.redirectUrl);
  if (!(deadline instanceof Date) || !Number.isFinite(deadline.getTime()))
    throw new Error('A real payment requires a gateway deadline');
  return (
    await db.query(
      "INSERT INTO payments (id, booking_code, type, amount, created_at, expires_at, gateway_ref, gateway_response, provider, gateway_expires_at) VALUES ('pay-' || nextval('payment_number_seq'), $1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *",
      [
        booking.code,
        type,
        amount,
        order.gatewayCreatedAt ?? now,
        deadline,
        order.reference,
        { redirectUrl: order.redirectUrl },
        order.provider,
        deadline,
      ],
    )
  ).rows[0];
}
export async function recordLateReceipt(db, id, fields) {
  return (
    await db.query(
      "UPDATE payments SET gateway_response = COALESCE(gateway_response, '{}'::jsonb) || jsonb_build_object('lateReceipt', $2::jsonb) WHERE id = $1 RETURNING *",
      [id, fields],
    )
  ).rows[0];
}
export async function mark(db, id, status, now, fields) {
  return (
    await db.query(
      'UPDATE payments SET status = $2, settled_at = $3, gateway_response = $4 WHERE id = $1 RETURNING *',
      [id, status, now, fields],
    )
  ).rows[0];
}
export async function paidPart(db, code, type) {
  return (
    (
      await db.query(
        "SELECT 1 FROM payments WHERE booking_code = $1 AND type = $2 AND status = 'Đã thanh toán'",
        [code, type],
      )
    ).rowCount > 0
  );
}
export async function savedSelection(db, code) {
  // Serialize with writers that lock the saved selection; a paid remaining locks it by contract.
  await db.query('SELECT booking_code FROM photo_selections WHERE booking_code = $1 FOR UPDATE', [
    code,
  ]);
  return (
    (await db.query('SELECT 1 FROM selection_photos WHERE booking_code = $1 LIMIT 1', [code]))
      .rowCount > 0
  );
}
export async function lockItems(db, code) {
  const { rows } = await db.query(
    'SELECT i.*, ARRAY(SELECT r.resource FROM booking_item_resources r WHERE r.item_id = i.id ORDER BY r.resource) AS resources FROM booking_items i WHERE i.booking_code = $1 ORDER BY i.position FOR UPDATE OF i',
    [code],
  );
  const keys = [...new Set(rows.flatMap((r) => r.resources))].sort();
  // Stable resource locks serialize different bookings competing for the same people/room. NO KEY
  // UPDATE, as in a reschedule (lockResources, repositories/bookings-admin.js): FOR UPDATE could
  // deadlock with the KEY SHARE locks a booking creation takes on the same rows.
  await db.query('SELECT key FROM resources WHERE key = ANY($1) ORDER BY key FOR NO KEY UPDATE', [
    keys,
  ]);
  return rows.map((r) => ({
    resources: r.resources,
    start: vnIso(r.start_at),
    end: vnIso(r.end_at),
  }));
}
export async function confirmBooking(db, code, now) {
  await db.query("UPDATE bookings SET status = 'Đã đặt lịch', booked_at = $2 WHERE code = $1", [
    code,
    now,
  ]);
}
