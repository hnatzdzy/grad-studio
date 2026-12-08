// GradStudio mock API for PA#3. Node built-in modules only (AGENTS.md §2).
// Every endpoint here is written in docs/api/ first; the examples there are the spec.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import {
  apiError,
  data,
  isObject,
  validationFailed,
  UNKNOWN_FIELD,
  checkFields,
  instantOf,
  vnParts,
  findClashes,
  outsideOpeningHours,
} from './schedule.mjs';
import { conversationRoutes } from './conversations-admin.mjs';
import { customerConversationRoutes } from './conversations-customer.mjs';
import { catalogueRoutes, cataloguePhoto } from './catalogue.mjs';
import {
  bookingRoutes,
  confirmBooking,
  payments,
  reminders,
  depositOf,
  paid,
  bookingPayments,
} from './bookings-admin.mjs';
import { readyForRemaining } from './payment-rules.mjs';
import { staffRoutes } from './staff-jobs.mjs';
import { galleryRoutes } from './gallery.mjs';
import { notificationRoutes } from './notifications-admin.mjs';
import { customerBookingRoutes } from './bookings-customer.mjs';
import { MAX_PHOTO_BYTES } from './previews.mjs';

const PORT = process.env.PORT === '0' ? 0 : Number(process.env.PORT) || 3001;
const MODES = ['normal', 'slow', 'error', 'empty'];
const DELAY_MS = { normal: 150, slow: 2000, error: 150, empty: 150 };
const MAX_BODY_BYTES = 1_000_000;
// The preview upload (staff-jobs.md) takes one file of up to 2 MiB in multipart/form-data: its
// limit is the file plus room for the part headers and boundaries. A larger body is still read
// to the end but not kept, and answers 413 after the job, owner and booking checks.
const MAX_UPLOAD_BYTES = MAX_PHOTO_BYTES + 1024 * 1024;
const defaultMode = MODES.includes(process.env.MOCK_MODE) ? process.env.MOCK_MODE : 'normal';

// --- Answers ---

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
  return (
    (data.users?.users || []).find((user) => user.id === id && user.status !== 'locked') || null
  );
}

// --- Routes ---
// One entry per endpoint of docs/api/: method, path, the roles that may call it
// (`null` = anyone) and a handler that returns { status, body }.
const routes = [
  ...bookingRoutes,
  ...conversationRoutes,
  ...customerConversationRoutes,
  ...catalogueRoutes,
  ...staffRoutes,
  ...galleryRoutes,
  ...notificationRoutes,
  ...customerBookingRoutes,
];

/// auth.md: sign in and the current user.
const ALL_ROLES = ['customer', 'staff', 'admin', 'superadmin'];
const EMAIL_FORM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = ({ id, name, role }) => ({ id, name, role });

// Registration shares the same user store, login and token lookup as seeded accounts.
function registrationFields(input) {
  const fields = Object.create(null);
  const text = (key) => (typeof input[key] === 'string' ? input[key].trim() : '');
  const name = text('name');
  const email = text('email');
  const phone = text('phone');
  const password = input.password;
  if (!name) fields.name = 'Nhập họ và tên.';
  else if (name.length > 100) fields.name = 'Họ và tên tối đa 100 ký tự.';
  if (!email) fields.email = 'Nhập e-mail.';
  else if (email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL_FORM.test(email)) fields.email = 'E-mail không đúng định dạng.';
  else if (data.users.users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
    fields.email = 'E-mail này đã được dùng.';
  }
  if (!phone) fields.phone = 'Nhập số điện thoại.';
  else if (!/^0[0-9]{9}$/.test(phone)) {
    fields.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
  }
  if (typeof password !== 'string' || !password) fields.password = 'Nhập mật khẩu.';
  else if (password.length < 8 || password.length > 100) {
    fields.password = 'Mật khẩu phải từ 8 đến 100 ký tự.';
  } else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    fields.password = 'Mật khẩu cần có cả chữ và số.';
  }
  for (const key of Object.keys(input)) {
    if (!['name', 'email', 'phone', 'password'].includes(key)) fields[key] = UNKNOWN_FIELD;
  }
  return fields;
}

