// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): the core of a conversation. Hằng
// (agreeing to a time), Yến (proposing a time, creating a booking) and Vy all write the same rows
// through these functions. Field names follow docs/api/conversations-admin.md and
// conversations-customer.md; statuses follow AGENTS.md §1 and PO 13, 18, 23.
import { inTransaction } from '../db.js';
import { AppError, forbidden, notFound, validationFailed } from '../errors.js';
import { vnParts } from '../time.js';

/**
 * @typedef {'Chưa trả lời' | 'Đang tư vấn' | 'Đã chốt lịch' | 'Hoàn thành'} ConversationStatus
 * @typedef {object} Ctx
 * @property {import('pg').Pool | import('pg').PoolClient} db a pool, or the client of an open
 *   transaction
 * @property {() => Date} now `app.locals.now`
 * @property {{ id: string, role: string }} user `req.user`: who proposes or answers
 */

const invalid = (message) => new AppError(409, 'INVALID_STATUS', message);
const missingConversation = () => notFound('Không tìm thấy hội thoại này.');

async function lockConversation(q, conversationId) {
  const { rows } = await q.query(
    `SELECT c.id, c.customer_id, c.status, c.current_proposal_id, b.code AS booking_code
     FROM conversations c LEFT JOIN bookings b ON b.conversation_id = c.id
     WHERE c.id = $1 FOR UPDATE OF c`,
    [conversationId],
  );
  return rows[0] ?? null;
}

// The price of a proposal: the package's for `fixed`, the package's times the head count for
// `perPerson` (catalogue.md, PO 14, 16). A head count is required for one and refused for the other.
function priceOf(pkg, headcount) {
  if (pkg.pricing === 'fixed') {
    if (headcount !== undefined && headcount !== null) {
      throw validationFailed({ headcount: 'Gói này tính giá cố định, không nhập số người.' });
    }
    return { price: pkg.price, headcount: null };
  }
  if (
    !Number.isInteger(headcount) ||
    headcount < pkg.headcount_min ||
    headcount > pkg.headcount_max
  ) {
    throw validationFailed({
      headcount: `Nhập số người là số nguyên từ ${pkg.headcount_min} đến ${pkg.headcount_max}.`,
    });
  }
  return { price: pkg.price * headcount, headcount };
}

function defaultProposalText(items) {
  const parts = items.map((it) => `${it.label} ${vnParts(it.start).time}–${vnParts(it.end).time}`);
  return `Studio đề xuất: ${parts.join(', ')} ngày ${vnParts(items[0].start).date}.`;
}

/**
 * Sends a new proposal. It replaces the current one: an earlier agreement no longer counts, the new
 * proposal is `pending`, the conversation goes back to `Đang tư vấn`, and the chat keeps the earlier
 * proposals. The package name, total price, photo count, extras and make-up are snapshotted here
 * from the catalogue and the customer's latest booking request, never taken from the caller.
 * Sending a proposal reserves no slot. Opening hours, clashes and the make-up staff are checked by
 * the endpoint before it calls this.
 *
 * @param {Ctx} ctx `ctx.user` is the Admin who proposes
 * @param {string} conversationId for example `conv-linh-pending`
 * @param {{ packageId: string, items: Array<{ label: string, resources: string[], start: string,
 *   end: string }>, headcount?: number, text?: string }} proposal
 * @returns {Promise<{ conversationId: string, proposalId: string, messageId: string,
 *   status: 'pending', price: number, editedPhotos: number, extras: string[],
 *   headcount: number | null, makeupRequired: boolean }>}
 * @throws {AppError} 404 `NOT_FOUND` for an unknown conversation or package; 409 `INVALID_STATUS`
 *   when the conversation has a booking or is finished; 400 `VALIDATION_FAILED` for the head count
 */
export async function proposeTime(ctx, conversationId, proposal) {
  return inTransaction(ctx.db, async (q) => {
    const conversation = await lockConversation(q, conversationId);
    if (!conversation) throw missingConversation();
    if (conversation.booking_code) {
      throw invalid('Hội thoại này đã có booking, không gửi đề xuất mới được.');
    }
    if (conversation.status === 'Hoàn thành') throw invalid('Hội thoại này đã hoàn thành.');

    const pkg = (await q.query('SELECT * FROM packages WHERE id = $1', [proposal.packageId]))
      .rows[0];
    if (!pkg) throw notFound('Không tìm thấy gói chụp này.');
    const { price, headcount } = priceOf(pkg, proposal.headcount);

    const request = (
      await q.query(
        `SELECT request FROM messages WHERE conversation_id = $1 AND kind = 'bookingRequest'
         ORDER BY seq DESC LIMIT 1`,
        [conversationId],
      )
    ).rows[0]?.request;
    const extras = Array.isArray(request?.extras) ? request.extras : [];
    const makeupRequired = pkg.includes_makeup || extras.includes('Trang điểm');

    const items = proposal.items.map(({ label, resources, start, end }) => ({
      label,
      resources,
      start,
      end,
    }));
    const { rows } = await q.query(
      "SELECT 'prop-' || nextval('proposal_number_seq') AS proposal_id, 'msg-' || nextval('message_number_seq') AS message_id",
    );
    const { proposal_id: proposalId, message_id: messageId } = rows[0];
    const now = ctx.now();
    await q.query(
      `INSERT INTO proposals (id, conversation_id, status, package_id, package_name, price,
         edited_photos, extras, headcount, makeup_required, items, created_by, created_at)
       VALUES ($1, $2, 'pending', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        proposalId,
        conversationId,
        pkg.id,
        pkg.name,
        price,
        pkg.edited_photos,
        extras,
        headcount,
        makeupRequired,
        JSON.stringify(items),
        ctx.user.id,
        now,
      ],
    );
    await q.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, proposal_id)
       VALUES ($1, $2, $3, $4, 'proposal', $5, $6)`,
      [
        messageId,
        conversationId,
        ctx.user.id,
        now,
        proposal.text ?? defaultProposalText(items),
        proposalId,
      ],
    );
    await q.query(
      "UPDATE conversations SET current_proposal_id = $2, status = 'Đang tư vấn' WHERE id = $1",
      [conversationId, proposalId],
    );
    return {
      conversationId,
      proposalId,
      messageId,
      status: 'pending',
      price,
      editedPhotos: pkg.edited_photos,
      extras,
      headcount,
      makeupRequired,
    };
  });
}

