// The opening hours of GET /api/catalogue (docs/api/catalogue.md) as footer lines. Both stored
// shapes: `weekday`/`weekend` ranges, or seven daily ranges with `closed`. Consecutive days with
// the same hours share one line.
const DAYS = [
  ['monday', 'Thứ Hai'],
  ['tuesday', 'Thứ Ba'],
  ['wednesday', 'Thứ Tư'],
  ['thursday', 'Thứ Năm'],
  ['friday', 'Thứ Sáu'],
  ['saturday', 'Thứ Bảy'],
  ['sunday', 'Chủ nhật'],
];

const range = (day) => (day.closed ? 'Nghỉ' : `${day.open}–${day.close}`);

/** @returns {string[]} one line per group of days, or [] when the hours are unknown */
export function openingHoursLines(hours) {
  if (!hours || typeof hours !== 'object') return [];
  const week =
    hours.weekday && hours.weekend
      ? DAYS.map(([key]) =>
          key === 'saturday' || key === 'sunday' ? hours.weekend : hours.weekday,
        )
      : DAYS.map(([key]) => hours[key]);
  if (week.some((day) => !day)) return [];
  const groups = [];
  week.forEach((day, i) => {
    const last = groups.at(-1);
    if (last && last.text === range(day)) last.to = i;
    else groups.push({ from: i, to: i, text: range(day) });
  });
  return groups.map(({ from, to, text }) => {
    const days =
      from === to
        ? DAYS[from][1]
        : to === from + 1
          ? `${DAYS[from][1]}, ${DAYS[to][1]}`
          : `${DAYS[from][1]}–${DAYS[to][1]}`;
    return `${days}: ${text}`;
  });
}
