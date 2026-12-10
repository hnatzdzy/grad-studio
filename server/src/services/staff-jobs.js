// docs/api/staff-jobs.md (F8): a staff member's jobs, their status (rules 1–9 with PO 34, 35), the
// preview upload (S5) and the detailed editing of the edit job. A job's status never moves the
// booking (PO 2). Every change runs in one transaction that locks the booking row first, then the
// job row, then the choice and editing rows (see repositories/gallery.js).
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { inTransaction } from '../db.js';
import { AppError, forbidden, notFound, validationFailed } from '../errors.js';
import * as gallery from '../repositories/gallery.js';
import * as repository from '../repositories/staff-jobs.js';
import { vnIso, vnParts } from '../time.js';
import {
  BOOKED,
  CANCELLED,
  loadState,
  previewDto,
  selectedPhotos,
  selectionDto,
} from './gallery-state.js';

export const STATUSES = ['Chưa bắt đầu', 'Đang làm', 'Hoàn thành'];
const [NOT_STARTED, WORKING, DONE] = STATUSES;
export const EDIT_STATUSES = ['Chưa chỉnh', 'Đang chỉnh', 'Đã xong'];
const JOB_ID = /^job-GS-[0-9]{4,}-(makeup|shoot|edit)$/;

const MSG = {
  noJob: 'Không tìm thấy việc này.',
  cancelled: 'Booking đã hủy, không cập nhật được việc này.',
  paidLock: 'Khách đã trả đủ 70%, việc này đã khóa.',
  finalLink: 'Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.',
  editWait: 'Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.',
  shootOnly: 'Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.',
  uploadNotBooked: 'Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.',
  uploadPaid: 'Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.',
  notEditJob: 'Chỉ cập nhật tiến độ ảnh của việc chỉnh ảnh.',
  version: 'Tiến độ đã thay đổi. Vui lòng tải lại trước khi lưu.',
  notDone: 'Còn ảnh chưa chỉnh xong.',
  notSelected: 'Ảnh này không nằm trong danh sách khách đã chọn.',
};

const invalid = (message, details) => new AppError(409, 'INVALID_STATUS', message, details);
const holdSentence = (type, until) => {
  const { time, date } = vnParts(until);
  const work = type === 'shoot' ? 'việc chụp' : 'việc trang điểm';
  return `Khách đang thanh toán 70%. Bạn có thể cập nhật ${work} sau ${time} ngày ${date}.`;
};

/**
 * The status rules of *Changing the status*, worked out on every read (rules 5–9; 1–4 are the
 * request's). `whole`: the job is locked as a whole (rules 5, 6, 8), also for its current status.
 * `hold`: rule 7. `wait`: rule 9.
 */
function rulesOf(job, state) {
  const { booking, facts, paid, liveUntil } = state;
  const others = STATUSES.filter((s) => s !== job.status);
  if (booking.status === CANCELLED) return { whole: MSG.cancelled };
  if (job.type !== 'edit' && paid) return { whole: MSG.paidLock };
  if (job.type === 'edit' && booking.final_link) return { whole: MSG.finalLink };
  if (job.type !== 'edit' && job.status === DONE && liveUntil) {
    return {
      notice: holdSentence(job.type, liveUntil),
      allowed: [],
      hold: { expiresAt: vnIso(liveUntil) },
    };
  }
  if (job.type === 'edit' && !(facts.photosChosen && paid)) {
    return { notice: MSG.editWait, allowed: others.filter((s) => s === NOT_STARTED), wait: true };
  }
  return { notice: null, allowed: others };
}

/** The milestone of a job's person in the booking, or null (the edit job has none). */
function milestoneOf(milestones, job) {
  if (job.type === 'edit') return null;
  return milestones.find((m) => m.resources.some((r) => r.user_id === job.user_id)) ?? null;
}

/** Whether the editor may change the editing data now, and why not. */
function editingLock(state) {
  const { booking, facts, paid } = state;
  if (booking.status === CANCELLED) return MSG.cancelled;
  if (booking.final_link) return MSG.finalLink;
  if (booking.status !== BOOKED) return MSG.finalLink;
  if (!(facts.photosChosen && paid)) return MSG.editWait;
  return null;
}

