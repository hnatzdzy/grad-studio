// Hands the answer of a POST to the chat screen that shows it, so that the thread the server
// chose is drawn from that answer instead of being loaded again right away.
// - Memory only: a reload starts without it and loads the thread from the API.
// - One entry, tied to the session that sent it (the user object of the auth context, a new
//   one for every sign-in): another account, or the same person signed in again, never
//   reads it.
// - Read once: the workspace that shows it removes it, so opening the thread later
//   (from the list, Back, a link) always loads it again.
// - Only written by a sender whose view and session are still current (useViewToken).
// - version (freshness.js): the chat page's own sends pass the version of their POST; a
//   sender from another page (/yeu-cau) has none, and the chat takes the answer as written
//   just before it opened.
let entry = null;

export function handOff(session, conversation, notice, version = null) {
  entry = { session, conversationId: conversation.conversationId, conversation, notice, version };
}

// The waiting answer for this session and thread, without removing it.
export function peekHandoff(session, conversationId) {
  return entry && entry.session === session && entry.conversationId === conversationId
    ? entry
    : null;
}

export function dropHandoff(conversationId) {
  if (!conversationId || entry?.conversationId === conversationId) entry = null;
}
