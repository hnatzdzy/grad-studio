import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import { AppError, validationFailed } from '../errors.js';
import { inTransaction } from '../db.js';

// Only calendars this app creates: no other calendar of the customer is visible to it.
export const scope = 'https://www.googleapis.com/auth/calendar.app.created';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
export const CALENDARS_URL = 'https://www.googleapis.com/calendar/v3/calendars';
const CALLBACK_PATH = '/api/calendar/callback';
const COOKIE = 'calendarGrant';
const GOOGLE_QUERY = ['code', 'state', 'scope', 'authuser', 'hd', 'prompt', 'iss', 'error'];

const hash = (value) => createHash('sha256').update(value).digest('base64url');
const nonce = () => randomBytes(32).toString('base64url');
export const unavailable = () =>
  new AppError(409, 'INVALID_STATUS', 'Studio chưa bật đồng bộ Google Calendar.');

export function ready(c) {
  if (!c?.clientId || !c.secret || !c.redirect || !/^[a-f0-9]{64}$/i.test(c.key ?? ''))
    return false;
  try {
    const u = new URL(c.redirect);
    return (
      (u.protocol === 'https:' ||
        (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))) &&
      u.pathname === CALLBACK_PATH &&
      !u.search &&
      !u.hash &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}

// The customer id is associated data: a token copied to another row does not decrypt.
function seal(c, userId, value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(c.key, 'hex'), iv);
  cipher.setAAD(Buffer.from('gradstudio-calendar:' + userId));
  return Buffer.concat([iv, cipher.update(value), cipher.final(), cipher.getAuthTag()]).toString(
    'base64',
  );
}
function open(c, userId, value) {
  const data = Buffer.from(value, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(c.key, 'hex'), data.subarray(0, 12));
  cipher.setAAD(Buffer.from('gradstudio-calendar:' + userId));
  cipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString();
}

/** The stored grant no longer works: the customer must connect again. */
export class RevokedGrant extends Error {}
const rateLimits = new Set(['rateLimitExceeded', 'userRateLimitExceeded']);

export async function google(c, url, options = {}) {
  const response = await (c.fetch ?? fetch)(url, {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    if (url === TOKEN_URL && options.body.get('grant_type') === 'refresh_token') {
      const data = await response.json().catch(() => null);
      if (data?.error === 'invalid_grant') throw new RevokedGrant();
    }
    const failure = Object.assign(new Error('Calendar request failed'), {
      status: response.status,
    });
    if (response.status === 403 && url.startsWith(CALENDARS_URL)) {
      // Retry only a pure rate limit. A mixed or unknown reason is not retried.
      const data = await response.json().catch(() => null);
      const reasons = data?.error?.errors;
      failure.rateLimited =
        Array.isArray(reasons) &&
        reasons.length > 0 &&
        reasons.every((entry) => rateLimits.has(entry?.reason));
    }
    throw failure;
  }
  return response.status === 204 ? null : response.json().catch(() => null);
}

const token = (c, params) =>
  google(c, TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, ...params }),
  });

/** A fresh access token, kept in memory only. */
export async function access(c, userId, ciphertext) {
  let refresh;
  try {
    refresh = open(c, userId, ciphertext);
  } catch {
    throw new RevokedGrant();
  }
  const tokens = await token(c, { grant_type: 'refresh_token', refresh_token: refresh });
  if (!tokens?.access_token) throw new Error('Missing access token');
  return tokens.access_token;
}

async function revoke(c, value) {
  try {
    await google(c, REVOKE_URL, { method: 'POST', body: new URLSearchParams({ token: value }) });
    return 'done';
  } catch {
    return 'failed';
  }
}

export async function begin(db, c, user, res) {
  if (!ready(c)) throw unavailable();
  const state = nonce(),
    browser = nonce();
  await inTransaction(db, async (tx) => {
    await tx.query('DELETE FROM calendar_consents WHERE user_id=$1', [user.id]);
    await tx.query(
      `INSERT INTO calendar_consents(state_hash,user_id,browser_hash,expires_at)
       VALUES($1,$2,$3,clock_timestamp()+interval '10 minutes')`,
      [hash(state), user.id, hash(browser)],
    );
  });
  res.cookie(COOKIE, browser, {
    httpOnly: true,
    sameSite: 'lax',
    secure: c.redirect.startsWith('https:'),
    path: CALLBACK_PATH,
    maxAge: 600000,
  });
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: c.clientId,
    redirect_uri: c.redirect,
    access_type: 'offline',
    prompt: 'consent',
    scope,
    state,
    code_challenge: hash(browser),
    code_challenge_method: 'S256',
  });
  return { url: 'https://accounts.google.com/o/oauth2/v2/auth?' + params };
}

