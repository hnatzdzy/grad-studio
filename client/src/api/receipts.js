import { request } from './client.js';
export const loadReceipts = (code) =>
  request('/api/bookings/' + encodeURIComponent(code) + '/receipts');
