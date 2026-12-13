import { createHash } from 'node:crypto';
import { access, eventsUrl, google, ready, RevokedGrant } from './calendar-google.js';

// Read one consistent snapshot. Never keep a transaction or booking lock across HTTP.
const nextJob = `SELECT j.*,c.ciphertext,b.status AS booking_status,b.shoot_type,
 (SELECT json_agg(json_build_object('label',i.label,'start',i.start_at,'end',i.end_at,
 'room',(SELECT r.name FROM booking_item_resources ir JOIN resources r ON r.key=ir.resource
 WHERE ir.item_id=i.id AND r.key LIKE 'room:%' LIMIT 1)) ORDER BY i.start_at,i.position)
 FROM booking_items i WHERE i.booking_code=b.code) AS items
 FROM calendar_outbox j JOIN bookings b ON b.code=j.booking_code
 JOIN calendar_connection c ON c.studio=j.studio
 WHERE j.status='pending' AND NOT j.needs_attention AND NOT c.reconnect_required
 AND j.studio=$1 AND j.recipient=$2 AND j.due_at<=clock_timestamp()
 ORDER BY j.due_at,j.booking_code LIMIT 1`;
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
function eventData(job, id) {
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
    summary: 'GradStudio: ' + job.shoot_type,
    description,
    location: ['GradStudio', ...new Set(items.map((i) => i.room).filter(Boolean))].join(', '),
    start: instant(start),
    end: instant(end),
    extendedProperties: { private: { studioEvent: id, revision: String(job.revision) } },
  };
}

async function reconcile(db, c, job) {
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
    if (error.status === 410 && job.booking_status !== 'Đã hủy') return 'attention';
  }
  const cancel = job.booking_status === 'Đã hủy';
  if (existing?.status === 'cancelled') {
    if (cancel) return 'cancelled';
    return 'attention';
  }
  if (existing) {
    // Refuse to notify unapproved guests added manually in Google Calendar.
    if (existing.attendees?.some((a) => !a.organizer && a.email?.toLowerCase() !== job.recipient))
      return 'attention';
    const marker = existing.extendedProperties?.private;
    if (marker?.studioEvent !== id || !existing.etag) return 'attention';
    if (!cancel && Number(marker.revision) >= Number(job.revision)) return 'sent';
    headers['If-Match'] = existing.etag;
  }
  if (!existing && cancel) return 'cancelled';
  // Only a known first delivery may create an event after a lookup misses.
  if (!existing && (job.remote_seen || job.legacy_unverified)) return 'attention';
  if (!cancel && job.booking_status !== 'Đã đặt lịch') throw new Error('Inactive booking');
  const fresh = await db.query(
    `SELECT 1 FROM calendar_outbox j JOIN calendar_connection c ON c.studio=j.studio
 WHERE booking_code=$1 AND revision=$2 AND c.ciphertext=$3 AND NOT c.reconnect_required`,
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
  // Only the exact approved recipient can be selected, even after a restart.
  if (!ready(c) || !c.recipient?.trim()) return;
  const db = await pool.connect();
  let locked = false;
  try {
    // Serialize this studio's worker across processes. The lock dies with its session.
    locked = (await db.query('SELECT pg_try_advisory_lock(61400317) AS ok')).rows[0].ok;
    if (!locked) return;
    const {
      rows: [job],
    } = await db.query(nextJob, [c.studio, c.recipient]);
    if (!job) return;
    let outcome;
    try {
      outcome = await reconcile(db, c, job);
    } catch (error) {
      if (error instanceof RevokedGrant) {
        // A response for an old credential must not disable a newer connection.
        await db.query(
          'UPDATE calendar_connection SET reconnect_required=true WHERE studio=$1 AND ciphertext=$2',
          [job.studio, job.ciphertext],
        );
        return;
      }
      if (error.status === 400 || (error.status === 403 && !error.rateLimited))
        outcome = 'attention';
      else outcome = job.attempts >= 4 ? 'error' : 'pending';
    }
    // A newer schedule needs to know the remote event exists even if the old
    // revision's completion must not mark the new revision as sent.
    await db.query(
      `UPDATE calendar_outbox SET
      remote_seen=remote_seen OR $3='sent',
      legacy_unverified=legacy_unverified AND $3 NOT IN ('sent','cancelled'),
      needs_attention=$3='attention' AND revision=$2,
      status=CASE WHEN revision<>$2 THEN status WHEN $3='attention' THEN 'error' ELSE $3 END,
      attempts=CASE WHEN revision=$2 THEN attempts+1 ELSE attempts END,
      due_at=CASE WHEN revision=$2 THEN clock_timestamp()+interval '15 seconds'*power(2,attempts) ELSE due_at END
      WHERE booking_code=$1 AND (revision=$2 OR $3='sent')
      AND EXISTS(SELECT 1 FROM calendar_connection c WHERE c.studio=calendar_outbox.studio AND c.ciphertext=$4)`,
      [job.booking_code, job.revision, outcome, job.ciphertext],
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
