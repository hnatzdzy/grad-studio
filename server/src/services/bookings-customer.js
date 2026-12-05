import { forbidden, notFound } from '../errors.js';
import * as repo from '../repositories/bookings-customer.js';
import { expireOwned } from '../repositories/payments.js';

export async function list(ctx) {
  await expireOwned(ctx.db, ctx.user.id, ctx.now());
  const rows = await repo.ownedBookings(ctx.db, ctx.user.id);
  const bookings = [];
  for (const row of rows) bookings.push(await repo.publicBooking(ctx.db, row));
  return { bookings };
}
export async function detail(ctx, code) {
  const row = await repo.findBooking(ctx.db, code);
  if (!row) throw notFound('Không tìm thấy booking này.');
  if (row.customer_id !== ctx.user.id) throw forbidden();
  await expireOwned(ctx.db, ctx.user.id, ctx.now());
  return { booking: await repo.publicBooking(ctx.db, row) };
}