function editingDto(state, record, shootStart) {
  const photos = (state.selection?.photos ?? []).map((p) => ({
    photoId: p.photoId,
    status: p.editStatus,
    note: p.note ?? '',
  }));
  const count = (status) => photos.filter((p) => p.status === status).length;
  const counts = {
    total: photos.length,
    pending: count('Chưa chỉnh'),
    inProgress: count('Đang chỉnh'),
    done: count('Đã xong'),
  };
  const updateNotice = editingLock(state);
  const allDone = counts.total > 0 && counts.done === counts.total;
  const reportNotice = updateNotice ?? (allDone ? null : MSG.notDone);
  return {
    version: state.selection?.version ?? 1,
    photos,
    counts,
    dueDate: record?.due_date ?? null,
    reportedAt: record?.reported_at ? vnIso(record.reported_at) : null,
    reportedBy: record?.reported_by ?? null,
    handoff: record?.handoff_url
      ? { url: record.handoff_url, at: vnIso(record.handoff_at), by: record.handoff_by }
      : null,
    canUpdate: updateNotice === null,
    updateNotice,
    canReport: reportNotice === null,
    reportNotice,
    photoLimit: Number.isInteger(state.booking.edited_photos) ? state.booking.edited_photos : null,
    shootStart,
  };
}

/** The job object; with `detail`, also `previews`, `selection`, `selectedPhotos` and `editing`. */
async function jobDto(q, job, state, { detail = false } = {}) {
  const { booking } = state;
  const milestones = await repository.milestonesOf(q, booking.code);
  const milestone = milestoneOf(milestones, job);
  const rules = rulesOf(job, state);
  const dto = {
    jobId: job.id,
    bookingCode: booking.code,
    type: job.type,
    status: job.status,
    start: milestone ? vnIso(milestone.start_at) : null,
    end: milestone ? vnIso(milestone.end_at) : null,
    rooms: (milestone?.resources ?? [])
      .filter((r) => r.key.startsWith('room:'))
      .map((r) => ({ resource: r.key, name: r.name })),
    bookingStatus: booking.status,
    customerName: booking.customer_name,
    shootType: booking.shoot_type,
    package: booking.package_name,
    extras: booking.extras,
    readOnly: Boolean(rules.whole),
    notice: rules.whole ?? rules.notice,
    allowedStatuses: rules.whole ? [] : rules.allowed,
  };
  if (!detail) return dto;

  dto.previews = null;
  dto.selection = null;
  dto.selectedPhotos = null;
  dto.editing = null;
  if (job.type === 'shoot') {
    const notice = uploadRefusal(state);
    dto.previews = {
      canUpload: notice === null,
      notice,
      photos: state.previews.map(previewDto),
    };
  }
  if (job.type === 'edit') {
    dto.selection = selectionDto(state);
    dto.selectedPhotos = selectedPhotos(state);
    const shootJob = state.jobs.find((j) => j.type === 'shoot');
    const shootMilestone = shootJob ? milestoneOf(milestones, shootJob) : null;
    dto.editing = editingDto(
      state,
      await gallery.readEditing(q, booking.code),
      shootMilestone ? vnIso(shootMilestone.start_at) : null,
    );
  }
  return dto;
}

/** Why an upload is refused now (rows 5–6), or null. */
function uploadRefusal(state) {
  if (state.booking.status !== BOOKED) return MSG.uploadNotBooked;
  if (state.paid) return MSG.uploadPaid;
  return null;
}

/** The job of the caller (rows 3–4): 404 for an unknown or malformed ID, 403 for another's. */
async function ownJob(q, ctx, jobId, { lock = false } = {}) {
  if (!JOB_ID.test(jobId)) throw notFound(MSG.noJob);
  const found = await repository.findJob(q, jobId);
  if (!found) throw notFound(MSG.noJob);
  if (found.user_id !== ctx.user.id) throw forbidden();
  if (!lock) return { job: found, state: await loadState(q, found.booking_code, ctx.now()) };
  const state = await loadState(q, found.booking_code, ctx.now(), { lock: true });
  return { job: await repository.lockJob(q, jobId), state };
}

