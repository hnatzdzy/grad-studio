// gallery.md: the customer's gallery, her photo choice and `Nhận ảnh`. It reads the shared
// booking, its jobs and payments (bookings-admin.mjs), the one store of previews and saved
// choices (previews.mjs) and decides "can the 70% be paid" with Vy's readyForRemaining, the
// helper POST /api/payments uses. GET /api/previews/{photoId} of the same contract is in
// staff-jobs.mjs, next to the upload that stores the bytes.
//
// Every handler runs synchronously, so a save and the success of a remaining payment for the same
// booking are always handled one after the other (*Saving and paying at the same moment*).
import { apiError, data, isObject, UNKNOWN_FIELD, validationFailed } from './schedule.mjs';
import { bookingPayments, paid } from './bookings-admin.mjs';
import { readyForRemaining } from './payment-rules.mjs';
import { findPreview, previewsOf, publicPreview, saveSelection, selectionOf } from './previews.mjs';

const WAITING = 'Chờ cọc 30%';
const BOOKED = 'Đã đặt lịch';
const DONE = 'Hoàn thành';
const CANCELLED = 'Đã hủy';
const CODE = /^GS-[0-9]{4,}$/;

const forbidden = () => apiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
const internal = () => apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
const invalidStatus = (message) => apiError(409, 'INVALID_STATUS', message);

// The sentences of *When the 70% can be paid*, *PUT …/selection* and *POST …/receive*.
const SELECT_STATUS = 'Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.';
const SELECT_LOCKED = 'Bạn đã thanh toán 70%, danh sách ảnh đã khóa.';
const CHOOSE = 'Chọn ảnh cần chỉnh.';
const AT_LEAST_ONE = 'Chọn ít nhất 1 ảnh.';
const NOT_YOURS = 'Ảnh này không thuộc booking của bạn.';
const TWICE = 'Mỗi ảnh chỉ chọn một lần.';
const RECEIVED = 'Bạn đã nhận ảnh cho booking này.';
const CANNOT_RECEIVE = 'Booking này không thể nhận ảnh.';
const PAY_FIRST = 'Bạn cần thanh toán 70% trước khi nhận ảnh.';
const NO_LINK = 'Studio chưa gửi link ảnh cuối.';

// --- The booking of the request (rows 1–3a of each table) ---

function decoded(param) {
  try {
    return decodeURIComponent(param);
  } catch {
    return null;
  }
}

// Rows 1–3 (the role is checked by server.mjs before the handler), then 3a: a booking without a
// positive integer `editedPhotos` snapshot answers 500 to its owner, before any other rule. Only
// the query and `{code}` are checked here; a request body is always checked by the caller after
// this, so a wrong body never answers before the booking, its owner or the snapshot.
function ownBooking({ user, url, params }) {
  const fields = Object.create(null);
  for (const key of url.searchParams.keys()) if (key !== 'mode') fields[key] = UNKNOWN_FIELD;
  const code = decoded(params.code);
  if (typeof code !== 'string' || !CODE.test(code)) {
    fields.code = 'Mã booking không đúng định dạng.';
  }
  if (Object.keys(fields).length) return { error: validationFailed(fields) };
  const booking = data.bookings.bookings.find((b) => b.code === code);
  if (!booking) return { error: apiError(404, 'NOT_FOUND', 'Không tìm thấy booking này.') };
  if (booking.customerId !== user.id) return { error: forbidden() };
  if (!Number.isSafeInteger(booking.editedPhotos) || booking.editedPhotos <= 0) {
    return { error: internal() };
  }
  return { booking };
}

// --- The gallery object ---

const jobStatus = (booking, type) => booking.jobs.find((j) => j.type === type)?.status ?? null;

// The first row of the notice table that applies. readyForRemaining decides canPayRemaining; the
// notice only says why not. The helper reads the saved choice (Vy, #29), so when rows 1–4 do not
// apply the reason left is the missing choice.
function payRemainingNotice(booking) {
  if (readyForRemaining(booking)) return null;
  if (booking.status === CANCELLED) return 'Booking đã hủy.';
  if (paid(booking, 'remaining')) return 'Bạn đã thanh toán 70%.';
  if (booking.status !== BOOKED) return 'Booking chưa được xác nhận.';
  if (jobStatus(booking, 'shoot') !== DONE) return 'Studio chưa cập nhật buổi chụp đã xong.';
  return 'Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.';
}

// Rows 4–7 of *POST …/receive*, or null when `Nhận ảnh` is possible.
function receiveRefusal(booking) {
  if (booking.status === DONE) return RECEIVED;
  if (booking.status === CANCELLED || booking.status === WAITING) return CANNOT_RECEIVE;
  if (!paid(booking, 'remaining')) return PAY_FIRST;
  if (!booking.finalFileUrl) return NO_LINK;
  return null;
}

