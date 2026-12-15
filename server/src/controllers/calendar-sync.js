import { AppError, validationFailed, notFound, forbidden } from '../errors.js';
import {
  ready,
  readable,
  begin,
  finish,
  confirm,
  disconnect,
} from '../services/calendar-google.js';

export function validate(req, res, next) {
  res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' });
  if (
    req.body !== undefined ||
    (req.path !== '/calendar/callback' && Object.keys(req.query).length) ||
    (req.params.code !== undefined && !/^GS-[0-9]{4,}$/.test(req.params.code))
  )
    throw validationFailed();
  next();
}

export async function connection(req, res) {
  const { db, config } = req.app.locals;
  if (!ready(config.calendar))
    return res.json({ configured: false, connected: false, reconnectRequired: false });
  const {
    rows: [link],
  } = await db.query(
    'SELECT ciphertext, reconnect_required FROM calendar_links WHERE user_id=$1 AND ciphertext IS NOT NULL',
    [req.user.id],
  );
  // A token sealed for another key or OAuth client cannot be used: the customer connects again.
  const reconnect =
    !!link && (link.reconnect_required || !readable(config.calendar, req.user.id, link.ciphertext));
  res.json({ configured: true, connected: !!link && !reconnect, reconnectRequired: reconnect });
}

export async function connect(req, res) {
  const { db, config } = req.app.locals;
  res.json(await begin(db, config.calendar, req.user, res));
}

export async function callback(req, res) {
  const { db, config } = req.app.locals;
  const result = await finish(db, config.calendar, req, res);
  res.redirect(303, '/lich-chup?google-calendar=' + result);
}

export async function confirmConnection(req, res) {
  const { db, config, now } = req.app.locals;
  res.json(await confirm(db, config.calendar, req.user, req, res, now()));
}

export async function disconnectCalendar(req, res) {
  const { db, config } = req.app.locals;
  res.json({ connected: false, revoke: await disconnect(db, config.calendar, req.user) });
}

// Unfinished work waits while the customer is disconnected or must reconnect. A session that was
// over before its event reached the connected account ('skipped') has nothing to sync: null.
const sync = `SELECT b.customer_id, CASE
  WHEN e.status='skipped' THEN NULL
  WHEN e.status IN ('pending','error') AND NOT ($2 AND COALESCE(
    l.ciphertext IS NOT NULL AND NOT l.reconnect_required, false)) THEN 'paused'
  ELSE e.status END AS status
  FROM bookings b LEFT JOIN calendar_events e ON e.booking_code=b.code
  LEFT JOIN calendar_links l ON l.user_id=b.customer_id WHERE b.code=$1`;

export async function bookingSync(req, res) {
  const { db, config } = req.app.locals;
  const code = req.params.code;
  const configured = ready(config.calendar);
  const {
    rows: [row],
  } = await db.query(sync, [code, configured]);
  if (!row) throw notFound();
  if (row.customer_id !== req.user.id) throw forbidden();
  if (req.method !== 'POST') return res.json({ status: row.status });
  const changed = await db.query(
    `UPDATE calendar_events SET status='pending', attempts=0, due_at=now()
     WHERE booking_code=$1 AND user_id=$2 AND status='error' AND $3
     AND EXISTS(SELECT 1 FROM calendar_links WHERE user_id=$2
       AND ciphertext IS NOT NULL AND NOT reconnect_required)`,
    [code, req.user.id, configured],
  );
  if (!changed.rowCount)
    throw new AppError(409, 'INVALID_STATUS', 'Chỉ thử lại được khi đồng bộ lịch gặp lỗi.');
  res.status(202).json({ status: 'pending' });
}
