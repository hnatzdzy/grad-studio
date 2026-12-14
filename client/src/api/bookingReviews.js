import { request } from './client.js';

export const getBookingReview = (code) =>
  request(`/api/bookings/${encodeURIComponent(code)}/review`);

export const submitBookingReview = (code, body) =>
  request(`/api/bookings/${encodeURIComponent(code)}/review`, { method: 'POST', body });

export const listBookingReviews = (serviceId) =>
  request(`/api/reviews${serviceId === undefined ? '' : `?${new URLSearchParams({ serviceId })}`}`);
