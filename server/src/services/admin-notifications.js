import { notFound } from '../errors.js';
import { inTransaction } from '../db.js';
import { notificationEvents, recordRead } from '../repositories/admin-notifications.js';
import { vnIso, vnParts } from '../time.js';
import { vnpayDeadline } from '../gateway-deadline.js';

const amounts = new Intl.NumberFormat('vi-VN');
function message(row, kind) {
  const { name, amount, booking, detail } = row;
  switch (kind) {
    case 'conversationUnanswered':
      return `${name} đã nhắn tin và đang chờ studio trả lời.`;
    case 'proposalAccepted':
    case 'proposalDeclined':
      return `${name} đã ${kind === 'proposalAccepted' ? 'đồng ý' : 'từ chối'} giờ đề xuất ngày ${vnParts(detail).date}.`;
    case 'previewsUploaded':
      return `${name} đã đăng ${amount} ảnh xem trước cho booking ${booking}.`;
    case 'editingCompleted':
      return `${name} đã chỉnh xong ${amount} ảnh cho booking ${booking}.`;
    default: {
      const part = detail === 'deposit' ? 'cọc' : 'phần còn lại';
      const what = `${part} ${amounts.format(amount)}đ cho booking ${booking}`;
      if (kind === 'paymentFailed') return `Thanh toán ${what} không thành công.`;
      const ending =
        kind === 'depositPaidSlotTaken'
          ? ' nhưng lịch đã có người đặt, cần đổi sang giờ trống.'
          : '.';
      return `${name} đã thanh toán ${what}${ending}`;
    }
  }
}

export async function adminNotifications(db, adminId, appNow, realNow = new Date()) {
  const notifications = [];
  for (const row of await notificationEvents(db, adminId)) {
    let { kind, at } = row;
    if (kind === 'pending') {
      const gateway = row.gateway_deadline ?? (row.legacy_url && vnpayDeadline(row.legacy_url));
      if (row.deadline > appNow && (!gateway || gateway > realNow)) continue;
      kind = 'paymentFailed';
      at = row.deadline;
    }
    notifications.push({
      id: row.id,
      readAt: row.read_at ? vnIso(row.read_at) : null,
      kind,
      message: message(row, kind),
      at: vnIso(at),
      bookingCode: row.booking,
      conversationId: row.conversation,
    });
  }
  return notifications.sort(
    (a, b) => b.at.localeCompare(a.at) || (a.id < b.id ? -1 : Number(a.id > b.id)),
  );
}

export function readNotification(db, adminId, id, now) {
  return inTransaction(db, async (client) => {
    const events = await adminNotifications(client, adminId, now);
    const event = events.find((row) => row.id === id);
    if (!event) throw notFound();
    return { readAt: event.readAt ?? vnIso(await recordRead(client, adminId, id, now)) };
  });
}
