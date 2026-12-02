// Detailed progress belongs to the existing edit job. Customer photo membership
// always comes from the shared saved selection, never a second gallery.
import { apiError, isObject, UNKNOWN_FIELD, vnParts } from './schedule.mjs';
import { paid } from './bookings-admin.mjs';
import { hasSavedSelection, selectionOf } from './previews.mjs';

export const PHOTO_STATUSES = ['Chưa chỉnh', 'Đang chỉnh', 'Đã xong'];
const conflict = () =>
  apiError(409, 'INVALID_STATUS', 'Tiến độ đã thay đổi. Vui lòng tải lại trước khi lưu.');
const invalid = (message) => apiError(409, 'INVALID_STATUS', message);
const freshPhoto = (photoId, complete = false) => ({
  photoId,
  status: complete ? 'Đã xong' : 'Chưa chỉnh',
});

function progressOf(booking, job) {
  const selection = selectionOf(booking);
  const stamp = JSON.stringify({
    photoIds: selection.photoIds,
    savedAt: selection.savedAt,
    notes: selection.notes ?? {},
  });
  if (!job.editing) {
    job.editing = {
      version: 1,
      stamp,
      photos: selection.photoIds.map((id) => freshPhoto(id, job.status === 'Hoàn thành')),
      dueDate: null,
      report: null,
    };
  } else if (job.editing.stamp !== stamp) {
    const previous = new Map(job.editing.photos.map((photo) => [photo.photoId, photo]));
    job.editing.photos = selection.photoIds.map((id) => previous.get(id) ?? freshPhoto(id));
    job.editing.stamp = stamp;
    job.editing.report = null;
    job.editing.handoff = null;
    job.editing.version += 1;
  }
  return job.editing;
}

function updateNotice(booking, job, progress) {
  if (booking.status === 'Đã hủy') return 'Booking đã hủy, không cập nhật được việc này.';
  if (booking.finalFileUrl) return 'Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.';
  if (booking.status !== 'Đã đặt lịch') return 'Booking không còn ở trạng thái Đã đặt lịch.';
  if (!hasSavedSelection(booking) || !paid(booking, 'remaining') || !progress.photos.length)
    return 'Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.';
  return null;
}

export function editingDetail(booking, job) {
  if (job.type !== 'edit') return null;
  const progress = progressOf(booking, job);
  const notice = updateNotice(booking, job, progress);
  const counts = { total: progress.photos.length, pending: 0, inProgress: 0, done: 0 };
  for (const photo of progress.photos) {
    if (photo.status === 'Đã xong') counts.done += 1;
    else if (photo.status === 'Đang chỉnh') counts.inProgress += 1;
    else counts.pending += 1;
  }
  const reportNotice =
    notice || (counts.total && counts.done === counts.total ? null : 'Còn ảnh chưa chỉnh xong.');
  return {
    version: progress.version,
    photos: progress.photos.map((photo) => ({
      ...photo,
      note: selectionOf(booking).notes?.[photo.photoId] ?? '',
    })),
    counts,
    dueDate: progress.dueDate,
    reportedAt: progress.report?.at ?? null,
    reportedBy: progress.report?.by ?? null,
    handoff: progress.handoff ?? null,
    canUpdate: !notice,
    updateNotice: notice,
    canReport: !reportNotice,
    reportNotice,
    photoLimit: Number.isInteger(booking.editedPhotos) ? booking.editedPhotos : null,
    shootStart: booking.jobs.find((candidate) => candidate.type === 'shoot')?.start ?? null,
  };
}

