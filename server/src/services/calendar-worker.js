import { createHash } from 'node:crypto';
import { inTransaction } from '../db.js';
import {
  access,
  CALENDAR_LIST_URL,
  CALENDARS_URL,
  google,
  queueFuture,
  ready,
  RevokedGrant,
} from './calendar-google.js';

// Read one consistent snapshot. Never keep a transaction or booking lock across HTTP.
const nextJob = `SELECT e.*, l.ciphertext, l.calendar_id, l.known_calendars, l.generation,
 b.status AS booking_status, b.shoot_type,
 (SELECT json_agg(json_build_object('label',i.label,'start',i.start_at,'end',i.end_at,
 'room',(SELECT r.name FROM booking_item_resources ir JOIN resources r ON r.key=ir.resource
 WHERE ir.item_id=i.id AND r.key LIKE 'room:%' LIMIT 1)) ORDER BY i.start_at,i.position)
 FROM booking_items i WHERE i.booking_code=b.code) AS items
 FROM calendar_events e JOIN calendar_links l ON l.user_id=e.user_id
 JOIN bookings b ON b.code=e.booking_code
 WHERE e.status='pending' AND l.ciphertext IS NOT NULL AND NOT l.reconnect_required
 AND e.due_at<=clock_timestamp()
 ORDER BY e.due_at, e.booking_code LIMIT 1`;
const time = new Intl.DateTimeFormat('vi-VN', {
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});
const day = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});
const instant = (value) => ({
  dateTime: new Date(value).toISOString(),
  timeZone: 'Asia/Ho_Chi_Minh',
});
// Google accepts the base32hex alphabet; hexadecimal is a subset of it.
const eventId = (code) =>
  createHash('sha256')
    .update('gradstudio:' + code)
    .digest('hex');
const json = (auth) => ({ ...auth, 'Content-Type': 'application/json' });
const gone = (error) => [404, 410].includes(error.status);

function eventData(job) {
  const items = job.items;
  const start = Math.min(...items.map((i) => Date.parse(i.start)));
  const end = Math.max(...items.map((i) => Date.parse(i.end)));
  const multiDay = day.format(start) !== day.format(end);
  const description = items
    .map((i) => {
      const from = new Date(i.start),
        to = new Date(i.end);
      const date = multiDay ? day.format(from) + ' ' : '';
      const until = day.format(from) === day.format(to) ? '' : day.format(to) + ' ';
      return i.label + ': ' + date + time.format(from) + '–' + until + time.format(to);
    })
    .join('\n');
  return {
    summary: `GradStudio: ${job.shoot_type} (${job.booking_code})`,
    description,
    location: ['GradStudio', ...new Set(items.map((i) => i.room).filter(Boolean))].join(', '),
    start: instant(start),
    end: instant(end),
    status: 'confirmed',
    extendedProperties: {
      private: { gradstudioBooking: job.booking_code, gradstudioRevision: String(job.revision) },
    },
  };
}

/** A newer revision or a newer connection wins; this attempt stops without counting. */
class Superseded extends Error {}
/** An event with the booking's id that GradStudio did not write: it is never changed. */
class ForeignEvent extends Error {}
async function stillCurrent(db, job) {
  const { rowCount } = await db.query(
    `SELECT 1 FROM calendar_events e JOIN calendar_links l ON l.user_id=e.user_id
     WHERE e.booking_code=$1 AND e.revision=$2 AND l.generation=$3
     AND l.ciphertext IS NOT NULL AND NOT l.reconnect_required`,
    [job.booking_code, job.revision, job.generation],
  );
  if (!rowCount) throw new Superseded();
}

// The GradStudio calendar of the account that is connected now. The stored id comes first, then
// the ones created for earlier accounts, so returning to an account reuses its calendar. Only a
// calendar the account lists with the role owner qualifies: Google keeps a calendar in the list
// of the account that created it. A calendar it cannot see (404, 410) or sees under a shared
// role is skipped; any other failure is a failure of this attempt, never a reason to create one.
// Open point: an account given the owner role by sharing looks the same as the data owner.
// Without `create` (deleting, or a session that is over) no calendar is created: null.
async function calendarFor(db, c, job, auth, now, create) {
  const known = [...new Set([job.calendar_id, ...job.known_calendars].filter(Boolean))];
  for (const id of known) {
    let listed;
    try {
      listed = await google(
        c,
        CALENDAR_LIST_URL + '/' + encodeURIComponent(id) + '?fields=id,accessRole',
        { headers: auth },
      );
    } catch (error) {
      if (gone(error)) continue;
      throw error;
    }
    if (listed?.accessRole !== 'owner') continue;
    if (id !== job.calendar_id) await keepCalendar(db, job, now, 'calendar_id=$1', id);
    return id;
  }
  if (!create) return null;
  await stillCurrent(db, job);
  const created = await google(c, CALENDARS_URL, {
    method: 'POST',
    headers: json(auth),
    body: JSON.stringify({
      summary: 'GradStudio',
      description: 'Lịch chụp tại GradStudio, tự cập nhật khi đổi giờ hoặc hủy lịch.',
      timeZone: 'Asia/Ho_Chi_Minh',
    }),
  });
  if (!created?.id) throw new Error('Missing calendar');
  await keepCalendar(
    db,
    job,
    now,
    'calendar_id=$1, known_calendars=array_append(known_calendars,$1)',
    created.id,
    known.length > 0,
  );
  return created.id;
}

