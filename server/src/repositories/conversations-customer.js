// SQL of docs/api/conversations-customer.md. Every value from a request is a parameter. `q` is the
// pool or the client of an open transaction.

// The stable key that serialises the routing of one customer's messages, also when she has no
// thread to lock yet: a transaction-scoped advisory lock on a key made from her user id. Two
// requests of the same customer cannot both see "no open thread" and both open one.
const ROUTING_LOCK_PREFIX = 'gradstudio:customer-conversations:';

/**
 * Takes the routing lock of a customer, then locks every thread of hers in id order. Order of
 * locks, always: this advisory lock first, then the customer's conversation rows by id. Vy's
 * answerProposal and the booking creation lock one conversation row only, so no cycle can form.
 * @param {import('pg').PoolClient} q
 * @param {string} customerId
 */
export async function lockCustomerThreads(q, customerId) {
  await q.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [
    ROUTING_LOCK_PREFIX + customerId,
  ]);
  await q.query('SELECT id FROM conversations WHERE customer_id = $1 ORDER BY id FOR UPDATE', [
    customerId,
  ]);
}

/** @returns {Promise<{ id: string, customer_id: string } | null>} */
export async function findConversation(q, conversationId) {
  const { rows } = await q.query('SELECT id, customer_id FROM conversations WHERE id = $1', [
    conversationId,
  ]);
  return rows[0] ?? null;
}

// One row per thread: the summary columns and the time of its latest message.
const SUMMARY_SELECT = `
  SELECT c.id, c.customer_id, u.name AS customer_name, c.status, c.current_proposal_id,
         b.code AS booking_code, lm.sent_at AS last_sent_at, lm.seq AS last_seq
  FROM conversations c
  JOIN users u ON u.id = c.customer_id
  LEFT JOIN bookings b ON b.conversation_id = c.id
  LEFT JOIN LATERAL (
    SELECT m.sent_at, m.seq FROM messages m WHERE m.conversation_id = c.id
    ORDER BY m.sent_at DESC, m.seq DESC LIMIT 1
  ) lm ON true`;

/** A customer's threads, latest message first, then by conversationId. */
export async function listThreads(q, customerId) {
  const { rows } = await q.query(
    `${SUMMARY_SELECT}
     WHERE c.customer_id = $1
     ORDER BY lm.sent_at DESC NULLS LAST, lm.seq DESC NULLS LAST, c.id`,
    [customerId],
  );
  return rows;
}

export async function getThread(q, conversationId) {
  const { rows } = await q.query(`${SUMMARY_SELECT} WHERE c.id = $1`, [conversationId]);
  return rows[0] ?? null;
}

/** Proposals by id, for the current proposals of a list of threads. */
export async function proposalsByIds(q, ids) {
  if (ids.length === 0) return [];
  const { rows } = await q.query('SELECT * FROM proposals WHERE id = ANY($1::text[])', [ids]);
  return rows;
}

export async function proposalsOf(q, conversationId) {
  const { rows } = await q.query('SELECT * FROM proposals WHERE conversation_id = $1', [
    conversationId,
  ]);
  return rows;
}

/** Messages of a thread, oldest first (seq is the order of the chat). */
export async function messagesOf(q, conversationId) {
  const { rows } = await q.query(
    `SELECT id, sender_id, sent_at, kind, text, request, proposal_id, decision
     FROM messages WHERE conversation_id = $1 ORDER BY seq`,
    [conversationId],
  );
  return rows;
}

/** @returns {Promise<object | null>} the catalogue row of a package */
export async function findPackage(q, packageId) {
  const { rows } = await q.query(
    `SELECT id, name, shoot_type, pricing, headcount_min, headcount_max
     FROM packages WHERE id = $1`,
    [packageId],
  );
  return rows[0] ?? null;
}

/** @returns {Promise<string[]>} the names of the catalogue's shared extras list */
export async function extraNames(q) {
  const { rows } = await q.query('SELECT name FROM extras');
  return rows.map((r) => r.name);
}

/** A new thread of a customer: `Chưa trả lời`, no proposal. @returns {Promise<string>} its id */
export async function createConversation(q, customerId, now) {
  const { rows } = await q.query(
    `INSERT INTO conversations (id, customer_id, status, created_at, current_proposal_id)
     VALUES ('conv-' || nextval('conversation_number_seq'), $1, 'Chưa trả lời', $2, NULL)
     RETURNING id`,
    [customerId, now],
  );
  return rows[0].id;
}

/** Appends a `text` or `bookingRequest` message. @returns {Promise<string>} its id */
export async function insertMessage(q, { conversationId, senderId, sentAt, kind, text, request }) {
  const { rows } = await q.query(
    `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, request)
     VALUES ('msg-' || nextval('message_number_seq'), $1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [conversationId, senderId, sentAt, kind, text, request ? JSON.stringify(request) : null],
  );
  return rows[0].id;
}
