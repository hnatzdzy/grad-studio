import { useState } from 'react';
import { Link } from 'react-router';
import { listBookings } from '../../api/customerBookings.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import { usePaymentStart } from '../../components/customer/bookings/usePaymentStart.js';
import { usePendingPaymentRefresh } from '../../components/customer/bookings/usePendingPaymentRefresh.js';
import mapsLogo from '../../assets/google/google-maps.png';
import PaymentProviderDialog from '../../components/customer/bookings/PaymentProviderDialog.jsx';
import {
  CalendarResultNotice,
  CalendarSyncButton,
} from '../../components/customer/bookings/GoogleCalendar.jsx';
import BookingCalendar, {
  bookingDate,
  bookingsByDate,
} from '../../components/customer/bookings/BookingCalendar.jsx';
import {
  ActionError,
  DepositHoldNotice,
  F7Frame,
  Prices,
  PaymentRetryNotice,
  Status,
  money,
  paid,
} from '../../components/customer/bookings/BookingParts.jsx';

const FILTERS = ['Tất cả', 'Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];
const STUDIO_MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('GradStudio, TP. Hồ Chí Minh')}`;

function BookingCard({ booking: b, payment, onRefresh }) {
  const refreshError = usePendingPaymentRefresh(b, onRefresh);
  const canDeposit = b.status === 'Chờ cọc 30%' && !paid(b, 'deposit');
  const pending = b.payments.findLast((p) => p.type === 'deposit' && p.status === 'Chờ thanh toán');
  return (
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
      <DepositHoldNotice booking={b} />
      <ActionError error={payment.error} id={`list-payment-${b.code}`} />
      <PaymentRetryNotice booking={b} type="deposit" />
      {refreshError && (
        <div className="f7-alert" role="alert">
          <p>Chưa kiểm tra được trạng thái thanh toán. {refreshError.message}</p>
          <button type="button" className="cu-button cu-button-outline" onClick={onRefresh}>
            Thử lại
          </button>
        </div>
      )}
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
            {payment.status === 'starting'
              ? 'Đang mở trang thanh toán…'
              : `${b.payments.findLast((p) => p.type === 'deposit')?.status === 'Thất bại' ? 'Thanh toán lại cọc' : 'Thanh toán cọc'} ${money(b.deposit)}`}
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
      <div className="f7-link-bar">
        <div className="f7-link-row">
          <a
            className="f7-booking-link f7-map-link"
            href={STUDIO_MAP}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Xem bản đồ trên Google Maps (mở tab mới)"
          >
            <img className="gcal-logo" src={mapsLogo} alt="" width="24" height="24" />
            Xem bản đồ
          </a>
          <CalendarSyncButton key={b.code} code={b.code} bookingStatus={b.status} />
        </div>
      </div>
      {payment.choice && <PaymentProviderDialog choice={payment.choice} booking={b} />}
    </section>
  );
}

export default function MyBookingsPage() {
  const state = useBookingData(listBookings);
  const [filter, setFilter] = useState('Tất cả');
  const [selectedCode, setSelectedCode] = useState(null);
  const bookings = state.data?.bookings ?? [];
  const shown = bookings.filter((b) => filter === 'Tất cả' || b.status === filter);
  const dates = bookingsByDate(shown);
  const selected = shown.find((b) => b.code === selectedCode);
  const date = bookingDate(selected ?? shown[0]);
  const booking = selected ?? dates.get(date)?.[0];
  const payment = usePaymentStart(booking?.code);
  const paymentStarting = payment.status === 'starting';
  return (
    <F7Frame
      title="Lịch chụp của tôi"
      description="Xem lại lịch đã thống nhất với studio và thanh toán cọc để giữ lịch."
    >
      <CalendarResultNotice />
      {state.status === 'ready' && (
        <div className="f7-filters" role="group" aria-label="Lọc theo trạng thái">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={f === filter}
              disabled={paymentStarting}
              onClick={() => {
                setFilter(f);
                setSelectedCode(null);
              }}
            >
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
        {booking && (
          <div className="f7-grid f7-booking-workspace">
            <BookingCalendar
              key={filter}
              dates={dates}
              date={date}
              code={booking.code}
              onSelect={setSelectedCode}
              disabled={paymentStarting}
            />
            <BookingCard booking={booking} payment={payment} onRefresh={state.reload} />
          </div>
        )}
      </AsyncView>
      {state.status === 'ready' && !bookings.length && (
        <Link className="cu-button" to="/chat">
          Nhắn studio
        </Link>
      )}
    </F7Frame>
  );
}
