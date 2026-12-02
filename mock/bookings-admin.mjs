import { data, apiError, validationFailed, isObject, UNKNOWN_FIELD, vnParts } from './schedule.mjs';
import {
  adminRoute,
  itemErrors,
  checkSchedule,
  invalidStatus,
  missing,
  validId,
} from './admin-route.mjs';
import { currentProposal } from './conversations-admin.mjs';
import { makeupScheduleError } from './makeup.mjs';

const WAITING = 'Chờ cọc 30%',
  BOOKED = 'Đã đặt lịch',
  CANCELLED = 'Đã hủy';
const duties = { makeup: 'trang điểm', shoot: 'chụp ảnh', edit: 'chỉnh ảnh' };
export const payments = data.studio.payments;
export const reminders = [];
let reminderNumber = 1;
const startup = Date.now();
// GS-1021 is a fixture with an explicitly live attempt. This is not a TTL for gateway payments.
const fixtureDeadlines = new Map(
  data.studio.fixtureDeadlines.map((f) => [f.paymentId, startup + f.minutesAfterStartup * 60000]),
);
for (const payment of payments) {
  if (fixtureDeadlines.has(payment.id)) {
    payment.createdAt = vnParts(startup).iso;
    payment.expiresAt = vnParts(fixtureDeadlines.get(payment.id)).iso;
  }
}
const deadline = (payment) =>
  payment.expiresAt ? Date.parse(payment.expiresAt) : fixtureDeadlines.get(payment.id);

export function bookingPayments(booking) {
  const history = payments.filter((p) => p.bookingCode === booking.code);
  for (const p of history) {
    const until = deadline(p);
    if (p.status === 'Chờ thanh toán' && until <= Date.now()) {
      p.status = 'Thất bại';
      p.settledAt = vnParts(until).iso;
    }
  }
  return history;
}

export const paid = (booking, type) =>
  bookingPayments(booking).some((p) => p.type === type && p.status === 'Đã thanh toán');
export const depositOf = (price) => Math.round((price * 3) / 10000) * 1000;

// An attempt can still settle only while its part is unpaid and the booking is at that step,
// the same condition the payment-result handler in server.mjs applies. An abandoned attempt
// whose part another attempt has paid can never settle, so it must not lock the booking.
const canSettle = (booking, p) =>
  p.type === 'deposit'
    ? booking.status === WAITING && !paid(booking, 'deposit')
    : booking.status === BOOKED && !paid(booking, 'remaining');

function paymentLock(booking, action) {
  const attempts = bookingPayments(booking).filter(
    (p) => p.status === 'Chờ thanh toán' && canSettle(booking, p),
  );
  if (!attempts.length) return null;
  const deadlines = attempts.map(deadline);
  if (deadlines.some((t) => !Number.isFinite(t))) {
    return invalidStatus(
      `Khách đang thanh toán. Chưa có giờ hết hạn; chỉ có thể ${action} khi có kết quả thanh toán.`,
    );
  }
  const { date, time } = vnParts(Math.max(...deadlines));
  return invalidStatus(`Khách đang thanh toán. Bạn có thể ${action} sau ${time} ngày ${date}.`);
}

function bookingFromProposal(code, thread, assignments, createdBy) {
  const offer = currentProposal(thread);
  const pkg = data.studio.packages.find((p) => p.packageId === offer.packageId);
  const { price, extras, items, headcount } = offer;
  const deposit = depositOf(price);
  return {
    code,
    conversationId: thread.conversationId,
    customerId: thread.customerId,
    customerName: thread.customerName,
    createdBy,
    status: WAITING,
    shootType: pkg.shootType,
    packageId: offer.packageId,
    package: offer.package,
    editedPhotos: offer.editedPhotos,
    makeupRequired: offer.makeupRequired,
    price,
    deposit,
    remaining: price - deposit,
    extras: [...extras],
    ...(headcount !== undefined ? { headcount } : {}),
    items: structuredClone(items),
    assignments,
    finalFileUrl: null,
    jobs: [],
    photosChosen: false,
    previewsUploaded: null,
    editing: null,
  };
}

