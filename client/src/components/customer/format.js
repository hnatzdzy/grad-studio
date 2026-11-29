// Formatting of conversation values (docs/api/conversations-customer.md). Times come as
// ISO 8601 with +07:00 (with or without seconds) and are shown as they were written, in
// Vietnam time, without converting through the browser's time zone.

const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

function parts(iso) {
  const match = typeof iso === 'string' ? ISO.exec(iso) : null;
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  return { date: `${day}/${month}/${year}`, time: `${hour}:${minute}` };
}

// "19/10/2026 09:02"; anything else is shown as it came.
export function formatDateTime(iso) {
  const p = parts(iso);
  return p ? `${p.date} ${p.time}` : String(iso ?? '');
}

// A milestone of a proposal: "24/10/2026, 13:00–14:00" (the end on another day keeps its date).
export function formatRange(start, end) {
  const a = parts(start);
  const b = parts(end);
  if (!a || !b) return `${formatDateTime(start)}–${formatDateTime(end)}`;
  return a.date === b.date
    ? `${a.date}, ${a.time}–${b.time}`
    : `${a.date} ${a.time}–${b.date} ${b.time}`;
}

// The line that names a thread in the list and on its workspace. The summary has no title,
// no last message and no time: only its own fields are used.
export function threadTitle(summary) {
  return summary.currentProposal?.package ?? 'Cuộc trò chuyện với studio';
}

export const PROPOSAL_STATUS = {
  pending: 'Đang chờ bạn trả lời',
  accepted: 'Bạn đã đồng ý',
  declined: 'Bạn đã từ chối',
};

// A conversation ID as the contract accepts it: not empty after trimming, at most 100
// characters. Checked before a request so that a broken link sends nothing.
export const validConversationId = (id) =>
  typeof id === 'string' && id.trim().length > 0 && id.length <= 100;

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

// "Thứ Bảy, 24/10/2026": the day separator of a thread and the day of a proposal. The weekday
// is taken from the written date itself (UTC arithmetic), never from the browser's zone.
export function formatDay(iso) {
  const match = typeof iso === 'string' ? ISO.exec(iso) : null;
  if (!match) return '';
  const [, year, month, day] = match;
  const weekday = WEEKDAYS[new Date(Date.UTC(+year, +month - 1, +day)).getUTCDay()];
  return `${weekday}, ${day}/${month}/${year}`;
}

// "09:02": the time under a message (the day is on its separator).
export function formatTime(iso) {
  return parts(iso)?.time ?? '';
}

// "24/10/2026": the calendar day of an ISO time, to group messages by day.
export function dayKey(iso) {
  return parts(iso)?.date ?? '';
}
