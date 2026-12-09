// Shared function, owned by Vy (docs/team/KE-HOACH.md §10.2): R1. Call it; never write your own
// copy of a clash check.
import { AppError } from '../errors.js';
import { DAY_MS, vnIso, vnParts, vnTime, vnWeekday } from '../time.js';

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

// The free time offered moves the whole request later in steps of 30 minutes, for up to a week.
const STEP_MS = 30 * 60 * 1000;
const SEARCH_DAYS = 7;
const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const overlaps = (a, b) => a.start < b.end && b.start < a.end;
const clock = (date) => vnParts(date).time;
const day = (date) => vnParts(date).date;

// The opening hours of the day an item starts: the { weekday, weekend } shape or the seven days
// of admin.md.
function hoursOn(openingHours, instant) {
  const weekday = vnWeekday(instant);
  if (openingHours.weekday && openingHours.weekend) {
    const range = weekday === 0 || weekday === 6 ? openingHours.weekend : openingHours.weekday;
    return { open: range.open, close: range.close, closed: false };
  }
  const range = openingHours[WEEK[weekday]];
  return { open: range.open, close: range.close, closed: Boolean(range.closed) };
}

// An item is inside when it starts at or after `open` and ends at or before `close` on its day.
function isOutside(item, hours) {
  const date = vnParts(item.start).isoDate;
  return (
    hours.closed || item.start < vnTime(date, hours.open) || item.end > vnTime(date, hours.close)
  );
}

function outsideMessage(item, hours) {
  const range = `${clock(item.start)}–${clock(item.end)} ngày ${day(item.start)}`;
  return hours.closed
    ? `Studio đóng cửa ngày ${day(item.start)}. Vui lòng chọn ngày khác.`
    : `Lịch ${range} nằm ngoài giờ mở cửa ${hours.open}–${hours.close}.`;
}

async function loadBusy(db, keys, from, to, excludeBookingId) {
  const { rows } = await db.query(
    `SELECT resource, start_at, end_at FROM busy_blocks
     WHERE resource = ANY($1) AND start_at < $3 AND end_at > $2
     UNION ALL
     SELECT r.resource, i.start_at, i.end_at
     FROM booking_items i
     JOIN booking_item_resources r ON r.item_id = i.id
     JOIN bookings b ON b.code = i.booking_code
     WHERE b.status = 'Đã đặt lịch' AND r.resource = ANY($1)
       AND i.start_at < $3 AND i.end_at > $2
       AND ($4::text IS NULL OR b.code <> $4)
     ORDER BY 2, 3`,
    [keys, from, to, excludeBookingId ?? null],
  );
  return rows.map((r) => ({ resource: r.resource, start: r.start_at, end: r.end_at }));
}

const storedClashes = (items, busy) =>
  items.flatMap((item, itemIndex) =>
    item.resources.flatMap((resource) =>
      busy
        .filter((block) => block.resource === resource && overlaps(block, item))
        .map((block) => ({ itemIndex, resource, block })),
    ),
  );

/**
 * The clash check of R1. Ranges are half-open `[start, end)`: 12:00–13:00 does not clash with
 * 08:00–12:00. Only bookings in `Đã đặt lịch` and the busy blocks of people and rooms count as
 * busy; a booking in `Chờ cọc 30%` or `Đã hủy` does not hold a slot. It only answers; it never
 * books. Field names follow docs/api/availability.md.
 *
 * Called by: the endpoint (Vy), booking creation and rescheduling (Yến), the re-check when the
 * deposit succeeds (Vy). The re-check of R4 looks at people and rooms only (PO 22): read
 * `clashes`, not `available`.
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient }} ctx a pool, or the client of an
 *   open transaction
 * @param {object} input
 * @param {ClashItem[]} input.items 1 to 10 items, already validated; the items are also checked
 *   against each other
 * @param {string} [input.excludeBookingId] the code of a booking whose own milestones do not count
 *   (the booking being moved)
 * @returns {Promise<ClashAnswer>}
 * @throws {AppError} 404 `NOT_FOUND` with `details.resource` for a resource that does not exist
 */
