// Which of two answers about the same thread is the newer one.
// The server never removes a message (docs/api/conversations-customer.md and
// conversations-admin.md: messages are appended, earlier offers are kept), so an answer
// with fewer messages than the one on screen was read before it, whatever order the two
// answers arrived in. With the same number of messages, the request that started later
// wins: a booking code or a status can change without a new message.
// seq comes from one counter per chat page (ChatPage's stamp), taken when the request
// starts, or when an answer of another thread's send is handed to this one.
// Mock `empty` mode answers every thread with no message, so there the start order decides.

export const versionOf = (conversation, seq) => ({
  count: Array.isArray(conversation?.messages) ? conversation.messages.length : 0,
  seq,
});

export const isNewer = (next, current) =>
  !current ||
  next.count > current.count ||
  (next.count === current.count && next.seq > current.seq);
