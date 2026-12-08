import { ownReminders } from '../repositories/reminders.js';
export async function list(ctx) {
  return { reminders: await ownReminders(ctx.db, ctx.user.id) };
}
