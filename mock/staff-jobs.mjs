// staff-jobs.md: a staff member's jobs, their status and the preview upload; and the preview
// bytes of gallery.md (GET /api/previews/{photoId}). The jobs are the booking's own `jobs`
// (made by assignJobs in bookings-admin.mjs); payments and previews are the shared records.
import { apiError, data, isObject, UNKNOWN_FIELD, validationFailed, vnParts } from './schedule.mjs';
import { bookingPayments, paid } from './bookings-admin.mjs';
import {
  addPreview,
  findPreview,
  hasSavedSelection,
  imageType,
  MAX_PHOTO_BYTES,
  previewsOf,
  publicPreview,
  selectedPhotos,
  selectionOf,
} from './previews.mjs';
import { boundaryOf, parseMultipart } from './multipart.mjs';
import {
  editingDetail,
  editingFields,
  reportEditing,
  setEditingJobStatus,
  updateEditing,
} from './photo-editing.mjs';

const BOOKED = 'Đã đặt lịch';
const CANCELLED = 'Đã hủy';
const DONE = 'Hoàn thành';
const STATUSES = ['Chưa bắt đầu', 'Đang làm', DONE];
const JOB_ID = /^job-GS-[0-9]{4,}-(makeup|shoot|edit)$/;

const forbidden = (message = 'Bạn không có quyền thực hiện thao tác này.') =>
  apiError(403, 'FORBIDDEN', message);
const invalidStatus = (message) => apiError(409, 'INVALID_STATUS', message);
const jobNotFound = () => apiError(404, 'NOT_FOUND', 'Không tìm thấy việc này.');

// The sentences of *Changing the status* and of the upload table.
const CANCELLED_JOB = 'Booking đã hủy, không cập nhật được việc này.';
const PAID_JOB = 'Khách đã trả đủ 70%, việc này đã khóa.';
const FINAL_LINK = 'Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.';
const EDIT_START = 'Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.';
const UPLOAD_STATUS = 'Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.';
const UPLOAD_PAID = 'Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.';
const UPLOAD_SHOOT_ONLY = 'Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.';
const CHOOSE_PHOTO = 'Chọn một ảnh JPEG hoặc PNG.';
const STATUS_FIELD = 'Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành.';

// --- Finding jobs ---

const bookings = () => data.bookings.bookings;

function findJob(jobId) {
  if (typeof jobId !== 'string' || !JOB_ID.test(jobId)) return null;
  for (const booking of bookings()) {
    const job = booking.jobs.find((j) => j.jobId === jobId);
    if (job) return { booking, job };
  }
  return null;
}

// --- The rules of *Changing the status*, worked out on every read ---

// Rules 5, 6 and 8: the job is locked as a whole, also for its current status.
function wholeLock(booking, job) {
  if (booking.status === CANCELLED) return CANCELLED_JOB;
  if ((job.type === 'makeup' || job.type === 'shoot') && paid(booking, 'remaining'))
    return PAID_JOB;
  if (job.type === 'edit' && booking.finalFileUrl) return FINAL_LINK;
  return null;
}

// Remaining payments still `Chờ thanh toán` within their `expiresAt`. bookingPayments turns a
// payment past its deadline into `Thất bại` first, as payments.md says.
const livePendingRemaining = (booking) =>
  bookingPayments(booking).filter(
    (p) =>
      p.type === 'remaining' &&
      p.status === 'Chờ thanh toán' &&
      Date.parse(p.expiresAt) > Date.now(),
  );

// Rules 7 and 9: they only stop a change, never the current status.
function changeLock(booking, job, target) {
  if (target === job.status) return null;
  if (job.type === 'shoot' && job.status === DONE) {
    const live = livePendingRemaining(booking);
    if (live.length) {
      const { time, date } = vnParts(Math.max(...live.map((p) => Date.parse(p.expiresAt))));
      return `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau ${time} ngày ${date}.`;
    }
  }
  if (
    job.type === 'edit' &&
    target !== 'Chưa bắt đầu' &&
    !(hasSavedSelection(booking) && paid(booking, 'remaining'))
  ) {
    return EDIT_START;
  }
  return null;
}

function lockState(booking, job) {
  const whole = wholeLock(booking, job);
  if (whole) return { readOnly: true, notice: whole, allowedStatuses: [] };
  const others = STATUSES.filter((s) => s !== job.status);
  const refused = others.map((s) => changeLock(booking, job, s));
  return {
    readOnly: false,
    notice: refused.find(Boolean) ?? null,
    allowedStatuses: others.filter((_, n) => !refused[n]),
  };
}

