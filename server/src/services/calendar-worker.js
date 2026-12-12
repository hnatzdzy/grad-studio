import { createHash } from 'node:crypto';
import { access, eventsUrl, google, ready } from './calendar-google.js';

// Read one consistent snapshot. Never keep a transaction or booking lock across HTTP.
const nextJob = `SELECT j.*,c.ciphertext,b.status AS booking_status,b.shoot_type,
 (SELECT json_agg(json_build_object('label',i.label,'start',i.start_at,'end',i.end_at,
 'room',(SELECT r.name FROM booking_item_resources ir JOIN resources r ON r.key=ir.resource
 WHERE ir.item_id=i.id AND r.key LIKE 'room:%' LIMIT 1)) ORDER BY i.start_at)
 FROM booking_items i WHERE i.booking_code=b.code) AS items
 FROM calendar_outbox j JOIN bookings b ON b.code=j.booking_code
 JOIN calendar_connection c ON c.studio=j.studio
 WHERE j.status='pending' AND j.studio=$1 AND j.due_at<=clock_timestamp()
 ORDER BY j.due_at,j.booking_code LIMIT 1`;
const time = new Intl.DateTimeFormat('vi-VN', {
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});
const instant = (value) => ({
  dateTime: new Date(value).toISOString(),
  timeZone: 'Asia/Ho_Chi_Minh',
});
function eventData(job, id) {
  const items = job.items;
  const description = items
    .map(
      (i) => time.format(new Date(i.start)) + '–' + time.format(new Date(i.end)) + ' · ' + i.label,
    )
    .join('\n');
  return {
    summary: 'GradStudio · ' + job.shoot_type,
    description,
    location: ['GradStudio', ...new Set(items.map((i) => i.room).filter(Boolean))].join(', '),
    start: instant(items[0].start),
    end: instant(items.at(-1).end),
    extendedProperties: { private: { studioEvent: id, revision: String(job.revision) } },
  };
}

async function reconcile(db, c, job) {
  // Local demo interlock: no address override, even from the studio UI.
  if (job.recipient !== c.recipient)
    throw Object.assign(new Error('Recipient not enabled'), { status: 403 });
  const token = await access(c, job.ciphertext);
  const id = createHash('sha256')
    .update('gradstudio:' + job.studio + ':' + job.booking_code)
    .digest('hex');
  const base = eventsUrl(c);
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  let existing;
  try {
    existing = await google(c, base + '/' + id, { headers });
  } catch (error) {
    if (![404, 410].includes(error.status)) throw error;
  }
  const cancel = job.booking_status === 'Đã hủy';
  if (existing?.status === 'cancelled') {
    if (cancel) return 'cancelled';
    throw new Error('Event removed externally');
  }
  if (existing) {
    // Refuse to notify unapproved guests added manually in Google Calendar.
    if (existing.attendees?.some((a) => !a.organizer && a.email?.toLowerCase() !== job.recipient))
      throw Object.assign(new Error('Unexpected attendee'), { status: 403 });
    const marker = existing.extendedProperties?.private;
    if (marker?.studioEvent !== id || !existing.etag) throw new Error('Unmanaged event');
    if (!cancel && Number(marker.revision) >= Number(job.revision)) return 'sent';
    headers['If-Match'] = existing.etag;
  }
  if (!existing && cancel) return 'cancelled';
  if (!cancel && job.booking_status !== 'Đã đặt lịch') throw new Error('Inactive booking');
  const fresh = await db.query(
    `SELECT 1 FROM calendar_outbox j JOIN calendar_connection c ON c.studio=j.studio
 WHERE booking_code=$1 AND revision=$2 AND c.ciphertext=$3`,
    [job.booking_code, job.revision, job.ciphertext],
  );
  if (!fresh.rowCount) throw new Error('Superseded');
  const data = cancel ? undefined : eventData(job, id);
  if (!existing)
    Object.assign(data, {
      id,
      attendees: [{ email: job.recipient }],
      guestsCanInviteOthers: false,
    });
  const result = await google(c, base + (existing ? '/' + id : '') + '?sendUpdates=all', {
    method: cancel ? 'DELETE' : existing ? 'PATCH' : 'POST',
    headers,
    body: JSON.stringify(data),
  });
  if (!cancel && result?.id !== id) throw new Error('Missing confirmation');
  return cancel ? 'cancelled' : 'sent';
}

export async function deliverNext(pool, c) {
  if (!ready(c)) return;
  const db = await pool.connect();
  let locked = false;
  try {
    // Serialize this studio's worker across processes. The lock dies with its session.
    locked = (await db.query('SELECT pg_try_advisory_lock(61400317) AS ok')).rows[0].ok;
    if (!locked) return;
    const {
      rows: [job],
    } = await db.query(nextJob, [c.studio]);
    if (!job) return;
    let outcome;
    try {
      outcome = await reconcile(db, c, job);
    } catch (error) {
      outcome = [400, 403].includes(error.status) || job.attempts >= 4 ? 'error' : 'pending';
    }
    await db.query(
      `UPDATE calendar_outbox SET status=$3, attempts=attempts+1,
 due_at=clock_timestamp()+interval '15 seconds'*power(2,attempts)
 WHERE booking_code=$1 AND revision=$2`,
      [job.booking_code, job.revision, outcome],
    );
  } finally {
    let discard = false;
    try {
      if (locked) await db.query('SELECT pg_advisory_unlock(61400317)');
    } catch {
      discard = true;
    }
    db.release(discard);
  }
}

export function startCalendar(pool, c) {
  if (!ready(c)) return () => {};
  let working = false;
  const timer = setInterval(async () => {
    if (working) return;
    working = true;
    try {
      await deliverNext(pool, c);
    } catch {
      console.error('Calendar queue temporarily unavailable');
    } finally {
      working = false;
    }
  }, 5000);
  timer.unref();
  return () => clearInterval(timer);
}
