// Pure helpers for the F9 views, read from the gallery object of docs/api/gallery.md.
// Nothing here fetches, saves or decides a rule the server decides: the views only show
// what the gallery says, plus what the customer has changed on screen and not saved yet.

const BOOKED = 'Đã đặt lịch';
const COMPLETED = 'Hoàn thành';
const CANCELLED = 'Đã hủy';

// The contract's own sentences (gallery.md, PUT …/selection rows 4 and 5).
export const NOT_BOOKED_NOTICE = 'Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.';
export const LOCKED_NOTICE = 'Bạn đã thanh toán 70%, danh sách ảnh đã khóa.';
export const EMPTY_CHOICE_MESSAGE = 'Chọn ít nhất 1 ảnh.';

// "001": the photo's place among the booking's previews, oldest first (the API's order).
export const photoNumber = (index) => String(index + 1).padStart(3, '0');

export function previewIndex(gallery) {
  const index = new Map();
  (gallery?.previews ?? []).forEach((p, i) => index.set(p.photoId, i));
  return index;
}

// The draft in the order of the previews, so the choice reads like the grid.
export function sortByPreview(ids, index) {
  return [...ids].sort((a, b) => (index.get(a) ?? Infinity) - (index.get(b) ?? Infinity));
}

// Whether the draft differs from the saved choice. The server keeps the order it was sent
// in, but the screen offers no ordering, so only the set of photos counts as a change.
export function isDirty(draft, saved) {
  if (draft.length !== saved.length) return true;
  const set = new Set(saved);
  return draft.some((id) => !set.has(id));
}

// Why the choice cannot be changed now, or null. The status comes first: a cancelled or
// completed booking is read-only even if it was paid.
export function lockReason(gallery) {
  if (!gallery) return null;
  if (gallery.bookingStatus !== BOOKED) return NOT_BOOKED_NOTICE;
  if (gallery.selection?.locked) return LOCKED_NOTICE;
  return null;
}

export const overLimitMessage = (limit) =>
  `Gói này cho chọn tối đa ${limit} ảnh. Bỏ chọn một ảnh trước khi chọn ảnh khác.`;

// The messages of a failed save, split as the screen shows them: per photo (the 400's
// `photoIds[n]` keys, read against the IDs that were sent), for the whole list, and one
// line for the rest (422, 409, 500, network).
export function saveErrors(error, sentIds) {
  if (!error) return { byPhoto: new Map(), list: null, general: null };
  const byPhoto = new Map();
  let list = null;
  const fields = error.fields ?? {};
  for (const [key, message] of Object.entries(fields)) {
    const match = /^photoIds\[(\d+)\]$/.exec(key);
    if (match) {
      const id = sentIds?.[Number(match[1])];
      if (id !== undefined && !byPhoto.has(id)) byPhoto.set(id, message);
      else list = list ?? message;
    } else if (key === 'photoIds') {
      list = message;
    } else {
      list = list ?? message;
    }
  }
  const hasFields = byPhoto.size > 0 || list !== null;
  return { byPhoto, list, general: hasFields ? null : error.message };
}

export const remainingPaid = (gallery) =>
  Boolean(gallery?.selection?.locked) ||
  (gallery?.remainingPayments ?? []).some((p) => p.status === 'Đã thanh toán');

// The six steps after the shoot (the prototype's POST_SHOOT_STEPS), and which one is
// current, from the contract's fields only. `locked` is true exactly when a remaining
// payment is paid, and keeps its value in the mock's empty mode, so it decides "paid".
// The third step is named for the work, not its state ("Chỉnh ảnh", the prototype:
// "Đang chỉnh"), so being the current step never claims the editing has started.
export const POST_SHOOT_STEPS = [
  'Ảnh xem trước',
  'Chọn ảnh',
  'Chỉnh ảnh',
  'Link file cuối',
  'Nhận ảnh',
  'Hoàn thành',
];

// The edit job's statuses (staff-jobs.md); anything else, null included, is "unknown".
export const EDIT_NOT_STARTED = 'Chưa bắt đầu';
export const EDIT_IN_PROGRESS = 'Đang làm';
export const EDIT_DONE = 'Hoàn thành';

// Paid in full and no final link yet: what the edit job says decides the stage. Only an
// edit job in `Hoàn thành` marks the editing step as done; paying does not.
function paidStage(editStatus) {
  if (editStatus === EDIT_NOT_STARTED) return { key: 'edit-waiting', step: 2 };
  if (editStatus === EDIT_IN_PROGRESS) return { key: 'editing', step: 2 };
  if (editStatus === EDIT_DONE) return { key: 'edited', step: 3 };
  return { key: 'edit-unknown', step: 2 };
}

export function receiveStage(gallery) {
  if (!gallery) return null;
  if (gallery.bookingStatus === CANCELLED) return { key: 'cancelled', step: null };
  if (gallery.bookingStatus === COMPLETED) return { key: 'done', step: 5 };
  if (gallery.finalFileUrl) return { key: 'link', step: 4 };
  if (remainingPaid(gallery)) return paidStage(gallery.editStatus);
  if (gallery.bookingStatus === BOOKED && (gallery.previews ?? []).length > 0)
    return { key: 'choose', step: 1 };
  return { key: 'before', step: 0 };
}

// Only an absolute http(s) link is offered as a link; anything else is shown as text.
export function safeHttpUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export const STATUS_TONE = {
  'Chờ cọc 30%': 'is-waiting',
  'Đã đặt lịch': 'is-agreed',
  'Hoàn thành': 'is-done',
  'Đã hủy': 'is-cancelled',
};

const dong = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
export const formatDong = (amount) => (Number.isInteger(amount) ? `${dong.format(amount)}đ` : null);
