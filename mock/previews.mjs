// The one in-memory store of preview photos and of each booking's saved photo choice, shared by
// staff-jobs.md (upload, the shoot and edit job details) and gallery.md (gallery.mjs: the gallery,
// the selection and Nhận ảnh; staff-jobs.mjs: GET /api/previews/{photoId}). It starts
// from data/previews.json and the bytes in data/previews/; a restart goes back to that seed.
// schedule.mjs parses the JSON; server.mjs imports this module (directly and through
// staff-jobs.mjs), so the seed is checked and the bytes are loaded when the mock starts.
// Imports only schedule.mjs and bookings-admin.mjs, so payment-rules.mjs can import it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { data, instantOf, isObject, vnParts } from './schedule.mjs';
import { paid } from './bookings-admin.mjs';

const SEED_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'previews');
const SEED_FILE = 'mock/data/previews.json';

// The type of a photo is decided by its first bytes, never by its name.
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

// --- The seed. A wrong entry makes the import of this module throw, naming the entry. ---

const PHOTO_ID = /^ph-(GS-\d{4})-(\d{3})$/;

const seedError = (where, message) => Error(`${SEED_FILE}, ${where}: ${message}`);
const bookingOf = (code) => data.bookings.bookings.find((b) => b.code === code) ?? null;

function exactFields(value, fields, where) {
  if (!isObject(value)) throw seedError(where, 'must be an object');
  const keys = Object.keys(value);
  if (keys.length !== fields.length || !fields.every((f) => keys.includes(f))) {
    throw seedError(where, `must have exactly the fields ${fields.join(', ')}`);
  }
}

function listOf(value, where) {
  if (!Array.isArray(value)) throw seedError(where, 'must be a list');
  return value;
}

function timeOf(text, where) {
  const ms = instantOf(text);
  if (ms === null) {
    throw seedError(where, `${JSON.stringify(text)} is not a time like 2026-10-22T16:30:00+07:00`);
  }
  return ms;
}

function loadPreview(entry, where, previews) {
  exactFields(entry, ['photoId', 'bookingCode', 'uploadedAt'], where);
  const { photoId, bookingCode, uploadedAt } = entry;
  const match = typeof photoId === 'string' ? PHOTO_ID.exec(photoId) : null;
  if (!match || Number(match[2]) === 0) {
    throw seedError(where, `photoId ${JSON.stringify(photoId)} is not like ph-GS-1022-001`);
  }
  if (match[1] !== bookingCode) {
    throw seedError(where, `${photoId} does not belong to booking ${JSON.stringify(bookingCode)}`);
  }
  if (!bookingOf(bookingCode)) throw seedError(where, `booking ${bookingCode} does not exist`);
  if (previews.some((p) => p.photoId === photoId)) {
    throw seedError(where, `${photoId} is listed twice`);
  }
  const at = timeOf(uploadedAt, where + '.uploadedAt');
  let bytes;
  try {
    bytes = fs.readFileSync(path.join(SEED_DIR, photoId + '.jpg'));
  } catch (e) {
    throw seedError(
      where,
      `cannot read mock/data/previews/${photoId}.jpg (${e.code ?? e.message})`,
    );
  }
  const type = imageType(bytes);
  if (!type) throw seedError(where, `mock/data/previews/${photoId}.jpg is not a JPEG or PNG`);
  if (bytes.length > MAX_PHOTO_BYTES) {
    throw seedError(where, `mock/data/previews/${photoId}.jpg is larger than 2 MiB`);
  }
  return { photoId, bookingCode, uploadedAt: vnParts(at).iso, type, bytes };
}

