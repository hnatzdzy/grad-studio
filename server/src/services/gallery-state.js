// What the gallery (gallery.md) and the staff jobs (staff-jobs.md) both read about one booking, so
// the two never disagree: its facts from Vy's bookingFacts, its remaining payments as live or not
// by the app's clock, the saved choice and the previews, and the objects they answer with.
//
// "Paid" (PO 34, 35) is `bookingFacts().remainingPaid`: a remaining payment `Đã thanh toán`. A
// verified success received after its deadline is stored `Thất bại` (PO 35), so it is never paid;
// a payment paid before its deadline stays paid whatever the time now. "Live" is a remaining
// payment `Chờ thanh toán` that has reached no expiry condition of Vy's `paymentExpired`: its
// business deadline on the app's clock, or its gateway deadline (stored, or from a trusted stored
// VNPay URL) on the actual time captured in `loadState` (repositories/gallery.js `expired`). At and
// after the deadline it counts as failed without any write.
import { AppError } from '../errors.js';
import * as repository from '../repositories/gallery.js';
import { vnIso } from '../time.js';
import { bookingFacts } from './transitions.js';

export const BOOKED = 'Đã đặt lịch';
export const CANCELLED = 'Đã hủy';
const PENDING = 'Chờ thanh toán';
const FAILED = 'Thất bại';

/**
 * Reads everything about one booking. With `lock`, the booking row is locked first (the order of
 * locks of this resource: booking, then jobs, then the choice and editing rows).
 *
 * The actual time for gateway deadlines is captured here, after the booking lock is held when
 * `lock` is set (a request that waited for the lock decides with the time it got it), otherwise
 * when the payments are checked. `realNow` lets a caller (a test) give that time explicitly.
 * `liveUntil` is the latest deadline of a live attempt as the payment side names it.
 * @param {import('pg').Pool | import('pg').PoolClient} q
 * @param {string} code
 * @param {Date} now the app's clock
 * @param {{ lock?: boolean, realNow?: Date }} [options]
 * @returns {Promise<object | null>} null when there is no such booking
 */
export async function loadState(q, code, now, { lock = false, realNow } = {}) {
  const booking = lock
    ? await repository.lockBooking(q, code)
    : await repository.findBooking(q, code);
  if (!booking) return null;
  const lockedAt = lock ? new Date() : null;
  const facts = await bookingFacts({ db: q }, code);
  const actualNow = realNow ?? lockedAt ?? new Date();
  const payments = await repository.remainingPayments(q, code, now, actualNow);
  const live = payments.filter((p) => p.status === PENDING && !p.expired);
  const liveUntil = live.length
    ? new Date(Math.max(...live.map((p) => p.deadline.getTime())))
    : null;
  return {
    booking,
    facts,
    paid: facts.remainingPaid,
    payments,
    liveUntil,
    selection: await repository.readSelection(q, code),
    previews: await repository.listPreviews(q, code),
    jobs: await repository.jobsOf(q, code),
    now,
  };
}

/**
 * The photo limit: the booking's own `editedPhotos` snapshot. Without a positive integer the
 * booking is broken data (gallery.md, *A booking without a snapshot*): a plain error, answered as
 * `500 INTERNAL` by the error handler, before any other rule.
 */
export function photoLimitOf(booking) {
  const limit = booking.edited_photos;
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error(`Booking ${booking.code} has no valid editedPhotos snapshot`);
  }
  return limit;
}

/** The Preview photo object of staff-jobs.md. */
export function previewDto(row) {
  const nnn = String(row.number).padStart(3, '0');
  return {
    photoId: row.id,
    bookingCode: row.booking_code,
    url: `/api/previews/${row.id}`,
    alt: `Ảnh xem trước ${nnn} của booking ${row.booking_code}`,
    uploadedAt: vnIso(row.uploaded_at),
  };
}

/** The `selection` object, the same for the customer and the editor. */
export function selectionDto(state) {
  const { selection, paid } = state;
  const dto = {
    photoIds: selection ? selection.photos.map((p) => p.photoId) : [],
    savedAt: selection ? vnIso(selection.savedAt) : null,
    locked: paid,
  };
  const notes = {};
  for (const p of selection?.photos ?? []) {
    if (p.note) notes[p.photoId] = p.note;
  }
  if (Object.keys(notes).length > 0) dto.notes = notes;
  return dto;
}

/** The chosen photos as Preview photos, in the saved order. */
export function selectedPhotos(state) {
  const byId = new Map(state.previews.map((p) => [p.id, p]));
  return (state.selection?.photos ?? [])
    .map((p) => byId.get(p.photoId))
    .filter(Boolean)
    .map(previewDto);
}

/**
 * The payment object of payments.md, from a row of `remainingPayments`. A payment still
 * `Chờ thanh toán` that has expired is shown as it counts: `Thất bại`, settled at its `expiresAt`
 * (PO 20), without any write. A settled payment keeps its own status and `settledAt`.
 */
export function paymentDto(p) {
  const expired = p.status === PENDING && p.expired === true;
  return {
    id: p.id,
    bookingCode: p.booking_code,
    type: p.type,
    amount: p.amount,
    status: expired ? FAILED : p.status,
    createdAt: vnIso(p.created_at),
    expiresAt: vnIso(p.expires_at),
    settledAt: expired ? vnIso(p.expires_at) : p.settled_at ? vnIso(p.settled_at) : null,
  };
}

/** The status of the booking's job of a type, or null when it has none. */
export const jobStatusOf = (state, type) => state.jobs.find((j) => j.type === type)?.status ?? null;

/** Runs Vy's check and returns the refusal sentence, or null when the step is allowed. */
export function refusalOf(check) {
  try {
    check();
    return null;
  } catch (err) {
    if (err instanceof AppError) return err.message;
    throw err;
  }
}
