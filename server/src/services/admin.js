import bcrypt from 'bcryptjs';
import * as repo from '../repositories/admin.js';
import { validationFailed } from '../errors.js';

export const accounts = ({ db }) => repo.accounts(db);
export const settings = ({ db }) => repo.settings(db);
export const saveSettings = ({ db, user, now }, value) =>
  repo.saveSettings(db, value, user.id, now());
export async function createAccount({ db, now }, value) {
  const passwordHash = await bcrypt.hash(value.password, 10);
  try {
    return await repo.createAccount(
      db,
      { name: value.name.trim(), email: value.email.toLowerCase(), passwordHash },
      now(),
    );
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_key')
      throw validationFailed({ email: 'E-mail này đã được dùng.' });
    throw error;
  }
}