// Why an upload to this shoot job is refused now (rows 5 and 6), or null.
function uploadLock(booking) {
  if (booking.status !== BOOKED) return invalidStatus(UPLOAD_STATUS);
  if (paid(booking, 'remaining')) return invalidStatus(UPLOAD_PAID);
  return null;
}

// --- The job object ---

function rooms(booking, job) {
  if (job.type === 'edit') return [];
  const staff = data.studio.staff.find((s) => s.userId === job.assigneeId);
  const item = booking.items.find((i) => staff && i.resources.includes(staff.resource));
  return (item?.resources ?? [])
    .filter((r) => r.startsWith('room:'))
    .map((resource) => ({ resource, name: data.busy.resources[resource] ?? resource }));
}

function jobSummary(booking, job) {
  return {
    jobId: job.jobId,
    bookingCode: booking.code,
    type: job.type,
    status: job.status,
    start: job.start ?? null,
    end: job.end ?? null,
    rooms: rooms(booking, job),
    bookingStatus: booking.status,
    customerName: booking.customerName,
    shootType: booking.shootType,
    package: booking.package,
    extras: [...booking.extras],
    ...lockState(booking, job),
  };
}

function jobDetail(booking, job) {
  let previews = null;
  if (job.type === 'shoot') {
    const lock = uploadLock(booking);
    previews = {
      canUpload: !lock,
      notice: lock ? lock.body.error.message : null,
      photos: previewsOf(booking.code).map(publicPreview),
    };
  }
  const edit = job.type === 'edit';
  return {
    ...jobSummary(booking, job),
    previews,
    selection: edit ? selectionOf(booking) : null,
    selectedPhotos: edit ? selectedPhotos(booking) : null,
    editing: editingDetail(booking, job),
  };
}

// Jobs with a start first, earliest first; then the edit jobs by booking code; ties by jobId.
function byStart(a, b) {
  if (a.start && b.start) {
    return Date.parse(a.start) - Date.parse(b.start) || a.jobId.localeCompare(b.jobId);
  }
  if (a.start) return -1;
  if (b.start) return 1;
  return a.bookingCode.localeCompare(b.bookingCode) || a.jobId.localeCompare(b.jobId);
}

// --- Routes ---

const queryFields = (url, fields) => {
  for (const key of url.searchParams.keys()) if (key !== 'mode') fields[key] = UNKNOWN_FIELD;
};

function decoded(param) {
  try {
    return decodeURIComponent(param);
  } catch {
    return null;
  }
}

// 404 for an unknown job, 403 for someone else's.
function ownJob(user, param) {
  const found = findJob(decoded(param));
  if (!found) return { error: jobNotFound() };
  if (found.job.assigneeId !== user.id) return { error: forbidden() };
  return found;
}

function listJobs({ user, url }) {
  const fields = Object.create(null);
  queryFields(url, fields);
  if (Object.keys(fields).length) return validationFailed(fields);
  const jobs = bookings()
    .flatMap((booking) =>
      booking.jobs.filter((j) => j.assigneeId === user.id).map((j) => jobSummary(booking, j)),
    )
    .sort(byStart);
  return { status: 200, body: { jobs } };
}

function getJob({ user, url, params }) {
  const fields = Object.create(null);
  queryFields(url, fields);
  if (Object.keys(fields).length) return validationFailed(fields);
  const { error, booking, job } = ownJob(user, params.jobId);
  return error ?? { status: 200, body: { job: jobDetail(booking, job) } };
}

function patchJob({ user, url, params, body }) {
  const fields = Object.create(null);
  queryFields(url, fields);
  const input = isObject(body) ? body : {};
  if (!STATUSES.includes(input.status)) fields.status = STATUS_FIELD;
  for (const key of Object.keys(input)) if (key !== 'status') fields[key] = UNKNOWN_FIELD;
  if (Object.keys(fields).length) return validationFailed(fields);
  const { error, booking, job } = ownJob(user, params.jobId);
  if (error) return error;
  const whole = wholeLock(booking, job);
  if (whole) return invalidStatus(whole);
  const change = changeLock(booking, job, input.status);
  if (change) return invalidStatus(change);
  // A job's status never changes the booking's status (PO 2).
  if (job.type === 'edit') setEditingJobStatus(booking, job, input.status, user);
  else job.status = input.status;
  return { status: 200, body: { job: jobDetail(booking, job) } };
}