/** GET /api/staff/jobs: dated jobs earliest first, then edit jobs by booking code; ties by ID. */
export async function listJobs(ctx) {
  const jobs = [];
  for (const job of await repository.jobsOfUser(ctx.db, ctx.user.id)) {
    const state = await loadState(ctx.db, job.booking_code, ctx.now());
    jobs.push(await jobDto(ctx.db, job, state));
  }
  const key = (j) => [j.start === null ? 1 : 0, j.start ?? j.bookingCode, j.jobId];
  return jobs.sort((a, b) => {
    const [ka, kb] = [key(a), key(b)];
    for (let i = 0; i < ka.length; i += 1) {
      if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
    }
    return 0;
  });
}

/** GET /api/staff/jobs/{jobId} */
export async function getJob(ctx, jobId) {
  const { job, state } = await ownJob(ctx.db, ctx, jobId);
  return jobDto(ctx.db, job, state, { detail: true });
}

/**
 * PO 26 compatibility of the edit job's detailed editing: a real move to `Hoàn thành` marks every
 * chosen photo done and records the report at the version it produces; to `Chưa bắt đầu` resets
 * them and clears it; to `Đang làm` keeps them and clears it. Each counts a new version.
 */
async function syncEditing(q, ctx, job, status, version) {
  const code = job.booking_code;
  if (status === DONE) {
    await gallery.setAllEditStatuses(q, code, 'Đã xong');
    await gallery.recordReport(q, code, {
      at: ctx.now(),
      by: ctx.user.id,
      handoffUrl: undefined,
      version: version + 1,
    });
  } else {
    if (status === NOT_STARTED) await gallery.setAllEditStatuses(q, code, 'Chưa chỉnh');
    await gallery.clearReport(q, code);
  }
  await gallery.bumpVersion(q, code);
}

/** PATCH /api/staff/jobs/{jobId} with a checked `status`. */
export async function setStatus(ctx, jobId, status) {
  return inTransaction(ctx.db, async (q) => {
    const { job, state } = await ownJob(q, ctx, jobId, { lock: true });
    const rules = rulesOf(job, state);
    if (rules.whole) throw invalid(rules.whole);
    if (status !== job.status) {
      if (rules.hold) throw invalid(rules.notice, rules.hold);
      if (rules.wait && status !== NOT_STARTED) throw invalid(MSG.editWait);
      await repository.setJobStatus(q, job.id, status, ctx.now());
      if (job.type === 'edit' && state.selection) {
        await syncEditing(q, ctx, job, status, state.selection.version);
      }
    }
    const after = await loadState(q, job.booking_code, ctx.now());
    return jobDto(q, await repository.findJob(q, job.id), after, { detail: true });
  });
}

/**
 * The checks of the upload that come before the file (rows 2–6), run before the body is read so a
 * refused caller never has a file stored.
 */
export async function checkUpload(ctx, jobId) {
  const { job, state } = await ownJob(ctx.db, ctx, jobId);
  if (job.type !== 'shoot') throw new AppError(403, 'FORBIDDEN', MSG.shootOnly);
  const refusal = uploadRefusal(state);
  if (refusal) throw invalid(refusal);
}

/**
 * POST /api/staff/jobs/{jobId}/photos with a checked file. Rows 5–6 are checked again with the
 * booking locked, the number is taken under that lock, and the file is written under a name the
 * server makes up; if anything fails after the write, the file is removed.
 * @param {{ bytes: Buffer, contentType: 'image/jpeg' | 'image/png' }} file
 */
export async function addPreview(ctx, jobId, file) {
  if (!ctx.uploadDir) throw new Error('UPLOAD_DIR is not set: previews cannot be stored');
  const ext = file.contentType === 'image/png' ? 'png' : 'jpg';
  const fileName = `${randomUUID()}.${ext}`;
  const path = join(ctx.uploadDir, fileName);
  let written = false;
  try {
    return await inTransaction(ctx.db, async (q) => {
      const { job, state } = await ownJob(q, ctx, jobId, { lock: true });
      if (job.type !== 'shoot') throw new AppError(403, 'FORBIDDEN', MSG.shootOnly);
      const refusal = uploadRefusal(state);
      if (refusal) throw invalid(refusal);
      const code = job.booking_code;
      const number = await gallery.nextPreviewNumber(q, code);
      if (number > 999) throw new Error(`Booking ${code} has no preview number left`);
      await mkdir(ctx.uploadDir, { recursive: true });
      await writeFile(path, file.bytes, { flag: 'wx' });
      written = true;
      const row = await gallery.insertPreview(q, {
        id: `ph-${code}-${String(number).padStart(3, '0')}`,
        code,
        number,
        fileName,
        contentType: file.contentType,
        size: file.bytes.length,
        uploadedBy: ctx.user.id,
        uploadedAt: ctx.now(),
      });
      return previewDto(row);
    });
  } catch (err) {
    if (written) await unlink(path).catch(() => {});
    throw err;
  }
}

