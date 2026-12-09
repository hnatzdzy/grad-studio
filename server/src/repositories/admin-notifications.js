// Read one snapshot so that jobs, payments and their booking statuses agree in the feed.
export async function notificationEvents(db, adminId) {
  return (
    await db.query(
      `
    SELECT events.*, receipt.read_at FROM (
    SELECT 'ntf-' || c.id AS id, 'conversationUnanswered' AS kind, max(m.sent_at) AS at,
           null::text AS booking, c.id AS conversation, u.name, null::text AS detail,
           null::integer AS amount, null::timestamptz AS deadline,
           null::timestamptz AS gateway_deadline, null::text AS legacy_url
    FROM conversations c JOIN messages m ON m.conversation_id=c.id
    JOIN users u ON u.id=c.customer_id
    WHERE c.status='Chưa trả lời' GROUP BY c.id, u.name
    UNION ALL
    SELECT 'ntf-' || m.id, CASE m.decision WHEN 'accepted' THEN 'proposalAccepted' ELSE 'proposalDeclined' END,
           m.sent_at, b.code, c.id, u.name, p.items->0->>'start', null, null, null, null
    FROM messages m JOIN conversations c ON c.id=m.conversation_id
    JOIN proposals p ON p.id=m.proposal_id AND p.conversation_id=c.id
    JOIN users u ON u.id=c.customer_id LEFT JOIN bookings b ON b.conversation_id=c.id
    WHERE m.kind='proposalAnswer'
    UNION ALL
    SELECT 'ntf-' || p.id,
           CASE WHEN p.status='Chờ thanh toán' THEN 'pending'
                WHEN p.status='Thất bại' THEN 'paymentFailed'
                WHEN p.type='remaining' THEN 'remainingPaid'
                WHEN b.status='Chờ cọc 30%' THEN 'depositPaidSlotTaken' ELSE 'depositPaid' END,
           p.settled_at, b.code, null, u.name, p.type, p.amount, p.expires_at, p.gateway_expires_at,
           CASE WHEN p.provider='vnpay' AND p.gateway_expires_at IS NULL AND p.status='Chờ thanh toán'
                THEN p.gateway_response->>'redirectUrl' END
    FROM payments p JOIN bookings b ON b.code=p.booking_code JOIN users u ON u.id=b.customer_id
    UNION ALL
    SELECT 'ntf-previews-' || p.booking_code, 'previewsUploaded', max(p.uploaded_at),
           p.booking_code, null, u.name, null, count(*)::integer, null, null, null
    FROM previews p JOIN booking_assignments a ON a.booking_code=p.booking_code AND a.job_type='shoot'
    JOIN users u ON u.id=a.user_id GROUP BY p.booking_code, u.name
    UNION ALL
    SELECT 'ntf-editing-' || j.id, 'editingCompleted', e.reported_at, e.booking_code, null,
           u.name, null, (SELECT count(*)::integer FROM selection_photos s WHERE s.booking_code=e.booking_code),
           null, null, null
    FROM editing_records e JOIN jobs j ON j.booking_code=e.booking_code AND j.type='edit'
    JOIN users u ON u.id=e.reported_by WHERE e.reported_at IS NOT NULL
    ) events LEFT JOIN admin_notification_reads receipt
      ON receipt.notification_id=events.id AND receipt.admin_id=$1
  `,
      [adminId],
    )
  ).rows;
}

export async function recordRead(db, adminId, id, now) {
  const result = await db.query(
    'INSERT INTO admin_notification_reads (admin_id,notification_id,read_at) VALUES ($1,$2,$3) ON CONFLICT (admin_id,notification_id) DO NOTHING RETURNING read_at',
    [adminId, id, now],
  );
  if (result.rowCount) return result.rows[0].read_at;
  const existing = await db.query(
    'SELECT read_at FROM admin_notification_reads WHERE admin_id=$1 AND notification_id=$2',
    [adminId, id],
  );
  return existing.rows[0].read_at;
}
