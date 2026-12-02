import { randomUUID } from 'node:crypto';
import { apiError, data, validationFailed, vnParts } from './schedule.mjs';
import { adminRoute, checkSchedule, invalidStatus, itemErrors, missing } from './admin-route.mjs';
import { makeupRequirement, makeupScheduleError } from './makeup.mjs';

// The chat history is shared with customer decisions. The latest offer alone can be accepted.
export function currentProposal(thread) {
  const offer = thread.messages.findLast((m) => m.kind === 'proposal');
  if (!offer) return null;
  const {
    proposalId,
    packageId,
    package: name,
    price,
    editedPhotos,
    makeupRequired,
    extras,
    items,
    headcount,
  } = offer;
  const answer = thread.messages.findLast(
    (m) => m.kind === 'proposalAnswer' && m.proposalId === proposalId,
  );
  return {
    proposalId,
    status: answer?.decision ?? 'pending',
    packageId,
    package: name,
    price,
    editedPhotos,
    makeupRequired,
    extras,
    items,
    ...(headcount !== undefined ? { headcount } : {}),
  };
}

export function summary(thread) {
  const { conversationId, customerId, customerName, status, bookingCode } = thread;
  return {
    conversationId,
    customerId,
    customerName,
    status,
    bookingCode,
    currentProposal: currentProposal(thread),
  };
}

export function detail(thread, status = 200) {
  return { status, body: { conversation: { ...summary(thread), messages: thread.messages } } };
}

// Admin-only: names for the resource keys of a proposal, from the same labels as availability.
const withResourceDetails = (offer) => ({
  ...offer,
  resourceDetails: [...new Set(offer.items.flatMap((item) => item.resources))].map((id) => ({
    id,
    name: data.busy.resources[id] ?? null,
  })),
});

function adminSummary(thread) {
  const base = summary(thread);
  return {
    ...base,
    currentProposal: base.currentProposal && withResourceDetails(base.currentProposal),
  };
}

function adminDetail(thread, status = 200) {
  const messages = thread.messages.map((m) => (m.kind === 'proposal' ? withResourceDetails(m) : m));
  return { status, body: { conversation: { ...adminSummary(thread), messages } } };
}

export function append(thread, user, message) {
  thread.messages.push({
    messageId: 'msg-' + randomUUID(),
    senderId: user.id,
    sentAt: vnParts(Date.now()).iso,
    ...message,
  });
}

function reply({ conversation, user, body }) {
  if (typeof body.text !== 'string' || !body.text.trim() || body.text.trim().length > 2000) {
    return validationFailed({ text: 'Nhập tin nhắn từ 1 đến 2000 ký tự.' });
  }
  if (conversation.status === 'Hoàn thành') return invalidStatus('Hội thoại đã hoàn thành.');
  append(conversation, user, { kind: 'text', text: body.text.trim() });
  if (conversation.status === 'Chưa trả lời') conversation.status = 'Đang tư vấn';
  return adminDetail(conversation, 201);
}

function propose({ conversation, user, body }) {
  const { packageId, items } = body;
  const fields = itemErrors(items, true);
  if (typeof packageId !== 'string' || !packageId.trim()) fields.packageId = 'Chọn gói chụp.';
  if (Object.keys(fields).length) return validationFailed(fields);
  const pkg = data.studio.packages.find((p) => p.packageId === packageId);
  if (!pkg) return missing('gói chụp này');
  if (
    !Number.isInteger(pkg.price) ||
    pkg.price <= 0 ||
    !Number.isSafeInteger(pkg.editedPhotos) ||
    pkg.editedPhotos <= 0 ||
    ![undefined, 'fixed', 'perPerson'].includes(pkg.pricing)
  )
    return apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
  const { headcount } = body;
  const perPerson = pkg.pricing === 'perPerson';
  if (perPerson && (!Number.isInteger(headcount) || headcount < 1 || headcount > 100))
    return validationFailed({ headcount: 'Nhập số người nguyên từ 1 đến 100.' });
  if (!perPerson && headcount !== undefined)
    return validationFailed({ headcount: 'Gói cố định không nhận số người.' });
  if (conversation.bookingCode || conversation.status === 'Hoàn thành')
    return invalidStatus('Không thể đề xuất giờ trong hội thoại này.');
  const request = conversation.messages.findLast((m) => m.kind === 'bookingRequest')?.request;
  const extras = request?.extras ?? [];
  const makeupRequired = makeupRequirement(pkg, extras);
  if (makeupRequired === null) return apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
  const makeupError = makeupScheduleError(items, makeupRequired);
  if (makeupError) return validationFailed({ items: makeupError });
  const conflict = checkSchedule(items);
  if (conflict) return conflict;
  const milestones = items.map((item) => ({ ...item, label: item.label.trim() }));
  const first = vnParts(Date.parse(milestones[0].start));
  append(conversation, user, {
    kind: 'proposal',
    proposalId: 'prop-' + randomUUID(),
    packageId,
    package: pkg.name,
    editedPhotos: pkg.editedPhotos,
    makeupRequired,
    price: perPerson ? pkg.price * headcount : pkg.price,
    ...(perPerson ? { headcount } : {}),
    extras: [...extras],
    items: milestones,
    text: `Studio đề xuất ${pkg.name} ngày ${first.date}, bắt đầu lúc ${first.time}.`,
  });
  conversation.status = 'Đang tư vấn';
  return adminDetail(conversation, 201);
}

export const conversationRoutes = [
  adminRoute('GET', 'conversations', null, () => ({
    status: 200,
    body: {
      conversations: data.conversations
        .map(adminSummary)
        .sort((a, b) => a.conversationId.localeCompare(b.conversationId)),
    },
  })),
  adminRoute('GET', 'conversations/:conversationId', null, ({ conversation }) =>
    adminDetail(conversation),
  ),
  adminRoute('POST', 'conversations/:conversationId/messages', ['text'], reply),
  adminRoute(
    'POST',
    'conversations/:conversationId/proposals',
    ['packageId', 'items', 'headcount'],
    propose,
  ),
];