export async function checkClash({ db }, { items, excludeBookingId }) {
  const parsed = items.map((it) => ({
    resources: it.resources,
    start: new Date(it.start),
    end: new Date(it.end),
  }));
  const keys = [...new Set(parsed.flatMap((it) => it.resources))];

  const resources = Object.fromEntries(
    (await db.query('SELECT key, name, jobs FROM resources WHERE key = ANY($1)', [keys])).rows.map(
      (resource) => [resource.key, resource],
    ),
  );
  const unknown = keys.find((key) => !resources[key]);
  if (unknown) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy người hoặc phòng này.', {
      resource: unknown,
    });
  }

  const from = new Date(Math.min(...parsed.map((it) => it.start.getTime())) - DAY_MS);
  const to = new Date(
    Math.max(...parsed.map((it) => it.end.getTime())) + (SEARCH_DAYS + 1) * DAY_MS,
  );
  const busy = await loadBusy(db, keys, from, to, excludeBookingId);
  const settings = (await db.query('SELECT opening_hours FROM settings WHERE id = 1')).rows[0];

  const clashes = storedClashes(parsed, busy).map(({ itemIndex, resource, block }) => ({
    itemIndex,
    resource,
    busyFrom: vnIso(block.start),
    busyTo: vnIso(block.end),
    otherItemIndex: null,
    message: `${resources[resource].name} bận ${clock(block.start)}–${clock(block.end)} ngày ${day(block.start)}.`,
  }));
  // Two items of the request that need the same resource at overlapping times: reported once,
  // on the later item.
  parsed.forEach((later, itemIndex) => {
    parsed.slice(0, itemIndex).forEach((earlier, otherItemIndex) => {
      if (!overlaps(earlier, later)) return;
      for (const resource of later.resources.filter((r) => earlier.resources.includes(r))) {
        clashes.push({
          itemIndex,
          resource,
          busyFrom: vnIso(earlier.start),
          busyTo: vnIso(earlier.end),
          otherItemIndex,
          message:
            `${resources[resource].name} được xếp hai việc trùng nhau: ${clock(earlier.start)}–${clock(earlier.end)}` +
            ` và ${clock(later.start)}–${clock(later.end)} ngày ${day(later.start)}.`,
        });
      }
    });
  });
  clashes.sort((a, b) => a.itemIndex - b.itemIndex);

  const outsideHours = parsed.flatMap((item, itemIndex) => {
    const hours = hoursOn(settings.opening_hours, item.start);
    return isOutside(item, hours)
      ? [{ itemIndex, open: hours.open, close: hours.close, message: outsideMessage(item, hours) }]
      : [];
  });

  // The free time moves the whole request, so two items that overlap each other keep
  // overlapping at every time: no suggestion then, as when every clash is between items.
  const wantsSuggestion =
    outsideHours.length === 0 &&
    clashes.length > 0 &&
    clashes.every((clash) => clash.otherItemIndex === null);
  return {
    available: clashes.length === 0 && outsideHours.length === 0,
    clashes,
    outsideHours,
    suggestion: wantsSuggestion
      ? suggest(parsed, busy, settings.opening_hours, resources, clashes[0])
      : null,
  };
}

// The first time, later than asked, when every item is free and inside the opening hours, keeping
// the resources, the lengths and the order of the request. Null when there is none within a week.
function suggest(items, busy, openingHours, resources, clash) {
  for (let step = 1; step <= (SEARCH_DAYS * DAY_MS) / STEP_MS; step += 1) {
    const shift = step * STEP_MS;
    const moved = items.map((it) => ({
      resources: it.resources,
      start: new Date(it.start.getTime() + shift),
      end: new Date(it.end.getTime() + shift),
    }));
    const free =
      storedClashes(moved, busy).length === 0 &&
      moved.every((it) => !isOutside(it, hoursOn(openingHours, it.start)));
    if (free) return { items: moved.map(toItem), note: noteFor(items, moved, resources, clash) };
  }
  return null;
}

const toItem = (it) => ({ resources: it.resources, start: vnIso(it.start), end: vnIso(it.end) });

function activityNote(keys, resources, range) {
  const people = keys.filter((key) => key.startsWith('staff:')).map((key) => resources[key]);
  const rooms = keys.filter((key) => key.startsWith('room:')).map((key) => resources[key].name);
  if (!people.length) return null;
  const staff = people.map(({ name }) => name).join(' và ');
  if (
    !rooms.length &&
    people.every(({ jobs }) => jobs.includes('makeup') && !jobs.includes('shoot'))
  )
    return `trang điểm ${range} với ${staff}`;
  if (
    rooms.length &&
    people.every(({ jobs }) => jobs.includes('shoot') && !jobs.includes('makeup'))
  )
    return `chụp ${range} với ${staff} ở ${rooms.join(' và ')}`;
  return null;
}

function noteFor(requested, moved, resources, clash) {
  const date = day(moved[0].start);
  const sameDay = moved.every((item) => day(item.start) === date);
  const ranges = moved.map(({ start, end }) => `${clock(start)}–${clock(end)}`);
  const activities = moved.map((item, i) => activityNote(item.resources, resources, ranges[i]));
  const allActivitiesKnown = activities.every(Boolean);
  const resourceCount = new Set(moved.flatMap((item) => item.resources)).size;
  const subject = allActivitiesKnown && resourceCount === 3 ? 'Giờ trống cho cả ba' : 'Giờ trống';
  const freeTimes = moved.map(({ resources: keys, start }, i) => {
    const names = keys.map((key) => resources[key].name).join(' và ');
    const description = activities[i] ?? `${names} ${ranges[i]}`;
    return sameDay ? description : `${description} ngày ${day(start)}`;
  });
  const showDate =
    sameDay && (!allActivitiesKnown || requested.some((item) => day(item.start) !== date));
  return `${resources[clash.resource].name} bận đến ${clock(clash.busyTo)}. ${subject}: ${freeTimes.join(', ')}${showDate ? ` ngày ${date}` : ''}.`;
}
