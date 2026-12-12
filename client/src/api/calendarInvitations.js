import { request } from './client.js';
const root = '/api/admin/calendar';
export const calendarSettings = () => request(root);
export const connectCalendar = () => request(root + '/connect', { method: 'POST' });
export const disconnectCalendar = () => request(root, { method: 'DELETE' });
const invitation = (code) => '/api/bookings/' + encodeURIComponent(code) + '/invitation';
export const getInvitation = (code) => request(invitation(code));
export const retryInvitation = (code) => request(invitation(code) + '/retry', { method: 'POST' });
