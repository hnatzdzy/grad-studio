// Shared function, owned by Vy (docs/team/KE-HOACH.md §10.2): R6. Only the signature exists in V1;
// the body is written in V2.

/** The actions that move a booking from one status to the next. */
export const BOOKING_ACTIONS = ['deposit', 'pay-remaining', 'receive', 'cancel', 'reschedule'];

/**
 * Refuses a jump the steps do not allow. Statuses are `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành`
 * and `Đã hủy`. The remaining 70% can be paid only after the shoot and the photo choice; `receive`
 * (Nhận ảnh) works only when everything is paid and the file link is there; any other jump is
 * refused. It does not change the booking: the caller does, after it returns.
 *
 * Called by: payments (Vy), Nhận ảnh (Hằng), rescheduling and cancelling (Yến).
 *
 * @param {{ status: string }} booking the booking row; V2 fixes the other fields it needs (the
 *   shoot done, the photo choice saved, what is paid, the file link) together with the schema
 * @param {'deposit' | 'pay-remaining' | 'receive' | 'cancel' | 'reschedule'} action
 * @returns {void}
 * @throws {import('../errors.js').AppError} 409 `INVALID_STATUS` with a Vietnamese reason
 */
export function assertTransition(_booking, _action) {
  throw new Error('not implemented');
}