function validDate(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function editingFields(body, report = false) {
  const fields = Object.create(null);
  const input = isObject(body) ? body : {};
  if (!Number.isSafeInteger(input.version) || input.version < 1)
    fields.version = 'Phiên bản tiến độ không hợp lệ.';
  const allowed = report ? ['version', 'handoffUrl'] : ['version', 'changes', 'dueDate'];
  for (const field of Object.keys(input))
    if (!allowed.includes(field)) fields[field] = UNKNOWN_FIELD;
  if (report) {
    if ('handoffUrl' in input) {
      const url = typeof input.handoffUrl === 'string' ? input.handoffUrl.trim() : '';
      if (
        !url ||
        url.length > 2048 ||
        !/^https:\/\//i.test(url) ||
        !URL.canParse(url) ||
        !new URL(url).hostname
      )
        fields.handoffUrl = 'Hãy nhập link ảnh đã chỉnh bắt đầu bằng https://, tối đa 2048 ký tự.';
    }
    return fields;
  }
  if (!('changes' in input) && !('dueDate' in input))
    fields.changes = 'Chọn ảnh hoặc hạn cần cập nhật.';
  if ('dueDate' in input && !validDate(input.dueDate))
    fields.dueDate = 'Nhập ngày hợp lệ hoặc để trống.';
  if ('changes' in input) {
    if (!Array.isArray(input.changes) || !input.changes.length)
      fields.changes = 'Chọn ít nhất một ảnh.';
    else {
      const ids = new Set();
      input.changes.forEach((row, index) => {
        const prefix = `changes[${index}]`;
        if (!isObject(row)) {
          fields[prefix] = 'Dữ liệu ảnh chưa hợp lệ.';
          return;
        }
        for (const field of Object.keys(row))
          if (!['photoId', 'status'].includes(field)) fields[`${prefix}.${field}`] = UNKNOWN_FIELD;
        if (typeof row.photoId !== 'string' || ids.has(row.photoId))
          fields[`${prefix}.photoId`] = 'Mỗi ảnh chỉ cập nhật một lần.';
        ids.add(row.photoId);
        if (!PHOTO_STATUSES.includes(row.status))
          fields[`${prefix}.status`] = 'Chọn trạng thái chỉnh ảnh hợp lệ.';
      });
    }
  }
  return fields;
}

function storeReport(progress, actor) {
  progress.report = { at: vnParts(Date.now()).iso, by: actor.id, sourceVersion: progress.version };
}

function syncBookingCounts(booking, progress) {
  booking.editing = {
    done: progress.photos.filter((photo) => photo.status === 'Đã xong').length,
    total: progress.photos.length,
  };
}

export function reportEditing(booking, job, version, actor, handoffUrl) {
  if (job.type !== 'edit') return invalid('Chỉ cập nhật tiến độ ảnh của việc chỉnh ảnh.');
  const detail = editingDetail(booking, job);
  const progress = job.editing;
  const url = handoffUrl?.trim();
  if (!detail.canUpdate) return invalid(detail.updateNotice);
  if (
    progress.report &&
    (url === undefined || url === progress.handoff?.url) &&
    (version === progress.version ||
      (version === progress.report.sourceVersion && progress.version === version + 1))
  )
    return null;
  if (version !== progress.version) return conflict();
  if (!detail.canReport) return invalid(detail.reportNotice);
  storeReport(progress, actor);
  if (url !== undefined) progress.handoff = { url, at: progress.report.at, by: actor.id };
  syncBookingCounts(booking, progress);
  progress.version += 1;
  job.status = 'Hoàn thành';
  return null;
}

export function updateEditing(booking, job, input) {
  if (job.type !== 'edit') return invalid('Chỉ cập nhật tiến độ ảnh của việc chỉnh ảnh.');
  const detail = editingDetail(booking, job);
  if (!detail.canUpdate) return invalid(detail.updateNotice);
  const progress = job.editing;
  if (input.version !== progress.version) return conflict();
  const rows = new Map(progress.photos.map((photo) => [photo.photoId, photo]));
  for (const [index, change] of (input.changes ?? []).entries()) {
    if (!rows.has(change.photoId))
      return apiError(400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.', {
        fields: { [`changes[${index}].photoId`]: 'Ảnh không thuộc lựa chọn hiện tại của booking.' },
      });
  }
  let changedPhotos = false;
  const next = progress.photos.map((photo) => ({ ...photo }));
  const nextRows = new Map(next.map((photo) => [photo.photoId, photo]));
  for (const change of input.changes ?? []) {
    const photo = nextRows.get(change.photoId);
    for (const field of ['status']) {
      if (field in change && photo[field] !== change[field]) {
        photo[field] = change[field];
        changedPhotos = true;
      }
    }
  }
  const dueChanged = 'dueDate' in input && input.dueDate !== progress.dueDate;
  if (!changedPhotos && !dueChanged) return null;
  progress.photos = next;
  if (dueChanged) progress.dueDate = input.dueDate;
  if (changedPhotos) {
    progress.report = null;
    progress.handoff = null;
    job.status = 'Đang làm';
  }
  syncBookingCounts(booking, progress);
  progress.version += 1;
  return null;
}

// Preserve PO26: the existing whole-job endpoint can jump to completion, or reopen.
export function setEditingJobStatus(booking, job, target, actor) {
  if (job.status === target) return;
  const progress = progressOf(booking, job);
  if (target === 'Hoàn thành') {
    progress.photos = progress.photos.map((photo) => ({ ...photo, status: 'Đã xong' }));
    storeReport(progress, actor);
  } else {
    progress.report = null;
    progress.handoff = null;
    if (target === 'Chưa bắt đầu')
      progress.photos = progress.photos.map((photo) => ({ ...photo, status: 'Chưa chỉnh' }));
  }
  syncBookingCounts(booking, progress);
  progress.version += 1;
  job.status = target;
}

export function editingCompletion(booking) {
  const job = booking.jobs.find((candidate) => candidate.type === 'edit');
  if (!job) return null;
  const detail = editingDetail(booking, job);
  return detail.reportedAt
    ? { jobId: job.jobId, at: detail.reportedAt, by: detail.reportedBy, total: detail.counts.total }
    : null;
}
