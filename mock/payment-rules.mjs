// payments.md: the rules for paying the remaining 70%, shared by the payment routes in server.mjs
// and the gallery, so both decide the same way (PO decisions 11 and 27).
import { paid } from './bookings-admin.mjs';

const BOOKED = 'Đã đặt lịch';

// The remaining can be paid when the booking is `Đã đặt lịch`, the deposit is paid and the
// remaining is not, the shoot job is `Hoàn thành`, and the customer has saved a photo choice.
export function readyForRemaining(booking) {
  return (
    booking.status === BOOKED &&
    paid(booking, 'deposit') &&
    !paid(booking, 'remaining') &&
    booking.jobs.some((job) => job.type === 'shoot' && job.status === 'Hoàn thành') &&
    booking.photosChosen
  );
}
