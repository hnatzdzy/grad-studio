import { AppError, validationFailed, notFound, forbidden } from '../errors.js';
import { inTransaction } from '../db.js';
import { ready, begin, finish } from '../services/calendar-google.js';

export function validate(req, res, next) {
  res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' });
  if (
    req.body !== undefined ||
    (req.path !== '/admin/calendar/callback' && Object.keys(req.query).length) ||
    (req.params.code !== undefined && !/^GS-[0-9]{4,}$/.test(req.params.code))
  )
    throw validationFailed();
  next();
}
export async function settings(req, res) {
  const {
    db,
    config: { calendar: c },
  } = req.app.locals;
  const configured = ready(c);
  if (!configured) return res.json({ configured, connected: false });
  const {
    rows: [state],
  } = await db.query(
    `SELECT
    (SELECT reconnect_required FROM calendar_connection WHERE studio=$1) AS revoked,
    EXISTS(SELECT 1 FROM calendar_outbox WHERE needs_attention OR
    (status IN ('pending','error') AND studio<>$1)) AS attention`,
    [c.studio],
  );
  res.json({
    configured,
    connected: state.revoked === false,
    recipientConfigured: !!c.recipient?.trim(),
    ...(state.revoked && { reconnectRequired: true }),
    ...(state.attention && { needsAttention: true }),
  });
}
export async function connect(req, res) {
  const { db, config } = req.app.locals;
  res.json(await begin(db, config.calendar, req.user, res));
}
export async function callback(req, res) {
  const { db, config } = req.app.locals;
  await finish(db, config.calendar, req, res);
  res.redirect(303, '/he-thong/cai-dat');
}
export async function disconnect(req, res) {
  await inTransaction(req.app.locals.db, async (tx) => {
    await tx.query('DELETE FROM calendar_grants');
    await tx.query('DELETE FROM calendar_connection');
  });
  res.json({ connected: false });
}
export async function booking(req, res) {
  const { db } = req.app.locals;
  const code = req.params.code;
  const c = req.app.locals.config.calendar;
  const studio = ready(c) ? c.studio : null;
  const recipient = c?.recipient?.trim() ? c.recipient : null;
  const {
    rows: [row],
  } = await db.query(
    `SELECT b.customer_id, CASE
      WHEN j.needs_attention THEN 'attention'
      WHEN j.status IN ('pending','error') AND NOT EXISTS(
        SELECT 1 FROM calendar_connection c WHERE c.studio=j.studio AND c.studio=$2
        AND NOT c.reconnect_required AND j.recipient=$3
      ) THEN 'paused'
      ELSE j.status END AS status FROM bookings b LEFT JOIN calendar_outbox j ON j.booking_code=b.code WHERE b.code=$1`,
    [code, studio, recipient],
  );
  if (!row) throw notFound();
  if (row.customer_id !== req.user.id) throw forbidden();
  if (req.method !== 'POST') return res.json({ status: row.status });
  const changed = await db.query(
    `UPDATE calendar_outbox SET attempts=0,status='pending',due_at=now() WHERE booking_code=$1 AND status='error' AND NOT needs_attention
 AND studio=$3 AND recipient=$4 AND EXISTS(SELECT 1 FROM calendar_connection WHERE studio=$3 AND NOT reconnect_required)
 AND EXISTS(SELECT 1 FROM bookings WHERE code=$1 AND customer_id=$2)`,
    [code, req.user.id, studio, recipient],
  );
  if (!changed.rowCount)
    throw new AppError(409, 'INVALID_STATUS', 'Chỉ thử lại được khi lời mời gặp lỗi.');
  res.status(202).json({ status: 'pending' });
}
