// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): R6, the steps of a booking.
import { AppError } from '../errors.js';

/** The actions that move a booking from one status to the next. */
export const BOOKING_ACTIONS = ['deposit', 'pay-remaining', 'receive', 'cancel', 'reschedule'];

const WAITING = 'Chờ cọc 30%';
const BOOKED = 'Đã đặt lịch';
const DONE = 'Hoàn thành';

const invalid = (message) => new AppError(409, 'INVALID_STATUS', message);

/**
 * @typedef {object} BookingFacts what the steps depend on; `bookingFacts` reads them
 * @property {string} status `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành` or `Đã hủy`
 * @property {boolean} depositPaid a deposit payment is `Đã thanh toán`
 * @property {boolean} shootDone the shoot job is `Hoàn thành` (PO 11)
 * @property {boolean} photosChosen the customer saved a photo choice
 * @property {boolean} remainingPaid a remaining payment is `Đã thanh toán`
 * @property {string | null} finalLink the final link set by Admin
 */

/**
 * Refuses a step the booking is not ready for. It does not change the booking: the caller does,
 * after it returns. The messages are the ones of payments.md, gallery.md and bookings-admin.md.
 * A payment still running (PO 20, 21) and the shoot job of a reschedule are checked by the caller.
 *
 * Called by: payments (Vy), Nhận ảnh (Hằng), rescheduling and cancelling (Yến).
 *
 * @param {BookingFacts} booking
 * @param {'deposit' | 'pay-remaining' | 'receive' | 'cancel' | 'reschedule'} action
 * @returns {void}
 * @throws {AppError} 409 `INVALID_STATUS` with a Vietnamese reason
 */
export function assertTransition(booking, action) {
  const { status } = booking;
  switch (action) {
    case 'deposit':
      if (status !== WAITING) throw invalid('Booking này không còn ở trạng thái chờ cọc.');
      if (booking.depositPaid) throw invalid('Booking đã nhận tiền cọc. Không cần thanh toán lại.');
      return;
    case 'pay-remaining':
      if (
        status !== BOOKED ||
        !booking.shootDone ||
        !booking.photosChosen ||
        booking.remainingPaid
      ) {
        throw invalid('Chưa thể thanh toán phần còn lại ở bước này.');
      }
      return;
    case 'receive':
      if (status === DONE) throw invalid('Bạn đã nhận ảnh cho booking này.');
      if (status !== BOOKED) throw invalid('Booking này không thể nhận ảnh.');
      if (!booking.remainingPaid) throw invalid('Bạn cần thanh toán 70% trước khi nhận ảnh.');
      if (!booking.finalLink) throw invalid('Studio chưa gửi link ảnh cuối.');
      return;
    case 'cancel':
      if (status !== WAITING && status !== BOOKED) {
        throw invalid('Chỉ hủy được booking đang chờ cọc hoặc đã đặt lịch.');
      }
      return;
    case 'reschedule':
      if (status !== WAITING && status !== BOOKED) {
        throw invalid('Chỉ đổi giờ được booking đang chờ cọc hoặc đã đặt lịch.');
      }
      return;
    default:
      throw new Error(`assertTransition: unknown action "${action}"`);
  }
}

/**
 * Reads what assertTransition needs about one booking.
 * @param {{ db: import('pg').Pool | import('pg').PoolClient }} ctx
 * @param {string} code for example `GS-1024`
 * @returns {Promise<BookingFacts & { code: string } | null>} null when there is no such booking
 */
export async function bookingFacts({ db }, code) {
  const { rows } = await db.query(
    `SELECT b.code, b.status, b.final_link,
       EXISTS (SELECT 1 FROM payments p WHERE p.booking_code = b.code AND p.type = 'deposit'
               AND p.status = 'Đã thanh toán') AS deposit_paid,
       EXISTS (SELECT 1 FROM jobs j WHERE j.booking_code = b.code AND j.type = 'shoot'
               AND j.status = 'Hoàn thành') AS shoot_done,
       EXISTS (SELECT 1 FROM photo_selections s WHERE s.booking_code = b.code) AS photos_chosen,
       EXISTS (SELECT 1 FROM payments p WHERE p.booking_code = b.code AND p.type = 'remaining'
               AND p.status = 'Đã thanh toán') AS remaining_paid
     FROM bookings b WHERE b.code = $1`,
    [code],
  );
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    code: r.code,
    status: r.status,
    depositPaid: r.deposit_paid,
    shootDone: r.shoot_done,
    photosChosen: r.photos_chosen,
    remainingPaid: r.remaining_paid,
    finalLink: r.final_link,
  };
}
