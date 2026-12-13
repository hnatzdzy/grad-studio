import { inTransaction } from '../db.js';
import { notFound } from '../errors.js';
import * as repo from '../repositories/notifications-customer.js';

export async function list(ctx) {
  return { notifications: await repo.list(ctx.db, ctx.user.id) };
}
export async function mark(ctx, ids) {
  return inTransaction(ctx.db, async (q) => {
    const visible = await repo.lockVisible(q, ctx.user.id, ids);
    if (visible.length !== ids.length) throw notFound();
    await repo.mark(q, ctx.user.id, ids, ctx.now());
    return { notifications: await repo.list(q, ctx.user.id) };
  });
}
