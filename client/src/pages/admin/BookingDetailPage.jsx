import ReceiptActions, { useBookingReceipts } from '../../components/ReceiptActions.jsx';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useApi } from '../../api/useApi.js';
import { getBooking } from '../../api/studio.js';
import AsyncView from '../../components/AsyncView.jsx';
import UiIcon from '../../components/UiIcon.jsx';
import BookingActions from './BookingActions.jsx';
import CancelDialog from './CancelDialog.jsx';
import FinalFileCard from './FinalFileCard.jsx';
import RescheduleDialog from './RescheduleDialog.jsx';
import { dateLabel, dayOf, money, providerName, resourceNames, stamp } from './bookingFormat.js';
import './booking-detail.css';
import './booking-change.css';

// The screen title of the prototype for each shoot type; another type shows its own name.
const shootTitles = {
  'Tốt nghiệp cá nhân': 'Chụp ảnh tốt nghiệp',
  'Kỷ yếu lớp': 'Chụp kỷ yếu lớp',
  'Chân dung CV': 'Chụp chân dung CV',
};

function Card({ id, title, className = '', children }) {
  return (
    <section className={'a3-card ' + className} aria-labelledby={id}>
      <h2 id={id} className="a3-label">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Facts({ rows }) {
  return (
    <dl className="a3-facts">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PaymentPart({ booking, type, label, amount, receipts }) {
  const attempts = booking.payments.filter((p) => p.type === type);
  return (
    <div className="a3-payment">
      <h3>
        <span>{label}</span> <span className="a3-money">{money(amount)}</span>
      </h3>
      {attempts.length ? (
        <ol>
          {attempts.map((p, i) => (
            <li key={p.id}>
              {attempts.length > 1 && <strong>Lần {i + 1}</strong>}
              <span className="a3-badge" data-state={p.status}>
                {p.status}
              </span>
              {p.amount !== amount && <span>Số tiền: {money(p.amount)}</span>}
              <small>Tạo ngày {stamp(p.createdAt)}</small>
              {p.status === 'Chờ thanh toán' && p.expiresAt && (
                <small>Hết hạn ngày {stamp(p.expiresAt)}</small>
              )}
              {p.status !== 'Chờ thanh toán' && p.settledAt && (
                <small>Có kết quả ngày {stamp(p.settledAt)}</small>
              )}
              <ReceiptActions payment={p} state={receipts} />
              {p.lateReceipt && (
                <div className="a3-late-receipt">
                  <span className="a3-badge">Nhận sau hạn</span>
                  <strong>Đã nhận sau hạn: {money(p.lateReceipt.amount)}</strong>
                  <p>{p.lateReceipt.note}</p>
                  <p>Cổng: {providerName(p.lateReceipt.provider)}</p>
                  <p>Mã giao dịch: {p.lateReceipt.transactionId}</p>
                  <p>Giờ nhận: {stamp(p.lateReceipt.receivedAt)}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="a3-caption">Chưa có giao dịch nào.</p>
      )}
    </div>
  );
}

function PaymentCard({ booking }) {
  const receipts = useBookingReceipts(booking);
  const unheld =
    booking.status === 'Chờ cọc 30%' &&
    booking.payments.some((p) => p.type === 'deposit' && p.status === 'Đã thanh toán');
  return (
    <Card id="a3-payments-title" title="Thanh toán" className="a3-payments">
      <p className="a3-total">
        <span>Tổng</span> <span className="a3-money">{money(booking.price)}</span>
      </p>
      <PaymentPart
        receipts={receipts}
        booking={booking}
        type="deposit"
        label="Cọc 30%"
        amount={booking.deposit}
      />
      {unheld && <p className="a3-warning">Cọc đã thanh toán nhưng booking chưa được giữ lịch.</p>}
      <PaymentPart
        receipts={receipts}
        booking={booking}
        type="remaining"
        label="Còn lại"
        amount={booking.remaining}
      />
    </Card>
  );
}

function InfoCard({ booking }) {
  const rows = [
    ['Loại buổi chụp', booking.shootType],
    ['Gói', booking.package],
    ...(booking.headcount ? [['Số người', booking.headcount]] : []),
    ['Ảnh chỉnh', booking.editedPhotos + ' ảnh'],
    ['Dịch vụ thêm', booking.extras?.length ? booking.extras.join(', ') : 'Không có'],
    [
      'Giá chốt',
      <span key="price" className="a3-money a3-price">
        {money(booking.price)}
      </span>,
    ],
  ];
  return (
    <Card id="a3-info-title" title="Thông tin">
      <Facts rows={rows} />
    </Card>
  );
}

function ScheduleCard({ booking }) {
  return (
    <Card id="a3-schedule-title" title="Lịch và phân công">
      {booking.items.length ? (
        <ol className="a3-milestones">
          {booking.items.map((item, index) => {
            const people = resourceNames(booking, item, 'staff');
            const rooms = resourceNames(booking, item, 'room');
            const has = (type) => item.resources.some((id) => id.startsWith(type + ':'));
            return (
              <li key={index}>
                <div>
                  <h3>{item.label}</h3>
                  <p className="a3-time">
                    {item.start.slice(11, 16)}–{item.end.slice(11, 16)}
                  </p>
                  <p className="a3-day">{dateLabel(item.start.slice(0, 10))}</p>
                </div>
                <Facts
                  rows={[
                    [
                      'Người phụ trách',
                      people.length
                        ? people.join(', ')
                        : has('staff')
                          ? 'Chưa có tên'
                          : 'Chưa phân công',
                    ],
                    [
                      'Phòng',
                      rooms.length
                        ? rooms.join(', ')
                        : has('room')
                          ? 'Chưa có tên'
                          : 'Không xếp phòng',
                    ],
                  ]}
                />
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="a3-caption">Chưa có mốc lịch nào.</p>
      )}
    </Card>
  );
}

// The work and photo states exactly as the server reports them (progress), never
// worked out from the date.
function ProgressCard({ booking }) {
  const progress = booking.progress ?? {};
  const job = (status) => status ?? 'Chưa có công việc';
  const rows = [
    ['Chụp ảnh', job(progress.shootStatus)],
    [
      'Ảnh xem trước',
      progress.previewsUploaded === true
        ? 'Đã đăng'
        : progress.previewsUploaded === false
          ? 'Chưa đăng'
          : 'Chưa có thông tin',
    ],
    ['Chỉnh ảnh', job(progress.editStatus)],
    [
      'Số ảnh đã chỉnh',
      progress.editing
        ? progress.editing.done + '/' + progress.editing.total + ' ảnh'
        : 'Chưa có thông tin',
    ],
    ['File cuối', booking.finalFileUrl ? 'Đã gắn link' : 'Chưa gắn link'],
  ];
  return (
    <Card id="a3-progress-title" title="Tiến độ">
      {booking.status === 'Đã hủy' ? (
        <p className="a3-caption">Booking đã hủy, không theo dõi tiến độ.</p>
      ) : (
        <Facts rows={rows} />
      )}
    </Card>
  );
}

function CustomerCard({ booking }) {
  return (
    <Card id="a3-customer-title" title="Khách hàng">
      <p className="a3-customer">
        <span className="a3-avatar" aria-hidden="true">
          {booking.customerName.trim().split(/\s+/).at(-1)?.[0]}
        </span>
        <strong>{booking.customerName}</strong>
      </p>
    </Card>
  );
}

function Detail({ loaded }) {
  const [booking, setBooking] = useState(loaded);
  // A4: the open dialog ('reschedule' or 'cancel') and the message after a change.
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const opener = useRef(null);
  const noticeBox = useRef(null);
  const title = useRef(null);
  const day = dayOf(booking);

  // The button that opened the dialog can be gone or locked once the dialog closes (a
  // cancelled booking has none): focus then goes to the message, or to the screen title
  // after a refusal, not to the top of the page.
  useEffect(() => {
    const button = opener.current;
    if (dialog || !button || (button.isConnected && !button.disabled)) return;
    (notice ? noticeBox : title).current?.focus();
  }, [dialog, notice]);

  const change = {
    booking,
    returnFocus: opener,
    onChange: setBooking,
    onClose: () => setDialog(null),
    onSaved: (next, message) => {
      setBooking(next);
      setNotice(message);
      setDialog(null);
    },
  };
  return (
    <>
      <header className="a3-head">
        <div className="a3-title">
          <h1 ref={title} tabIndex={-1}>
            {shootTitles[booking.shootType] ?? booking.shootType} của {booking.customerName}
          </h1>
          <div className="a3-meta">
            <span className="a3-badge" data-state={booking.status}>
              {booking.status}
            </span>
            <span className="a3-day">{dateLabel(day)}</span>
            <Link
              className="a3-chat-link"
              to={'/admin/hoi-thoai?conversationId=' + encodeURIComponent(booking.conversationId)}
            >
              <UiIcon name="chat" />
              Mở hội thoại
            </Link>
          </div>
        </div>
        <BookingActions
          booking={booking}
          onOpen={(kind, button) => {
            opener.current = button;
            setNotice('');
            setDialog(kind);
          }}
        />
      </header>
      <p
        ref={noticeBox}
        className={notice ? 'a4-notice' : 'visually-hidden'}
        role="status"
        tabIndex={-1}
      >
        {/* The code stays whole when the message wraps. */}
        {notice.split(booking.code).map((part, n) => (
          <Fragment key={n}>
            {n > 0 && <span className="a4-code">{booking.code}</span>}
            {part}
          </Fragment>
        ))}
      </p>
      {dialog === 'reschedule' && <RescheduleDialog {...change} />}
      {dialog === 'cancel' && <CancelDialog {...change} />}
      {/* This source order is the reading order on a narrow screen; from 80rem the grid
          puts the payments, the customer and the files in a second column. */}
      <div className="a3-columns">
        <PaymentCard booking={booking} />
        <div className="a3-main">
          <InfoCard booking={booking} />
          <ScheduleCard booking={booking} />
          <ProgressCard booking={booking} />
        </div>
        <CustomerCard booking={booking} />
        <FinalFileCard booking={booking} onChange={setBooking} />
      </div>
    </>
  );
}

function Loading() {
  return (
    <div className="a3-loading" role="status">
      <p>Đang tải chi tiết booking…</p>
      <div aria-hidden="true" />
      <div aria-hidden="true" />
      <div aria-hidden="true" />
    </div>
  );
}

export default function BookingDetailPage() {
  const { code } = useParams();
  const load = useCallback(() => getBooking(code), [code]);
  const state = useApi(load);
  // 404: no such code. 400 on the code field: not a booking code at all.
  const missing =
    state.status === 'error' && (state.error.status === 404 || !!state.error.fields?.code);
  const booking = state.data?.booking;
  return (
    <section className="a3">
      <nav className="a3-breadcrumb" aria-label="Đường dẫn">
        <ol>
          <li>
            <Link to="/admin/booking">Booking</Link>
          </li>
          <li aria-current="page">
            <UiIcon name="chevron" />
            {code}
          </li>
        </ol>
      </nav>
      {!booking && <h1>{missing ? 'Không tìm thấy booking' : 'Booking ' + code}</h1>}
      {missing ? (
        <div className="a3-card a3-missing" role="alert">
          <p>
            {state.error.status === 404
              ? 'Không có booking mã ' + code + '.'
              : state.error.fields.code}
          </p>
          <Link className="button" to="/admin/booking">
            Về danh sách booking
          </Link>
        </div>
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingView={<Loading />}
          isEmpty={state.status === 'ready' && !booking}
          emptyMessage="Booking chưa có dữ liệu."
        >
          {booking && <Detail key={booking.code} loaded={booking} />}
        </AsyncView>
      )}
    </section>
  );
}
