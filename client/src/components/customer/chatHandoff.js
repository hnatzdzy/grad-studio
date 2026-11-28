// Hands the answer of a POST to the chat screen that shows it, so that the thread the server
// chose is drawn from that answer instead of being loaded again right away.
// - Memory only: a reload starts without it and loads the thread from the API.
// - One entry, tied to the user who sent it: another account never reads it.
// - Read once: the workspace that shows it removes it, so opening the thread later
//   (from the list, Back, a link) always loads it again.
let entry = null;

export function handOff(userId, conversation, notice) {
  entry = { userId, conversationId: conversation.conversationId, conversation, notice };
}

// The waiting answer for this user and thread, without removing it.
export function peekHandoff(userId, conversationId) {
  return entry && entry.userId === userId && entry.conversationId === conversationId ? entry : null;
}

export function dropHandoff(conversationId) {
  if (!conversationId || entry?.conversationId === conversationId) entry = null;
}