function gallery(booking) {
  const remainingPayments = bookingPayments(booking)
    .filter((p) => p.type === 'remaining')
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map((p) => ({ ...p }));
  const payNotice = payRemainingNotice(booking);
  const receiveNotice = receiveRefusal(booking);
  return {
    bookingCode: booking.code,
    bookingStatus: booking.status,
    packageId: booking.packageId,
    package: booking.package,
    photoLimit: booking.editedPhotos,
    previews: previewsOf(booking.code).map(publicPreview),
    selection: selectionOf(booking),
    shootStatus: jobStatus(booking, 'shoot'),
    editStatus: jobStatus(booking, 'edit'),
    remaining: booking.remaining,
    remainingPayments,
    canPayRemaining: payNotice === null,
    payRemainingNotice: payNotice,
    finalFileUrl: booking.finalFileUrl ?? null,
    canReceive: receiveNotice === null,
    receiveNotice,
  };
}

const answer = (booking) => ({ status: 200, body: { gallery: gallery(booking) } });

// --- GET /api/bookings/{code}/gallery ---

function getGallery(request) {
  const { error, booking } = ownBooking(request);
  return error ?? answer(booking);
}

// --- PUT /api/bookings/{code}/selection ---

// Row 6: the field messages of the body, or null. Each ID must be a string naming a preview of
// this booking (unknown and other bookings' IDs get the same sentence); a valid ID listed again
// is refused at its second and later places.
function selectionFields(booking, body) {
  const fields = Object.create(null);
  const input = isObject(body) ? body : {};
  for (const key of Object.keys(input))
    if (!['photoIds', 'notes'].includes(key)) fields[key] = UNKNOWN_FIELD;
  const ids = input.photoIds;
  if (!Array.isArray(ids)) fields.photoIds = CHOOSE;
  else if (ids.length === 0) fields.photoIds = AT_LEAST_ONE;
  else {
    const seen = new Set();
    ids.forEach((id, n) => {
      const preview = typeof id === 'string' ? findPreview(id) : null;
      if (!preview || preview.bookingCode !== booking.code) fields[`photoIds[${n}]`] = NOT_YOURS;
      else if (seen.has(id)) fields[`photoIds[${n}]`] = TWICE;
      else seen.add(id);
    });
  }
  if ('notes' in input) {
    if (!isObject(input.notes)) fields.notes = 'Ghi chú chưa hợp lệ.';
    else
      for (const [id, text] of Object.entries(input.notes)) {
        if (!Array.isArray(ids) || !ids.includes(id))
          fields['notes.' + id] = 'Chỉ ghi chú cho ảnh đang chọn.';
        else if (typeof text !== 'string' || text.length > 500)
          fields['notes.' + id] = 'Ghi chú tối đa 500 ký tự.';
      }
  }
  return Object.keys(fields).length ? fields : null;
}

function putSelection(request) {
  const { error, booking } = ownBooking(request);
  if (error) return error;
  if (booking.status !== BOOKED) return invalidStatus(SELECT_STATUS);
  if (paid(booking, 'remaining')) return invalidStatus(SELECT_LOCKED);
  const fields = selectionFields(booking, request.body);
  if (fields) return validationFailed(fields);
  const { photoIds } = request.body;
  const limit = booking.editedPhotos;
  if (photoIds.length > limit) {
    return apiError(
      422,
      'PHOTO_LIMIT_EXCEEDED',
      `Gói này cho chọn tối đa ${limit} ảnh, bạn đang chọn ${photoIds.length} ảnh.`,
      { limit, chosen: photoIds.length },
    );
  }
  // Every check is done: only now is the saved choice replaced, as a whole.
  saveSelection(booking, photoIds, request.body.notes);
  return answer(booking);
}

// --- POST /api/bookings/{code}/receive ---

function receive(request) {
  const { error, booking } = ownBooking(request);
  if (error) return error;
  // No body: an empty body or {}. Any field, or a body that is not an object, is refused with
  // 400, after rows 1–3a and before the rules of rows 4–7.
  const { body } = request;
  if (body !== undefined) {
    const fields = Object.create(null);
    if (!isObject(body)) fields.body = UNKNOWN_FIELD;
    else for (const key of Object.keys(body)) fields[key] = UNKNOWN_FIELD;
    if (Object.keys(fields).length) return validationFailed(fields);
  }
  const refusal = receiveRefusal(booking);
  if (refusal) return invalidStatus(refusal);
  const thread = data.conversations.find((c) => c.conversationId === booking.conversationId);
  // The booking and its conversation move together or not at all (PO 4).
  if (!thread) return internal();
  booking.status = DONE;
  thread.status = DONE;
  return answer(booking);
}

export const galleryRoutes = [
  { method: 'GET', path: '/api/bookings/:code/gallery', roles: ['customer'], handler: getGallery },
  {
    method: 'PUT',
    path: '/api/bookings/:code/selection',
    roles: ['customer'],
    handler: putSelection,
  },
  { method: 'POST', path: '/api/bookings/:code/receive', roles: ['customer'], handler: receive },
];