// Saves the calendar for this connection only, and queues the other bookings still ahead so
// they are written into it too.
async function keepCalendar(db, job, now, assignment, id, queue = true) {
  await inTransaction(db, async (tx) => {
    const saved = await tx.query(
      `UPDATE calendar_links SET ${assignment} WHERE user_id=$2 AND generation=$3`,
      [id, job.user_id, job.generation],
    );
    if (!saved.rowCount) throw new Superseded();
    if (queue) await queueFuture(tx, job.user_id, now(), job.booking_code);
  });
}

async function reconcile(db, c, job, now) {
  const auth = { Authorization: 'Bearer ' + (await access(c, job.user_id, job.ciphertext)) };
  const cancelled = job.booking_status === 'Đã hủy';
  // A session whose last milestone ended at or before now is never added where it is missing.
  const over = Math.max(...job.items.map((i) => Date.parse(i.end))) <= now().getTime();
  const calendar = await calendarFor(db, c, job, auth, now, !cancelled && !over);
  if (!calendar) return cancelled ? 'removed' : 'skipped';
  const id = eventId(job.booking_code);
  const events = CALENDARS_URL + '/' + encodeURIComponent(calendar) + '/events';
  let existing = null;
  try {
    existing = await google(c, events + '/' + id, { headers: auth });
  } catch (error) {
    if (!gone(error)) throw error;
  }
  const live = existing && existing.status !== 'cancelled';
  if (live && existing.extendedProperties?.private?.gradstudioBooking !== job.booking_code)
    throw new ForeignEvent();
  if (cancelled) {
    if (!live) return 'removed';
    await stillCurrent(db, job);
    try {
      await google(c, events + '/' + id, {
        method: 'DELETE',
        headers: { ...auth, 'If-Match': existing.etag },
      });
    } catch (error) {
      if (!gone(error)) throw error;
    }
    return 'removed';
  }
  // The marker recognises a write whose response was lost: never insert twice.
  const marker = existing?.extendedProperties?.private?.gradstudioRevision;
  if (live && Number(marker) >= Number(job.revision)) return 'synced';
  // A session that is over is only corrected where its event still is.
  if (over && !live) return 'skipped';
  await stillCurrent(db, job);
  const data = eventData(job);
  const result = existing
    ? await google(c, events + '/' + id, {
        method: 'PATCH',
        headers: { ...json(auth), 'If-Match': existing.etag },
        body: JSON.stringify(data),
      })
    : await google(c, events, {
        method: 'POST',
        headers: json(auth),
        body: JSON.stringify({ ...data, id }),
      });
  if (result?.id !== id) throw new Error('Missing confirmation');
  return 'synced';
}

/**
 * Writes the next due booking to its customer's GradStudio calendar.
 * @returns {Promise<boolean>} whether a booking was handled
 */
export async function syncNext(pool, c, now = () => new Date()) {
  if (!ready(c)) return false;
  const db = await pool.connect();
  let locked = false;
  try {
    // One worker across processes. The lock dies with its session.
    locked = (await db.query('SELECT pg_try_advisory_lock(61400318) AS ok')).rows[0].ok;
    if (!locked) return false;
    // Consents nobody confirmed in time go with their encrypted token, also when there is nothing
    // to sync. A live consent, also one whose code is being exchanged, is kept. Nothing is revoked.
    await db.query('DELETE FROM calendar_consents WHERE expires_at<=clock_timestamp()');
    const {
      rows: [job],
    } = await db.query(nextJob);
    if (!job) return false;
    let outcome;
    try {
      outcome = await reconcile(db, c, job, now);
    } catch (error) {
      if (error instanceof Superseded) return true;
      if (error instanceof RevokedGrant) {
        // An answer for an older credential must not disable a newer connection.
        await db.query(
          'UPDATE calendar_links SET reconnect_required=true WHERE user_id=$1 AND generation=$2',
          [job.user_id, job.generation],
        );
        return true;
      }
      if (
        error instanceof ForeignEvent ||
        error.status === 400 ||
        (error.status === 403 && !error.rateLimited)
      )
        outcome = 'error';
      else outcome = job.attempts >= 4 ? 'error' : 'retry';
    }
    // A newer revision stays pending even when an older write finished, and so does a booking
    // whose connection changed meanwhile: an answer for an older connection is dropped.
    await db.query(
      `UPDATE calendar_events SET
       status=CASE WHEN $3='retry' THEN 'pending' ELSE $3 END,
       attempts=CASE WHEN $3 IN ('synced','removed','skipped') THEN 0 ELSE attempts+1 END,
       due_at=CASE WHEN $3='retry' THEN clock_timestamp()+interval '15 seconds'*power(2,attempts)
         ELSE due_at END
       WHERE booking_code=$1 AND revision=$2
       AND EXISTS(SELECT 1 FROM calendar_links l WHERE l.user_id=calendar_events.user_id
         AND l.generation=$4 AND l.ciphertext IS NOT NULL)`,
      [job.booking_code, job.revision, outcome, job.generation],
    );
    return true;
  } finally {
    let discard = false;
    try {
      if (locked) await db.query('SELECT pg_advisory_unlock(61400318)');
    } catch {
      discard = true;
    }
    db.release(discard);
  }
}

export function startCalendar(pool, c, now = () => new Date()) {
  if (!ready(c)) return () => {};
  let working = false;
  const timer = setInterval(async () => {
    if (working) return;
    working = true;
    try {
      for (let i = 0; i < 20 && (await syncNext(pool, c, now)); i++);
    } catch {
      console.error('Calendar sync temporarily unavailable');
    } finally {
      working = false;
    }
  }, 5000);
  timer.unref();
  return () => clearInterval(timer);
}
