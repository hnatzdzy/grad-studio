import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import { AppError, validationFailed } from '../errors.js';
import { inTransaction } from '../db.js';

const scope = 'https://www.googleapis.com/auth/calendar.events.owned';
const hash = (value) => createHash('sha256').update(value).digest('base64url');
const nonce = () => randomBytes(32).toString('base64url');
export const unavailable = () =>
  new AppError(
    409,
    'INVALID_STATUS',
    'Chưa kết nối được Google Calendar. Vui lòng kiểm tra cấu hình và kết nối lại.',
  );
export function ready(c) {
  if (!c?.clientId || !c.secret || !c.studio || !c.redirect || !/^[a-f0-9]{64}$/i.test(c.key))
    return false;
  try {
    const u = new URL(c.redirect);
    return (
      (u.protocol === 'https:' ||
        (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))) &&
      u.pathname === '/api/admin/calendar/callback' &&
      !u.search &&
      !u.hash &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}
export function begin(db, c, user, res) {
  if (!ready(c)) throw unavailable();
  const state = nonce(),
    browser = nonce();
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
  res.cookie('studioGrant', browser, {
    httpOnly: true,
    sameSite: 'lax',
    secure: c.redirect.startsWith('https:'),
    path: '/api/admin/calendar/callback',
    maxAge: 600000,
  });
  return db
    .query(
      `INSERT INTO calendar_grants(owner_id,state_hash,browser_hash,expires_at)
 VALUES($1,$2,$3,clock_timestamp()+interval '10 minutes') ON CONFLICT(singleton)
 DO UPDATE SET owner_id=$1,state_hash=$2,browser_hash=$3,expires_at=excluded.expires_at,consumed=false`,
      [user.id, hash(state), hash(browser)],
    )
    .then(() => ({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + params }));
}

function seal(c, value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(c.key, 'hex'), iv);
  cipher.setAAD(Buffer.from(c.studio));
  return Buffer.concat([iv, cipher.update(value), cipher.final(), cipher.getAuthTag()]).toString(
    'base64',
  );
}
function open(c, value) {
  const data = Buffer.from(value, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(c.key, 'hex'), data.subarray(0, 12));
  cipher.setAAD(Buffer.from(c.studio));
  cipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString();
}

export class RevokedGrant extends Error {}
const rateLimits = new Set(['rateLimitExceeded', 'userRateLimitExceeded']);

export async function google(c, url, options) {
  const response = await (c.fetch ?? fetch)(url, {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    if (
      url === 'https://oauth2.googleapis.com/token' &&
      options.body.get('grant_type') === 'refresh_token'
    ) {
      const data = await response.json().catch(() => null);
      if (data?.error === 'invalid_grant') throw new RevokedGrant();
    }
    const failure = Object.assign(new Error('Calendar request failed'), {
      status: response.status,
    });
    if (response.status === 403 && url.startsWith('https://www.googleapis.com/calendar/')) {
      // Retain only the retry decision. A mixed or unknown reason needs studio review.
      const data = await response.json().catch(() => null);
      const reasons = data?.error?.errors;
      failure.rateLimited =
        Array.isArray(reasons) &&
        reasons.length > 0 &&
        reasons.every((entry) => rateLimits.has(entry?.reason));
    }
    throw failure;
  }
  return response.status === 204 ? null : response.json();
}
export const eventsUrl = (c) =>
  'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(c.studio) + '/events';
async function exchange(c, params) {
  const result = await google(c, 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, ...params }),
  });
  if (!result?.access_token) throw unavailable();
  return result;
}
export async function access(c, ciphertext) {
  const tokens = await exchange(c, {
    grant_type: 'refresh_token',
    refresh_token: open(c, ciphertext),
  });
  return tokens.access_token;
}
export async function finish(db, c, req, res) {
  const { state, code } = req.query;
  const browser = req.headers.cookie?.match(/(?:^|; *)studioGrant=([\w-]+)/)?.[1];
  if (!browser || typeof state !== 'string' || !state || !/^[\w-]+$/.test(state))
    throw validationFailed();
  if (!ready(c)) throw unavailable();
  const digest = hash(state);
  const grant = await db.query(
    `UPDATE calendar_grants SET consumed=true WHERE state_hash=$1 AND browser_hash=$2
 AND NOT consumed AND EXISTS(SELECT 1 FROM users WHERE id=owner_id AND role='superadmin' AND status='active') RETURNING expires_at>clock_timestamp() AS valid`,
    [digest, hash(browser)],
  );
  if (!grant.rowCount) throw validationFailed();
  res.clearCookie('studioGrant', { path: '/api/admin/calendar/callback' });
  if (
    !grant.rows[0].valid ||
    typeof code !== 'string' ||
    !code ||
    Object.keys(req.query).some(
      (k) => !['code', 'state', 'scope', 'authuser', 'hd', 'prompt', 'iss'].includes(k),
    )
  )
    throw validationFailed();
  let encrypted;
  try {
    const tokens = await exchange(c, {
      grant_type: 'authorization_code',
      code,
      code_verifier: browser,
      redirect_uri: c.redirect,
    });
    const check = await google(c, eventsUrl(c) + '?maxResults=1&fields=accessRole', {
      headers: { Authorization: 'Bearer ' + tokens.access_token },
    });
    if (check.accessRole !== 'owner' || !tokens.refresh_token) throw unavailable();
    encrypted = seal(c, tokens.refresh_token);
  } catch {
    throw unavailable();
  }
  // A concurrent disconnect or a newer grant wins even during the round trip.
  await inTransaction(db, async (tx) => {
    const saved = await tx.query(
      `WITH g AS (DELETE FROM calendar_grants WHERE state_hash=$1 AND expires_at>clock_timestamp() RETURNING owner_id)
 INSERT INTO calendar_connection(owner_id,studio,ciphertext)
 SELECT owner_id,$2,$3 FROM g JOIN users ON id=owner_id WHERE role='superadmin' AND status='active'
 ON CONFLICT(singleton) DO UPDATE SET owner_id=excluded.owner_id,studio=$2,ciphertext=$3,reconnect_required=false`,
      [digest, c.studio, encrypted],
    );
    if (!saved.rowCount) throw unavailable();
  });
}
