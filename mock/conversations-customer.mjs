// conversations-customer.md: the customer's own threads, her messages and booking requests,
// and her answer to the current proposal. The records are the Admin's (data.conversations);
// the summary, detail, message append and current proposal come from conversations-admin.mjs.
import { randomUUID } from 'node:crypto';
import {
  apiError,
  data,
  instantOf,
  isObject,
  UNKNOWN_FIELD,
  validationFailed,
} from './schedule.mjs';
import { invalidStatus, validId } from './admin-route.mjs';
import { append, currentProposal, detail, summary } from './conversations-admin.mjs';

const DONE = 'Hoàn thành';
const forbidden = () => apiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
const threadNotFound = () => apiError(404, 'NOT_FOUND', 'Không tìm thấy hội thoại này.');
const BAD_ID = 'Mã hội thoại không hợp lệ.';

const REQUEST_KEYS = ['packageId', 'shootType', 'preferredStart', 'extras', 'headcount'];
const HEADCOUNT = 'Nhập số người nguyên từ 1 đến 100.';

// Common rules: customer only (checked by the server's role table), no query parameter but
// ?mode=, no body field outside `keys` (`null`: no body at all), a valid path ID.
// `handle` gets the collected field errors and adds its own before answering.
function customerRoute(method, path, keys, handle) {
  return {
    method,
    path: '/api/conversations' + path,
    roles: ['customer'],
    handler({ user, params, url, body }) {
      const fields = Object.create(null);
      for (const key of url.searchParams.keys()) if (key !== 'mode') fields[key] = UNKNOWN_FIELD;
      if (keys === null) {
        if (body !== undefined) fields.body = 'Không gửi nội dung cho thao tác này.';
      } else if (isObject(body)) {
        for (const key of Object.keys(body)) if (!keys.includes(key)) fields[key] = UNKNOWN_FIELD;
      }
      let id;
      if (params.conversationId !== undefined) {
        try {
          id = decodeURIComponent(params.conversationId);
        } catch {
          id = '';
        }
        if (!validId(id)) fields.conversationId = BAD_ID;
      }
      return handle({ user, body: isObject(body) ? body : {}, id, fields });
    },
  };
}

// 404 for an ID no thread has, 403 for another customer's thread.
function ownThread(user, id) {
  const thread = data.conversations.find((c) => c.conversationId === id);
  if (!thread) return { error: threadNotFound() };
  if (thread.customerId !== user.id) return { error: forbidden() };
  return { thread };
}

const lastAt = (thread) => Math.max(-Infinity, ...thread.messages.map((m) => Date.parse(m.sentAt)));
// Latest message first, then by conversationId: the list order and the PO 17 choice.
const byLatest = (a, b) =>
  lastAt(b) - lastAt(a) || a.conversationId.localeCompare(b.conversationId);
const own = (user) => data.conversations.filter((c) => c.customerId === user.id).sort(byLatest);
// The open thread: no booking and not `Hoàn thành` (PO 17; with the seed exception, the latest).
const openThread = (user) => own(user).find((c) => !c.bookingCode && c.status !== DONE);

function newThread(user) {
  const thread = {
    conversationId: 'conv-' + randomUUID(),
    customerId: user.id,
    customerName: user.name,
    status: 'Chưa trả lời',
    bookingCode: null,
    messages: [],
  };
  data.conversations.push(thread);
  return thread;
}

// The table *Which thread a message goes to*. `chosen` is the thread named in the body, if any.
function target(user, kind, chosen) {
  if (chosen && chosen.status === DONE) return openThread(user) ?? newThread(user);
  if (kind === 'text') {
    if (chosen) return chosen;
    return openThread(user) ?? own(user).find((c) => c.status !== DONE) ?? newThread(user);
  }
  if (chosen && !chosen.bookingCode) return chosen;
  return openThread(user) ?? newThread(user);
}

