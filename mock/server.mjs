// GradStudio mock API for PA#3. Node built-in modules only (AGENTS.md §2).
// Every endpoint here is written in docs/api/ first; the examples there are the spec.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const MODES = ['normal', 'slow', 'error', 'empty'];
const DELAY_MS = { normal: 150, slow: 2000, error: 150, empty: 150 };
const MAX_BODY_BYTES = 1_000_000;
const defaultMode = MODES.includes(process.env.MOCK_MODE) ? process.env.MOCK_MODE : 'normal';

// mock/data/*.json, read once at start from the folder next to this file.
// The mock keeps every change in memory, so a restart starts over.
function loadData() {
  const dir = path.join(here, 'data');
  const data = {};
  if (!fs.existsSync(dir)) return data;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    data[path.basename(file, '.json')] = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  return data;
}

const data = loadData();

// --- Answers ---

function apiError(status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return { status, body: { error } };
}

const unauthenticated = () => apiError(401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập.');
const forbidden = () => apiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
const internal = () => apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
const notFound = () => apiError(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn này.');

// Mode `empty`: every list in an answer becomes [], also lists inside objects.
function emptyLists(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, emptyLists(item)]));
  }
  return value;
}

// --- Who is asking ---

// The mock's token is `token-<user id>`, so it still works after a restart.
function userFromRequest(req) {
  const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
  if (!match || !match[1].startsWith('token-')) return null;
  const id = match[1].slice('token-'.length);
  return (data.users?.users || []).find((user) => user.id === id) || null;
}

// --- Routes ---
// One entry per endpoint of docs/api/: method, path, the roles that may call it
// (`null` = anyone) and a handler that returns { status, body }.
const routes = [];

/// auth.md: sign in and the current user.
const ALL_ROLES = ['customer', 'staff', 'admin', 'superadmin'];
const EMAIL_FORM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNKNOWN_FIELD = 'Trường này không được hỗ trợ.';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const publicUser = ({ id, name, role }) => ({ id, name, role });

function validationFailed(fields) {
  return apiError(400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.', { fields });
}

// A field that is missing, empty or not a string counts as missing.
function loginFields(body) {
  const fields = {};
  const { email, password } = body;
  if (typeof email !== 'string' || email === '') fields.email = 'Nhập e-mail.';
  else if (email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL_FORM.test(email)) fields.email = 'E-mail không đúng định dạng.';
  if (typeof password !== 'string' || password === '') fields.password = 'Nhập mật khẩu.';
  else if (password.length > 100) fields.password = 'Mật khẩu tối đa 100 ký tự.';
  for (const key of Object.keys(body)) {
    if (key !== 'email' && key !== 'password') fields[key] = UNKNOWN_FIELD;
  }
  return fields;
}

routes.push({
  method: 'POST',
  path: '/api/auth/login',
  roles: null,
  handler({ body }) {
    if (!isObject(body)) {
      return validationFailed({ email: 'Nhập e-mail.', password: 'Nhập mật khẩu.' });
    }
    const fields = loginFields(body);
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const user = (data.users?.users || []).find(
      (u) => u.email === body.email.toLowerCase() && u.password === body.password,
    );
    // The same answer for a wrong password and for an e-mail that does not exist.
    if (!user) return apiError(401, 'UNAUTHENTICATED', 'Email hoặc mật khẩu không đúng.');
    return { status: 200, body: { token: `token-${user.id}`, user: publicUser(user) } };
  },
});

routes.push({
  method: 'GET',
  path: '/api/auth/me',
  roles: ALL_ROLES,
  handler: ({ user }) => ({ status: 200, body: { user: publicUser(user) } }),
});

// availability.md: the clash check. It only answers; it never books or holds a slot.
const RESOURCE_FORM = /^(staff|room):[a-z0-9-]+$/;
const TIME_FORM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, '0');

function instantOf(text) {
  if (typeof text !== 'string' || !TIME_FORM.test(text)) return null;
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : ms;
}

