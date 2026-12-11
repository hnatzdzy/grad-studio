// One SELECT gives a coherent read snapshot even while an Admin edits the booking.
// Deliberately do not call the detail service: exporting must not expire payments.
export async function findCalendarBooking(db, code) {
  const { rows } = await db.query(
    `SELECT b.code, b.customer_id, b.status, b.makeup_required,
       COALESCE((SELECT jsonb_agg(jsonb_build_object(
         'position', i.position, 'start', i.start_at, 'end', i.end_at,
         'rooms', COALESCE((SELECT jsonb_agg(r.name ORDER BY r.key)
           FROM booking_item_resources ir JOIN resources r ON r.key = ir.resource
           WHERE ir.item_id = i.id AND r.key LIKE 'room:%'), '[]'::jsonb)
       ) ORDER BY i.position) FROM booking_items i WHERE i.booking_code = b.code), '[]'::jsonb) AS items
     FROM bookings b WHERE b.code = $1`,
    [code],
  );
  return rows[0];
}
