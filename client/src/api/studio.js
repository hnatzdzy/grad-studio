import { request } from './client.js';

const conversations = '/api/admin/conversations';
const threadPath = (id) => conversations + '/' + encodeURIComponent(id);

export const listConversations = () => request(conversations);
export const getConversation = (id) => request(threadPath(id));
export const reply = (id, text) =>
  request(threadPath(id) + '/messages', { method: 'POST', body: { text } });
export const getResources = () => request('/api/availability/resources');
export const checkAvailability = (items) =>
  request('/api/availability/check', { method: 'POST', body: { items } });
export const sendProposal = (id, proposal) =>
  request(threadPath(id) + '/proposals', { method: 'POST', body: proposal });
export const createBooking = (conversationId, assignments) =>
  request('/api/admin/bookings', { method: 'POST', body: { conversationId, assignments } });

export const listBookings = () => request('/api/admin/bookings');
const bookingPath = (code) => '/api/admin/bookings/' + encodeURIComponent(code);
export const getBooking = (code) => request(bookingPath(code));
// A4: a schedule change sends the whole schedule with its new times; a cancellation
// sends no body.
export const changeSchedule = (code, items) =>
  request(bookingPath(code) + '/schedule', { method: 'PATCH', body: { items } });
export const cancelBooking = (code) => request(bookingPath(code) + '/cancel', { method: 'POST' });
export const setFinalLink = (code, finalFileUrl) =>
  request(bookingPath(code) + '/final-link', { method: 'PUT', body: { finalFileUrl } });
