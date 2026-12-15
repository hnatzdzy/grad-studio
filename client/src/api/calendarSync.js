import { request } from './client.js';

const connection = '/api/calendar/connection';
export const getCalendarConnection = () => request(connection);
export const connectCalendar = (signal) => request(connection, { method: 'POST', signal });
export const confirmCalendar = () => request(connection + '/confirm', { method: 'POST' });
export const disconnectCalendar = () => request(connection, { method: 'DELETE' });
const sync = (code) => '/api/bookings/' + encodeURIComponent(code) + '/calendar-sync';
export const getBookingSync = (code) => request(sync(code));
export const retryBookingSync = (code) => request(sync(code) + '/retry', { method: 'POST' });