function milestone(booking, type) {
  if (type === 'edit') return null;
  const staff = data.studio.staff.find((s) => s.userId === booking.assignments[type]);
  return booking.items.find((i) => i.resources.includes(staff.resource));
}

function scheduleJobs(booking) {
  for (const job of booking.jobs) {
    const item = milestone(booking, job.type);
    job.start = item?.start ?? null;
    job.end = item?.end ?? null;
  }
}

function assignJobs(booking) {
  booking.jobs = Object.entries(booking.assignments).map(([type, assigneeId]) => ({
    jobId: `job-${booking.code}-${type}`,
    bookingCode: booking.code,
    type,
    assigneeId,
    status: 'Chưa bắt đầu',
    readOnly: false,
    notice: null,
  }));
  scheduleJobs(booking);
}

function reminderTime(start) {
  const nominal = start - data.settings.reminderLeadHours * 3600000;
  const window = data.settings.reminderSendWindow ?? { start: '07:00', end: '21:00' };
  const date = vnParts(nominal).iso.slice(0, 10);
  const from = Date.parse(`${date}T${window.start}:00+07:00`);
  const to = Date.parse(`${date}T${window.end}:00+07:00`);
  return vnParts(nominal < from ? to - 86400000 : nominal > to ? to : nominal).iso;
}

function addReminder(booking, historical) {
  const first = booking.items[0];
  const start = Date.parse(first.start);
  const { date, time } = vnParts(start);
  reminders.push({
    id: 'rem-' + reminderNumber++,
    customerId: booking.customerId,
    bookingCode: booking.code,
    milestone: `${first.label} ${time} ngày ${date}`,
    sendAt: historical?.sendAt ?? reminderTime(start),
    channels: ['email', 'account'],
    emailStatus: historical?.emailStatus ?? 'Chưa gửi',
  });
}

function removeUnsent(booking) {
  for (let i = reminders.length - 1; i >= 0; i--) {
    if (reminders[i].bookingCode === booking.code && reminders[i].emailStatus === 'Chưa gửi')
      reminders.splice(i, 1);
  }
}

export function confirmBooking(booking) {
  booking.status = BOOKED;
  assignJobs(booking);
  addReminder(booking);
}

// Historical bookings reference the same conversation and offer snapshots as a live creation.
data.bookings.bookings = data.bookings.bookings.map((seed) => {
  const thread = data.conversations.find((c) => c.conversationId === seed.conversationId);
  const booking = bookingFromProposal(seed.code, thread, seed.assignments, seed.createdBy);
  booking.editedPhotos = seed.editedPhotos;
  booking.makeupRequired = seed.makeupRequired ?? booking.makeupRequired;
  booking.photosChosen = seed.photosChosen;
  const photos = data.previews?.previews;
  const hasPreviews =
    Array.isArray(photos) && photos.some((photo) => photo?.bookingCode === seed.code);
  booking.previewsUploaded = hasPreviews ? true : (seed.previewsUploaded ?? null);
  booking.editing = seed.editing ?? null;
  if (seed.status === BOOKED) {
    booking.status = BOOKED;
    assignJobs(booking);
    for (const job of booking.jobs) job.status = seed.jobStatuses?.[job.type] ?? job.status;
    addReminder(booking, seed.reminder);
  }
  return booking;
});
const bookings = data.bookings.bookings;
const bookingNumber = (booking) => Number(booking.code.slice(3));
let nextBookingNumber = Math.max(0, ...bookings.map(bookingNumber)) + 1;

export function publicBooking(booking) {
  const { jobs, photosChosen: _photosChosen, previewsUploaded, editing, ...fields } = booking;
  const resources = [...new Set(booking.items.flatMap((item) => item.resources))];
  return {
    ...fields,
    resourceDetails: resources.map((id) => ({ id, name: data.busy.resources[id] ?? null })),
    progress: {
      shootStatus: jobs.find((job) => job.type === 'shoot')?.status ?? null,
      editStatus: jobs.find((job) => job.type === 'edit')?.status ?? null,
      previewsUploaded,
      editing,
    },
    payments: bookingPayments(booking),
  };
}

