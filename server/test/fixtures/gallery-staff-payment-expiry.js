// Fixture of gallery-staff-payment-expiry.test.js (Hằng). Test code only: the server never calls
// it. The payment itself is created through POST /api/payments; this only moves the stored gateway
// deadline of that one attempt into the past, as if the real time had run past it, so no test waits
// in real time and no sandbox is contacted. Parameterised SQL, scoped to one payment of one booking.

/**
 * Moves a real gateway attempt's deadline to `minutesAgo` minutes before the database's current
 * time. Three fields move together so the row stays consistent with what the server writes for a
 * real attempt (payments.md: the stored gateway deadline is the attempt's `expiresAt`):
 * - the gateway deadline and `expires_at`, to the same past instant;
 * - `created_at`, by the same amount, so the attempt keeps its original lifetime.
 * The checkout URL stored with the attempt keeps its original `vnp_ExpireDate`; neither the
 * gallery nor the staff jobs read it. The status, `settled_at` and the gateway response are not
 * touched: a paid attempt stays paid.
 * @param {import('pg').Pool} db
 * @param {string} code the booking the payment must belong to
 * @param {string} paymentId
 * @param {{ minutesAgo?: number }} [options]
 * @returns {Promise<{ expiresAt: Date, status: string }>}
 */
export async function moveGatewayDeadlineToPast(db, code, paymentId, { minutesAgo = 1 } = {}) {
  const { rows } = await db.query(
    `UPDATE payments
     SET created_at = created_at - (gateway_expires_at - (now() - make_interval(mins => $3))),
         expires_at = now() - make_interval(mins => $3),
         gateway_expires_at = now() - make_interval(mins => $3)
     WHERE id = $1 AND booking_code = $2 AND gateway_expires_at IS NOT NULL
     RETURNING expires_at, status`,
    [paymentId, code, minutesAgo],
  );
  if (rows.length !== 1) {
    throw new Error(`moveGatewayDeadlineToPast: no gateway attempt ${paymentId} of ${code}`);
  }
  return { expiresAt: rows[0].expires_at, status: rows[0].status };
}
