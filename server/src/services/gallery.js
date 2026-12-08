// docs/api/gallery.md: the customer's gallery, her photo choice (R5), `Nhận ảnh` (R6) and the
// bytes of a preview. The steps of a booking are decided by Vy's assertTransition on the facts of
// bookingFacts; the conversation is completed by Vy's setConversationStatus, in the same
// transaction as the booking.
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { inTransaction } from '../db.js';
import { AppError, forbidden, notFound, validationFailed } from '../errors.js';
import * as repository from '../repositories/gallery.js';
import { setConversationStatus } from './conversation-core.js';
import {
  BOOKED,
  CANCELLED,
  jobStatusOf,
  loadState,
  paymentDto,
  photoLimitOf,
  previewDto,
  refusalOf,
  selectionDto,
} from './gallery-state.js';
import { assertTransition } from './transitions.js';

const DONE = 'Hoàn thành';
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const NO_BOOKING = 'Không tìm thấy booking này.';
const NO_PHOTO = 'Không tìm thấy ảnh này.';
const NOT_BOOKED = 'Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.';
const LOCKED = 'Bạn đã thanh toán 70%, danh sách ảnh đã khóa.';
const MSG = {
  photoIds: 'Chọn ảnh cần chỉnh.',
  empty: 'Chọn ít nhất 1 ảnh.',
  notHers: 'Ảnh này không thuộc booking của bạn.',
  twice: 'Mỗi ảnh chỉ chọn một lần.',
  notes: 'Ghi chú chưa hợp lệ.',
  noteFor: 'Chỉ ghi chú cho ảnh đang chọn.',
  noteLong: 'Ghi chú tối đa 500 ký tự.',
};
const MAX_NOTE = 500;
const SELECTION_FIELDS = ['photoIds', 'notes'];

const invalid = (message) => new AppError(409, 'INVALID_STATUS', message);
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The booking, its owner and its snapshot: rows 1–3a of every table of gallery.md. */
async function ownedState(ctx, code, options) {
  const state = await loadState(ctx.db, code, ctx.now(), options);
  if (!state) throw notFound(NO_BOOKING);
  if (state.booking.customer_id !== ctx.user.id) throw forbidden();
  photoLimitOf(state.booking);
  return state;
}

function payRemainingNotice(state) {
  const { booking, facts, paid } = state;
  if (booking.status === CANCELLED) return 'Booking đã hủy.';
  if (paid) return 'Bạn đã thanh toán 70%.';
  if (booking.status !== BOOKED || !facts.depositPaid) return 'Booking chưa được xác nhận.';
  if (!facts.shootDone) return 'Studio chưa cập nhật buổi chụp đã xong.';
  if (!facts.photosChosen) return 'Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.';
  return 'Booking chưa được xác nhận.';
}

/** The gallery object of gallery.md. */
export function galleryDto(state) {
  const { booking, facts } = state;
  const canPay = refusalOf(() => assertTransition(facts, 'pay-remaining')) === null;
  const receiveNotice = refusalOf(() => assertTransition(facts, 'receive'));
  return {
    bookingCode: booking.code,
    bookingStatus: booking.status,
    packageId: booking.package_id,
    package: booking.package_name,
    photoLimit: photoLimitOf(booking),
    previews: state.previews.map(previewDto),
    selection: selectionDto(state),
    shootStatus: jobStatusOf(state, 'shoot'),
    editStatus: jobStatusOf(state, 'edit'),
    remaining: booking.remaining,
    remainingPayments: state.payments.map((p) => paymentDto(p, state.now)),
    canPayRemaining: canPay,
    payRemainingNotice: canPay ? null : payRemainingNotice(state),
    finalFileUrl: booking.final_link,
    canReceive: receiveNotice === null,
    receiveNotice,
  };
}

/** GET /api/bookings/{code}/gallery */
export async function getGallery(ctx, code) {
  return galleryDto(await ownedState(ctx, code));
}

/**
 * Checks a selection body (row 6 of the table) and returns the photos to store, or throws 400.
 * Then checks the limit (row 7, 422) only when the body is right.
 */
