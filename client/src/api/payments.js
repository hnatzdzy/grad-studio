import { request } from './client.js';
import { getBooking, listReminders } from './customerBookings.js';

export const listPaymentProviders = (signal) => request('/api/payments/providers', { signal });
export const createPayment = (bookingCode, type, provider, signal) =>
  request('/api/payments', { method: 'POST', body: { bookingCode, type, provider }, signal });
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
export const confirmZaloPay = (reference) =>
  request('/api/payments/zalopay/confirm', { method: 'POST', body: { reference } });

export function sandboxUrl(value, provider) {
  try {
    const url = new URL(value);
    if (url.username || url.password) return false;
    if (provider === 'zalopay')
      return (
        ['https://sbgateway.zalopay.vn', 'https://qcgateway.zalopay.vn'].includes(url.origin) &&
        ['/openinapp', '/pay'].includes(url.pathname)
      );
    return (
      provider === 'vnpay' &&
      url.origin === 'https://sandbox.vnpayment.vn' &&
      url.pathname === '/paymentv2/vpcpay.html'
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
