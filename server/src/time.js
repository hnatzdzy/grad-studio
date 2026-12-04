// Times in Vietnam (+07:00, no daylight saving), as every time of the contract is written.

const OFFSET_MS = 7 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, '0');

/**
 * The parts of an instant on a Vietnam clock.
 * @param {Date | number | string} value
 * @returns {{ isoDate: string, date: string, time: string, iso: string }} for 2026-10-24T13:00+07:00:
 *   `2026-10-24`, `24/10/2026`, `13:00`, `2026-10-24T13:00:00+07:00`
 */
export function vnParts(value) {
  const shifted = new Date(new Date(value).getTime() + OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const mo = pad(shifted.getUTCMonth() + 1);
  const d = pad(shifted.getUTCDate());
  const time = `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
  return {
    isoDate: `${y}-${mo}-${d}`,
    date: `${d}/${mo}/${y}`,
    time,
    iso: `${y}-${mo}-${d}T${time}:${pad(shifted.getUTCSeconds())}+07:00`,
  };
}

/** @returns {string} ISO 8601 with +07:00, e.g. `2026-10-24T13:00:00+07:00` */
export const vnIso = (value) => vnParts(value).iso;

/**
 * The instant of a Vietnam date and clock time.
 * @param {string} isoDate `YYYY-MM-DD`
 * @param {string} time `HH:MM`
 * @returns {Date}
 */
export const vnTime = (isoDate, time) => new Date(`${isoDate}T${time}:00+07:00`);

/** Day of the week of a Vietnam date: 0 Sunday … 6 Saturday. */
export const vnWeekday = (value) => new Date(new Date(value).getTime() + OFFSET_MS).getUTCDay();

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
