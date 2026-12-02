import { tileRules } from './bookingTiles.js';

const normalize = (value) =>
  value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

const dayOf = (booking) =>
  (
    booking.items.find((item) => item.resources.some((id) => id.startsWith('room:'))) ??
    booking.items.at(-1)
  )?.start.slice(0, 10) ?? '';

// Status buttons leave a summary tile but keep the other filters. Their counts must
// describe that next selection, while the current rows still obey the active tile.
export function bookingListState(
  bookings,
  { q = '', payment = '', from = '', to = '', tile = '', status = '' } = {},
) {
  const matching = bookings.filter(
    (booking) =>
      normalize(booking.code + ' ' + booking.customerName).includes(normalize(q.trim())) &&
      (!payment || booking.payments.some((attempt) => attempt.status === payment)) &&
      (!from || dayOf(booking) >= from) &&
      (!to || dayOf(booking) <= to),
  );
  const inTile = matching.filter((booking) => !tile || tileRules[tile](booking));
  const statusCounts = { '': matching.length };
  for (const booking of matching)
    statusCounts[booking.status] = (statusCounts[booking.status] ?? 0) + 1;
  return {
    rows: inTile.filter((booking) => !status || booking.status === status),
    statusCounts,
  };
}
