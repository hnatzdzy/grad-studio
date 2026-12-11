import { AppError, forbidden, notFound } from '../errors.js';
import { findCalendarBooking } from '../repositories/calendar.js';

function text(value) {
  return Array.from(String(value).replace(/\r\n|\r/g, '\n'))
    .filter(
      (point) => point === '\n' || (point.codePointAt(0) >= 32 && point.codePointAt(0) !== 127),
    )
    .join('')
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\n', '\\n');
}
function fold(line) {
  const lines = [];
  let part = '',
    size = 0;
  for (const point of line) {
    const bytes = Buffer.byteLength(point, 'utf8');
    if (size + bytes > 75) {
      lines.push(part);
      part = ' ';
      size = 1;
    }
    part += point;
    size += bytes;
  }
  lines.push(part);
  return lines.join('\r\n');
}
function stamp(date) {
  return new Date(date)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

export async function exportCalendar(ctx, code) {
  const b = await findCalendarBooking(ctx.db, code);
  if (!b) throw notFound('Không tìm thấy booking này.');
  if (b.customer_id !== ctx.user.id) throw forbidden();
  if (b.status !== 'Đã đặt lịch')
    throw new AppError(409, 'INVALID_STATUS', 'Chỉ có thể tải lịch khi booking Đã đặt lịch.');
  if (
    b.items.length !== (b.makeup_required ? 2 : 1) ||
    b.items.some(
      (i) =>
        !Number.isFinite(Date.parse(i.start)) ||
        !Number.isFinite(Date.parse(i.end)) ||
        Date.parse(i.end) <= Date.parse(i.start),
    )
  ) {
    throw new AppError(409, 'INVALID_STATUS', 'Lịch chụp chưa có đủ các mốc giờ hợp lệ.');
  }
  const generated = stamp(ctx.now());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GradStudio//Booking Calendar//VI',
    'CALSCALE:GREGORIAN',
  ];
  b.items.forEach((item, index) => {
    const makeup = b.makeup_required && index === 0;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${b.code}-${makeup ? 'makeup' : 'shoot'}@gradstudio.local`,
      `DTSTAMP:${generated}`,
      `DTSTART:${stamp(item.start)}`,
      `DTEND:${stamp(item.end)}`,
      `SUMMARY:${text(b.code + ': ' + (makeup ? 'Trang điểm' : 'Chụp ảnh'))}`,
      `LOCATION:${text(item.rooms.length ? item.rooms.join(', ') : 'GradStudio')}`,
      `DESCRIPTION:${text('Lịch chụp tại GradStudio. Lịch đã nhập không tự cập nhật khi studio đổi giờ.')}`,
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
