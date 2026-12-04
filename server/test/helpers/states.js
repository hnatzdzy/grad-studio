// Put a booking or a conversation in a given state without going through the endpoints that lead
// there, so that a test of one rule does not wait for the code of another rule. Only the
// signatures exist in V1; V2 writes the bodies, together with the schema they write to.

/**
 * @param {import('pg').Pool} _db
 * @param {string} _code the booking code, for example `GS-1024`
 * @param {'Chờ cọc 30%' | 'Đã đặt lịch' | 'Hoàn thành' | 'Đã hủy'} _state
 * @returns {Promise<void>}
 */
export async function setBookingState(_db, _code, _state) {
  throw new Error('not implemented');
}

/**
 * @param {import('pg').Pool} _db
 * @param {string} _id the conversation id
 * @param {'Chưa trả lời' | 'Đang tư vấn' | 'Đã chốt lịch' | 'Hoàn thành'} _state
 * @returns {Promise<void>}
 */
export async function setConversationState(_db, _id, _state) {
  throw new Error('not implemented');
}
