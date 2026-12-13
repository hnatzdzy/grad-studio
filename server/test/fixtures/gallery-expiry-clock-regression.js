// Fixture of gallery-expiry-clock-regression.test.js (Hằng). Test code only: the server never calls
// it. Each helper changes one payment of one booking with parameterised SQL, holds one booking
// lock, or watches the database; none replaces the request under test, and no gateway is
// contacted.

const LOCK_SQL = 'SELECT code FROM bookings WHERE code = $1 FOR UPDATE';

/**
 * Gives an attempt created through POST /api/payments the shape a VNPay remaining attempt had when
 * `create` in repositories/payments.js wrote it before Vy's `3344ebe` (7 December 2026) and before
 * migration 010 ran: `created_at` on the business clock, `expires_at` fifteen minutes later on the
 * same clock, `gateway_expires_at` NULL, and the checkout URL with its `vnp_ExpireDate`. The URL is
 * the one the server stored; only `vnp_ExpireDate` (or, for the untrusted controls, the whole
 * value) is replaced. The row is therefore constructed test data in a historical shape, not a
 * transaction a gateway knows; its checkout signature no longer matches and it is never confirmed.
 * @param {import('pg').Pool} db
 * @param {string} code the booking the payment must belong to
 * @param {string} paymentId
 * @param {{ createdAt: string, expiresAt: string, expireDate?: string, redirectUrl?: string }} shape
 *   `expireDate` as `yyyyMMddHHmmss` in Vietnam time, or a whole `redirectUrl` instead
 * @returns {Promise<{ redirectUrl: string }>}
 */
export async function shapeLegacyVnpayAttempt(db, code, paymentId, shape) {
  const current = (
    await db.query(
      `SELECT gateway_response->>'redirectUrl' AS url FROM payments
       WHERE id = $1 AND booking_code = $2 AND provider = 'vnpay'`,
      [paymentId, code],
    )
  ).rows[0];
  if (!current)
    throw new Error(`shapeLegacyVnpayAttempt: no VNPay attempt ${paymentId} of ${code}`);
  let redirectUrl = shape.redirectUrl;
  if (redirectUrl === undefined) {
    const url = new URL(current.url);
    url.searchParams.set('vnp_ExpireDate', shape.expireDate);
    redirectUrl = url.href;
  }
  const { rowCount } = await db.query(
    `UPDATE payments
     SET gateway_expires_at = NULL, created_at = $3, expires_at = $4,
         gateway_response = jsonb_build_object('redirectUrl', $5::text)
     WHERE id = $1 AND booking_code = $2 AND status = 'Chờ thanh toán'`,
    [paymentId, code, shape.createdAt, shape.expiresAt, redirectUrl],
  );
  if (rowCount !== 1) throw new Error(`shapeLegacyVnpayAttempt: ${paymentId} is not pending`);
  return { redirectUrl };
}

/**
 * Holds the booking row lock in a transaction on its own client, as another request holding it
 * would (the same statement as `lockBooking` in repositories/gallery.js), while `whileHeld(holder)`
 * runs. This function owns the client: on success it commits, on any failure it rolls back, and in
 * both cases it releases the client exactly once (destroying it after a failure, so a client in an
 * unknown state never returns to the pool). The lock is gone when the returned promise settles.
 * @template T
 * @param {import('pg').Pool} db
 * @param {string} code
 * @param {(holder: import('pg').PoolClient) => Promise<T>} whileHeld
 * @returns {Promise<T>}
 */
export async function withBookingLockHeld(db, code, whileHeld) {
  const holder = await db.connect();
  let failure;
  // A connection lost while held is emitted on the client; without a listener it would be an
  // uncaught error. It is kept so the client is destroyed, and the next query on it fails.
  const lost = (err) => {
    failure ??= err;
  };
  holder.on('error', lost);
  try {
    await holder.query('BEGIN');
    const { rowCount } = await holder.query(LOCK_SQL, [code]);
    if (rowCount !== 1) throw new Error(`withBookingLockHeld: no booking ${code}`);
    const result = await whileHeld(holder);
    await holder.query('COMMIT');
    return result;
  } catch (err) {
    failure ??= err;
    // Ends the transaction and its lock when the connection still works; when it does not, the
    // destroyed connection ends them on the server.
    await holder.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    holder.off('error', lost);
    holder.release(failure);
  }
}

