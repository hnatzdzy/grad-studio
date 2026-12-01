// notifications-admin.md: the Admin notification bell. Nothing is stored: every request derives
// the list from the conversations, bookings, payments and previews held in memory right now.
import { data, vnParts } from './schedule.mjs';
import { bookingPayments } from './bookings-admin.mjs';
import { previewsOf } from './previews.mjs';
import { editingCompletion } from './photo-editing.mjs';

const WAITING = 'Chờ cọc 30%';
const UNANSWERED = 'Chưa trả lời';

// 540000 -> "540.000đ".
const money = (amount) => String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
const dateOf = (iso) => vnParts(Date.parse(iso)).date;
const staffName = (userId) => data.users.users.find((u) => u.id === userId)?.name ?? userId;

function fromConversation(thread) {
  const found = [];
  const base = { bookingCode: null, conversationId: thread.conversationId };
  if (thread.status === UNANSWERED && thread.messages.length) {
    found.push({
      id: 'ntf-' + thread.conversationId,
      kind: 'conversationUnanswered',
      message: `${thread.customerName} đã nhắn tin và đang chờ studio trả lời.`,
      at: thread.messages.at(-1).sentAt,
      ...base,
    });
  }
  for (const answer of thread.messages) {
    if (answer.kind !== 'proposalAnswer') continue;
    const offer = thread.messages.find(
      (m) => m.kind === 'proposal' && m.proposalId === answer.proposalId,
    );
    const accepted = answer.decision === 'accepted';
    found.push({
      id: 'ntf-' + answer.messageId,
      kind: accepted ? 'proposalAccepted' : 'proposalDeclined',
      message: `${thread.customerName} đã ${accepted ? 'đồng ý' : 'từ chối'} giờ đề xuất ngày ${dateOf(offer.items[0].start)}.`,
      at: answer.sentAt,
      ...base,
      bookingCode: thread.bookingCode ?? null,
    });
  }
  return found;
}

function paymentNotice(booking, payment) {
  const part = payment.type === 'deposit' ? 'cọc' : 'phần còn lại';
  const what = `${part} ${money(payment.amount)} cho booking ${booking.code}`;
  let kind, message;
  if (payment.status === 'Thất bại') {
    kind = 'paymentFailed';
    message = `Thanh toán ${what} không thành công.`;
  } else if (payment.status !== 'Đã thanh toán') {
    return null;
  } else if (payment.type === 'remaining') {
    kind = 'remainingPaid';
    message = `${booking.customerName} đã thanh toán ${what}.`;
  } else if (booking.status === WAITING) {
    kind = 'depositPaidSlotTaken';
    message = `${booking.customerName} đã thanh toán ${what} nhưng lịch đã có người đặt, cần đổi sang giờ trống.`;
  } else {
    kind = 'depositPaid';
    message = `${booking.customerName} đã thanh toán ${what}.`;
  }
  return {
    id: 'ntf-' + payment.id,
    kind,
    message,
    at: payment.settledAt,
    bookingCode: booking.code,
    conversationId: null,
  };
}

function fromBooking(booking) {
  // bookingPayments() also turns an attempt that ran out of time into `Thất bại`.
  const found = bookingPayments(booking)
    .map((payment) => paymentNotice(booking, payment))
    .filter(Boolean);
  const previews = previewsOf(booking.code);
  const completion = editingCompletion(booking);
  if (completion)
    found.push({
      id: 'ntf-editing-' + completion.jobId,
      kind: 'editingCompleted',
      message: `${staffName(completion.by)} đã chỉnh xong ${completion.total} ảnh cho booking ${booking.code}.`,
      at: completion.at,
      bookingCode: booking.code,
      conversationId: null,
    });
  if (previews.length) {
    const latest = previews.reduce((a, b) =>
      Date.parse(b.uploadedAt) > Date.parse(a.uploadedAt) ? b : a,
    );
    found.push({
      id: 'ntf-previews-' + booking.code,
      kind: 'previewsUploaded',
      message: `${staffName(booking.assignments.shoot)} đã đăng ${previews.length} ảnh xem trước cho booking ${booking.code}.`,
      at: latest.uploadedAt,
      bookingCode: booking.code,
      conversationId: null,
    });
  }
  return found;
}

// Newest first; the same `at` by `id`, ascending.
export function adminNotifications() {
  return [
    ...data.conversations.flatMap(fromConversation),
    ...data.bookings.bookings.flatMap(fromBooking),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export const notificationRoutes = [
  {
    method: 'GET',
    path: '/api/admin/notifications',
    roles: ['admin'],
    handler: () => ({ status: 200, body: { notifications: adminNotifications() } }),
  },
];
