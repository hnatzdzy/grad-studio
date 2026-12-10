import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import '../customer.css';
import './f7.css';

export const bookingCode = /^GS-[0-9]{4,}$/;
export const paymentId = /^pay-[0-9]+$/;
export const money = (amount) => new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
export const day = (value) =>
  value
    ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full', timeZone: 'Asia/Ho_Chi_Minh' }).format(
        new Date(value),
      )
    : 'Chưa có ngày';
export const clock = (value) =>
  value
    ? new Intl.DateTimeFormat('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(value))
    : '';
export const when = (value) =>
  value
    ? `${clock(value)} ngày ${new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value))}`
    : 'Chưa có thời điểm';
export const paid = (booking, type) =>
  booking.payments?.some((p) => p.type === type && p.status === 'Đã thanh toán');

export function PaymentRetryNotice({ booking, type }) {
  const last = booking.payments.findLast((p) => p.type === type);
  if (last?.status !== 'Thất bại' || paid(booking, type) || booking.status === 'Đã hủy')
    return null;
  const expired = Date.parse(last.settledAt) === Date.parse(last.expiresAt);
  return (
    <p className="f7-alert is-danger" role="status">
      {expired
        ? 'Khoản thanh toán đã hết hạn. Vui lòng chọn thanh toán lại.'
        : 'Khoản thanh toán trước đã hết hạn hoặc không thành công. Vui lòng chọn thanh toán lại.'}
    </p>
  );
}

export function F7Frame({ title, description, back, children }) {
  const heading = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <>
      {back && (
        <Link className="cu-back cu-back-always" to="/lich-chup">
          ← Lịch chụp của tôi
        </Link>
      )}
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {description && <p className="f7-lead">{description}</p>}
      <div className="f7-content">{children}</div>
    </>
  );
}

export function Status({ children }) {
  const tone = ['Đã thanh toán', 'Hoàn thành', 'Đã gửi'].includes(children)
    ? 'success'
    : ['Thất bại', 'Đã hủy', 'Gửi lỗi'].includes(children)
      ? 'danger'
      : 'pending';
  return <span className={`f7-status is-${tone}`}>{children}</span>;
}

export function ActionError({ error, id }) {
  if (!error) return null;
  return (
    <div className="f7-alert is-danger" role="alert" id={id}>
      <p>{error.message}</p>
      {Object.values(error.fields ?? {}).map((text, i) => (
        <p key={i}>{text}</p>
      ))}
    </div>
  );
}

export function Missing({ noun }) {
  return (
    <div className="f7-card">
      <p>Không tìm thấy {noun} này hoặc đường dẫn chưa đầy đủ.</p>
      <Link className="cu-button cu-button-outline" to="/lich-chup">
        Về lịch chụp của tôi
      </Link>
    </div>
  );
}

export function Milestones({ booking }) {
  const names = new Map((booking.resourceDetails ?? []).map((r) => [r.id, r.name]));
  return booking.items?.length ? (
    <ol className="f7-timeline">
      {booking.items.map((item, i) => (
        <li key={i}>
          <p className="f7-time">
            {clock(item.start)}–{clock(item.end)}
          </p>
          <p>
            <strong>{item.label}</strong>
          </p>
          <p className="f7-small">{day(item.start)}</p>
          <p className="f7-small">{item.resources.map((r) => names.get(r) ?? r).join(', ')}</p>
        </li>
      ))}
    </ol>
  ) : (
    <p className="async-empty">Chưa có mốc lịch nào trong dữ liệu trả về.</p>
  );
}

export function DepositHoldNotice({ booking }) {
  if (booking.status !== 'Chờ cọc 30%') return null;
  const deposit = booking.payments.find(
    (p) => p.type === 'deposit' && p.status === 'Đã thanh toán',
  );
  return (
    <p className="f7-alert">
      {deposit
        ? `Đã nhận cọc ${money(deposit.amount)} nhưng lịch vừa bị trùng. Studio sẽ liên hệ đổi giờ. Bạn không cần thanh toán cọc lại.`
        : 'Lịch chưa được giữ. Studio kiểm tra lại tài nguyên khi nhận cọc.'}
    </p>
  );
}

