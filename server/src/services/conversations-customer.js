// docs/api/conversations-customer.md: the customer's threads, sending a message with the routing of
// *Which thread a message goes to*, and answering the current proposal. The answer itself is Vy's
// shared answerProposal, and the PO 36 invalidation of a proposal by a changed booking request is
// Vy's shared invalidateProposalForRequest; both are called here, never rewritten.
import { inTransaction } from '../db.js';
import { forbidden, notFound } from '../errors.js';
import * as repository from '../repositories/conversations-customer.js';
import { answerProposal, invalidateProposalForRequest } from './conversation-core.js';
import { COSTUME_EXTRAS } from './costume-extras.js';
import { vnIso } from '../time.js';

const FINISHED = 'Hoàn thành';
const missingThread = () => notFound('Không tìm thấy hội thoại này.');

/**
 * @typedef {object} Ctx
 * @property {import('pg').Pool | import('pg').PoolClient} db
 * @property {() => Date} now `app.locals.now`, the clock fixed by APP_NOW
 * @property {{ id: string, role: string }} user the customer, from the token
 */

// The snapshot of a proposal (shared records of conversations-admin.md). `headcount` only for a
// per-person package.
function snapshotOf(p) {
  const snapshot = {
    proposalId: p.id,
    packageId: p.package_id,
    package: p.package_name,
    price: p.price,
    editedPhotos: p.edited_photos,
    extras: p.extras,
    items: p.items,
    makeupRequired: p.makeup_required,
  };
  if (p.headcount !== null) snapshot.headcount = p.headcount;
  return snapshot;
}

// `currentProposal`: the snapshot and its status. `invalidationReason` only for an invalidated
// proposal (PO 36), read from the stored row; absent, not null, for every other status. A
// `proposal` message never carries it (messageOf uses snapshotOf only).
function currentProposalOf(p) {
  if (!p) return null;
  const current = { ...snapshotOf(p), status: p.status };
  if (p.status === 'invalidated') current.invalidationReason = p.invalidation_reason;
  return current;
}

function summaryOf(row, proposals) {
  return {
    conversationId: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    status: row.status,
    currentProposal: currentProposalOf(proposals.get(row.current_proposal_id)),
    bookingCode: row.booking_code ?? null,
  };
}

function messageOf(m, proposals) {
  const message = {
    messageId: m.id,
    senderId: m.sender_id,
    sentAt: vnIso(m.sent_at),
    kind: m.kind,
    text: m.text,
  };
  if (m.kind === 'bookingRequest') message.request = m.request;
  if (m.kind === 'proposal') Object.assign(message, snapshotOf(proposals.get(m.proposal_id)));
  if (m.kind === 'proposalAnswer') {
    message.proposalId = m.proposal_id;
    message.decision = m.decision;
  }
  return message;
}

const byId = (rows) => new Map(rows.map((p) => [p.id, p]));

/** The detail of one thread, read with `q` (a transaction's client gives its own writes). */
async function readDetail(q, conversationId) {
  const row = await repository.getThread(q, conversationId);
  const proposals = byId(await repository.proposalsOf(q, conversationId));
  const messages = await repository.messagesOf(q, conversationId);
  return {
    ...summaryOf(row, proposals),
    messages: messages.map((m) => messageOf(m, proposals)),
  };
}

// 404 before 403 (Common rules).
async function ownThread(q, conversationId, customerId) {
  const found = await repository.findConversation(q, conversationId);
  if (!found) throw missingThread();
  if (found.customer_id !== customerId) throw forbidden();
}

/** GET /api/conversations */
export async function listConversations(ctx) {
  const rows = await repository.listThreads(ctx.db, ctx.user.id);
  const ids = rows.map((r) => r.current_proposal_id).filter(Boolean);
  const proposals = byId(await repository.proposalsByIds(ctx.db, ids));
  return rows.map((row) => summaryOf(row, proposals));
}

/** GET /api/conversations/{conversationId} */
export async function getConversation(ctx, conversationId) {
  await ownThread(ctx.db, conversationId, ctx.user.id);
  return readDetail(ctx.db, conversationId);
}