/**
 * Consumes the consent that matches state and browser, then stores the grant and queues the
 * customer's future confirmed bookings.
 * @returns {Promise<'connected' | 'denied' | 'failed'>}
 * @throws 400 VALIDATION_FAILED when no live consent of this browser matches the state
 */
export async function finish(db, c, req, res, now) {
  const { state, code, error } = req.query;
  const browser = req.headers.cookie?.match(/(?:^|; *)calendarGrant=([\w-]+)/)?.[1];
  if (
    !browser ||
    typeof state !== 'string' ||
    !/^[\w-]+$/.test(state) ||
    Object.keys(req.query).some((k) => !GOOGLE_QUERY.includes(k))
  )
    throw validationFailed();
  const consent = await db.query(
    `DELETE FROM calendar_consents WHERE state_hash=$1 AND browser_hash=$2
     RETURNING user_id, expires_at>clock_timestamp() AS valid`,
    [hash(state), hash(browser)],
  );
  if (!consent.rowCount) throw validationFailed();
  res.clearCookie(COOKIE, { path: CALLBACK_PATH });
  const { user_id: userId, valid } = consent.rows[0];
  if (!valid) throw validationFailed();
  if (error !== undefined || typeof code !== 'string' || !code) return 'denied';
  if (!ready(c)) return 'failed';
  let tokens;
  try {
    tokens = await token(c, {
      grant_type: 'authorization_code',
      code,
      code_verifier: browser,
      redirect_uri: c.redirect,
    });
  } catch {
    return 'failed';
  }
  if (
    !tokens?.refresh_token ||
    !String(tokens.scope ?? '')
      .split(' ')
      .includes(scope)
  ) {
    // The calendar box was left unchecked: drop a grant that cannot be used.
    const unusable = tokens?.refresh_token ?? tokens?.access_token;
    if (unusable) await revoke(c, unusable);
    return 'denied';
  }
  const sealed = seal(c, userId, tokens.refresh_token);
  return inTransaction(db, async (tx) => {
    const customer = await tx.query(
      "SELECT 1 FROM users WHERE id=$1 AND role='customer' AND status='active' FOR SHARE",
      [userId],
    );
    if (!customer.rowCount) return 'failed';
    await tx.query(
      `INSERT INTO calendar_links(user_id,ciphertext) VALUES($1,$2)
       ON CONFLICT(user_id) DO UPDATE SET ciphertext=$2, reconnect_required=false,
       generation=calendar_links.generation+1`,
      [userId, sealed],
    );
    // Bookings confirmed before connecting, while their last milestone is still ahead.
    await tx.query(
      `INSERT INTO calendar_events(booking_code,user_id)
       SELECT b.code, b.customer_id FROM bookings b
       WHERE b.customer_id=$1 AND b.status='Đã đặt lịch'
       AND (SELECT max(i.end_at) FROM booking_items i WHERE i.booking_code=b.code) > $2
       ON CONFLICT(booking_code) DO NOTHING`,
      [userId, now],
    );
    await tx.query(
      `UPDATE calendar_events SET status='pending', attempts=0, due_at=now()
       WHERE user_id=$1 AND status IN ('pending','error')`,
      [userId],
    );
    return 'connected';
  });
}

/**
 * Stops syncing at once, then asks Google to revoke the grant. The GradStudio calendar and its
 * events stay in the customer's account.
 * @returns {Promise<'done' | 'failed' | 'none'>}
 */
export async function disconnect(db, c, user) {
  const previous = await inTransaction(db, async (tx) => {
    await tx.query('DELETE FROM calendar_consents WHERE user_id=$1', [user.id]);
    const { rows } = await tx.query(
      'SELECT ciphertext FROM calendar_links WHERE user_id=$1 AND ciphertext IS NOT NULL FOR UPDATE',
      [user.id],
    );
    if (!rows.length) return null;
    await tx.query(
      `UPDATE calendar_links SET ciphertext=NULL, reconnect_required=false,
       generation=generation+1 WHERE user_id=$1`,
      [user.id],
    );
    return rows[0].ciphertext;
  });
  if (!previous) return 'none';
  if (!ready(c)) return 'failed';
  let refresh;
  try {
    refresh = open(c, user.id, previous);
  } catch {
    return 'failed';
  }
  return revoke(c, refresh);
}
