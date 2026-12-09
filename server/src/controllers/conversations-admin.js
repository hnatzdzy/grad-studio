import { validationFailed } from '../errors.js';
import { vnParts } from '../time.js';
import * as service from '../services/conversations-admin.js';

const unsupported = 'Trường này không được hỗ trợ.';
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
function instant(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/.test(value))
    return null;
  const d = new Date(value);
  const canonical = value.length === 22 ? value.slice(0, 16) + ':00+07:00' : value;
  return !Number.isNaN(d.getTime()) && vnParts(d).iso === canonical ? d : null;
}
export function validate(req, _res, next) {
  const fields = Object.create(null);
  for (const key of Object.keys(req.query)) if (key !== 'mode') fields[key] = unsupported;
  const id = req.params.conversationId;
  if (id !== undefined && (!id.trim() || id.length > 100))
    fields.conversationId = 'Mã hội thoại không hợp lệ.';
  if (req.method === 'GET') {
    if (req.body !== undefined) fields.body = 'Không gửi nội dung cho thao tác này.';
  } else {
    if (!object(req.body)) throw validationFailed({});
    const proposal = req.path.endsWith('/proposals');
    const allowed = proposal ? ['packageId', 'items', 'headcount'] : ['text'];
    for (const key of Object.keys(req.body)) if (!allowed.includes(key)) fields[key] = unsupported;
    if (!proposal) {
      const text = req.body.text;
      if (typeof text !== 'string' || !text.trim() || text.trim().length > 2000)
        fields.text = 'Nhập tin nhắn từ 1 đến 2000 ký tự.';
    } else {
      if (typeof req.body.packageId !== 'string' || !req.body.packageId.length)
        fields.packageId = 'Chọn gói chụp.';
      const items = req.body.items;
      if (!Array.isArray(items) || !items.length) fields.items = 'Nhập ít nhất một khung giờ.';
      else if (items.length > 10) fields.items = 'Tối đa 10 khung giờ.';
      else
        items.forEach((item, n) => {
          const at = (key) => `items[${n}].${key}`;
          if (!object(item)) {
            fields[`items[${n}]`] = 'Khung giờ không hợp lệ.';
            return;
          }
          for (const key of Object.keys(item))
            if (!['label', 'resources', 'start', 'end'].includes(key))
              fields[at(key)] = unsupported;
          if (
            typeof item.label !== 'string' ||
            !item.label.trim() ||
            item.label.trim().length > 100
          )
            fields[at('label')] = 'Nhập tên mốc lịch từ 1 đến 100 ký tự.';
          const r = item.resources;
          if (!Array.isArray(r) || !r.length)
            fields[at('resources')] = 'Chọn ít nhất một người hoặc phòng.';
          else if (
            r.length > 5 ||
            new Set(r).size !== r.length ||
            !r.every((k) => typeof k === 'string' && /^(staff|room):[a-z0-9-]+$/.test(k))
          )
            fields[at('resources')] = 'Danh sách người và phòng không hợp lệ.';
          const start = instant(item.start),
            end = instant(item.end);
          if (!start) fields[at('start')] = 'Giờ không đúng định dạng.';
          if (!end) fields[at('end')] = 'Giờ không đúng định dạng.';
          else if (start && end <= start) fields[at('end')] = 'Giờ kết thúc phải sau giờ bắt đầu.';
          if (n && start && start < instant(items[n - 1]?.start))
            fields[at('start')] = 'Các mốc phải theo thứ tự thời gian.';
        });
    }
  }
  if (Object.keys(fields).length) throw validationFailed(fields);
  next();
}
const context = (req) => ({ db: req.app.locals.db, now: req.app.locals.now, user: req.user });
export async function list(req, res) {
  res.json({ conversations: await service.list(req.app.locals.db) });
}
export async function detail(req, res) {
  res.json({ conversation: await service.detail(req.app.locals.db, req.params.conversationId) });
}
export async function reply(req, res) {
  res.status(201).json({
    conversation: await service.reply(context(req), req.params.conversationId, req.body.text),
  });
}
export async function propose(req, res) {
  res.status(201).json({
    conversation: await service.propose(context(req), req.params.conversationId, req.body),
  });
}