/**
 * Picks the receiving thread among the customer's threads, read after they are locked. Returns its
 * id, or null for a new thread.
 * @param {Array<{ id: string, status: string, booking_code: string | null }>} threads latest
 *   message first
 * @param {'text' | 'bookingRequest'} kind
 * @param {string | undefined} sentFrom the conversationId of the body, already found to be hers
 */
function route(threads, kind, sentFrom) {
  const unfinished = threads.filter((t) => t.status !== FINISHED);
  // PO 17: at most one thread without a booking and not finished; with the seed's exception of
  // two, the one with the latest message.
  const open = unfinished.find((t) => !t.booking_code)?.id ?? null;
  if (sentFrom === undefined) {
    if (kind === 'text') return open ?? unfinished[0]?.id ?? null;
    return open;
  }
  const from = threads.find((t) => t.id === sentFrom);
  // A finished thread is read only: its own routing branch, never another booked thread.
  if (from.status === FINISHED) return open;
  if (kind === 'text') return from.id;
  // A booking request from a booked thread goes to the open thread (PO 24, Vy's explanation).
  return from.booking_code ? open : from.id;
}

/**
 * The receiving thread of a message, chosen on the locked rows. For a `bookingRequest` into an
 * existing thread, Vy's `invalidateProposalForRequest` then runs with the same client `q`, before
 * the append (PO 36): it compares the new request with the thread's latest stored request and,
 * when the change is material, invalidates the pending or accepted proposal. Only the costume
 * extras of the shared COSTUME_EXTRAS keep it. The helper does not route: a `bookingCode` in its
 * result means the thread got a booking, so the routing rule runs again on rows read anew and the
 * booked thread is left as it is. Under the routing lock that cannot happen (a booking write locks
 * the same thread row), so a second booked answer is an error that rolls the request back.
 * @returns {Promise<string | null>} the thread's id, or null for a new thread
 */
async function receivingThread(ctx, q, message) {
  const customerId = ctx.user.id;
  for (let attempt = 0; ; attempt += 1) {
    const threads = await repository.listThreads(q, customerId);
    const target = route(threads, message.kind, message.conversationId);
    if (target === null || message.kind !== 'bookingRequest') return target;
    const result = await invalidateProposalForRequest(
      { db: q, now: ctx.now, user: ctx.user },
      target,
      message.request,
      { costumeExtras: COSTUME_EXTRAS },
    );
    if (result.bookingCode === null) return target;
    if (attempt > 0) throw new Error(`Thread ${target} got booking ${result.bookingCode}`);
  }
}

/**
 * POST /api/conversations/messages. Runs in one transaction: the thread of the body is looked up
 * (404, then 403), the customer's routing lock and thread rows are taken, the receiving thread is
 * chosen on the locked rows, a booking request may invalidate its proposal (PO 36, see
 * receivingThread), the message is appended (and a new thread opened when needed), and the detail
 * is read with the same client. A refusal or a failure rolls everything back, the invalidation
 * included.
 *
 * @param {Ctx} ctx
 * @param {{ kind: 'text' | 'bookingRequest', text: string, conversationId?: string,
 *   request?: object }} message validated by the controller; `request` complete with `package`
 *   and `shootType`
 */
export async function sendMessage(ctx, message) {
  return inTransaction(ctx.db, async (q) => {
    const customerId = ctx.user.id;
    if (message.conversationId !== undefined) {
      await ownThread(q, message.conversationId, customerId);
    }
    await repository.lockCustomerThreads(q, customerId);

    const now = ctx.now();
    let target = await receivingThread(ctx, q, message);
    if (target === null) target = await repository.createConversation(q, customerId, now);
    await repository.insertMessage(q, {
      conversationId: target,
      senderId: customerId,
      sentAt: now,
      kind: message.kind,
      text: message.text,
      request: message.request,
    });
    return readDetail(q, target);
  });
}

/**
 * POST /api/conversations/{conversationId}/proposal-answers: Vy's answerProposal, then the detail,
 * both with the same transaction client.
 */
export async function answer(ctx, conversationId, { proposalId, decision }) {
  return inTransaction(ctx.db, async (q) => {
    await answerProposal(
      { db: q, now: ctx.now, user: ctx.user },
      conversationId,
      proposalId,
      decision,
    );
    return readDetail(q, conversationId);
  });
}