// The `photo` file of the request, or the answer that refuses it (rows 7 and 8). Nothing is
// stored here.
function photoFrom({ url, upload }) {
  if (upload.tooLarge) {
    return { error: tooLarge() };
  }
  const fields = Object.create(null);
  queryFields(url, fields);
  const boundary = boundaryOf(upload.contentType);
  const parts = boundary ? parseMultipart(upload.bytes, boundary) : null;
  if (!parts) {
    fields.photo = CHOOSE_PHOTO;
    return { error: validationFailed(fields) };
  }
  // This endpoint's own rule (staff-jobs.md, Hằng's decision): the `photo` part must carry a
  // `filename` parameter, or it is refused whatever its bytes. RFC 7578 § 4.2 only says a file
  // part SHOULD have one. The value is never used: the type comes from the bytes and the name
  // from the server; an empty value is accepted and `filename*` does not count.
  const photos = parts.filter((p) => p.name === 'photo');
  const files = photos.filter((p) => p.filename !== null);
  if (files.some((p) => p.data.length > MAX_PHOTO_BYTES)) return { error: tooLarge() };
  for (const part of parts) if (part.name !== 'photo') fields[part.name] = UNKNOWN_FIELD;
  let type = null;
  if (files.length > 1) fields.photo = 'Mỗi lần chỉ đăng một ảnh.';
  else if (files.length === 0 || photos.length > 1 || files[0].data.length === 0) {
    fields.photo = CHOOSE_PHOTO;
  } else {
    type = imageType(files[0].data);
    if (!type) fields.photo = 'Ảnh phải là JPEG hoặc PNG.';
  }
  if (Object.keys(fields).length) return { error: validationFailed(fields) };
  return { bytes: files[0].data, type };
}

const tooLarge = () =>
  apiError(413, 'FILE_TOO_LARGE', 'Ảnh tối đa 2 MB.', {
    field: 'photo',
    maxBytes: MAX_PHOTO_BYTES,
  });

function uploadPhoto({ user, url, params, upload }) {
  const { error, booking, job } = ownJob(user, params.jobId);
  if (error) return error;
  if (job.type !== 'shoot') return forbidden(UPLOAD_SHOOT_ONLY);
  const lock = uploadLock(booking);
  if (lock) return lock;
  const photo = photoFrom({ url, upload });
  if (photo.error) return photo.error;
  const preview = addPreview(booking.code, photo.bytes, photo.type);
  return { status: 201, body: { photo: publicPreview(preview) } };
}

// gallery.md, *GET /api/previews/{photoId}*: the owning customer and the staff of the booking's
// shoot or edit job, in any booking status. Anyone else who may not read it gets 404.
function previewBytes({ user, url, params }) {
  const fields = Object.create(null);
  queryFields(url, fields);
  if (Object.keys(fields).length) return validationFailed(fields);
  const notFound = apiError(404, 'NOT_FOUND', 'Không tìm thấy ảnh này.');
  const preview = findPreview(decoded(params.photoId));
  if (!preview) return notFound;
  const booking = bookings().find((b) => b.code === preview.bookingCode);
  const mayRead =
    user.role === 'customer'
      ? booking?.customerId === user.id
      : (booking?.jobs ?? []).some(
          (j) => (j.type === 'shoot' || j.type === 'edit') && j.assigneeId === user.id,
        );
  if (!mayRead) return notFound;
  return {
    status: 200,
    binary: true,
    headers: {
      'Content-Type': preview.type,
      'Content-Length': String(preview.bytes.length),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
    body: preview.bytes,
  };
}

function mutatePhotoEditing({ user, url, params, body }, report = false) {
  const fields = editingFields(body, report);
  queryFields(url, fields);
  if (Object.keys(fields).length) return validationFailed(fields);
  const { error, booking, job } = ownJob(user, params.jobId);
  if (error) return error;
  const result = report
    ? reportEditing(booking, job, body.version, user, body.handoffUrl)
    : updateEditing(booking, job, body);
  return result ?? { status: 200, body: { job: jobDetail(booking, job) } };
}

export const staffRoutes = [
  {
    method: 'PATCH',
    path: '/api/staff/jobs/:jobId/editing',
    roles: ['staff'],
    handler: (context) => mutatePhotoEditing(context),
  },
  {
    method: 'POST',
    path: '/api/staff/jobs/:jobId/editing/report',
    roles: ['staff'],
    handler: (context) => mutatePhotoEditing(context, true),
  },
  { method: 'GET', path: '/api/staff/jobs', roles: ['staff'], handler: listJobs },
  { method: 'GET', path: '/api/staff/jobs/:jobId', roles: ['staff'], handler: getJob },
  { method: 'PATCH', path: '/api/staff/jobs/:jobId', roles: ['staff'], handler: patchJob },
  {
    method: 'POST',
    path: '/api/staff/jobs/:jobId/photos',
    roles: ['staff'],
    upload: true,
    handler: uploadPhoto,
  },
  {
    method: 'GET',
    path: '/api/previews/:photoId',
    roles: ['customer', 'staff'],
    handler: previewBytes,
  },
];
