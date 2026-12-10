import { vnIso } from '../time.js';

export async function summaries(db, id = null) {
  return (
    await db.query(
      `SELECT c.*, u.name AS customer_name, b.code AS booking_code
    FROM conversations c JOIN users u ON u.id=c.customer_id
    LEFT JOIN bookings b ON b.conversation_id=c.id
    WHERE ($1::text IS NULL OR c.id=$1) ORDER BY c.id COLLATE "C"`,
      [id],
    )
  ).rows;
}
export async function proposals(db, id) {
  return (await db.query('SELECT * FROM proposals WHERE conversation_id=$1', [id])).rows;
}
export async function messages(db, id) {
  return (await db.query('SELECT * FROM messages WHERE conversation_id=$1 ORDER BY seq', [id]))
    .rows;
}
export async function resourceRows(db) {
  return (await db.query('SELECT key, name, jobs FROM resources')).rows;
}
export async function packageRow(db, id) {
  return (await db.query('SELECT * FROM packages WHERE id=$1', [id])).rows[0];
}
export async function appendReply(db, id, userId, now, text) {
  await db.query(
    `INSERT INTO messages(id,conversation_id,sender_id,sent_at,kind,text)
    VALUES ('msg-' || nextval('message_number_seq'),$1,$2,$3,'text',$4)`,
    [id, userId, now, text],
  );
}
export function proposalView(p, resources) {
  const keys = [...new Set(p.items.flatMap((i) => i.resources))];
  return {
    proposalId: p.id,
    status: p.status,
    invalidationReason: p.invalidation_reason ?? null,
    invalidatedAt: p.invalidated_at ? vnIso(p.invalidated_at) : null,
    packageId: p.package_id,
    package: p.package_name,
    price: p.price,
    editedPhotos: p.edited_photos,
    makeupRequired: p.makeup_required,
    extras: p.extras,
    ...(p.headcount === null ? {} : { headcount: p.headcount }),
    items: p.items,
    resourceDetails: keys.map((id) => ({
      id,
      name: resources.find((r) => r.key === id)?.name ?? null,
    })),
  };
}
export function messageView(m, offers) {
  const common = {
    messageId: m.id,
    senderId: m.sender_id,
    sentAt: vnIso(m.sent_at),
    kind: m.kind,
    text: m.text,
  };
  if (m.kind === 'bookingRequest') return { ...common, request: m.request };
  if (m.kind === 'proposalAnswer')
    return { ...common, proposalId: m.proposal_id, decision: m.decision };
  if (m.kind === 'proposal') {
    const { status: _status, ...payload } = offers.get(m.proposal_id);
    return { ...common, ...payload };
  }
  return common;
}
