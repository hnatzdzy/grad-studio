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

/** The payment filter value that matches any failed attempt, even one retried successfully. */
export const EVER_FAILED = 'Từng có giao dịch thất bại';

/**
 * Where one part (deposit or remaining) stands now: its paid attempt, else its latest attempt;
 * `earlierFailures` counts the failed attempts before it, which belong to the history.
 */
export function currentPayment(booking, type) {
  const attempts = booking.payments.filter((p) => p.type === type);
  const current = attempts.find((p) => p.status === 'Đã thanh toán') ?? attempts.at(-1) ?? null;
  const earlierFailures = attempts.filter((p) => p !== current && p.status === 'Thất bại').length;
  return { current, earlierFailures };
}

function paymentMatches(booking, payment) {
  if (payment === EVER_FAILED) return booking.payments.some((p) => p.status === 'Thất bại');
  return ['deposit', 'remaining'].some(
    (type) => currentPayment(booking, type).current?.status === payment,
  );
}

// Status buttons leave a summary tile but keep the other filters. Their counts must
// describe that next selection, while the current rows still obey the active tile.
export function bookingListState(
  bookings,
  { q = '', payment = '', from = '', to = '', tile = '', status = '' } = {},
) {
  const matching = bookings.filter(
    (booking) =>
      normalize(booking.code + ' ' + booking.customerName).includes(normalize(q.trim())) &&
      (!payment || paymentMatches(booking, payment)) &&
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