routes.push({
  method: 'POST',
  path: '/api/auth/register',
  roles: null,
  handler({ body }) {
    const input = isObject(body) ? body : {};
    const fields = registrationFields(input);
    if (Object.keys(fields).length) return validationFailed(fields);
    const account = {
      id: `u-customer-${randomUUID()}`,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      password: input.password,
      role: 'customer',
      createdAt: vnParts(Date.now()).iso,
    };
    data.users.users.push(account);
    return { status: 201, body: { user: publicUser(account) } };
  },
});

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
    if (!user || user.status === 'locked')
      return apiError(401, 'UNAUTHENTICATED', 'Email hoặc mật khẩu không đúng.');
    if (user.role === 'admin') user.lastLoginAt = vnParts(Date.now()).iso;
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
  if (!entry) return null;
  const suggested = entry.suggestion.items.map(({ resources, start, end }) => ({
    resources,
    start: instantOf(start),
    end: instantOf(end),
  }));
  return findClashes(suggested).length || outsideOpeningHours(suggested).length
    ? null
    : entry.suggestion;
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
    const outsideHours = outsideOpeningHours(items);
    return {
      status: 200,
      body: {
        available: clashes.length === 0 && outsideHours.length === 0,
        clashes,
        outsideHours,
        suggestion: outsideHours.length ? null : suggestionFor(items, clashes),
      },
    };
  },
});

// The people and rooms the Admin can schedule, named as in clash messages (data.busy.resources).
routes.push({
  method: 'GET',
  path: '/api/availability/resources',
  roles: ['admin'],
  handler({ url }) {
    const fields = {};
    for (const key of url.searchParams.keys()) if (key !== 'mode') fields[key] = UNKNOWN_FIELD;
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const names = data.busy?.resources || {};
    const staff = (data.studio?.staff || []).map(({ resource, userId, jobs }) => ({
      resource,
      name: names[resource],
      userId,
      jobs,
    }));
    const rooms = Object.keys(names)
      .filter((resource) => resource.startsWith('room:'))
      .map((resource) => ({ resource, name: names[resource] }));
    return { status: 200, body: { staff, rooms } };
  },
});

