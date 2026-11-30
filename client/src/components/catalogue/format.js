// Formatting of catalogue values (docs/api/catalogue.md). Nothing here computes a price:
// the screens show the API's list price and say how it applies.

const groups = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

export const formatDong = (amount) => `${groups.format(amount)}đ`;

// fixed: the price of the whole booking; perPerson: the price of one person.
export const formatPrice = (amount, pricing) =>
  pricing === 'perPerson' ? `${formatDong(amount)}/người` : formatDong(amount);

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} phút`;
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`;
}

// "Khách demo 1" -> "K1": first letters of the first and last word.
export function initials(name) {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}

export const AI_NOTE = 'Ảnh minh họa, tạo bằng AI';
