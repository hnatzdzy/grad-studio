// How the Admin booking screens (A2 list, A3 detail) read one booking of
// docs/api/bookings-admin.md. Every time in the API is ISO 8601 at +07:00, so the
// date and the time are read from the text itself.

export const money = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

export const providerName = (provider) =>
  ({ vnpay: 'VNPay', zalopay: 'ZaloPay' })[provider] ?? provider;

// The milestone with a room is the shoot; without one, the last milestone.
export const shootOf = (booking) =>
  booking.items.find((item) => item.resources.some((r) => r.startsWith('room:'))) ??
  booking.items.at(-1);

export const dayOf = (booking) => shootOf(booking)?.start.slice(0, 10) ?? '';

export const dateLabel = (day) =>
  day
    ? new Intl.DateTimeFormat('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(day + 'T12:00:00+07:00'))
    : 'Chưa có lịch chụp';

// '2026-10-22T08:01:00+07:00' -> '22/10/2026 lúc 08:01'
export const stamp = (iso) =>
  `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)} lúc ${iso.slice(11, 16)}`;

// '2026-10-24' -> '24/10/2026'
export const shortDate = (day) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;

export const timeRange = (item) => `${item.start.slice(11, 16)}–${item.end.slice(11, 16)}`;

// An instant written the way the API writes it: ISO 8601 at +07:00.
export const isoAt = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 19) + '+07:00';

// Names of the people ('staff') or rooms ('room') of one milestone, from resourceDetails.
// The screens never show the resource keys.
export const resourceNames = (booking, item, type) =>
  item.resources
    .filter((id) => id.startsWith(type + ':'))
    .map((id) => booking.resourceDetails?.find((resource) => resource.id === id)?.name)
    .filter(Boolean);

// The photo progress line under a booking status. It reads the server's job states,
// never the date.
export function bookingProgress(booking) {
  if (booking.status === 'Đã hủy') return '—';
  const progress = booking.progress;
  if (progress?.editing) return 'Đã chỉnh ' + progress.editing.done + '/' + progress.editing.total;
  if (progress?.shootStatus === 'Đang làm') return 'Đang chụp';
  if (progress?.shootStatus === 'Chưa bắt đầu') return 'Chưa chụp';
  if (progress?.shootStatus === 'Hoàn thành') {
    if (progress.previewsUploaded === false) return 'Chưa đăng ảnh xem trước';
    if (progress.editStatus === 'Đang làm') return 'Đang chỉnh ảnh';
    if (progress.editStatus === 'Hoàn thành') return 'Đã chỉnh ảnh';
    return 'Đã chụp';
  }
  if (booking.status === 'Hoàn thành') return 'Đã hoàn tất và bàn giao ảnh';
  if (booking.status === 'Chờ cọc 30%') return 'Chưa chụp';
  return 'Tiến độ đang chờ cập nhật';
}
