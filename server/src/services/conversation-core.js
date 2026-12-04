// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): the core of a conversation. Hằng
// (agreeing to a time), Yến (proposing a time, creating a booking) and Vy all write the same rows
// through these functions. Only the signatures exist in V1; the bodies are written in V2.
// Field names follow docs/api/conversations-admin.md and conversations-customer.md.

/**
 * @typedef {'Chưa trả lời' | 'Đang tư vấn' | 'Đã chốt lịch' | 'Hoàn thành'} ConversationStatus
 * @typedef {{ db: import('pg').Pool | import('pg').PoolClient }} Ctx a pool, or the client of an
 *   open transaction
 */

/**
 * Sends a new proposal. It replaces the current one: the earlier agreement no longer counts, the
 * new proposal is `pending`, the conversation goes back to `Đang tư vấn`, and the chat keeps the
 * earlier proposals. Sending a proposal reserves no slot.
 *
 * @param {Ctx} ctx
 * @param {string} conversationId for example `conv-linh-1024`
 * @param {{ packageId: string, items: Array<{ label: string, resources: string[], start: string, end: string }>,
 *   headcount?: number }} proposal the milestones; the package, the price and the photo count are
 *   snapshotted from the catalogue by the function, never taken from the caller
 * @returns {Promise<object>} the conversation, as the Admin detail read shows it
 * @throws {import('../errors.js').AppError} 404 `NOT_FOUND` for an unknown conversation
 */
export async function proposeTime(_ctx, _conversationId, _proposal) {
  throw new Error('not implemented');
}

/**
 * The customer's answer to a proposal. Only the current `pending` proposal can be answered: an
 * answer for an older proposal changes nothing. `accepted` moves the conversation to `Đã chốt lịch`.
 *
 * @param {Ctx} ctx
 * @param {string} conversationId
 * @param {string} proposalId
 * @param {'accepted' | 'declined'} answer
 * @returns {Promise<object>} the conversation, as the customer detail read shows it
 * @throws {import('../errors.js').AppError} 404 `NOT_FOUND`; 409 `INVALID_STATUS` when the
 *   proposal is not the current pending one
 */
export async function answerProposal(_ctx, _conversationId, _proposalId, _answer) {
  throw new Error('not implemented');
}

/**
 * Sets the status of a conversation, for the moves that are not an answer to a proposal: the
 * first reply (`Đang tư vấn`) and the booking being created or finished.
 *
 * @param {Ctx} ctx
 * @param {string} conversationId
 * @param {ConversationStatus} status
 * @returns {Promise<void>}
 * @throws {import('../errors.js').AppError} 404 `NOT_FOUND`; 409 `INVALID_STATUS`
 */
export async function setConversationStatus(_ctx, _conversationId, _status) {
  throw new Error('not implemented');
}