// The sent fields of a booking request, checked against the catalogue. Returns the stored
// `request` (package name and shoot type from the catalogue); adds errors to `fields`.
function bookingRequest(input, fields) {
  if (!isObject(input)) {
    fields.request = 'Nhập thông tin yêu cầu đặt lịch.';
    return null;
  }
  for (const key of Object.keys(input)) {
    if (!REQUEST_KEYS.includes(key)) fields['request.' + key] = UNKNOWN_FIELD;
  }
  const { packageId, shootType, preferredStart, extras, headcount } = input;
  const has = (key) => Object.hasOwn(input, key);
  let pkg;
  if (packageId !== null) {
    pkg = data.studio.packages.find(
      (p) => typeof packageId === 'string' && p.packageId === packageId,
    );
    if (!pkg) fields['request.packageId'] = 'Chọn gói chụp có trong danh mục.';
  }
  if (packageId === null) {
    if (typeof shootType !== 'string' || !shootType.trim() || shootType.trim().length > 100) {
      fields['request.shootType'] = 'Nhập loại buổi chụp (tối đa 100 ký tự).';
    }
    if (has('headcount') && !(Number.isInteger(headcount) && headcount >= 1 && headcount <= 100)) {
      fields['request.headcount'] = HEADCOUNT;
    }
  } else if (pkg) {
    if (has('shootType')) fields['request.shootType'] = UNKNOWN_FIELD;
    if (pkg.pricing === 'perPerson') {
      const { min, max } = pkg.headcountLimits;
      if (!Number.isInteger(headcount) || headcount < min || headcount > max) {
        fields['request.headcount'] = HEADCOUNT;
      }
    } else if (has('headcount')) {
      fields['request.headcount'] = 'Gói cố định không nhận số người.';
    }
  }
  if (instantOf(preferredStart) === null)
    fields['request.preferredStart'] = 'Chọn ngày giờ mong muốn.';
  const names = new Set(data.studio.extras.map((e) => e.name));
  if (
    !Array.isArray(extras) ||
    !extras.every((e) => typeof e === 'string' && names.has(e)) ||
    new Set(extras).size !== extras.length
  ) {
    fields['request.extras'] = 'Dịch vụ thêm không hợp lệ.';
  }
  return {
    packageId,
    package: pkg ? pkg.name : null,
    shootType: pkg ? pkg.shootType : typeof shootType === 'string' ? shootType.trim() : shootType,
    preferredStart,
    extras: Array.isArray(extras) ? [...extras] : extras,
    ...(has('headcount') ? { headcount } : {}),
  };
}

function send({ user, body, fields }) {
  const { kind, conversationId, text } = body;
  if (kind !== 'text' && kind !== 'bookingRequest') fields.kind = 'Loại tin nhắn không hợp lệ.';
  if (typeof text !== 'string' || !text.trim()) fields.text = 'Nhập nội dung tin nhắn.';
  else if (text.trim().length > 2000) fields.text = 'Tin nhắn tối đa 2000 ký tự.';
  if (conversationId !== undefined && !validId(conversationId)) fields.conversationId = BAD_ID;
  let request;
  if (kind === 'bookingRequest') request = bookingRequest(body.request, fields);
  else if (kind === 'text' && Object.hasOwn(body, 'request')) fields.request = UNKNOWN_FIELD;
  if (Object.keys(fields).length) return validationFailed(fields);

  let chosen;
  if (conversationId !== undefined) {
    const { error, thread } = ownThread(user, conversationId);
    if (error) return error;
    chosen = thread;
  }
  // Every check is done: only now may a new thread be created.
  const thread = target(user, kind, chosen);
  append(thread, user, { kind, text: text.trim(), ...(request ? { request } : {}) });
  return detail(thread, 201);
}

function answer({ user, body, id, fields }) {
  const { proposalId, decision } = body;
  if (typeof proposalId !== 'string' || !proposalId.trim() || proposalId.length > 100) {
    fields.proposalId = 'Thiếu mã đề xuất.';
  }
  if (decision !== 'accepted' && decision !== 'declined') {
    fields.decision = 'Chọn đồng ý hoặc từ chối.';
  }
  if (Object.keys(fields).length) return validationFailed(fields);
  const { error, thread } = ownThread(user, id);
  if (error) return error;
  if (thread.bookingCode || thread.status === DONE) {
    return invalidStatus('Hội thoại này đã có booking, không thể trả lời đề xuất.');
  }
  if (!thread.messages.some((m) => m.kind === 'proposal' && m.proposalId === proposalId)) {
    return apiError(404, 'NOT_FOUND', 'Không tìm thấy đề xuất này.');
  }
  const current = currentProposal(thread);
  if (current.proposalId !== proposalId) {
    return invalidStatus('Đề xuất này đã được thay bằng đề xuất mới.');
  }
  if (current.status !== 'pending') return invalidStatus('Bạn đã trả lời đề xuất này.');
  const accepted = decision === 'accepted';
  append(thread, user, {
    kind: 'proposalAnswer',
    text: accepted ? 'Đã đồng ý lịch đề xuất.' : 'Đã từ chối lịch đề xuất.',
    proposalId,
    decision,
  });
  // Booking creation stays with Admin (bookings-admin.mjs re-checks the accepted proposal).
  if (accepted) thread.status = 'Đã chốt lịch';
  return detail(thread, 201);
}

function respondWith(handle) {
  return (input) => {
    if (input.fields && Object.keys(input.fields).length) return validationFailed(input.fields);
    return handle(input);
  };
}

export const customerConversationRoutes = [
  customerRoute(
    'GET',
    '',
    null,
    respondWith(({ user }) => ({
      status: 200,
      body: { conversations: own(user).map(summary) },
    })),
  ),
  customerRoute(
    'GET',
    '/:conversationId',
    null,
    respondWith(({ user, id }) => {
      const { error, thread } = ownThread(user, id);
      return error ?? detail(thread);
    }),
  ),
  customerRoute('POST', '/messages', ['kind', 'conversationId', 'text', 'request'], send),
  customerRoute('POST', '/:conversationId/proposal-answers', ['proposalId', 'decision'], answer),
];