// admin.md: Admin accounts and the system settings. Superadmin only.
const adminAccount = ({
  id,
  name,
  email,
  createdAt,
  status = 'active',
  jobTitle = 'Quản lý studio',
  lastLoginAt = null,
}) => ({
  id,
  name,
  email,
  role: 'admin',
  createdAt,
  status,
  jobTitle,
  lastLoginAt,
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
routes.push({
  method: 'PATCH',
  path: '/api/admin/accounts/status',
  roles: ['superadmin'],
  handler({ body }) {
    const input = isObject(body) ? body : {};
    const fields = Object.create(null);
    for (const key of Object.keys(input))
      if (!['ids', 'status'].includes(key)) fields[key] = UNKNOWN_FIELD;
    if (
      !Array.isArray(input.ids) ||
      !input.ids.length ||
      input.ids.length > 100 ||
      input.ids.some((id) => typeof id !== 'string' || !/^u-[a-z0-9-]+$/.test(id)) ||
      new Set(input.ids).size !== input.ids.length
    )
      fields.ids = 'Chọn từ 1 đến 100 tài khoản Admin hợp lệ, không trùng nhau.';
    if (!['active', 'locked'].includes(input.status))
      fields.status = 'Chọn trạng thái active hoặc locked.';
    if (Object.keys(fields).length) return validationFailed(fields);
    const targets = input.ids.map((id) =>
      data.users.users.find((user) => user.id === id && user.role === 'admin'),
    );
    if (targets.some((user) => !user))
      return apiError(404, 'NOT_FOUND', 'Không tìm thấy đầy đủ tài khoản Admin đã chọn.');
    for (const user of targets) user.status = input.status;
    return { status: 200, body: { accounts: targets.map(adminAccount) } };
  },
});
const DAY_PARTS = ['weekday', 'weekend'];
const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function settingsFields(body) {
  const fields = {};
  for (const key of Object.keys(body)) {
    if (!['openingHours', 'reminderLeadHours', 'reminderSendWindow'].includes(key))
      fields[key] = UNKNOWN_FIELD;
  }
  const hours = body.openingHours;
  if (!isObject(hours)) {
    fields.openingHours = 'Nhập giờ mở cửa.';
  } else {
    const weekly = Object.keys(hours).some((key) => WEEK_DAYS.includes(key));
    const parts = weekly ? WEEK_DAYS : DAY_PARTS;
    for (const key of Object.keys(hours)) {
      if (!parts.includes(key)) fields[`openingHours.${key}`] = UNKNOWN_FIELD;
    }
    for (const part of parts) {
      const day = isObject(hours[part]) ? hours[part] : {};
      const where = `openingHours.${part}`;
      for (const key of Object.keys(day)) {
        if (!['open', 'close', ...(weekly ? ['closed'] : [])].includes(key))
          fields[`${where}.${key}`] = UNKNOWN_FIELD;
      }
      if (weekly && typeof day.closed !== 'boolean')
        fields[`${where}.closed`] = 'Chọn trạng thái mở cửa hợp lệ.';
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
  if (Object.hasOwn(body, 'reminderSendWindow')) {
    const window = body.reminderSendWindow;
    if (!isObject(window)) fields.reminderSendWindow = 'Nhập khung giờ gửi nhắc.';
    else {
      for (const key of Object.keys(window)) {
        if (!['start', 'end'].includes(key)) fields[`reminderSendWindow.${key}`] = UNKNOWN_FIELD;
      }
      const startOk = typeof window.start === 'string' && HOUR_FORM.test(window.start);
      const endOk = typeof window.end === 'string' && HOUR_FORM.test(window.end);
      if (!startOk) fields['reminderSendWindow.start'] = 'Giờ không đúng định dạng.';
      if (!endOk) fields['reminderSendWindow.end'] = 'Giờ không đúng định dạng.';
      else if (startOk && window.end <= window.start)
        fields['reminderSendWindow.end'] = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }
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
    data.settings = {
      openingHours: structuredClone(input.openingHours),
      reminderLeadHours: input.reminderLeadHours,
      ...((input.reminderSendWindow ?? data.settings.reminderSendWindow)
        ? {
            reminderSendWindow: structuredClone(
              input.reminderSendWindow ?? data.settings.reminderSendWindow,
            ),
          }
        : {}),
    };
    return { status: 200, body: { settings: data.settings } };
  },
});

// payments.md: deposit, remaining and the test gateway. Customer only.
const BOOKING_CODE_FORM = /^GS-[0-9]{4,}$/;
const PAYMENT_TYPES = ['deposit', 'remaining'];
const WAITING_FOR_DEPOSIT = 'Chờ cọc 30%';
const BOOKED = 'Đã đặt lịch';
const CANCELLED = 'Đã hủy';
// PO decision 20: a payment can settle for 15 minutes. bookings-admin.mjs reads `expiresAt`
// for the Admin's lock and turns a payment that ran out of time into `Thất bại`.
const PAYMENT_MINUTES = 15;

let nextPaymentNumber = 1;

const findBooking = (code) => (data.bookings?.bookings || []).find((b) => b.code === code);
const bookingBrief = ({ code, status }) => ({ code, status });
const nowIso = () => vnParts(Date.now()).iso;

function recheck(booking) {
  const items = booking.items.map(({ resources, start, end }) => ({
    resources,
    start: instantOf(start),
    end: instantOf(end),
  }));
  const [clash] = findClashes(items, booking.code);
  if (!clash) return null;
  const { resource, busyFrom, busyTo } = clash;
  return { resource, busyFrom, busyTo };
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
    if (input.type === 'deposit' && paid(booking, 'deposit')) {
      return apiError(409, 'INVALID_STATUS', 'Booking đã nhận tiền cọc. Không cần thanh toán lại.');
    }
    if (input.type === 'remaining' && !readyForRemaining(booking)) {
      return apiError(409, 'INVALID_STATUS', 'Chưa thể thanh toán phần còn lại ở bước này.');
    }
    const deposit = depositOf(booking.price);
    const now = Date.now();
    while (payments.some((p) => p.id === `pay-${nextPaymentNumber}`)) nextPaymentNumber++;
    const payment = {
      id: `pay-${nextPaymentNumber++}`,
      bookingCode: booking.code,
      type: input.type,
      amount: input.type === 'deposit' ? deposit : booking.price - deposit,
      status: 'Chờ thanh toán',
      createdAt: vnParts(now).iso,
      expiresAt: vnParts(now + PAYMENT_MINUTES * 60000).iso,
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
  bookingPayments(booking);
  return { payment, booking };
}

routes.push({
  method: 'GET',
  path: '/api/payments/providers',
  roles: ['customer'],
  handler({ url, body }) {
    const fields = Object.fromEntries(
      [...url.searchParams.keys()]
        .filter((key) => key !== 'mode')
        .map((key) => [key, UNKNOWN_FIELD]),
    );
    if (body !== undefined) fields.body = 'Không gửi nội dung cho thao tác này.';
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    return { status: 200, body: { providers: [{ id: 'mock', available: true }] } };
  },
});

routes.push({
  method: 'GET',
  path: '/api/payments/:id',
  roles: ['customer'],
  handler({ user, params }) {
    const { error, payment, booking } = ownPayment(user, params.id);
    if (error) return error;
    return {
      status: 200,
      body: {
        payment,
        booking: bookingBrief(booking),
        provider: 'mock',
        redirectUrl: payment.status === 'Chờ thanh toán' ? `/thanh-toan-thu/${payment.id}` : null,
      },
    };
  },
});

// The mock has no merchant signing secret. It refuses forged VNPay confirmations;
// its historical outcome route below remains the PA#3-only simulation.
routes.push({
  method: 'POST',
  path: '/api/payments/vnpay/confirm',
  roles: ['customer'],
  handler({ body }) {
    const fields = { parameters: 'Không xác minh được kết quả thanh toán.' };
    for (const key of Object.keys(isObject(body) ? body : {})) {
      if (key !== 'parameters') fields[key] = UNKNOWN_FIELD;
    }
    return validationFailed(fields);
  },
});

routes.push({
  method: 'POST',
  path: '/api/payments/zalopay/confirm',
  roles: ['customer'],
  handler({ body }) {
    const fields = { reference: 'Mã giao dịch ZaloPay không hợp lệ.' };
    for (const key of Object.keys(isObject(body) ? body : {})) {
      if (key !== 'reference') fields[key] = UNKNOWN_FIELD;
    }
    return validationFailed(fields);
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
    // ownPayment has already turned a payment that ran out of time into `Thất bại` at `expiresAt`.
    if (
      payment.status === 'Thất bại' &&
      payment.expiresAt &&
      payment.settledAt === payment.expiresAt
    ) {
      return apiError(
        409,
        'INVALID_STATUS',
        'Khoản thanh toán này đã hết hạn. Vui lòng tạo khoản thanh toán mới.',
      );
    }
    // The booking was cancelled while the money was on its way: record it, keep `Đã hủy`.
    // Not when this part was already paid by another payment: that one falls through to 409 below.
    if (
      booking.status === CANCELLED &&
      payment.status === 'Chờ thanh toán' &&
      input.outcome === 'success' &&
      !paid(booking, payment.type)
    ) {
      payment.status = 'Đã thanh toán';
      payment.settledAt = nowIso();
      return apiError(
        409,
        'INVALID_STATUS',
        'Booking đã bị hủy. Khoản tiền đã được ghi nhận, studio sẽ liên hệ để hoàn tiền.',
        { paymentId: payment.id, paymentStatus: payment.status, bookingStatus: booking.status },
      );
    }
    const stillNeeded =
      payment.type === 'deposit'
        ? booking.status === WAITING_FOR_DEPOSIT && !paid(booking, 'deposit')
        : booking.status === BOOKED && !paid(booking, 'remaining');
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
    confirmBooking(booking);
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

// The body as bytes, kept up to `limit`. JSON routes decode it as UTF-8 in respond(); the
// upload route gets the bytes as they came, so a file is never turned into text.
function readBody(req, limit) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
    });
    req.on('end', () => resolve({ bytes: Buffer.concat(chunks), tooLarge: size > limit }));
    req.on('error', () => resolve({ bytes: Buffer.alloc(0), tooLarge: false }));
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

function respond(req, url, mode, raw, found) {
  const isSignIn = req.method === 'POST' && url.pathname === '/api/auth/login';
  if (mode === 'error' && !isSignIn) return internal();

  if (!found) return notFound();
  const { route, params } = found;

  let user = null;
  if (route.roles) {
    user = userFromRequest(req);
    if (!user) return unauthenticated();
    if (!route.roles.includes(user.role)) return forbidden();
  }

  // A multipart route reads its own body, after the checks its contract puts first.
  if (route.upload) {
    const upload = { ...raw, contentType: req.headers['content-type'] };
    try {
      return route.handler({ user, params, url, upload });
    } catch {
      return internal();
    }
  }

  let body;
  if (raw.tooLarge) {
    return apiError(400, 'VALIDATION_FAILED', 'Nội dung gửi lên quá lớn.');
  }
  const text = raw.bytes.toString('utf8');
  if (raw.bytes.length > 0) {
    try {
      body = JSON.parse(text);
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
  // A binary answer (preview bytes) is never changed by `empty`.
  if (mode === 'empty' && result.status < 400 && !result.binary) {
    return { ...result, body: emptyLists(result.body) };
  }
  return result;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  // Catalogue photos are static files, not API answers: no mode, no delay.
  const photo = cataloguePhoto(req.method, url.pathname);
  if (photo) {
    res.writeHead(photo.status, photo.headers);
    res.end(photo.body ?? undefined);
    console.info(`${req.method} ${url.pathname} ${photo.status}`);
    return;
  }
  const mode = modeOf(url);
  const found = matchRoute(req.method, url.pathname);
  const raw = await readBody(req, found?.route.upload ? MAX_UPLOAD_BYTES : MAX_BODY_BYTES);
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS[mode]));
  const { status, body, binary, headers } = respond(req, url, mode, raw, found);
  if (binary) {
    res.writeHead(status, headers);
    res.end(body);
  } else {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  }
  console.info(`${req.method} ${url.pathname} ${status}`);
});

server.listen(PORT, () => {
  console.info(
    `GradStudio mock on http://localhost:${server.address().port} (mode ${defaultMode})`,
  );
});