/** The edit job of the caller, locked, with its editing lock checked (the 409s of the table). */
async function editableJob(q, ctx, jobId) {
  const { job, state } = await ownJob(q, ctx, jobId, { lock: true });
  if (job.type !== 'edit') throw invalid(MSG.notEditJob);
  const lock = editingLock(state);
  if (lock) throw invalid(lock);
  return { job, state };
}

/**
 * PATCH /api/staff/jobs/{jobId}/editing with a checked body (`version`, `changes`, `dueDate`).
 * Every ID and the version are checked before anything is written; a no-op keeps the version.
 */
export async function updateEditing(ctx, jobId, body) {
  return inTransaction(ctx.db, async (q) => {
    const { job, state } = await editableJob(q, ctx, jobId);
    const code = job.booking_code;
    const current = new Map(state.selection.photos.map((p) => [p.photoId, p.editStatus]));
    const fields = {};
    (body.changes ?? []).forEach((c, i) => {
      if (!current.has(c.photoId)) fields[`changes[${i}].photoId`] = MSG.notSelected;
    });
    if (Object.keys(fields).length > 0) throw validationFailed(fields);
    if (body.version !== state.selection.version) throw invalid(MSG.version);

    const changes = (body.changes ?? []).filter((c) => current.get(c.photoId) !== c.status);
    const record = await gallery.readEditing(q, code);
    const dueChanged =
      Object.hasOwn(body, 'dueDate') && (record?.due_date ?? null) !== body.dueDate;
    if (changes.length > 0) {
      await gallery.setEditStatuses(q, code, changes);
      await gallery.clearReport(q, code);
      if (job.status !== WORKING) await repository.setJobStatus(q, job.id, WORKING, ctx.now());
    }
    if (dueChanged) await gallery.setDueDate(q, code, body.dueDate);
    if (changes.length > 0 || dueChanged) await gallery.bumpVersion(q, code);

    const after = await loadState(q, code, ctx.now());
    return jobDto(q, await repository.findJob(q, job.id), after, { detail: true });
  });
}

/**
 * POST /api/staff/jobs/{jobId}/editing/report with a checked body (`version`, `handoffUrl`?).
 * At the current version: every chosen photo must be done; an unchanged report is answered as it
 * is, a new hand-off link replaces the candidate. The input version of the current report (the one
 * just before the version it produced) is a retry answered unchanged, but only while the stored
 * `report_version` is still the current version, so nothing was changed after the report. A
 * report without a stored version (recorded before it existed) is never matched this way. Any
 * other version is a conflict.
 */
export async function report(ctx, jobId, { version, handoffUrl }) {
  return inTransaction(ctx.db, async (q) => {
    const { job, state } = await editableJob(q, ctx, jobId);
    const code = job.booking_code;
    const current = state.selection.version;
    const record = await gallery.readEditing(q, code);
    const reported = job.status === DONE && Boolean(record?.reported_at);
    const sameLink = handoffUrl === undefined || handoffUrl === record?.handoff_url;
    const answer = async () =>
      jobDto(q, await repository.findJob(q, job.id), await loadState(q, code, ctx.now()), {
        detail: true,
      });

    const retry =
      reported &&
      sameLink &&
      record.report_version === current &&
      version === record.report_version - 1;
    if (retry) return answer();
    if (version !== current) throw invalid(MSG.version);

    const photos = state.selection.photos;
    if (photos.length === 0 || photos.some((p) => p.editStatus !== 'Đã xong')) {
      throw invalid(MSG.notDone);
    }
    if (reported && sameLink) return answer();

    await gallery.recordReport(q, code, {
      at: ctx.now(),
      by: ctx.user.id,
      handoffUrl,
      version: current + 1,
    });
    if (job.status !== DONE) await repository.setJobStatus(q, job.id, DONE, ctx.now());
    await gallery.bumpVersion(q, code);
    return answer();
  });
}
