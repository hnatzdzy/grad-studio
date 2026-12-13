import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { inTransaction } from '../db.js';
import { AppError } from '../errors.js';
import { createCustomer } from '../repositories/auth.js';
import * as repo from '../repositories/google-login.js';
import { issueSession } from './auth.js';
import { verifyGoogle, rejected, unavailable } from './google-credential.js';

const digest = (value) => createHash('sha256').update(value).digest('base64url');
const stale = () =>
  new AppError(409, 'INVALID_STATUS', 'Tài khoản đã thay đổi. Vui lòng đăng nhập lại.');

export async function begin({ db, config }) {
  const clientId = config.googleLoginClientId;
  if (!clientId) return { data: { enabled: false } };
  const browser = randomBytes(32).toString('base64url');
  const nonce = digest(browser);
  await repo.beginChallenge(db, nonce);
  return { browser, data: { enabled: true, clientId, nonce } };
}

export async function authenticate(ctx, browser, input) {
  if (!ctx.config.googleLoginClientId) throw unavailable();
  if (!browser) throw rejected();
  const nonce = digest(browser);
  const { sub, email } = await verifyGoogle(ctx.config, input.credential, nonce);
  try {
    return await inTransaction(ctx.db, async (db) => {
      if (!(await repo.claim(db, nonce))) throw rejected();
      let account = await repo.customerFor(db, sub, email);
      if (
        account &&
        (account.status !== 'active' ||
          account.role !== 'customer' ||
          (account.google_subject && account.google_subject !== sub))
      )
        throw rejected();
      if (!account?.google_subject) {
        if (account) {
          if (input.name !== undefined) throw stale();
          if (input.password === undefined) return { step: 'link' };
          if (!(await bcrypt.compare(input.password, account.password_hash))) {
            const message = 'Mật khẩu không đúng.';
            throw new AppError(401, 'UNAUTHENTICATED', message, { fields: { password: message } });
          }
        } else {
          if (input.password !== undefined) throw stale();
          if (input.name === undefined) return { step: 'profile' };
          account = await createCustomer(db, {
            name: input.name,
            phone: input.phone,
            email,
            createdAt: ctx.now(),
            passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
          });
        }
        await repo.link(db, account.id, sub);
      }
      await repo.consume(db, nonce);
      return issueSession({ ...ctx, db }, account);
    });
  } catch (err) {
    if (err.code === '23505') throw stale();
    throw err;
  }
}
