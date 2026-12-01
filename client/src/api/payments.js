import { request } from './client.js';
import { bookingContext } from './customerBookings.js';

export const createPayment = (bookingCode, type, signal) =>
  request('/api/payments', { method: 'POST', body: { bookingCode, type }, signal });
export const getPayment = (id, signal) =>
  request(`/api/payments/${encodeURIComponent(id)}`, { signal });
export const submitPaymentResult = (id, outcome, signal) =>
  request(`/api/payments/${encodeURIComponent(id)}/result`, {
    method: 'POST',
    body: { outcome },
    signal,
  });

// Outcome pages never trust router state as payment truth or replay a result POST.
export async function paymentContext(id, signal) {
  const { payment } = await getPayment(id, signal);
  return { payment, ...(await bookingContext(payment.bookingCode, signal)) };
}