function vnParts(ms) {
  const d = new Date(ms + VN_OFFSET_MS);
  return {
    date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
    iso: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+07:00`,
  };
}

const range = (from, to) => `${vnParts(from).time}–${vnParts(to).time}`;
const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;

function itemFields(item, n, fields) {
  const it = isObject(item) ? item : {};
  for (const key of Object.keys(it)) {
    if (!['resources', 'start', 'end'].includes(key)) fields[`items[${n}].${key}`] = UNKNOWN_FIELD;
  }
  const { resources } = it;
  if (!Array.isArray(resources) || resources.length === 0) {
    fields[`items[${n}].resources`] = 'Chọn ít nhất một người hoặc phòng.';
  } else if (
    resources.length > 5 ||
    new Set(resources).size !== resources.length ||
    !resources.every((r) => typeof r === 'string' && RESOURCE_FORM.test(r))
  ) {
    fields[`items[${n}].resources`] = 'Danh sách người và phòng không hợp lệ.';
  }
  const start = instantOf(it.start);
  const end = instantOf(it.end);
  if (start === null) fields[`items[${n}].start`] = 'Giờ không đúng định dạng.';
  if (end === null) fields[`items[${n}].end`] = 'Giờ không đúng định dạng.';
  if (start !== null && end !== null && end <= start) {
    fields[`items[${n}].end`] = 'Giờ kết thúc phải sau giờ bắt đầu.';
  }
}

function checkFields(body) {
  const fields = {};
  for (const key of Object.keys(body)) {
    if (key !== 'items') fields[key] = UNKNOWN_FIELD;
  }
  const { items } = body;
  if (!Array.isArray(items) || items.length === 0) fields.items = 'Nhập ít nhất một khung giờ.';
  else if (items.length > 10) fields.items = 'Tối đa 10 khung giờ.';
  else items.forEach((item, n) => itemFields(item, n, fields));
  return fields;
}

function findClashes(items) {
  const labels = data.busy?.resources || {};
  const blocks = data.busy?.blocks || [];
  const clashes = [];
  items.forEach((item, i) => {
    for (const resource of item.resources) {
      const label = labels[resource];
      for (const block of blocks.filter((b) => b.resource === resource)) {
        const from = Date.parse(block.start);
        const to = Date.parse(block.end);
        if (!overlaps(item.start, item.end, from, to)) continue;
        clashes.push({
          itemIndex: i,
          resource,
          busyFrom: vnParts(from).iso,
          busyTo: vnParts(to).iso,
          otherItemIndex: null,
          message: `${label} bận ${range(from, to)} ngày ${vnParts(from).date}.`,
        });
      }
      // The same resource in an earlier item of this request: reported once, on the later item.
      for (let j = 0; j < i; j++) {
        const other = items[j];
        if (
          !other.resources.includes(resource) ||
          !overlaps(item.start, item.end, other.start, other.end)
        )
          continue;
        clashes.push({
          itemIndex: i,
          resource,
          busyFrom: vnParts(other.start).iso,
          busyTo: vnParts(other.end).iso,
          otherItemIndex: j,
          message: `${label} được xếp hai việc trùng nhau: ${range(other.start, other.end)} và ${range(item.start, item.end)} ngày ${vnParts(item.start).date}.`,
        });
      }
    }
  });
  return clashes;
}

function sameItems(wanted, items) {
  return (
    wanted.length === items.length &&
    wanted.every((w, n) => {
      const sorted = (list) => [...list].sort().join(',');
      return (
        sorted(w.resources) === sorted(items[n].resources) &&
        Date.parse(w.start) === items[n].start &&
        Date.parse(w.end) === items[n].end
      );
    })
  );
}

// A fixed alternative, only for a request that is exactly the one in the data file.
// Nothing clashes, or every clash is between two items of the request: no suggestion.
function suggestionFor(items, clashes) {
  if (clashes.every((c) => c.otherItemIndex !== null)) return null;
  const entry = (data.suggestions?.entries || []).find((e) => sameItems(e.forItems, items));
  return entry ? entry.suggestion : null;
}

routes.push({
  method: 'POST',
  path: '/api/availability/check',
  roles: ['admin'],
  handler({ body }) {
    const fields = checkFields(isObject(body) ? body : {});
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const items = body.items.map((item) => ({
      resources: item.resources,
      start: instantOf(item.start),
      end: instantOf(item.end),
    }));
    const known = data.busy?.resources || {};
    for (const item of items) {
      for (const resource of item.resources) {
        if (!(resource in known)) {
          return apiError(404, 'NOT_FOUND', 'Không tìm thấy người hoặc phòng này.', { resource });
        }
      }
    }
    const clashes = findClashes(items);
    return {
      status: 200,
      body: { available: clashes.length === 0, clashes, suggestion: suggestionFor(items, clashes) },
    };
  },
});

// admin.md: Admin accounts and the system settings. Superadmin only.
const adminAccount = ({ id, name, email, createdAt }) => ({
  id,
  name,
  email,
  role: 'admin',
  createdAt,
});

routes.push({
  method: 'GET',
  path: '/api/admin/accounts',
  roles: ['superadmin'],
  handler() {
    const accounts = (data.users?.users || [])
      .filter((u) => u.role === 'admin')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(adminAccount);
    return { status: 200, body: { accounts } };
  },
});

function accountFields(body) {
  const fields = {};
  const { name, email, password } = body;
  if (typeof name !== 'string' || name.trim() === '') fields.name = 'Nhập tên.';
  else if (name.length > 100) fields.name = 'Tên tối đa 100 ký tự.';
  if (typeof email !== 'string' || email === '') fields.email = 'Nhập e-mail.';
  else if (email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL_FORM.test(email)) fields.email = 'E-mail không đúng định dạng.';
  else if ((data.users?.users || []).some((u) => u.email === email.toLowerCase())) {
    fields.email = 'E-mail này đã được dùng.';
  }
  if (typeof password !== 'string' || password === '') fields.password = 'Nhập mật khẩu.';
  else if (password.length < 8 || password.length > 100) {
    fields.password = 'Mật khẩu phải từ 8 đến 100 ký tự.';
  }
  for (const key of Object.keys(body)) {
    if (!['name', 'email', 'password'].includes(key)) fields[key] = UNKNOWN_FIELD;
  }
  return fields;
}

let nextAdminNumber = 2;

routes.push({
  method: 'POST',
  path: '/api/admin/accounts',
  roles: ['superadmin'],
  handler({ body }) {
    const input = isObject(body) ? body : {};
    const fields = accountFields(input);
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const account = {
      id: `u-admin-${nextAdminNumber++}`,
      // Sign-in compares against the lower-cased e-mail, so it is stored that way.
      email: input.email.toLowerCase(),
      password: input.password,
      name: input.name.trim(),
      role: 'admin',
      createdAt: vnParts(Date.now()).iso,
    };
    data.users.users.push(account);
    return { status: 201, body: { account: adminAccount(account) } };
  },
});

const HOUR_FORM = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const DAY_PARTS = ['weekday', 'weekend'];

function settingsFields(body) {
  const fields = {};
  for (const key of Object.keys(body)) {
    if (key !== 'openingHours' && key !== 'reminderLeadHours') fields[key] = UNKNOWN_FIELD;
  }
  const hours = body.openingHours;
  if (!isObject(hours)) {
    fields.openingHours = 'Nhập giờ mở cửa.';
  } else {
    for (const key of Object.keys(hours)) {
      if (!DAY_PARTS.includes(key)) fields[`openingHours.${key}`] = UNKNOWN_FIELD;
    }
    for (const part of DAY_PARTS) {
      const day = isObject(hours[part]) ? hours[part] : {};
      const where = `openingHours.${part}`;
      for (const key of Object.keys(day)) {
        if (key !== 'open' && key !== 'close') fields[`${where}.${key}`] = UNKNOWN_FIELD;
      }
      const openOk = typeof day.open === 'string' && HOUR_FORM.test(day.open);
      const closeOk = typeof day.close === 'string' && HOUR_FORM.test(day.close);
      if (!openOk) fields[`${where}.open`] = 'Giờ không đúng định dạng.';
      if (!closeOk) fields[`${where}.close`] = 'Giờ không đúng định dạng.';
      // "HH:MM" strings of the same length compare in time order.
      else if (openOk && day.close <= day.open) {
        fields[`${where}.close`] = 'Giờ đóng cửa phải sau giờ mở cửa.';
      }
    }
  }
  const lead = body.reminderLeadHours;
  if (!Number.isInteger(lead) || lead < 1 || lead > 168) {
    fields.reminderLeadHours = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';
  }
  return fields;
}

routes.push({
  method: 'GET',
  path: '/api/admin/settings',
  roles: ['superadmin'],
  handler: () => ({ status: 200, body: { settings: data.settings } }),
});

routes.push({
  method: 'PUT',
  path: '/api/admin/settings',
  roles: ['superadmin'],
  handler({ body }) {
    const input = isObject(body) ? body : {};
    const fields = settingsFields(input);
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const { weekday, weekend } = input.openingHours;
    data.settings = {
      openingHours: {
        weekday: { open: weekday.open, close: weekday.close },
        weekend: { open: weekend.open, close: weekend.close },
      },
      reminderLeadHours: input.reminderLeadHours,
    };
    return { status: 200, body: { settings: data.settings } };
  },
});

// payments.md: deposit, remaining and the test gateway. Customer only.
// The mock has no booking endpoints yet, so `data/bookings.json` holds GS-1024 as the
// payment examples need it, and a successful deposit changes it in memory.
const BOOKING_CODE_FORM = /^GS-[0-9]{4,}$/;
const PAYMENT_TYPES = ['deposit', 'remaining'];
const WAITING_FOR_DEPOSIT = 'Chờ cọc 30%';
const BOOKED = 'Đã đặt lịch';

const payments = [];
const reminders = [];
let nextPaymentNumber = 1;
let nextReminderNumber = 1;

const findBooking = (code) => (data.bookings?.bookings || []).find((b) => b.code === code);
// R3: the deposit is 30% of the price, rounded to the nearest 1.000đ.
const depositOf = (price) => Math.round((price * 3) / 10000) * 1000;
const bookingBrief = ({ code, status }) => ({ code, status });
const nowIso = () => vnParts(Date.now()).iso;

function readyForRemaining(booking) {
  return (
    booking.status === BOOKED &&
    booking.depositPaid &&
    !booking.remainingPaid &&
    booking.shootDone &&
    booking.photosChosen
  );
}

// R4: the fresh re-check. The first person or room that is busy during any item of the
// booking, because of a block in busy.json or another booking that holds its slot.
function recheck(booking) {
  const blocks = [...(data.busy?.blocks || [])];
  for (const other of data.bookings?.bookings || []) {
    if (other.code === booking.code || other.status !== BOOKED) continue;
    for (const item of other.items) {
      for (const resource of item.resources) {
        blocks.push({ resource, start: item.start, end: item.end });
      }
    }
  }
  for (const item of booking.items) {
    for (const resource of item.resources) {
      const block = blocks.find(
        (b) =>
          b.resource === resource &&
          overlaps(
            Date.parse(item.start),
            Date.parse(item.end),
            Date.parse(b.start),
            Date.parse(b.end),
          ),
      );
      if (block) {
        return {
          resource,
          busyFrom: vnParts(Date.parse(block.start)).iso,
          busyTo: vnParts(Date.parse(block.end)).iso,
        };
      }
    }
  }
  return null;
}

// R4: the reminder goes out `reminderLeadHours` before the earliest milestone.
function addReminder(booking) {
  const first = [...booking.items].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
  const startsAt = Date.parse(first.start);
  const { date, time } = vnParts(startsAt);
  const lead = data.settings?.reminderLeadHours ?? 24;
  reminders.push({
    id: `rem-${nextReminderNumber++}`,
    customerId: booking.customerId,
    bookingCode: booking.code,
    milestone: `${first.label} ${time} ngày ${date}`,
    sendAt: vnParts(startsAt - lead * 3600000).iso,
    channels: ['email', 'account'],
    emailStatus: 'Chưa gửi',
  });
}

function paymentFields(body) {
  const fields = {};
  const { bookingCode, type } = body;
  if (typeof bookingCode !== 'string' || bookingCode === '') {
    fields.bookingCode = 'Chọn booking cần thanh toán.';
  } else if (!BOOKING_CODE_FORM.test(bookingCode)) {
    fields.bookingCode = 'Mã booking không đúng định dạng.';
  }
  if (!PAYMENT_TYPES.includes(type)) fields.type = 'Chọn loại thanh toán: cọc hoặc phần còn lại.';
  for (const key of Object.keys(body)) {
    if (key !== 'bookingCode' && key !== 'type') fields[key] = UNKNOWN_FIELD;
  }
  return fields;
}

routes.push({
  method: 'POST',
  path: '/api/payments',
  roles: ['customer'],
  handler({ user, body }) {
    const input = isObject(body) ? body : {};
    const fields = paymentFields(input);
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const booking = findBooking(input.bookingCode);
    if (!booking) return apiError(404, 'NOT_FOUND', 'Không tìm thấy booking này.');
    if (booking.customerId !== user.id) return forbidden();
    if (input.type === 'deposit' && booking.status !== WAITING_FOR_DEPOSIT) {
      return apiError(409, 'INVALID_STATUS', 'Booking này không còn ở trạng thái chờ cọc.');
    }
    if (input.type === 'remaining' && !readyForRemaining(booking)) {
      return apiError(409, 'INVALID_STATUS', 'Chưa thể thanh toán phần còn lại ở bước này.');
    }
    const deposit = depositOf(booking.price);
    const payment = {
      id: `pay-${nextPaymentNumber++}`,
      bookingCode: booking.code,
      type: input.type,
      amount: input.type === 'deposit' ? deposit : booking.price - deposit,
      status: 'Chờ thanh toán',
      createdAt: nowIso(),
      settledAt: null,
    };
    payments.push(payment);
    return { status: 201, body: { payment, redirectUrl: `/thanh-toan-thu/${payment.id}` } };
  },
});

// The payment of this id, if it belongs to the caller. `error` is the answer to send otherwise.
function ownPayment(user, id) {
  const payment = payments.find((p) => p.id === id);
  if (!payment)
    return { error: apiError(404, 'NOT_FOUND', 'Không tìm thấy khoản thanh toán này.') };
  const booking = findBooking(payment.bookingCode);
  if (booking.customerId !== user.id) return { error: forbidden() };
  return { payment, booking };
}

routes.push({
  method: 'GET',
  path: '/api/payments/:id',
  roles: ['customer'],
  handler({ user, params }) {
    const { error, payment, booking } = ownPayment(user, params.id);
    if (error) return error;
    return { status: 200, body: { payment, booking: bookingBrief(booking) } };
  },
});

routes.push({
  method: 'POST',
  path: '/api/payments/:id/result',
  roles: ['customer'],
  handler({ user, params, body }) {
    const input = isObject(body) ? body : {};
    const fields = {};
    if (input.outcome !== 'success' && input.outcome !== 'failure') {
      fields.outcome = 'Chọn kết quả thanh toán: thành công hoặc thất bại.';
    }
    for (const key of Object.keys(input)) {
      if (key !== 'outcome') fields[key] = UNKNOWN_FIELD;
    }
    if (Object.keys(fields).length > 0) return validationFailed(fields);

    const { error, payment, booking } = ownPayment(user, params.id);
    if (error) return error;
    const stillNeeded =
      payment.type === 'deposit'
        ? booking.status === WAITING_FOR_DEPOSIT
        : booking.status === BOOKED && !booking.remainingPaid;
    if (payment.status !== 'Chờ thanh toán' || !stillNeeded) {
      return apiError(409, 'INVALID_STATUS', 'Khoản thanh toán này đã được xử lý.');
    }

    payment.settledAt = nowIso();
    if (input.outcome === 'failure') {
      payment.status = 'Thất bại';
      return apiError(
        402,
        'PAYMENT_FAILED',
        'Thanh toán không thành công. Booking vẫn ở trạng thái chờ cọc, bạn có thể thử lại.',
        { paymentId: payment.id, paymentStatus: payment.status, bookingStatus: booking.status },
      );
    }

    payment.status = 'Đã thanh toán';
    if (payment.type === 'remaining') {
      booking.remainingPaid = true;
      return { status: 200, body: { payment, booking: bookingBrief(booking) } };
    }
    const busy = recheck(booking);
    if (busy) {
      // The money was taken but the slot is gone: the booking stays as it was, nothing is refunded.
      return apiError(
        409,
        'SLOT_CLASH',
        'Đã nhận tiền cọc nhưng lịch này vừa có người khác đặt, booking chưa được giữ chỗ. Studio sẽ liên hệ với bạn.',
        {
          paymentId: payment.id,
          paymentStatus: payment.status,
          bookingStatus: booking.status,
          ...busy,
        },
      );
    }
    booking.status = BOOKED;
    booking.depositPaid = true;
    addReminder(booking);
    return { status: 200, body: { payment, booking: bookingBrief(booking) } };
  },
});

// reminders.md: the customer's own reminders, earliest `sendAt` first. They are made by a
// successful deposit (see payments above); the mock never sends an e-mail.
routes.push({
  method: 'GET',
  path: '/api/reminders',
  roles: ['customer'],
  handler({ user }) {
    const own = reminders
      .filter((r) => r.customerId === user.id)
      .sort((a, b) => a.sendAt.localeCompare(b.sendAt))
      .map(({ customerId: _owner, ...reminder }) => reminder);
    return { status: 200, body: { reminders: own } };
  },
});

// --- Server ---

function modeOf(url) {
  const asked = url.searchParams.get('mode');
  return MODES.includes(asked) ? asked : defaultMode;
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    req.on('end', () =>
      resolve({ text: Buffer.concat(chunks).toString('utf8'), tooLarge: size > MAX_BODY_BYTES }),
    );
    req.on('error', () => resolve({ text: '', tooLarge: false }));
  });
}

// A route path may have `:name` segments, for example /api/payments/:id/result.
function matchRoute(method, pathname) {
  const parts = pathname.split('/');
  for (const route of routes) {
    if (route.method !== method) continue;
    const pattern = route.path.split('/');
    if (pattern.length !== parts.length) continue;
    const params = {};
    const matches = pattern.every((segment, n) => {
      if (!segment.startsWith(':')) return segment === parts[n];
      if (parts[n] === '') return false;
      params[segment.slice(1)] = parts[n];
      return true;
    });
    if (matches) return { route, params };
  }
  return null;
}

function respond(req, url, mode, raw) {
  const isSignIn = req.method === 'POST' && url.pathname === '/api/auth/login';
  if (mode === 'error' && !isSignIn) return internal();

  const found = matchRoute(req.method, url.pathname);
  if (!found) return notFound();
  const { route, params } = found;

  let user = null;
  if (route.roles) {
    user = userFromRequest(req);
    if (!user) return unauthenticated();
    if (!route.roles.includes(user.role)) return forbidden();
  }

  let body;
  if (raw.tooLarge) {
    return apiError(400, 'VALIDATION_FAILED', 'Nội dung gửi lên quá lớn.');
  }
  if (raw.text.trim() !== '') {
    try {
      body = JSON.parse(raw.text);
    } catch {
      return apiError(400, 'VALIDATION_FAILED', 'Nội dung gửi lên không phải JSON hợp lệ.');
    }
  }

  let result;
  try {
    result = route.handler({ user, body, params, url });
  } catch {
    return internal();
  }
  if (mode === 'empty' && result.status < 400) return { ...result, body: emptyLists(result.body) };
  return result;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const mode = modeOf(url);
  const raw = await readBody(req);
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS[mode]));
  const { status, body } = respond(req, url, mode, raw);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
  console.info(`${req.method} ${url.pathname} ${status}`);
});

server.listen(PORT, () => {
  console.info(`GradStudio mock on http://localhost:${PORT} (mode ${defaultMode})`);
});
