import Select from '../../components/Select.jsx';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useApi } from '../../api/useApi.js';
import { listBookings } from '../../api/studio.js';
import AsyncView from '../../components/AsyncView.jsx';
import './bookings.css';

const money = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
const shootOf = (booking) =>
  booking.items.find((item) => item.resources.some((r) => r.startsWith('room:'))) ??
  booking.items.at(-1);
const dayOf = (booking) => shootOf(booking)?.start.slice(0, 10) ?? '';
const dateLabel = (day) =>
  day
    ? new Intl.DateTimeFormat('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(day + 'T12:00:00+07:00'))
    : 'Chưa có lịch chụp';
const statuses = ['Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];
const paymentStatuses = ['Chờ thanh toán', 'Đã thanh toán', 'Thất bại'];

function PaymentPart({ booking, type, label, amount }) {
  const attempts = booking.payments.filter((p) => p.type === type);
  return (
    <div className="a2-payment">
      <strong>
        {label} {money(amount)}
      </strong>
      {attempts.length ? (
        attempts.map((p) => (
          <span key={p.id} className="a2-attempt">
            <span className="a2-badge" data-state={p.status}>
              {p.status}
            </span>
            <small>
              {p.id}: {money(p.amount)}
            </small>
          </span>
        ))
      ) : (
        <small>Chưa có giao dịch</small>
      )}
    </div>
  );
}
function BookingRow({ booking }) {
  const shoot = shootOf(booking);
  return (
    <li className="a2-row">
      <div>
        <span className="a2-time">{shoot?.start.slice(11, 16) ?? 'Chưa có giờ'}</span>
        <Link className="a2-code" to={'/admin/booking/' + encodeURIComponent(booking.code)}>
          {booking.code}
        </Link>
      </div>
      <div>
        <strong>{booking.customerName}</strong>
        <small>{booking.shootType}</small>
        <small>{booking.package}</small>
        {booking.items.map((item, i) => (
          <small key={i}>
            {item.label} {item.start.slice(11, 16)}–{item.end.slice(11, 16)}
          </small>
        ))}
      </div>
      <div className="a2-resources">
        {booking.items.map((item, i) => (
          <div key={i}>
            <span>{item.label}</span>
            <small>{item.resources.join(', ')}</small>
          </div>
        ))}
      </div>
      <div>
        <PaymentPart booking={booking} type="deposit" label="Cọc" amount={booking.deposit} />
        <PaymentPart
          booking={booking}
          type="remaining"
          label="Còn lại"
          amount={booking.remaining}
        />
      </div>
      <div>
        <span className="a2-badge" data-state={booking.status}>
          {booking.status}
        </span>
      </div>
    </li>
  );
}
function BookingList({ bookings }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [payment, setPayment] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const normalize = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .toLocaleLowerCase('vi');
  const shown = bookings
    .filter(
      (b) =>
        normalize(b.code + ' ' + b.customerName).includes(normalize(q.trim())) &&
        (!status || b.status === status) &&
        (!payment || b.payments.some((p) => p.status === payment)) &&
        (!from || dayOf(b) >= from) &&
        (!to || dayOf(b) <= to),
    )
    .sort(
      (a, b) =>
        dayOf(b).localeCompare(dayOf(a)) ||
        (shootOf(a)?.start ?? '').localeCompare(shootOf(b)?.start ?? ''),
    );
  const groups = Map.groupBy(shown, dayOf);
  function clear() {
    setQ('');
    setStatus('');
    setPayment('');
    setFrom('');
    setTo('');
  }
  return (
    <>
      <div className="a2-summary">
        {['Đã đặt lịch', 'Chờ cọc 30%', 'Hoàn thành'].map((s) => (
          <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}>
            <span className="a2-time">{bookings.filter((b) => b.status === s).length}</span>
            <span>{s}</span>
          </button>
        ))}
      </div>
      <section
        className={'a2-filters' + (filtersOpen ? ' is-open' : '')}
        aria-label="Tìm và lọc booking"
      >
        <div className="field">
          <label htmlFor="a2-search">Tìm booking</label>
          <input
            id="a2-search"
            type="search"
            placeholder="Tìm theo mã, tên khách"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="button button-secondary a2-filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls="a2-filter-options"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          Bộ lọc
        </button>
        <div id="a2-filter-options">
          <div role="group" aria-label="Trạng thái booking" className="a2-statuses">
            {['', ...statuses].map((s) => (
              <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>
                {s || 'Tất cả'}{' '}
                <span>{s ? bookings.filter((b) => b.status === s).length : bookings.length}</span>
              </button>
            ))}
          </div>
          <div className="a2-filter-fields">
            <div className="field">
              <label htmlFor="a2-payment">Thanh toán</label>
              <Select id="a2-payment" value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option value="">Tất cả</option>
                {paymentStatuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div className="field">
              <label htmlFor="a2-from">Từ ngày chụp</label>
              <input
                id="a2-from"
                type="date"
                max={to || undefined}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="a2-to">Đến ngày chụp</label>
              <input
                id="a2-to"
                type="date"
                min={from || undefined}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <button className="button button-secondary" onClick={clear}>
              Xóa lọc
            </button>
          </div>
        </div>
      </section>
      <p className="a2-count" role="status">
        {shown.length} booking
      </p>
      {!shown.length && (
        <section className="a2-empty">
          <h2>Không có booking khớp bộ lọc</h2>
          <p>Thử bỏ bớt điều kiện hoặc tìm bằng từ khóa khác.</p>
          <button className="button" onClick={clear}>
            Xóa lọc
          </button>
        </section>
      )}
      {[...groups].map(([day, items]) => (
        <section className="a2-group" key={day} aria-label={dateLabel(day)}>
          <header>
            <h2>{dateLabel(day)}</h2>
            <small>{items.length} booking</small>
          </header>
          <ul>
            {items.map((b) => (
              <BookingRow key={b.code} booking={b} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
export default function BookingListPage() {
  const state = useApi(listBookings);
  return (
    <section className="a2">
      <h1>Booking</h1>
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải danh sách booking…"
        emptyMessage="Chưa có booking nào."
        isEmpty={!state.data?.bookings.length}
      >
        {state.data && <BookingList bookings={state.data.bookings} />}
      </AsyncView>
    </section>
  );
}
export function BookingDetailPending() {
  const { code } = useParams();
  return (
    <section>
      <h1>Booking {code}</h1>
      <p>Màn chi tiết A3 đang chờ triển khai và ghép vào đường dẫn này.</p>
      <Link className="button button-secondary" to="/admin/booking">
        Quay lại danh sách booking
      </Link>
    </section>
  );
}
