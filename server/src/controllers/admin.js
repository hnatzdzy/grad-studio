import { adminNotifications, readNotification } from '../services/admin-notifications.js';
import * as service from '../services/admin.js';
import { validationFailed } from '../errors.js';

const unknown = 'Trường này không được hỗ trợ.';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const clock = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const ctx = (req) => ({ db: req.app.locals.db, user: req.user, now: req.app.locals.now });
const reject = (fields) => {
  if (Object.keys(fields).length) throw validationFailed(fields);
};
function body(req, allowed) {
  if (req.is('json') === false)
    throw validationFailed({}, 'Nội dung gửi lên không phải JSON hợp lệ.');
  if (!object(req.body)) throw validationFailed({});
  const fields = Object.create(null);
  for (const key of Object.keys(req.body)) if (!allowed.includes(key)) fields[key] = unknown;
  return { value: req.body, fields };
}
export function validateRead(req, _res, next) {
  if (req.body !== undefined)
    throw validationFailed({ body: 'Không gửi nội dung cho thao tác này.' });
  next();
}
export function validateQuery(req, _res, next) {
  const fields = Object.create(null);
  for (const [key, value] of Object.entries(req.query))
    if (key !== 'mode' || typeof value !== 'string') fields[key] = unknown;
  reject(fields);
  next();
}
export async function accounts(req, res) {
  res.json({ accounts: await service.accounts(ctx(req)) });
}
export async function settings(req, res) {
  res.json({ settings: await service.settings(ctx(req)) });
}
export async function createAccount(req, res) {
  const { value, fields } = body(req, ['name', 'email', 'password']);
  if (typeof value.name !== 'string' || !value.name.trim()) fields.name = 'Nhập tên.';
  else if (value.name.length > 100) fields.name = 'Tên tối đa 100 ký tự.';
  if (typeof value.email !== 'string' || !value.email) fields.email = 'Nhập e-mail.';
  else if (value.email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email))
    fields.email = 'E-mail không đúng định dạng.';
  if (typeof value.password !== 'string' || !value.password) fields.password = 'Nhập mật khẩu.';
  else if (value.password.length < 8 || value.password.length > 100)
    fields.password = 'Mật khẩu phải từ 8 đến 100 ký tự.';
  reject(fields);
  res.status(201).json({ account: await service.createAccount(ctx(req), value) });
}
export async function changeStatus(req, res) {
  const { value, fields } = body(req, ['ids', 'status']);
  if (
    !Array.isArray(value.ids) ||
    value.ids.length < 1 ||
    value.ids.length > 100 ||
    value.ids.some((id) => typeof id !== 'string' || !/^u-[a-z0-9-]+$/.test(id)) ||
    new Set(value.ids).size !== value.ids.length
  )
    fields.ids = 'Chọn từ 1 đến 100 tài khoản Admin hợp lệ, không trùng nhau.';
  if (!['active', 'locked'].includes(value.status))
    fields.status = 'Chọn trạng thái active hoặc locked.';
  reject(fields);
  res.json({ accounts: await service.changeStatus(ctx(req), value) });
}
export async function saveSettings(req, res) {
  const { value, fields } = body(req, ['openingHours', 'reminderLeadHours', 'reminderSendWindow']);
  const hours = value.openingHours;
  if (!object(hours)) fields.openingHours = 'Nhập giờ mở cửa.';
  else {
    const weekly = Object.keys(hours).some((key) => days.includes(key));
    const parts = weekly ? days : ['weekday', 'weekend'];
    for (const key of Object.keys(hours))
      if (!parts.includes(key)) fields['openingHours.' + key] = unknown;
    for (const part of parts) {
      const day = object(hours[part]) ? hours[part] : {};
      const path = 'openingHours.' + part;
      for (const key of Object.keys(day))
        if (!['open', 'close', ...(weekly ? ['closed'] : [])].includes(key))
          fields[path + '.' + key] = unknown;
      if (weekly && typeof day.closed !== 'boolean')
        fields[path + '.closed'] = 'Chọn trạng thái mở cửa hợp lệ.';
      const open = typeof day.open === 'string' && clock.test(day.open);
      const close = typeof day.close === 'string' && clock.test(day.close);
      if (!open) fields[path + '.open'] = 'Giờ không đúng định dạng.';
      if (!close) fields[path + '.close'] = 'Giờ không đúng định dạng.';
      else if (open && day.close <= day.open)
        fields[path + '.close'] = 'Giờ đóng cửa phải sau giờ mở cửa.';
    }
  }
  if (
    !Number.isInteger(value.reminderLeadHours) ||
    value.reminderLeadHours < 1 ||
    value.reminderLeadHours > 168
  )
    fields.reminderLeadHours = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';
  if (Object.hasOwn(value, 'reminderSendWindow')) {
    const window = value.reminderSendWindow;
    if (!object(window)) fields.reminderSendWindow = 'Nhập khung giờ gửi nhắc.';
    else {
      for (const key of Object.keys(window))
        if (!['start', 'end'].includes(key)) fields['reminderSendWindow.' + key] = unknown;
      const start = typeof window.start === 'string' && clock.test(window.start);
      const end = typeof window.end === 'string' && clock.test(window.end);
      if (!start) fields['reminderSendWindow.start'] = 'Giờ không đúng định dạng.';
      if (!end) fields['reminderSendWindow.end'] = 'Giờ không đúng định dạng.';
      else if (start && window.end <= window.start)
        fields['reminderSendWindow.end'] = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }
  }
  reject(fields);
  res.json({ settings: await service.saveSettings(ctx(req), value) });
}

export async function notifications(req, res) {
  res.json({
    notifications: await adminNotifications(req.app.locals.db, req.user.id, req.app.locals.now()),
  });
}
export async function markNotificationRead(req, res) {
  res.json(
    await readNotification(req.app.locals.db, req.user.id, req.params.id, req.app.locals.now()),
  );
}
