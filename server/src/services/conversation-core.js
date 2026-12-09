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
    `SELECT id, customer_id, status, current_proposal_id
     FROM conversations WHERE id = $1 FOR UPDATE`,
    [conversationId],
  );
  if (!rows[0]) return null;
  // A separate statement gets a fresh READ COMMITTED snapshot after a possible lock wait.
  // A LEFT JOIN in the locking statement could still see no booking from before that wait.
  const booking = (
    await q.query('SELECT code FROM bookings WHERE conversation_id = $1', [conversationId])
  ).rows[0];
  return { ...rows[0], booking_code: booking?.code ?? null };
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
    if (current.status === 'invalidated') throw invalid(PROPOSAL_INVALIDATION_REASON);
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

export const PROPOSAL_INVALIDATION_REASON = 'Khách đã gửi yêu cầu đổi giờ';

/**
 * Runs a caller-owned operation under the shared conversation lock and transaction.
 * The callback receives a context with the same transaction client and the locked conversation.
 * Use this to combine invalidation and the customer's new bookingRequest message atomically.
 * See docs/design/po36-conversation-core.md. This is not an HTTP operation.
 */
export async function withConversationLock(ctx, conversationId, work) {
  return inTransaction(ctx.db, async (q) => {
    const conversation = await lockConversation(q, conversationId);
    if (!conversation) throw missingConversation();
    return work({ ...ctx, db: q }, conversation);
  });
}

function comparableRequest(request) {
  const bad = () => validationFailed({ request: 'Thông tin yêu cầu đặt lịch không hợp lệ.' });
  if (!request || typeof request !== 'object' || Array.isArray(request)) throw bad();
  const { packageId, preferredStart, extras, headcount = null } = request;
  if (
    (packageId !== null && (typeof packageId !== 'string' || !packageId.trim())) ||
    typeof preferredStart !== 'string' ||
    !Number.isFinite(Date.parse(preferredStart)) ||
    !Array.isArray(extras) ||
    extras.some((name) => typeof name !== 'string' || !name.trim()) ||
    (headcount !== null && (!Number.isInteger(headcount) || headcount < 1 || headcount > 100)) ||
    (packageId === null && (typeof request.shootType !== 'string' || !request.shootType.trim()))
  )
    throw bad();
  return {
    packageId,
    preferredStart: Date.parse(preferredStart),
    headcount,
    shootType: packageId === null ? request.shootType : null,
    extras: new Set(extras),
  };
}

function requestChangesAgreement(previous, next, costumeExtras) {
  if (!previous) return true;
  const before = comparableRequest(previous);
  if (
    ['packageId', 'preferredStart', 'headcount', 'shootType'].some(
      (key) => before[key] !== next[key],
    )
  )
    return true;
  const changedExtras = [...new Set([...before.extras, ...next.extras])].filter(
    (name) => before.extras.has(name) !== next.extras.has(name),
  );
  return changedExtras.some((name) => name === 'Trang điểm' || !costumeExtras.has(name));
}

/**
 * Revokes the current pending/accepted proposal when a material customer request changes.
 * Compare with the latest persisted bookingRequest BEFORE appending the new one. The caller must
 * put that append and this operation in one withConversationLock/inTransaction callback.
 * costumeExtras is trusted server-owned classification, never read from the request body.
 * @param {Ctx} ctx
 * @param {string} conversationId
 * @param {object} nextRequest the already validated canonical bookingRequest payload
 * @param {{ costumeExtras?: string[] }} [options]
 * @returns {Promise<{ conversationId: string, proposalId: string | null, invalidated: boolean,
 *   changed: boolean, reason: string | null, bookingCode: string | null }>}
 */
export async function invalidateProposalForRequest(
  ctx,
  conversationId,
  nextRequest,
  { costumeExtras = [] } = {},
) {
  return withConversationLock(ctx, conversationId, async (locked, conversation) => {
    if (ctx.user?.role !== 'customer' || conversation.customer_id !== ctx.user.id)
      throw forbidden();
    const result = {
      conversationId,
      proposalId: conversation.current_proposal_id,
      invalidated: false,
      changed: false,
      reason: null,
      bookingCode: conversation.booking_code,
    };
    if (conversation.booking_code) return result;
    if (conversation.status === 'Hoàn thành') throw invalid('Hội thoại này đã hoàn thành.');
    const next = comparableRequest(nextRequest);
    if (!Array.isArray(costumeExtras) || costumeExtras.some((name) => typeof name !== 'string'))
      throw new TypeError('costumeExtras must be an array supplied by the server');
    const proposal = (
      await locked.db.query('SELECT status FROM proposals WHERE id = $1 AND conversation_id = $2', [
        conversation.current_proposal_id,
        conversationId,
      ])
    ).rows[0];
    if (proposal?.status === 'invalidated')
      return { ...result, invalidated: true, reason: PROPOSAL_INVALIDATION_REASON };
    if (!['pending', 'accepted'].includes(proposal?.status)) return result;
    const previous = (
      await locked.db.query(
        `SELECT request FROM messages WHERE conversation_id = $1 AND kind = 'bookingRequest'
         ORDER BY seq DESC LIMIT 1`,
        [conversationId],
      )
    ).rows[0]?.request;
    if (!requestChangesAgreement(previous, next, new Set(costumeExtras))) return result;
    await locked.db.query(
      `UPDATE proposals SET status = 'invalidated', invalidated_at = $2, invalidation_reason = $3
       WHERE id = $1 AND conversation_id = $4`,
      [conversation.current_proposal_id, ctx.now(), PROPOSAL_INVALIDATION_REASON, conversationId],
    );
    await locked.db.query("UPDATE conversations SET status = 'Đang tư vấn' WHERE id = $1", [
      conversationId,
    ]);
    return { ...result, changed: true, invalidated: true, reason: PROPOSAL_INVALIDATION_REASON };
  });
}

/**
 * Rechecks the current accepted proposal under the same lock as invalidation, then executes the
 * Admin's booking write in that transaction. Assignment/clash/money checks belong to the callback.
 * @param {Ctx} ctx
 * @param {string} conversationId
 * @param {(ctx: Ctx, facts: { conversation: object, proposal: object }) => Promise<unknown>} work
 * @returns {Promise<unknown>}
 */
export async function withBookableProposal(ctx, conversationId, work) {
  return withConversationLock(ctx, conversationId, async (locked, conversation) => {
    if (ctx.user?.role !== 'admin') throw forbidden();
    if (conversation.booking_code) throw invalid('Hội thoại này đã có booking.');
    const proposal = (
      await locked.db.query('SELECT * FROM proposals WHERE id = $1 AND conversation_id = $2', [
        conversation.current_proposal_id,
        conversationId,
      ])
    ).rows[0];
    if (proposal?.status === 'invalidated') throw invalid(PROPOSAL_INVALIDATION_REASON);
    if (conversation.status !== 'Đã chốt lịch' || proposal?.status !== 'accepted')
      throw new AppError(409, 'NOT_AGREED', 'Khách chưa đồng ý giờ đề xuất.');
    return work(locked, { conversation, proposal });
  });
}