/**
 * The customer's answer to a proposal. Only the current `pending` proposal of the customer's own
 * conversation can be answered (PO 18): an answer for an older or already answered proposal changes
 * nothing. `accepted` moves the conversation to `Đã chốt lịch`; `declined` keeps `Đang tư vấn`.
 * The refusals, in this order, and the chat line are those of conversations-customer.md.
 *
 * @param {Ctx} ctx `ctx.user` is the customer who answers
 * @param {string} conversationId
 * @param {string} proposalId
 * @param {'accepted' | 'declined'} answer
 * @returns {Promise<{ conversationId: string, proposalId: string, messageId: string,
 *   decision: string, status: ConversationStatus }>}
 * @throws {AppError} 404 `NOT_FOUND` for an unknown conversation; 403 `FORBIDDEN` for one of
 *   another customer; 409 `INVALID_STATUS` when it has a booking or is finished; 404 `NOT_FOUND`
 *   for a proposal not in this conversation; 409 `INVALID_STATUS` when the proposal was replaced
 *   or is already answered
 */
export async function answerProposal(ctx, conversationId, proposalId, answer) {
  if (answer !== 'accepted' && answer !== 'declined') {
    throw new Error(`answerProposal: answer must be accepted or declined, got "${answer}"`);
  }
  return inTransaction(ctx.db, async (q) => {
    const conversation = await lockConversation(q, conversationId);
    if (!conversation) throw missingConversation();
    if (conversation.customer_id !== ctx.user.id) throw forbidden();
    if (conversation.booking_code || conversation.status === 'Hoàn thành') {
      throw invalid('Hội thoại này đã có booking, không thể trả lời đề xuất.');
    }
    const current = (
      await q.query('SELECT status FROM proposals WHERE id = $1 AND conversation_id = $2', [
        proposalId,
        conversationId,
      ])
    ).rows[0];
    if (!current) throw notFound('Không tìm thấy đề xuất này.');
    if (conversation.current_proposal_id !== proposalId) {
      throw invalid('Đề xuất này đã được thay bằng đề xuất mới.');
    }
    if (current.status !== 'pending') throw invalid('Bạn đã trả lời đề xuất này.');

    const now = ctx.now();
    const status = answer === 'accepted' ? 'Đã chốt lịch' : 'Đang tư vấn';
    const messageId = (await q.query("SELECT 'msg-' || nextval('message_number_seq') AS id"))
      .rows[0].id;
    await q.query('UPDATE proposals SET status = $2, answered_at = $3 WHERE id = $1', [
      proposalId,
      answer,
      now,
    ]);
    await q.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, proposal_id, decision)
       VALUES ($1, $2, $3, $4, 'proposalAnswer', $5, $6, $7)`,
      [
        messageId,
        conversationId,
        ctx.user.id,
        now,
        answer === 'accepted' ? 'Đã đồng ý lịch đề xuất.' : 'Đã từ chối lịch đề xuất.',
        proposalId,
        answer,
      ],
    );
    await q.query('UPDATE conversations SET status = $2 WHERE id = $1', [conversationId, status]);
    return { conversationId, proposalId, messageId, decision: answer, status };
  });
}

// The moves that are not an answer to a proposal: the first reply, and the end after Nhận ảnh.
const ALLOWED = {
  'Chưa trả lời': ['Đang tư vấn'],
  'Đang tư vấn': [],
  'Đã chốt lịch': ['Hoàn thành'],
  'Hoàn thành': [],
};

/**
 * Sets the status of a conversation for the moves that are not an answer to a proposal: the first
 * reply (`Chưa trả lời` → `Đang tư vấn`) and the end (`Đã chốt lịch` → `Hoàn thành`, when the
 * booking is received). Setting the current status again changes nothing. Agreement comes only from
 * answerProposal; a new proposal moves back to `Đang tư vấn` through proposeTime.
 *
 * @param {Ctx} ctx
 * @param {string} conversationId
 * @param {ConversationStatus} status
 * @returns {Promise<void>}
 * @throws {AppError} 404 `NOT_FOUND`; 409 `INVALID_STATUS` for any other move
 */
export async function setConversationStatus(ctx, conversationId, status) {
  await inTransaction(ctx.db, async (q) => {
    const conversation = await lockConversation(q, conversationId);
    if (!conversation) throw missingConversation();
    if (conversation.status === status) return;
    if (!ALLOWED[conversation.status]?.includes(status)) {
      throw invalid(`Hội thoại không thể chuyển từ ${conversation.status} sang ${status}.`);
    }
    await q.query('UPDATE conversations SET status = $2 WHERE id = $1', [conversationId, status]);
  });
}
