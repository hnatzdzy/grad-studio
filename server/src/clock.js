// The server's idea of "now". APP_NOW fixes it, so that every comparison with a date (a reminder
// that is due, a shoot that is in the past) gives the same answer in a test and in the demo.

const STUDIO_OFFSET = '+07:00';
const WITHOUT_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
const WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;

/**
 * Parse an APP_NOW value. A time without an offset is Vietnam time, as everywhere in the contract.
 * @param {string} value e.g. `2026-10-23T14:00` or `2026-10-23T14:00:00+07:00`
 * @returns {Date}
 * @throws {Error} when the value is not an ISO 8601 date and time
 */
export function parseAppNow(value) {
  const text = WITHOUT_OFFSET.test(value) ? `${value}${STUDIO_OFFSET}` : value;
  const date = WITH_OFFSET.test(text) ? new Date(text) : new Date(Number.NaN);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`APP_NOW must be a date and time like 2026-10-23T14:00, got "${value}"`);
  }
  return date;
}

/**
 * @param {string | null} appNow the APP_NOW value, or null for the real time
 * @returns {() => Date} the function every part of the server calls for "now"
 */
export function makeNow(appNow) {
  if (!appNow) return () => new Date();
  const fixed = parseAppNow(appNow);
  return () => new Date(fixed.getTime());
}
