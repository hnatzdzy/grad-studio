// Shared function, owned by Vy (docs/team/KE-HOACH.md §10.2): R1. Only the signature exists in V1;
// the body is written in V2. Call it; never write your own copy of a clash check.

/**
 * @typedef {object} ClashItem
 * @property {string[]} resources 1 to 5 distinct keys `staff:<name>` or `room:<name>`
 * @property {string} start ISO 8601 with the `+07:00` offset
 * @property {string} end ISO 8601 with the `+07:00` offset, later than `start`
 */

/**
 * @typedef {object} ClashAnswer exactly the 200 body of `POST /api/availability/check`
 * @property {boolean} available true only when `clashes` and `outsideHours` are both empty
 * @property {Array<{ itemIndex: number, resource: string, busyFrom: string, busyTo: string,
 *   otherItemIndex: number | null, message: string }>} clashes who or what is busy, in words
 * @property {Array<{ itemIndex: number, open: string, close: string, message: string }>} outsideHours
 * @property {{ items: ClashItem[], note: string } | null} suggestion a free alternative, or null
 */

/**
 * The clash check of R1. Ranges are half-open `[start, end)`: 12:00–13:00 does not clash with
 * 08:00–12:00. Only bookings in `Đã đặt lịch` and the busy blocks of people and rooms count as
 * busy; a booking in `Chờ cọc 30%` does not hold a slot. It only answers; it never books.
 *
 * Field names follow docs/api/availability.md, not the draft names of KE-HOACH §10.2
 * (`people`/`roomId`/`free`/`suggestions`): a person and a room are both a `resources` key.
 *
 * Called by: the endpoint (Vy), booking creation and rescheduling (Yến), the re-check when the
 * deposit succeeds (Vy).
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient }} ctx a pool, or the client of an
 *   open transaction
 * @param {object} input
 * @param {ClashItem[]} input.items 1 to 10 items; the items are also checked against each other
 * @param {string} [input.excludeBookingId] a booking whose own blocks do not count (rescheduling it)
 * @returns {Promise<ClashAnswer>}
 */
export async function checkClash(_ctx, _input) {
  throw new Error('not implemented');
}
