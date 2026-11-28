// The one store of preview photos and of the customer's saved photo choice, shared by
// staff-jobs.md (upload, the shoot and edit job details) and gallery.md (the gallery, the
// selection and GET /api/previews/{photoId}). Kept in memory: a restart goes back to the seed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { data, vnParts } from './schedule.mjs';
import { paid } from './bookings-admin.mjs';

const SEED_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'previews');

// staff-jobs.md, *POST /api/staff/jobs/{jobId}/photos*: the type is decided by the first bytes.
const SIGNATURES = [
  { type: 'image/jpeg', bytes: Buffer.from([0xff, 0xd8, 0xff]) },
  { type: 'image/png', bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
];
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export function imageType(bytes) {
  const found = SIGNATURES.find((s) => bytes.subarray(0, s.bytes.length).equals(s.bytes));
  return found ? found.type : null;
}

const number = (photoId) => Number(photoId.slice(photoId.lastIndexOf('-') + 1));
const alt = (bookingCode, n) =>
  `Ảnh xem trước ${String(n).padStart(3, '0')} của booking ${bookingCode}`;

// { photoId, bookingCode, uploadedAt, type, bytes }, oldest first.
const previews = (data.previews?.previews ?? []).map(({ photoId, bookingCode, uploadedAt }) => {
  const bytes = fs.readFileSync(path.join(SEED_DIR, photoId + '.jpg'));
  const type = imageType(bytes);
  if (!type) throw Error(`mock/data/previews/${photoId}.jpg is not a JPEG or PNG`);
  return { photoId, bookingCode, uploadedAt, type, bytes };
});

// bookingCode -> { photoIds, savedAt }. Only a saved choice is stored; there is no seed entry,
// so a booking without one answers photoIds [] and savedAt null.
const selections = new Map();

// The Preview photo object of staff-jobs.md § Preview photo.
export const publicPreview = ({ photoId, bookingCode, uploadedAt }) => ({
  photoId,
  bookingCode,
  url: '/api/previews/' + photoId,
  alt: alt(bookingCode, number(photoId)),
  uploadedAt,
});

export const findPreview = (photoId) => previews.find((p) => p.photoId === photoId) ?? null;
export const previewsOf = (bookingCode) => previews.filter((p) => p.bookingCode === bookingCode);

// A new preview with the next per-booking number. The caller has done every check; this only
// stores. It runs synchronously, so two uploads never get the same number.
export function addPreview(bookingCode, bytes, type) {
  const n = Math.max(0, ...previewsOf(bookingCode).map((p) => number(p.photoId))) + 1;
  const preview = {
    photoId: `ph-${bookingCode}-${String(n).padStart(3, '0')}`,
    bookingCode,
    uploadedAt: vnParts(Date.now()).iso,
    type,
    bytes: Buffer.from(bytes),
  };
  previews.push(preview);
  return preview;
}

// gallery.md § The gallery object, `selection`: the saved IDs in their order, when they were
// saved, and `locked` once a remaining payment is `Đã thanh toán` (read from the payments).
export function selectionOf(booking) {
  const saved = selections.get(booking.code);
  return {
    photoIds: saved ? [...saved.photoIds] : [],
    savedAt: saved ? saved.savedAt : null,
    locked: paid(booking, 'remaining'),
  };
}

export const hasSavedSelection = (booking) => selections.has(booking.code);

// The Preview photo of each saved ID, in the saved order (staff-jobs.md, `selectedPhotos`).
export const selectedPhotos = (booking) =>
  selectionOf(booking).photoIds.map((id) => publicPreview(findPreview(id)));

// Replaces the saved choice as a whole. For the gallery's PUT …/selection, which is not
// implemented yet: it must check the booking, the payments and every ID before calling this.
export function saveSelection(booking, photoIds) {
  const saved = { photoIds: [...photoIds], savedAt: vnParts(Date.now()).iso };
  selections.set(booking.code, saved);
  return selectionOf(booking);
}
