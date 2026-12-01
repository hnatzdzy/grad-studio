import { useState } from 'react';
import { Link } from 'react-router';
import { listBookings } from '../../api/customerBookings.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import {
  F7Frame,
  Milestones,
  Prices,
  Status,
  Week,
  day,
} from '../../components/customer/bookings/BookingParts.jsx';

const FILTERS = ['Tất cả', 'Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];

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
            <article key={b.code} className="f7-grid" aria-labelledby={`booking-${b.code}`}>
              <section className="f7-card" aria-label={`Lịch đã chốt ${b.code}`}>
                <p className="f7-label">{b.code}</p>
                <h2 id={`booking-${b.code}`}>{b.package}</h2>
                <Week start={b.items[0]?.start} />
                <p className="f7-small">{day(b.items[0]?.start)}</p>
                <Milestones booking={b} />
              </section>
              <section className="f7-card" aria-label={`Thông tin ${b.code}`}>
                <div className="f7-row-head">
                  <h3>{b.shootType}</h3>
                  <Status>{b.status}</Status>
                </div>
                <p className="f7-small">
                  {b.editedPhotos} ảnh chỉnh{b.headcount ? ` cho ${b.headcount} người` : ''}
                </p>
                <Prices booking={b} />
                {b.status === 'Chờ cọc 30%' && (
                  <p className="f7-alert">
                    Lịch chưa được giữ. Studio kiểm tra lại tài nguyên khi nhận cọc.
                  </p>
                )}
                <Link className="cu-button cu-button-block" to={`/lich-chup/${b.code}`}>
                  Xem chi tiết booking
                </Link>
              </section>
            </article>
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
