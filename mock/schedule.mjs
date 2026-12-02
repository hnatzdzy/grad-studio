import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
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

function apiError(status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return { status, body: { error } };
}

const UNKNOWN_FIELD = 'Trường này không được hỗ trợ.';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function validationFailed(fields) {
  return apiError(400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.', { fields });
}

const RESOURCE_FORM = /^(staff|room):[a-z0-9-]+$/;
const TIME_FORM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, '0');

function instantOf(text) {
  if (typeof text !== 'string' || !TIME_FORM.test(text)) return null;
  const ms = Date.parse(text);
  if (!Number.isFinite(ms)) return null;
  const normalized = text.length === 22 ? text.replace('+07:00', ':00+07:00') : text;
  return vnParts(ms).iso === normalized ? ms : null;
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

function findClashes(items, excludeCode) {
  const labels = data.busy?.resources || {};
  const blocks = [...data.busy.blocks];
  for (const booking of data.bookings.bookings) {
    if (booking.code === excludeCode || booking.status !== 'Đã đặt lịch') continue;
    for (const { resources, start, end } of booking.items) {
      for (const resource of resources) blocks.push({ resource, start, end });
    }
  }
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

// availability.md and PO decision 22: an interval must start at or after the opening time and
// end at or before the closing time of the day it starts, in Vietnam time, using the current
// setting (weekday Monday–Friday, weekend Saturday–Sunday). Past dates are not refused.
// Takes items like findClashes ({ start, end } in ms; other fields are ignored) and returns one
// entry per item outside the hours, in item order: { itemIndex, open, close, message }.
function outsideOpeningHours(items) {
  const outside = [];
  items.forEach(({ start, end }, itemIndex) => {
    const from = vnParts(start);
    const to = vnParts(end);
    const day = from.iso.slice(0, 10);
    const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
    const key = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][
      weekday
    ];
    const hours = data.settings.openingHours;
    const {
      open,
      close,
      closed = false,
    } = hours[key] ?? hours[weekday === 0 || weekday === 6 ? 'weekend' : 'weekday'];
    if (
      closed ||
      start < Date.parse(day + 'T' + open + ':00+07:00') ||
      end > Date.parse(day + 'T' + close + ':00+07:00')
    ) {
      outside.push({
        itemIndex,
        open,
        close,
        message: closed
          ? `Studio đóng cửa ngày ${from.date}. Vui lòng chọn ngày khác.`
          : `Lịch ${from.time}–${to.time} ngày ${from.date} nằm ngoài giờ mở cửa ${open}–${close}.`,
      });
    }
  });
  return outside;
}

export {
  data,
  apiError,
  isObject,
  validationFailed,
  UNKNOWN_FIELD,
  vnParts,
  instantOf,
  checkFields,
  findClashes,
  outsideOpeningHours,
  range,
};
