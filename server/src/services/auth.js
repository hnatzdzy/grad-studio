// Sign-in, register and me (docs/api/auth.md), owned by Vy.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError, unauthenticated, validationFailed } from '../errors.js';
import * as users from '../repositories/auth.js';

/** A token expires 12 hours after sign-in (the rubric allows 24 hours at most). */
export const TOKEN_LIFETIME = '12h';
const BCRYPT_ROUNDS = 10;

const wrongCredentials = () =>
  new AppError(401, 'UNAUTHENTICATED', 'Email hoặc mật khẩu không đúng.');

// Compared against when the e-mail is unknown, so that an unknown e-mail takes as long as a wrong
// password and the answer does not tell which e-mails exist.
let unknownUserHash;
const hashForUnknownUser = async () => {
  unknownUserHash ??= await bcrypt.hash('no-such-account', BCRYPT_ROUNDS);
  return unknownUserHash;
};

const publicUser = ({ id, name, role }) => ({ id, name, role });

/**
 * Signs an account in. A wrong password, an unknown e-mail and a locked account get the same 401.
 * The role in the token is the account's, read from the database.
 * @param {{ db: import('pg').Pool, now: () => Date, config: { jwtSecret: string } }} ctx
 * @param {{ email: string, password: string }} credentials already validated
 * @returns {Promise<{ token: string, user: { id: string, name: string, role: string } }>}
 */
export async function signIn(ctx, { email, password }) {
  const user = await users.findUserByEmail(ctx.db, email.toLowerCase());
  const matches = await bcrypt.compare(
    password,
    user?.password_hash ?? (await hashForUnknownUser()),
  );
  if (!user || !matches || user.status !== 'active') throw wrongCredentials();

  return issueSession(ctx, user);
}

export async function issueSession(ctx, user) {
  await users.recordSignIn(ctx.db, user.id, ctx.now());
  const token = jwt.sign({ sub: user.id, role: user.role }, ctx.config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: TOKEN_LIFETIME,
  });
  return { token, user: publicUser(user) };
}

/**
 * Creates a customer account. The role is always `customer`; the password is stored as a
 * bcryptjs hash. An e-mail used by any account, whatever its case, is refused.
 * @param {{ db: import('pg').Pool, now: () => Date }} ctx
 * @param {{ name: string, email: string, phone: string, password: string }} customer validated
 *   and trimmed, e-mail lower case
 * @returns {Promise<{ id: string, name: string, role: 'customer' }>}
 */
export async function register(ctx, { name, email, phone, password }) {
  const taken = () => validationFailed({ email: 'E-mail này đã được dùng.' });
  if (await users.emailTaken(ctx.db, email)) throw taken();
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    return await users.createCustomer(ctx.db, {
      name,
      email,
      phone,
      passwordHash,
      createdAt: ctx.now(),
    });
  } catch (err) {
    // Two registrations with the same e-mail at once: the unique index refuses the second.
    if (err.code === '23505') throw taken();
    throw err;
  }
}

/**
 * Who the token belongs to. An account that no longer exists or is locked is no longer signed in.
 * @param {{ db: import('pg').Pool }} ctx
 * @param {string} userId `req.user.id`
 * @returns {Promise<{ id: string, name: string, role: string }>}
 */
export async function currentUser(ctx, userId) {
  const user = await users.findUserById(ctx.db, userId);
  if (!user || user.status !== 'active') throw unauthenticated();
  return publicUser(user);
}
