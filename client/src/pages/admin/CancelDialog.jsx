import { useEffect, useRef } from 'react';
import { cancelBooking } from '../../api/studio.js';
import Modal from '../../components/Modal.jsx';
import { changeable, useBookingWrite } from './bookingChange.js';
import { money, resourceNames, shortDate, timeRange } from './bookingFormat.js';
import { PendingPayment, ScheduleSummary } from './ChangeParts.jsx';

// What cancelling this booking does, as docs/api/bookings-admin.md says.
function effects(booking) {
  const released = booking.items.map((item) => {
    const names = [
      ...resourceNames(booking, item, 'staff'),
      ...resourceNames(booking, item, 'room'),
    ];
    return `Trả lại giờ ${timeRange(item)} ngày ${shortDate(item.start.slice(0, 10))} của ${
      names.join(' và ') || 'mốc này'
    }.`;
  });
  return [
    ...(booking.status === 'Đã đặt lịch'
      ? [
          ...released,
          'Nhắc lịch chưa gửi được bỏ.',
          'Việc của nhân viên vẫn còn trong danh sách, ghi Booking đã hủy và không cập nhật được.',
        ]
      : ['Booking chưa giữ chỗ nên không có giờ nào cần trả lại.']),
    'Lịch sử thanh toán được giữ. Việc hoàn tiền xử lý ngoài GradStudio.',
    'Hội thoại vẫn ở trạng thái Đã chốt lịch và không tạo được booking khác.',
    'Booking đã hủy không mở lại được.',
  ];
}

export default function CancelDialog({ booking, returnFocus, onChange, onSaved, onClose }) {
  const { pending, failure, run } = useBookingWrite(booking.code, onChange);
  const alert = useRef(null);
  const locked = !changeable(booking);
  const deposit = booking.payments.find(
    (p) => p.type === 'deposit' && p.status === 'Đã thanh toán',
  );

  useEffect(() => {
    if (failure) alert.current?.scrollIntoView({ block: 'nearest' });
  }, [failure]);

  function confirm() {
    if (locked) return;
    run(
      () => cancelBooking(booking.code),
      (next) =>
        onSaved(
          next,
          `Booking ${next.code} hiện ở trạng thái ${next.status}. Lịch sử thanh toán được giữ.`,
        ),
    );
  }

  return (
    <Modal
      title={
        <>
          Hủy lịch <span className="a4-code">{booking.code}</span>
        </>
      }
      description={`Khách: ${booking.customerName}`}
      busy={pending}
      returnFocus={returnFocus}
      onClose={onClose}
    >
      <div className="a4" aria-busy={pending}>
        <ScheduleSummary booking={booking} title={locked ? 'Lịch của booking' : 'Lịch sẽ hủy'} />
        <PendingPayment booking={booking} action="hủy booking" />

        {!locked && (
          <div className="a4-effects">
            <h3 className="a4-label">Khi hủy</h3>
            <ul>
              {effects(booking).map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        )}

        {!locked && deposit && (
          <div className="a4-warning">
            <p>
              <strong>Cọc đã thanh toán: {money(deposit.amount)}</strong>
            </p>
            <p>Hủy booking không tự hoàn khoản này.</p>
          </div>
        )}

        {failure && (
          <div className="a4-alert" role="alert" ref={alert}>
            <p>
              <strong>Chưa hủy được booking.</strong>
            </p>
            <p>{failure.error.message}</p>
            {Object.values(failure.error.fields ?? {}).map((message) => (
              <p key={message}>{message}</p>
            ))}
            {failure.refresh && <p>{failure.refresh}</p>}
          </div>
        )}
        {locked && (
          <p className="a4-warning" id="a4-cancel-lock">
            Booking đang ở trạng thái {booking.status}, không hủy được.
          </p>
        )}

        <div className="modal-actions a4-footer">
          <button
            type="button"
            className="button button-secondary"
            disabled={pending}
            onClick={onClose}
          >
            Giữ lịch
          </button>
          {/* While a request is out the button stays focusable; run() ignores it. */}
          <button
            type="button"
            className="button a4-danger"
            disabled={locked}
            aria-disabled={pending || undefined}
            aria-describedby={locked ? 'a4-cancel-lock' : undefined}
            onClick={confirm}
          >
            {pending ? 'Đang hủy lịch…' : 'Hủy lịch'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
