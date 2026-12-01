import { useState } from 'react';
import { Link } from 'react-router';
import { listBookings } from '../../api/customerBookings.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import { usePaymentStart } from '../../components/customer/bookings/usePaymentStart.js';
import {
  F7Frame,
  Milestones,
  Prices,
  Status,
  Week,
  day,
  paid,
  ActionError,
} from '../../components/customer/bookings/BookingParts.jsx';

const FILTERS = ['Tất cả', 'Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];

function BookingCard({ booking: b }) {
  const payment = usePaymentStart(b.code);
  const canDeposit = b.status === 'Chờ cọc 30%' && !paid(b, 'deposit');
  const pending = b.payments.findLast((p) => p.type === 'deposit' && p.status === 'Chờ thanh toán');
  const start = b.items[0]?.start;
  const month = start
    ? new Intl.DateTimeFormat('vi-VN', {
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(start))
    : 'Lịch đã thống nhất';
  return (
    <div role="group" className="f7-grid" aria-labelledby={`code-${b.code} booking-${b.code}`}>
      <section className="f7-card" aria-label={`Lịch đã chốt ${b.code}`}>
        <h2>{month}</h2>
        <Week start={start} />
        <p className="f7-small">{day(start)}</p>
        <Milestones booking={b} />
      </section>
      <section className="f7-card" aria-label={`Thông tin ${b.code}`}>
        <div className="f7-row-head">
          <p id={`code-${b.code}`} className="f7-label">
            {b.code}
          </p>
          <Status>{b.status}</Status>
        </div>
        <h2 id={`booking-${b.code}`}>{b.shootType}</h2>
        <p>{b.package}</p>
        <p className="f7-small">
          {b.makeupRequired ? 'Có trang điểm' : 'Không có trang điểm'}, {b.editedPhotos} ảnh chỉnh
          {b.headcount ? ` cho ${b.headcount} người` : ''}.
        </p>
        <Prices booking={b} />
        {b.status === 'Chờ cọc 30%' && (
          <p className="f7-alert">
            {paid(b, 'deposit')
              ? 'Đã nhận cọc nhưng lịch chưa được giữ. Bạn không trả cọc lần nữa; hãy nhắn studio để đổi giờ.'
              : 'Lịch chưa được giữ. Studio kiểm tra lại tài nguyên khi nhận cọc.'}
          </p>
        )}
        <ActionError error={payment.error} id={`list-payment-${b.code}`} />
        {canDeposit &&
          (pending ? (
            <Link className="cu-button cu-button-block" to={`/thanh-toan-thu/${pending.id}`}>
              Tiếp tục khoản thanh toán
            </Link>
          ) : (
            <button
              type="button"
              className="cu-button cu-button-block"
              disabled={payment.status === 'starting'}
              aria-describedby={payment.error ? `list-payment-${b.code}` : undefined}
              onClick={() => payment.start('deposit')}
            >
              {payment.status === 'starting' ? 'Đang mở trang thanh toán…' : 'Thanh toán cọc 30%'}
            </button>
          ))}
        <Link className="cu-button cu-button-outline cu-button-block" to={`/lich-chup/${b.code}`}>
          Xem chi tiết booking
        </Link>
        {['Đã đặt lịch', 'Hoàn thành'].includes(b.status) && (
          <div className="f7-actions">
            <Link className="cu-button cu-button-outline" to={`/chon-anh/${b.code}`}>
              Chọn ảnh
            </Link>
            <Link className="cu-button cu-button-outline" to={`/nhan-anh/${b.code}`}>
              Xem tiến độ nhận ảnh
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

export default function MyBookingsPage() {
  const state = useBookingData(listBookings);
  const [filter, setFilter] = useState('Tất cả');
  const bookings = state.data?.bookings ?? [];
  const shown = bookings.filter((b) => filter === 'Tất cả' || b.status === filter);
  return (
    <F7Frame
      title="Lịch chụp của tôi"
      description="Xem lại lịch đã thống nhất với studio và thanh toán cọc để giữ lịch."
    >
      {state.status === 'ready' && (
        <div className="f7-filters" role="group" aria-label="Lọc theo trạng thái">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {f} ({bookings.filter((b) => f === 'Tất cả' || b.status === f).length})
            </button>
          ))}
        </div>
      )}
      <AsyncView
        {...state}
        onRetry={state.reload}
        isEmpty={!shown.length}
        loadingMessage="Đang tải lịch chụp…"
        emptyMessage={
          bookings.length
            ? 'Chưa có lịch chụp nào ở mục này.'
            : 'Bạn chưa có lịch chụp nào. Chat với studio để chọn gói và chốt lịch.'
        }
      >
        <div className="f7-stack">
          {shown.map((b) => (
            <BookingCard key={b.code} booking={b} />
          ))}
        </div>
      </AsyncView>
      {state.status === 'ready' && !bookings.length && (
        <Link className="cu-button" to="/chat">
          Nhắn studio
        </Link>
      )}
    </F7Frame>
  );
}
