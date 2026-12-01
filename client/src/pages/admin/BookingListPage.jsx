import UiIcon from '../../components/UiIcon.jsx';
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
            {p.amount !== amount && <small>{money(p.amount)}</small>}
          </span>
        ))
      ) : (
        <small>Chưa có giao dịch</small>
      )}
    </div>
  );
}
function bookingProgress(booking) {
  if (booking.status === 'Đã hủy') return '—';
  const progress = booking.progress;
  if (progress?.editing) return 'Đã chỉnh ' + progress.editing.done + '/' + progress.editing.total;
  if (progress?.shootStatus === 'Đang làm') return 'Đang chụp';
  if (progress?.shootStatus === 'Chưa bắt đầu') return 'Chưa chụp';
  if (progress?.shootStatus === 'Hoàn thành') {
    if (progress.previewsUploaded === false) return 'Chưa đăng ảnh xem trước';
    if (progress.editStatus === 'Đang làm') return 'Đang chỉnh ảnh';
    if (progress.editStatus === 'Hoàn thành') return 'Đã chỉnh ảnh';
    return 'Đã chụp';
  }
  if (booking.status === 'Hoàn thành') return 'Đã hoàn tất và bàn giao ảnh';
  if (booking.status === 'Chờ cọc 30%') return 'Chưa chụp';
  return 'Tiến độ đang chờ cập nhật';
}
// The accessible name of a row link: the code, the customer, the shoot day with every
// milestone, and the booking status. A milestone on another day says its own day.
function rowName(booking) {
  const day = dayOf(booking);
  const milestones = booking.items.map((item) => {
    const itemDay = item.start.slice(0, 10);
    const range = item.label + ' ' + item.start.slice(11, 16) + '–' + item.end.slice(11, 16);
    return itemDay === day ? range : range + ' ngày ' + dateLabel(itemDay);
  });
  return [
    'Booking ' + booking.code,
    'khách ' + booking.customerName,
    'lịch ' + [dateLabel(day), ...milestones].join(', '),
    'trạng thái ' + booking.status,
  ].join(', ');
}
function BookingRow({ booking }) {
  const shoot = shootOf(booking);
  return (
    <li className="a2-row-shell">
      <Link
        className="a2-row"
        aria-label={rowName(booking)}
        to={'/admin/booking/' + encodeURIComponent(booking.code)}
      >
        <div>
          <span className="a2-time">{shoot?.start.slice(11, 16) ?? 'Chưa có giờ'}</span>
          <span className="a2-code">{booking.code}</span>
        </div>
        <div>
          <strong>{booking.customerName}</strong>
          <small>{booking.shootType}</small>
          <small>{booking.package}</small>
          {booking.items.map((item, i) => (
            <small key={i}>
              {item.label}{' '}
              <span className="a2-range">
                {item.start.slice(11, 16)}–{item.end.slice(11, 16)}
              </span>
            </small>
          ))}
        </div>
        <div className="a2-resources">
          {booking.items.map((item, index) => {
            const names = (type) =>
              item.resources
                .filter((id) => id.startsWith(type + ':'))
                .map((id) => booking.resourceDetails?.find((resource) => resource.id === id)?.name)
                .filter(Boolean);
            const staff = names('staff');
            const rooms = names('room');
            return (
              <div key={index}>
                <span>
                  {item.label}: {staff.length ? staff.join(', ') : 'Chờ cập nhật phân công'}
                </span>
                {rooms.length > 0 && <small>{rooms.join(', ')}</small>}
              </div>
            );
          })}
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
          <small className="a2-progress">{bookingProgress(booking)}</small>
        </div>
      </Link>
    </li>
  );
}
function BookingList({ bookings }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState('shoot');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [payment, setPayment] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  // Lower case first, so that a capital Đ is folded to d like đ.
  const normalize = (s) =>
    s
      .toLocaleLowerCase('vi')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  // What the search box, the payment filter and the dates leave. The status buttons
  // count within it, so each number is the number of rows its button shows.
  const found = bookings.filter(
    (b) =>
      normalize(b.code + ' ' + b.customerName).includes(normalize(q.trim())) &&
      (!payment || b.payments.some((p) => p.status === payment)) &&
      (!from || dayOf(b) >= from) &&
      (!to || dayOf(b) <= to),
  );
  const shown = found
    .filter((b) => !status || b.status === status)
    .sort(
      (a, b) =>
        (sort === 'code'
          ? b.code.localeCompare(a.code, undefined, { numeric: true })
          : dayOf(b).localeCompare(dayOf(a))) ||
        (shootOf(a)?.start ?? '').localeCompare(shootOf(b)?.start ?? ''),
    );
  const groups = sort === 'code' ? new Map([['', shown]]) : Map.groupBy(shown, dayOf);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
    new Date(),
  );
  const tiles = [
    {
      key: 'upcoming',
      icon: 'calendar',
      label: 'Sắp chụp',
      hint: 'Đã đặt lịch, từ hôm nay',
      matches: (b) => b.status === 'Đã đặt lịch' && dayOf(b) >= today,
    },
    {
      key: 'waiting',
      icon: 'wallet',
      label: 'Chờ cọc 30%',
      hint: 'Chưa chặn người, phòng',
      matches: (b) => b.status === 'Chờ cọc 30%',
    },
    {
      key: 'processing',
      icon: 'hourglass',
      label: 'Đã chụp, đang xử lý ảnh',
      hint: 'Chưa hoàn thành',
      matches: (b) => b.status === 'Đã đặt lịch' && dayOf(b) < today,
    },
  ];
  function selectTile(tile) {
    clear();
    setStatus(tile.key === 'waiting' ? 'Chờ cọc 30%' : 'Đã đặt lịch');
    if (tile.key === 'upcoming') setFrom(today);
    if (tile.key === 'processing')
      setTo(new Date(Date.parse(today) - 86400000).toISOString().slice(0, 10));
  }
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
        {tiles.map((tile) => (
          <button key={tile.key} onClick={() => selectTile(tile)}>
            <span className="a2-summary-icon">
              <UiIcon name={tile.icon} />
            </span>
            <span>
              <span className="a2-time">{bookings.filter(tile.matches).length}</span>
              <span className="a2-summary-label">{tile.label}</span>
              <small>{tile.hint}</small>
            </span>
          </button>
        ))}
      </div>
      <section
        className={'a2-filters' + (filtersOpen ? ' is-open' : '')}
        aria-label="Tìm và lọc booking"
      >
        <div className="a2-search-row">
          <div className="field a2-search-field">
            <label htmlFor="a2-search">Tìm booking</label>
            <div className="a2-search-control">
              <UiIcon name="search" />
              <input
                id="a2-search"
                type="search"
                placeholder="Mã, tên khách"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>
          <div className="field a2-sort">
            <label htmlFor="a2-sort">Sắp xếp theo</label>
            <Select id="a2-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="shoot">Ngày chụp</option>
              <option value="code">Mã booking</option>
            </Select>
          </div>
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
        <div id="a2-filter-options" className="a2-filter-options">
          <p id="a2-status-label" className="a2-filter-label">
            Trạng thái booking
          </p>
          <div role="group" aria-labelledby="a2-status-label" className="a2-statuses">
            {['', ...statuses].map((s) => (
              <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>
                {s || 'Tất cả'}{' '}
                <span className="a2-status-count">
                  {s ? found.filter((b) => b.status === s).length : found.length}
                </span>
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
      {shown.length > 0 &&
        [...groups].map(([day, items]) => (
          <section className="a2-group" key={day} aria-label={dateLabel(day)}>
            <header>
              <h2>{sort === 'code' ? 'Mã booking, mới nhất trước' : dateLabel(day)}</h2>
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