function parseSelection(body, state) {
  const fields = {};
  if (!isPlainObject(body)) throw validationFailed({ photoIds: MSG.photoIds });
  for (const key of Object.keys(body)) {
    if (!SELECTION_FIELDS.includes(key)) fields[key] = UNSUPPORTED;
  }

  const ofBooking = new Set(state.previews.map((p) => p.id));
  const { photoIds } = body;
  const chosen = [];
  if (!Array.isArray(photoIds)) fields.photoIds = MSG.photoIds;
  else if (photoIds.length === 0) fields.photoIds = MSG.empty;
  else {
    photoIds.forEach((id, index) => {
      if (typeof id !== 'string' || !ofBooking.has(id)) fields[`photoIds[${index}]`] = MSG.notHers;
      else if (chosen.includes(id)) fields[`photoIds[${index}]`] = MSG.twice;
      else chosen.push(id);
    });
  }

  let notes = null;
  if (Object.hasOwn(body, 'notes')) {
    if (!isPlainObject(body.notes)) fields.notes = MSG.notes;
    else {
      notes = {};
      for (const [id, value] of Object.entries(body.notes)) {
        const key = `notes.${id}`;
        if (!chosen.includes(id)) fields[key] = MSG.noteFor;
        else if (typeof value !== 'string') fields[key] = MSG.notes;
        else if (value.trim().length > MAX_NOTE) fields[key] = MSG.noteLong;
        else if (value.trim() !== '') notes[id] = value.trim();
      }
    }
  }
  if (Object.keys(fields).length > 0) throw validationFailed(fields);

  const limit = photoLimitOf(state.booking);
  if (chosen.length > limit) {
    throw new AppError(
      422,
      'PHOTO_LIMIT_EXCEEDED',
      `Gói này cho chọn tối đa ${limit} ảnh, bạn đang chọn ${chosen.length} ảnh.`,
      { limit, chosen: chosen.length },
    );
  }

  // Without `notes`, a photo kept keeps its note. A photo kept keeps its editing status too.
  const before = new Map((state.selection?.photos ?? []).map((p) => [p.photoId, p]));
  return chosen.map((photoId) => ({
    photoId,
    note: notes ? (notes[photoId] ?? null) : (before.get(photoId)?.note ?? null),
    editStatus: before.get(photoId)?.editStatus ?? 'Chưa chỉnh',
  }));
}

/**
 * PUT /api/bookings/{code}/selection. The booking row is locked while the choice is checked and
 * written, so a save and the success of a remaining payment that also locks the booking (Vy) are
 * handled one after the other: the payment, once recorded, makes this save a 409 (row 5).
 */
export async function saveSelection(ctx, code, body) {
  return inTransaction(ctx.db, async (q) => {
    const state = await ownedState({ ...ctx, db: q }, code, { lock: true });
    if (state.booking.status !== BOOKED) throw invalid(NOT_BOOKED);
    if (state.paid) throw invalid(LOCKED);
    const photos = parseSelection(body, state);

    const previous = (state.selection?.photos ?? []).map((p) => p.photoId);
    const changed =
      previous.length !== photos.length || photos.some((p, i) => p.photoId !== previous[i]);
    await repository.replaceSelection(q, code, photos, ctx.now());
    // A changed choice invalidates the editor's earlier completion report (staff-jobs.md).
    if (changed) await repository.clearReport(q, code);
    return galleryDto(await loadState(q, code, ctx.now()));
  });
}

/**
 * POST /api/bookings/{code}/receive: in one transaction, Vy's assertTransition decides, then the
 * booking and its conversation become `Hoàn thành` together; any failure rolls both back.
 */
export async function receive(ctx, code) {
  return inTransaction(ctx.db, async (q) => {
    const state = await ownedState({ ...ctx, db: q }, code, { lock: true });
    assertTransition(state.facts, 'receive');
    await repository.completeBooking(q, code, ctx.now());
    await setConversationStatus({ db: q }, state.booking.conversation_id, DONE);
    return galleryDto(await loadState(q, code, ctx.now()));
  });
}

/**
 * GET /api/previews/{photoId}: who may read is checked before any file is opened. A customer or
 * staff member who may not read the photo gets the same 404 as for a missing one.
 * @returns {Promise<{ bytes: Buffer, contentType: string }>}
 */
export async function readPreview(ctx, photoId) {
  const { role, id: userId } = ctx.user;
  if (role !== 'customer' && role !== 'staff') throw forbidden();
  const photo = await repository.findPreview(ctx.db, photoId);
  if (!photo) throw notFound(NO_PHOTO);
  const allowed =
    role === 'customer'
      ? photo.customer_id === userId
      : await repository.holdsShootOrEdit(ctx.db, photo.booking_code, userId);
  if (!allowed) throw notFound(NO_PHOTO);

  if (!ctx.uploadDir) throw new Error('UPLOAD_DIR is not set: preview files cannot be read');
  // The stored name was made by the server; it is never a path.
  if (basename(photo.file_name) !== photo.file_name) {
    throw new Error(`Preview ${photo.id} has an unsafe file name`);
  }
  const bytes = await readFile(join(ctx.uploadDir, photo.file_name));
  return { bytes, contentType: photo.content_type };
}