// Keep the editor's candidate out of publicBooking, which also serves customers.
const adminBooking = (booking) => {
  const handoff = booking.jobs.find((job) => job.type === 'edit')?.editing?.handoff;
  return { ...publicBooking(booking), ...(handoff ? { editingHandoff: handoff } : {}) };
};
const detail = (booking, status = 200) => ({ status, body: { booking: adminBooking(booking) } });

function create({ body, user }) {
  const { conversationId, assignments } = body;
  const fields = Object.create(null);
  if (!validId(conversationId)) fields.conversationId = 'Mã hội thoại không hợp lệ.';
  if (!isObject(assignments)) fields.assignments = 'Chọn người cho từng việc cần thực hiện.';
  else {
    for (const key of Object.keys(assignments))
      if (!Object.hasOwn(duties, key)) fields['assignments.' + key] = UNKNOWN_FIELD;
    for (const [type, label] of Object.entries(duties)) {
      if (
        (type !== 'makeup' || Object.hasOwn(assignments, type)) &&
        (typeof assignments[type] !== 'string' || !assignments[type].trim())
      )
        fields['assignments.' + type] = `Chọn người ${label}.`;
    }
  }
  if (Object.keys(fields).length) return validationFailed(fields);
  const thread = data.conversations.find((c) => c.conversationId === conversationId);
  if (!thread) return missing('hội thoại này');
  const offer = currentProposal(thread);
  if (offer?.status === 'accepted' && typeof offer.makeupRequired !== 'boolean')
    return apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
  const needsMakeup = offer?.makeupRequired !== false;
  if (needsMakeup && !Object.hasOwn(assignments, 'makeup'))
    fields['assignments.makeup'] = 'Chọn người trang điểm.';
  if (!needsMakeup && Object.hasOwn(assignments, 'makeup'))
    fields['assignments.makeup'] = 'Booking này không có trang điểm.';
  if (Object.keys(fields).length) return validationFailed(fields);
  const requiredDuties = needsMakeup ? Object.keys(duties) : ['shoot', 'edit'];
  for (const type of requiredDuties) {
    const id = assignments[type];
    if (!data.users.users.some((u) => u.id === id)) return missing('tài khoản nhân viên này');
    const staff = data.studio.staff.find((s) => s.userId === id);
    if (
      !staff?.jobs.includes(type) ||
      (offer?.status === 'accepted' &&
        type !== 'edit' &&
        !offer.items.some((item) => item.resources.includes(staff.resource)))
    ) {
      fields['assignments.' + type] = 'Chọn đúng nhân viên cho việc và lịch đã thỏa thuận.';
    }
  }
  if (Object.keys(fields).length) return validationFailed(fields);
  if (thread.bookingCode) return invalidStatus('Hội thoại này đã có booking.');
  if (thread.status !== 'Đã chốt lịch' || offer?.status !== 'accepted') {
    return apiError(409, 'NOT_AGREED', 'Khách chưa đồng ý giờ đề xuất.');
  }
  if (!Number.isSafeInteger(offer.editedPhotos) || offer.editedPhotos <= 0)
    return apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
  const makeupError = makeupScheduleError(offer.items, offer.makeupRequired);
  if (makeupError) return validationFailed({ items: makeupError });
  const conflict = checkSchedule(offer.items);
  if (conflict) return conflict;
  const booking = bookingFromProposal(
    'GS-' + String(nextBookingNumber++).padStart(4, '0'),
    thread,
    assignments,
    user.id,
  );
  bookings.push(booking);
  thread.bookingCode = booking.code;
  return detail(booking, 201);
}