/**
 * Waits until another session of this database is blocked on the booking lock statement, and
 * returns that session's transaction start (`pg_stat_activity.xact_start`, the instant PostgreSQL
 * returns as `CURRENT_TIMESTAMP` inside it), as text so its microseconds are kept. This is synchronisation on observable database state:
 * the test continues only once the request under test is waiting, never after a fixed delay. Gives
 * up after `limitMs` with an error, so a failure to block is reported, not hidden.
 * @param {import('pg').PoolClient} holder the session holding the lock
 * @returns {Promise<{ pid: number, xactStart: string }>}
 */
export async function waitForBlockedLock(holder, { limitMs = 5000 } = {}) {
  const until = Date.now() + limitMs;
  for (;;) {
    // Inside the holder's transaction PostgreSQL keeps the first activity snapshot; drop it so
    // each poll sees the current sessions.
    await holder.query('SELECT pg_stat_clear_snapshot()');
    const { rows } = await holder.query(
      `SELECT pid, xact_start::text AS xact_start FROM pg_stat_activity
       WHERE datname = current_database() AND pid <> pg_backend_pid()
         AND wait_event_type = 'Lock' AND query = $1`,
      [LOCK_SQL],
    );
    if (rows.length === 1) return { pid: rows[0].pid, xactStart: rows[0].xact_start };
    if (rows.length > 1) throw new Error('waitForBlockedLock: more than one session is waiting');
    if (Date.now() > until) throw new Error('waitForBlockedLock: no request blocked on the lock');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/**
 * Sets a real gateway attempt's stored deadline (and, as the server writes for a real attempt, its
 * `expires_at`) to `at` plus `offsetMs`, keeping its lifetime: `created_at` moves by the same
 * amount. Run on the holder's client, so the change commits together with the lock release.
 * @param {string | Date} at a timestamp; text keeps PostgreSQL's microseconds
 * @returns {Promise<string>} the stored deadline, as PostgreSQL text
 */
export async function setGatewayDeadline(q, code, paymentId, at, offsetMs) {
  const { rows } = await q.query(
    `UPDATE payments
     SET created_at = created_at - (gateway_expires_at - ($3::timestamptz + make_interval(secs => $4::double precision / 1000))),
         expires_at = $3::timestamptz + make_interval(secs => $4::double precision / 1000),
         gateway_expires_at = $3::timestamptz + make_interval(secs => $4::double precision / 1000)
     WHERE id = $1 AND booking_code = $2 AND gateway_expires_at IS NOT NULL
     RETURNING gateway_expires_at::text AS deadline`,
    [paymentId, code, at, offsetMs],
  );
  if (rows.length !== 1) throw new Error(`setGatewayDeadline: no gateway attempt ${paymentId}`);
  return rows[0].deadline;
}

/**
 * Waits until the actual time, read from the database's `clock_timestamp()`, is past `deadline`,
 * and returns that observation. Polls (5 ms apart) instead of sleeping for a fixed time; the
 * comparison is made by PostgreSQL, so no precision is lost in JavaScript. After `limitMs` it
 * throws a setup error: the scenario was not reached, which is not a result of the test.
 * @param {import('pg').PoolClient} q
 * @param {string | Date} deadline
 * @returns {Promise<string>} the first observed time past the deadline, as PostgreSQL text
 */
export async function waitUntilActualTimePasses(q, deadline, { limitMs = 2000 } = {}) {
  const until = Date.now() + limitMs;
  for (;;) {
    const { rows } = await q.query(
      `SELECT t::text AS observed, t > $1::timestamptz AS past
       FROM (SELECT clock_timestamp() AS t) AS now`,
      [deadline],
    );
    if (rows[0].past) return rows[0].observed;
    if (Date.now() > until) {
      throw new Error(`setup: the actual time did not pass ${deadline} within ${limitMs} ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}
