import { request } from './client.js';
import { getBooking, listReminders } from './customerBookings.js';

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

export const confirmGateway = (parameters) =>
  request('/api/payments/vnpay/confirm', { method: 'POST', body: { parameters } });

export function sandboxUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.origin === 'https://sandbox.vnpayment.vn' &&
      url.pathname === '/paymentv2/vpcpay.html' &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// Outcome pages never trust router state as payment truth or replay a result POST.
export async function paymentContext(id, signal) {
  const result = await getPayment(id, signal);
  const [{ booking }, { reminders }] = await Promise.all([
    getBooking(result.payment.bookingCode, signal),
    listReminders(signal),
  ]);
  return { ...result, booking, reminders };
}
