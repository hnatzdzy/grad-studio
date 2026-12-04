// Shared function, owned by Vy (docs/team/KE-HOACH.md §10.2): when a reminder is due. Only the
// signature exists in V1; the body is written in V2. The e-mail itself is Yến's (R9); the list in
// the customer's account is Vy's (docs/api/reminders.md).

/**
 * Creates the reminder of a booking, or replaces it when the booking moves to a new time. It is
 * due the configured number of hours before the **earliest** milestone (24 unless the superadmin
 * changed it; 13:00 make-up for GS-1024), moved to the nearest earlier allowed sending time when
 * that is outside the configured window. It sets `sendAt`, the channels (`email`, `account`) and
 * `emailStatus` `Chưa gửi`; it sends nothing. A cancelled booking gets none.
 *
 * Called by: the deposit, R4 (Vy), and rescheduling (Yến).
 *
 * @param {{ db: import('pg').Pool | import('pg').PoolClient, now: () => Date }} ctx
 * @param {{ code: string, status: string }} booking the booking row; its milestones are read from
 *   the database
 * @returns {Promise<{ id: string, bookingCode: string, milestone: string, sendAt: string,
 *   channels: string[], emailStatus: string } | null>} the reminder as docs/api/reminders.md shows
 *   it, or null when the booking is cancelled
 */
export async function scheduleReminders(_ctx, _booking) {
  throw new Error('not implemented');
}