export function Prices({ booking }) {
  return (
    <dl className="f7-rows f7-money">
      <div>
        <dt>Giá đã chốt</dt>
        <dd>{money(booking.price)}</dd>
      </div>
      <div>
        <dt>Cọc 30%</dt>
        <dd>
          {money(booking.deposit)}
          <Status>{paid(booking, 'deposit') ? 'Đã thanh toán' : 'Chưa thanh toán'}</Status>
        </dd>
      </div>
      <div>
        <dt>Còn lại 70%</dt>
        <dd>
          {money(booking.remaining)}
          <Status>
            {paid(booking, 'remaining')
              ? 'Đã thanh toán'
              : booking.status === 'Đã hủy'
                ? 'Booking đã hủy'
                : 'Trả sau khi chọn ảnh'}
          </Status>
        </dd>
      </div>
    </dl>
  );
}

export function ReminderList({ reminders, code }) {
  const list = code ? reminders.filter((r) => r.bookingCode === code) : reminders;
  if (!list.length)
    return <p className="async-empty">Chưa có nhắc lịch{code ? ` cho ${code}` : ''}.</p>;
  return (
    <ul className="f7-reminders">
      {list.map((r) => (
        <li key={r.id}>
          <div className="f7-row-head">
            <h3>Nhắc lịch {r.bookingCode}</h3>
            <Status>{r.emailStatus}</Status>
          </div>
          <p>{r.milestone}</p>
          <p className="f7-small">
            Thời điểm gửi: <time dateTime={r.sendAt}>{when(r.sendAt)}</time>
          </p>
          <p className="f7-small">
            Kênh:{' '}
            {r.channels
              .map((c) => (c === 'email' ? 'E-mail' : c === 'account' ? 'Trong tài khoản' : c))
              .join(', ')}
          </p>
          <Link className="cu-back cu-back-always" to={`/lich-chup/${r.bookingCode}`}>
            Xem booking {r.bookingCode} →
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Progress({ booking, gallery }) {
  const steps = [
    ['Booking đã tạo', true, booking.code],
    [
      'Cọc 30%',
      paid(booking, 'deposit'),
      paid(booking, 'deposit') ? 'Đã ghi nhận cọc' : 'Chưa thanh toán',
    ],
    [
      'Buổi chụp',
      booking.progress?.shootStatus === 'Hoàn thành',
      booking.progress?.shootStatus ?? 'Chưa có trạng thái công việc',
    ],
    [
      'Lưu lựa chọn ảnh',
      Boolean(gallery.selection?.savedAt),
      gallery.selection?.savedAt
        ? `${gallery.selection.photoIds.length} ảnh đã lưu`
        : 'Chưa lưu lựa chọn',
    ],
    [
      'Thanh toán 70%',
      paid(booking, 'remaining'),
      paid(booking, 'remaining')
        ? 'Đã thanh toán'
        : booking.status === 'Đã hủy'
          ? 'Booking đã hủy'
          : 'Sau khi chụp và lưu lựa chọn',
    ],
    [
      'Chỉnh ảnh',
      booking.progress?.editStatus === 'Hoàn thành',
      booking.progress?.editStatus ?? 'Chưa có trạng thái công việc',
    ],
    [
      'Nhận ảnh',
      booking.status === 'Hoàn thành',
      booking.status === 'Hoàn thành'
        ? 'Đã nhận ảnh'
        : booking.status === 'Đã hủy'
          ? 'Booking đã hủy'
          : 'Chờ file cuối và xác nhận nhận ảnh',
    ],
  ];
  return (
    <ol className="f7-progress">
      {steps.map(([label, done, note]) => (
        <li key={label} className={done ? 'is-done' : ''}>
          <span aria-hidden="true">{done ? '✓' : '○'}</span>
          <div>
            <p>
              <strong>{label}</strong>
              {done && <span className="visually-hidden">, đã xong</span>}
            </p>
            <p className="f7-small">{note}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