// A saved choice is a record of what was saved: an existing booking, a non-empty list of that
// booking's own previews, and a savedAt not before any of them was uploaded. The booking's
// current status and its payments do not decide whether a past choice is valid (a choice may be
// saved again after a failed payment, and a cancelled booking keeps its last choice); whether a
// customer may save now is for the handler that calls saveSelection. The package photo limit is
// not checked here either: it belongs to the booking's snapshot.
function loadSelection(entry, where, previews, selections) {
  exactFields(entry, ['bookingCode', 'photoIds', 'savedAt'], where);
  const { bookingCode, photoIds, savedAt } = entry;
  const booking = bookingOf(bookingCode);
  if (!booking) throw seedError(where, `booking ${JSON.stringify(bookingCode)} does not exist`);
  if (selections.has(bookingCode)) throw seedError(where, `${bookingCode} is listed twice`);
  if (!Array.isArray(photoIds) || photoIds.length === 0) {
    throw seedError(where, 'photoIds must be a non-empty list');
  }
  if (new Set(photoIds).size !== photoIds.length) {
    throw seedError(where, 'photoIds lists a photo twice');
  }
  const saved = timeOf(savedAt, where + '.savedAt');
  for (const id of photoIds) {
    const preview = previews.find((p) => p.photoId === id);
    if (!preview) throw seedError(where, `${JSON.stringify(id)} is not a seeded preview`);
    if (preview.bookingCode !== bookingCode) {
      throw seedError(where, `${id} belongs to ${preview.bookingCode}, not ${bookingCode}`);
    }
    if (Date.parse(preview.uploadedAt) > saved) {
      throw seedError(where, `savedAt is before ${id} was uploaded (${preview.uploadedAt})`);
    }
  }
  return { photoIds: [...photoIds], savedAt: vnParts(saved).iso };
}

function loadSeed(seed) {
  if (seed === undefined) throw Error(`${SEED_FILE} is missing`);
  exactFields(seed, ['previews', 'selections'], 'the file');
  const previews = [];
  listOf(seed.previews, 'previews').forEach((entry, i) => {
    previews.push(loadPreview(entry, `previews[${i}]`, previews));
  });
  const selections = new Map();
  listOf(seed.selections, 'selections').forEach((entry, i) => {
    const saved = loadSelection(entry, `selections[${i}]`, previews, selections);
    selections.set(entry.bookingCode, saved);
  });
  return { previews, selections };
}

// previews: { photoId, bookingCode, uploadedAt, type, bytes }, oldest first.
// selections: bookingCode -> { photoIds, savedAt }. Only a saved choice is stored, so a booking
// without one answers photoIds [] and savedAt null, whatever its `photosChosen` flag says.
const { previews, selections } = loadSeed(data.previews);

// The public form of a preview: what a handler may send, without the bytes.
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
  bookingOf(bookingCode).previewsUploaded = true;
  return preview;
}

// The saved IDs in their order, when they were saved, and `locked` once a remaining payment of
// the booking is `Đã thanh toán` (read from the payments every time). Always a fresh copy.
export function selectionOf(booking) {
  const saved = selections.get(booking.code);
  return {
    photoIds: saved ? [...saved.photoIds] : [],
    savedAt: saved ? saved.savedAt : null,
    locked: paid(booking, 'remaining'),
    ...(saved?.notes && Object.keys(saved.notes).length ? { notes: { ...saved.notes } } : {}),
  };
}

export const hasSavedSelection = (booking) => selections.has(booking.code);

// The public preview of each saved ID, in the saved order.
export const selectedPhotos = (booking) =>
  selectionOf(booking).photoIds.map((id) => publicPreview(findPreview(id)));

// Internal primitive: replaces the saved choice as a whole and stamps savedAt. It checks
// nothing. A handler must first check the caller, the booking's status and payments, the
// package photo limit and that every ID is a preview of this booking.
export function saveSelection(booking, photoIds, notes) {
  const previous = selections.get(booking.code)?.notes ?? {};
  const keptNotes = Object.fromEntries(
    Object.entries(notes ?? previous)
      .filter(([id, text]) => photoIds.includes(id) && text.trim())
      .map(([id, text]) => [id, text.trim()]),
  );
  const saved = { photoIds: [...photoIds], savedAt: vnParts(Date.now()).iso, notes: keptNotes };
  selections.set(booking.code, saved);
  return selectionOf(booking);
}
