import { request } from './client.js';

// docs/api/conversations-customer.md: the signed-in customer's own threads: the list, one
// thread, a text or a booking request, and the answer to the current proposal. Each path
// and body is built here from the values passed in; a screen never forwards its own URL
// query (the API refuses every query parameter but the mock's ?mode=).

const base = '/api/conversations';

export const listMyConversations = () => request(base);

export const getMyConversation = (conversationId) =>
  request(base + '/' + encodeURIComponent(conversationId));

// conversationId: the thread the message is written in, or undefined to let the server
// choose (the services page). It is left out of the body then, never sent as null.
function send(fields, conversationId) {
  const body = conversationId === undefined ? fields : { ...fields, conversationId };
  return request(base + '/messages', { method: 'POST', body });
}

export const sendText = (text, conversationId) => send({ kind: 'text', text }, conversationId);

// bookingRequest: the sent fields of *The booking request payload* (packageId, shootType
// only without a package, preferredStart, extras, headcount where it applies).
export const sendBookingRequest = (text, bookingRequest, conversationId) =>
  send({ kind: 'bookingRequest', text, request: bookingRequest }, conversationId);

// decision: 'accepted' or 'declined'. The body has exactly the two fields of the contract.
export const answerProposal = (conversationId, proposalId, decision) =>
  request(base + '/' + encodeURIComponent(conversationId) + '/proposal-answers', {
    method: 'POST',
    body: { proposalId, decision },
  });

// The summary of a detail answer: the same object without its messages.
export function summaryOf(conversation) {
  const { messages: _messages, ...summary } = conversation;
  return summary;
}