function schedule({ booking, body }) {
  const { items } = body;
  const fields = itemErrors(items, false);
  if (Object.keys(fields).length) return validationFailed(fields);
  if (items.length !== booking.items.length)
    return validationFailed({ items: 'Giữ nguyên số mốc lịch.' });
  for (const [n, item] of items.entries()) {
    const prev = booking.items[n];
    if (item.resources.some((r) => !Object.hasOwn(data.busy.resources, r)))
      return missing('người hoặc phòng này');
    if (
      item.resources.length !== prev.resources.length ||
      item.resources.some((r) => !prev.resources.includes(r))
    ) {
      fields[`items[${n}].resources`] = 'Giữ nguyên người và phòng đã chọn.';
    }
    if (
      Date.parse(item.end) - Date.parse(item.start) !==
      Date.parse(prev.end) - Date.parse(prev.start)
    )
      fields[`items[${n}].end`] = 'Giữ nguyên thời lượng.';
  }
  if (Object.keys(fields).length) return validationFailed(fields);
  const lock = paymentLock(booking, 'đổi giờ');
  if (lock) return lock;
  if (
    ![WAITING, BOOKED].includes(booking.status) ||
    booking.jobs.some((j) => j.type === 'shoot' && ['Đang làm', 'Hoàn thành'].includes(j.status))
  ) {
    return invalidStatus('Không thể đổi giờ ở trạng thái hiện tại của booking hoặc việc chụp.');
  }
  const clash = checkSchedule(items, booking.code);
  if (clash) return clash;
  const sameTimes = items.every(
    (item, n) => Date.parse(item.start) === Date.parse(booking.items[n].start),
  );
  if (sameTimes && booking.status === BOOKED) return detail(booking);
  booking.items = items.map((item, n) => ({ ...item, label: booking.items[n].label }));
  if (booking.status === BOOKED) {
    scheduleJobs(booking);
    removeUnsent(booking);
    addReminder(booking);
  } else if (paid(booking, 'deposit')) confirmBooking(booking);
  return detail(booking);
}

function cancel({ booking }) {
  const lock = paymentLock(booking, 'hủy booking');
  if (lock) return lock;
  if (![WAITING, BOOKED].includes(booking.status))
    return invalidStatus('Không thể hủy booking ở trạng thái này.');
  booking.status = CANCELLED;
  for (const job of booking.jobs) {
    job.readOnly = true;
    job.notice = 'Booking đã hủy';
  }
  removeUnsent(booking);
  return detail(booking);
}

function finalLink({ booking, body }) {
  const url = body.finalFileUrl;
  if (
    typeof url !== 'string' ||
    url.length > 2048 ||
    !/^https:\/\//i.test(url) ||
    !URL.canParse(url) ||
    !new URL(url).hostname
  ) {
    return validationFailed({ finalFileUrl: 'Nhập đường dẫn HTTPS hợp lệ.' });
  }
  const editJob = booking.jobs.find((j) => j.type === 'edit');
  if (
    booking.status !== BOOKED ||
    !paid(booking, 'deposit') ||
    !paid(booking, 'remaining') ||
    editJob?.status !== 'Hoàn thành'
  )
    return invalidStatus('Chỉ gắn link khi khách đã trả đủ và việc chỉnh ảnh đã hoàn thành.');
  editJob.readOnly = true;
  booking.finalFileUrl = url;
  return detail(booking);
}

export const bookingRoutes = [
  adminRoute('POST', 'bookings', ['conversationId', 'assignments'], create),
  adminRoute('GET', 'bookings', null, () => ({
    status: 200,
    body: {
      bookings: [...bookings].sort((a, b) => bookingNumber(b) - bookingNumber(a)).map(adminBooking),
    },
  })),
  adminRoute('GET', 'bookings/:code', null, ({ booking }) => detail(booking)),
  adminRoute('PATCH', 'bookings/:code/schedule', ['items'], schedule),
  adminRoute('POST', 'bookings/:code/cancel', null, cancel),
  adminRoute('PUT', 'bookings/:code/final-link', ['finalFileUrl'], finalLink),
];
