import { request } from './client.js';
import { getGallery } from './gallery.js';

// Existing F7 contracts; no cached booking or payment state is kept in the client.
export const listBookings = (signal) => request('/api/bookings', { signal });
export const getBooking = (code, signal) =>
  request(`/api/bookings/${encodeURIComponent(code)}`, { signal });
export const listReminders = (signal) => request('/api/reminders', { signal });

// Check ownership before asking for the associated data. Every visit/refresh reads anew.
export async function bookingContext(code, signal) {
  const { booking } = await getBooking(code, signal);
  const [reminders, gallery] = await Promise.all([listReminders(signal), getGallery(code, signal)]);
  return { booking, reminders: reminders.reminders, gallery: gallery.gallery };
}
