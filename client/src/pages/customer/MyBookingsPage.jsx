import { useState } from 'react';
import { Link } from 'react-router';
import { listBookings } from '../../api/customerBookings.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import { usePaymentStart } from '../../components/customer/bookings/usePaymentStart.js';
import BookingCalendar, {
  bookingDate,
  bookingRooms,
  bookingsByDate,
} from '../../components/customer/bookings/BookingCalendar.jsx';
import {
  ActionError,
  F7Frame,
  Prices,
  Status,
  clock,
  day,
  money,
  paid,
} from '../../components/customer/bookings/BookingParts.jsx';

const FILTERS = ['Tất cả', 'Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];
const STUDIO = 'GradStudio, TP. Hồ Chí Minh';
const STUDIO_MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STUDIO)}`;

function BookingFacts({ booking }) {
  const names = new Map((booking.resourceDetails ?? []).map(({ id, name }) => [id, name]));
  const rooms = bookingRooms(booking);
  const shootingMinutes = booking.items
    .filter(({ resources }) => resources.some((key) => key.startsWith('room:')))
    .reduce((sum, { start, end }) => sum + (Date.parse(end) - Date.parse(start)) / 60000, 0);
  const hours = Math.floor(shootingMinutes / 60);
  const minutes = Math.floor(shootingMinutes % 60);
  const duration = [hours && `${hours} giờ`, minutes && `${minutes} phút`]
    .filter(Boolean)
    .join(' ');
  const includes = [
    booking.makeupRequired ? 'Trang điểm' : 'Không có trang điểm',
    duration && `${duration} chụp`,
    `${booking.editedPhotos} ảnh chỉnh${booking.headcount ? ` cho ${booking.headcount} người` : ''}`,
  ].filter(Boolean);
  return (
    <dl className="f7-booking-facts">
      <div>
        <dt>Gói</dt>
        <dd>{booking.package}</dd>
      </div>
      <div>
        <dt>Bao gồm</dt>
        <dd>{includes.join(', ')}</dd>
      </div>
      <div>
        <dt>Ngày</dt>
        <dd>{day(booking.items[0]?.start)}</dd>
      </div>
      {booking.items.map(({ label, start, end, resources }, i) => {
        const staff = resources.filter((key) => key.startsWith('staff:'));
        return (
          <div key={i}>
            <dt>{label}</dt>
            <dd>
              {clock(start)}–{clock(end)}
              {staff.length > 0 && ` với ${staff.map((key) => names.get(key) ?? key).join(', ')}`}
            </dd>
          </div>
        );
      })}
      {rooms.length > 0 && (
        <div>
          <dt>Phòng</dt>
          <dd>{rooms.join(', ')}</dd>
        </div>
      )}
    </dl>
  );
}

function BookingSwitcher({ bookings, code, onSelect, disabled }) {
  if (bookings.length < 2) return null;
  return (
    <div className="f7-booking-switch" role="group" aria-label="Chọn booking để xem chi tiết">
      {bookings.map((booking, index) => (
        <button
          key={booking.code}
          type="button"
          aria-pressed={code === booking.code}
          onClick={() => onSelect(booking.code)}
          disabled={disabled}
        >
          <strong>
            Booking {index + 1}: {booking.code}
          </strong>
          <span>
            {paid(booking, 'deposit')
              ? `Đã cọc ${money(booking.deposit)}`
              : booking.status === 'Chờ cọc 30%'
                ? `Cọc ${money(booking.deposit)}`
                : booking.status}
          </span>
        </button>
      ))}
    </div>
  );
}

function BookingCard({ booking: b, payment }) {
  const canDeposit = b.status === 'Chờ cọc 30%' && !paid(b, 'deposit');
  const pending = b.payments.findLast((p) => p.type === 'deposit' && p.status === 'Chờ thanh toán');
  return (
    <section className="f7-card f7-active-booking" aria-label={`Thông tin ${b.code}`}>
      <div className="f7-row-head">
        <p id={`code-${b.code}`} className="f7-label">
          {b.code}
        </p>
        <Status>{b.status}</Status>
      </div>
      <h2>{b.shootType}</h2>
      <BookingFacts booking={b} />
      <div className="f7-booking-location">
        <p>{STUDIO}</p>
        <a className="f7-booking-link" href={STUDIO_MAP} target="_blank" rel="noopener noreferrer">
          Mở Google Maps
        </a>
      </div>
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
  const dayBookings = dates.get(date) ?? [];
  const booking = selected ?? dayBookings[0];
  const payment = usePaymentStart(booking?.code);
  const paymentStarting = payment.status === 'starting';
  return (
    <F7Frame
      title="Lịch chụp của tôi"
      description="Xem lại lịch đã thống nhất với studio và thanh toán cọc để giữ lịch."
    >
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
            <div className="f7-stack">
              <BookingSwitcher
                bookings={dayBookings}
                code={booking.code}
                onSelect={setSelectedCode}
                disabled={paymentStarting}
              />
              <BookingCard booking={booking} payment={payment} />
            </div>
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
