import bcrypt from 'bcryptjs';
import * as repo from '../repositories/admin.js';
import { validationFailed } from '../errors.js';
import { notFound } from '../errors.js';
import { inTransaction } from '../db.js';

export const accounts = ({ db }) => repo.accounts(db);
export const settings = ({ db }) => repo.settings(db);
export const changeStatus = ({ db }, { ids, status }) =>
  inTransaction(db, async (client) => {
    const targets = await repo.lockAccounts(client, ids);
    if (targets.length !== ids.length || targets.some((account) => account.role !== 'admin'))
      throw notFound('Không tìm thấy đầy đủ tài khoản Admin đã chọn.');
    return repo.changeStatus(client, ids, status);
  });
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
