import jwt from 'jsonwebtoken';
import { forbidden, unauthenticated } from '../errors.js';

/** The four roles of the studio. The superadmin never handles bookings, so it is not an admin. */
export const ROLES = ['customer', 'staff', 'admin', 'superadmin'];

const BEARER = /^Bearer\s+(\S+)$/i;

/**
 * Reads `Authorization: Bearer <token>`, checks the signature and the expiry with the secret from
 * the config, then checks that the account still exists and is not locked (auth.md), and sets
 * `req.user = { id, role }`. The id and the role come from the token only; nothing in the body,
 * the query or another header can change them.
 * Missing, malformed, unsigned, expired or unknown tokens, and the tokens of a locked or deleted
 * account, get 401 UNAUTHENTICATED.
 */
export async function requireAuth(req, _res, next) {
  const match = BEARER.exec(req.get('authorization') ?? '');
  if (!match) return next(unauthenticated());

  let payload;
  try {
    payload = jwt.verify(match[1], req.app.locals.config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(unauthenticated());
  }
  // A token with no expiry would never run out; the server only signs tokens that do.
  const expires = typeof payload.exp === 'number';
  if (!expires || typeof payload.sub !== 'string' || !ROLES.includes(payload.role)) {
    return next(unauthenticated());
  }
  const { rows } = await req.app.locals.db.query('SELECT status FROM users WHERE id = $1', [
    payload.sub,
  ]);
  if (rows[0]?.status !== 'active') return next(unauthenticated());
  req.user = { id: payload.sub, role: payload.role };
  return next();
}

/**
 * Use after requireAuth. A user whose role is not in the list gets 403 FORBIDDEN.
 * @param {...string} roles one or more of ROLES
 */
export function requireRole(...roles) {
  const unknown = roles.filter((role) => !ROLES.includes(role));
  if (roles.length === 0 || unknown.length > 0) {
    throw new Error(`requireRole needs roles from ${ROLES.join(', ')}; got "${roles.join(', ')}"`);
  }
  return (req, _res, next) => {
    if (!req.user) return next(unauthenticated());
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
}
