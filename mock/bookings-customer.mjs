// bookings-customer.md: read-only customer views over the Admin's booking records.
import { apiError, data, UNKNOWN_FIELD, validationFailed } from './schedule.mjs';
import { publicBooking } from './bookings-admin.mjs';

const CODE = /^GS-[0-9]{4,}$/;

function readInput({ url, body, params }) {
  const fields = Object.create(null);
  for (const key of url.searchParams.keys()) if (key !== 'mode') fields[key] = UNKNOWN_FIELD;
  if (body !== undefined) fields.body = 'Không gửi nội dung cho thao tác này.';
  let code;
  if (params.code !== undefined) {
    try {
      code = decodeURIComponent(params.code);
    } catch {
      code = null;
    }
    if (typeof code !== 'string' || !CODE.test(code))
      fields.code = 'Mã booking không đúng định dạng.';
  }
  return { code, error: Object.keys(fields).length ? validationFailed(fields) : null };
}

function listBookings(request) {
  const { error } = readInput(request);
  if (error) return error;
  const bookings = data.bookings.bookings
    .filter((booking) => booking.customerId === request.user.id)
    .sort((a, b) => Number(b.code.slice(3)) - Number(a.code.slice(3)))
    .map(publicBooking);
  return { status: 200, body: { bookings } };
}

function getBooking(request) {
  const { error, code } = readInput(request);
  if (error) return error;
  const booking = data.bookings.bookings.find((b) => b.code === code);
  if (!booking) return apiError(404, 'NOT_FOUND', 'Không tìm thấy booking này.');
  if (booking.customerId !== request.user.id)
    return apiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
  return { status: 200, body: { booking: publicBooking(booking) } };
}

export const customerBookingRoutes = [
  { method: 'GET', path: '/api/bookings', roles: ['customer'], handler: listBookings },
  { method: 'GET', path: '/api/bookings/:code', roles: ['customer'], handler: getBooking },
];
