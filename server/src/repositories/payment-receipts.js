// One statement sees a consistent snapshot. This path never expires pending attempts.
export async function readReceipts(db, code, user) {
  const { rows } = await db.query(
    `SELECT b.code,b.status AS booking_status,b.package_name,u.name,
 p.id,p.provider,p.type,p.amount,p.settled_at,p.gateway_ref,p.gateway_response
 FROM bookings b JOIN users u ON u.id=b.customer_id
 LEFT JOIN payments p ON p.booking_code=b.code AND p.status='Đã thanh toán'
 AND p.settled_at IS NOT NULL AND p.gateway_ref IS NOT NULL
 AND p.amount=CASE WHEN p.type='deposit' THEN b.deposit ELSE b.remaining END
 WHERE b.code=$1 AND (b.customer_id=$2 OR $3='admin')
 ORDER BY p.settled_at,p.id`,
    [code, user.id, user.role],
  );
  return rows;
}
export async function exists(db, code) {
  return (await db.query('SELECT 1 FROM bookings WHERE code=$1', [code])).rowCount > 0;
}
