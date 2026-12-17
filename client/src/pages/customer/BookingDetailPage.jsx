import ReceiptActions, { useBookingReceipts } from '../../components/ReceiptActions.jsx';
import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { bookingContext } from '../../api/customerBookings.js';
import { getGallery } from '../../api/gallery.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import { usePaymentStart } from '../../components/customer/bookings/usePaymentStart.js';
import { usePendingPaymentRefresh } from '../../components/customer/bookings/usePendingPaymentRefresh.js';
import PaymentProviderDialog from '../../components/customer/bookings/PaymentProviderDialog.jsx';
import BookingReview from '../../components/customer/bookings/BookingReview.jsx';
import { CalendarSyncButton } from '../../components/customer/bookings/GoogleCalendar.jsx';
import {
  ActionError,
  DepositHoldNotice,
  F7Frame,
  Milestones,
  Missing,
  Prices,
  PaymentRetryNotice,
  Progress,
  ReminderList,
  Status,
  bookingCode,
  money,
  paid,
  when,
} from '../../components/customer/bookings/BookingParts.jsx';

function PaymentActions({ booking, gallery, onRefresh }) {
  const refreshError = usePendingPaymentRefresh(booking, onRefresh);
  const payment = usePaymentStart(booking.code);
  const depositPaid = paid(booking, 'deposit');
  const canDeposit = booking.status === 'Chờ cọc 30%' && !depositPaid;
  const type = canDeposit ? 'deposit' : 'remaining';
  const canRemaining =
    booking.status === 'Đã đặt lịch' &&
    depositPaid &&
    !paid(booking, 'remaining') &&
    (booking.progress?.canPayRemaining ?? gallery?.canPayRemaining) === true;
  const canPay = canDeposit || canRemaining;
  const pending = canPay
    ? booking.payments.findLast((p) => p.type === type && p.status === 'Chờ thanh toán')
    : null;
  return (
    <>
      <Prices booking={booking} />
      <DepositHoldNotice booking={booking} />
      <ActionError error={payment.error} id="booking-payment-error" />
      <PaymentRetryNotice booking={booking} type={type} />
      {refreshError && (
        <div className="f7-alert" role="alert">
          <p>Chưa kiểm tra được trạng thái thanh toán. {refreshError.message}</p>
          <button type="button" className="cu-button cu-button-outline" onClick={onRefresh}>
            Thử lại
          </button>
        </div>
      )}
      {payment.choice && <PaymentProviderDialog choice={payment.choice} booking={booking} />}
      <div className="f7-actions">
        {pending ? (
          <Link className="cu-button" to={`/thanh-toan-thu/${pending.id}`}>
            Tiếp tục khoản thanh toán {pending.id}
          </Link>
        ) : (
          canPay && (
            <button
              type="button"
              className="cu-button"
              disabled={payment.status === 'starting'}
              aria-describedby={payment.error ? 'booking-payment-error' : undefined}
              onClick={() => payment.start(type)}
            >
              {payment.status === 'starting'
                ? 'Đang mở trang thanh toán…'
                : canDeposit
                  ? `Thanh toán cọc 30% (${money(booking.deposit)})`
                  : `Thanh toán 70% (${money(booking.remaining)})`}
            </button>
          )
        )}
        {payment.error && (
          <button type="button" className="cu-button cu-button-outline" onClick={onRefresh}>
            Tải lại trạng thái
          </button>
        )}
        {booking.status !== 'Đã hủy' && (
          <>
            <Link className="cu-button cu-button-outline" to={`/chon-anh/${booking.code}`}>
              {/* After the 70 % the choice is locked: the page only shows it. */}
              {paid(booking, 'remaining') || booking.status === 'Hoàn thành'
                ? 'Xem ảnh đã chọn'
                : 'Chọn ảnh cần chỉnh'}
            </Link>
            <Link className="cu-button cu-button-outline" to={`/nhan-anh/${booking.code}`}>
              Xem tiến độ nhận ảnh
            </Link>
          </>
        )}
      </div>
      {booking.status !== 'Đã hủy' && !canPay && (
        <p className="f7-small">
          {paid(booking, 'remaining')
            ? 'Đã thanh toán đủ.'
            : booking.progress?.canPayRemaining === false
              ? 'Chưa thể thanh toán 70%. Cần hoàn thành việc Chụp ảnh, trả cọc và lưu lựa chọn ảnh.'
              : (gallery?.payRemainingNotice ??
                'Chưa có thông tin ảnh để xác định bước thanh toán 70%.')}
        </p>
      )}
    </>
  );
}

function PaymentHistory({ booking }) {
  const receipts = useBookingReceipts(booking);
  return (
    <>
      {[
        ['deposit', 'Cọc 30%'],
        ['remaining', 'Còn lại 70%'],
      ].map(([type, label]) => {
        const attempts = booking.payments.filter((p) => p.type === type);
        return (
          <section className="f7-stack" key={type}>
            <h3>{label}</h3>
            {!attempts.length ? (
              <p className="async-empty">Chưa có lần thanh toán nào.</p>
            ) : (
              <ol className="f7-payments">
                {attempts.map((p) => (
                  <li key={p.id}>
                    <div className="f7-row-head">
                      <strong>
                        {p.id}: {money(p.amount)}
                      </strong>
                      <Status>{p.status}</Status>
                    </div>
                    <p className="f7-small">Tạo lúc {when(p.createdAt)}</p>
                    <p className="f7-small">Hết hạn {when(p.expiresAt)}</p>
                    {p.settledAt && (
                      <p className="f7-small">Ghi nhận kết quả {when(p.settledAt)}</p>
                    )}
                    {booking.status === 'Đã hủy' && p.status === 'Chờ thanh toán' ? (
                      <p className="f7-small">
                        Booking đã hủy; không tiếp tục khoản thanh toán này.
                      </p>
                    ) : (
                      <Link
                        className="cu-back cu-back-always"
                        to={
                          p.status === 'Chờ thanh toán'
                            ? `/thanh-toan-thu/${p.id}`
                            : `/ket-qua-thanh-toan/${p.id}`
                        }
                      >
                        {p.status === 'Chờ thanh toán' ? 'Mở khoản thanh toán' : 'Xem kết quả'} →
                      </Link>
                    )}
                    <ReceiptActions payment={p} state={receipts} />
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
    </>
  );
}

// Mount only after the booking ownership check and its core data have succeeded.
// Gallery retries cannot reload or erase the booking, reminders or payment history.
function BookingDetail({ booking: b, reminders, onRefresh }) {
  const loadGallery = useCallback(() => getGallery(b.code), [b.code]);
  const galleryState = useBookingData(loadGallery);
  const gallery = galleryState.data?.gallery;
  return (
    <>
      <div className="f7-row-head">
        <h2>{b.package}</h2>
        <Status>{b.status}</Status>
      </div>
      <div className="f7-grid">
        <div className="f7-stack">
          <section className="f7-card">
            <h2>Lịch đã thống nhất</h2>
            <p>{b.shootType}</p>
            <div className="f7-link-bar">
              <div className="f7-link-row">
                <CalendarSyncButton key={b.code} code={b.code} bookingStatus={b.status} />
              </div>
            </div>
            <Milestones booking={b} />
            <dl className="f7-rows">
              <div>
                <dt>Ảnh chỉnh</dt>
                <dd>{b.editedPhotos} ảnh</dd>
              </div>
              {b.headcount && (
                <div>
                  <dt>Số người</dt>
                  <dd>{b.headcount}</dd>
                </div>
              )}
              <div>
                <dt>Dịch vụ thêm đã chốt</dt>
                <dd>{b.extras.length ? b.extras.join(', ') : 'Không có'}</dd>
              </div>
            </dl>
            <Link
              className="cu-back cu-back-always"
              to={`/chat?conversationId=${encodeURIComponent(b.conversationId)}`}
            >
              Xem lại tư vấn hoặc nhắn studio →
            </Link>
          </section>
          <section className="f7-card">
            <h2>Tiến trình ảnh</h2>
            <AsyncView
              {...galleryState}
              onRetry={galleryState.reload}
              loadingMessage="Đang tải thông tin ảnh…"
              isEmpty={!gallery}
              emptyMessage="Chưa có dữ liệu thư viện ảnh."
            >
              {gallery && <Progress booking={b} gallery={gallery} />}
            </AsyncView>
          </section>
          <section className="f7-card">
            <h2>Nhắc lịch</h2>
            <ReminderList reminders={reminders} code={b.code} />
          </section>
        </div>
        <div className="f7-stack">
          <section className="f7-card">
            <h2>Thanh toán</h2>
            <PaymentActions booking={b} gallery={gallery} onRefresh={onRefresh} />
          </section>
          <section className="f7-card">
            <h2>Lịch sử thanh toán</h2>
            <PaymentHistory booking={b} />
          </section>
        </div>
      </div>
      {b.status !== 'Đã hủy' && <BookingReview key={b.code} booking={b} />}
    </>
  );
}

export default function BookingDetailPage() {
  const { code = '' } = useParams();
  const valid = bookingCode.test(code);
  const load = useCallback(
    () => (valid ? bookingContext(code) : Promise.resolve(null)),
    [code, valid],
  );
  const state = useBookingData(load);
  const b = state.data?.booking;
  return (
    <F7Frame
      back
      title={`Booking ${code}`}
      description="Lịch đã thống nhất, các khoản thanh toán và tiến độ của bạn."
    >
      {!valid ? (
        <Missing noun="booking" />
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingMessage="Đang tải chi tiết booking…"
          isEmpty={state.status === 'ready' && !b}
          emptyMessage="Chưa có dữ liệu booking."
        >
          {b && (
            <BookingDetail booking={b} reminders={state.data.reminders} onRefresh={state.reload} />
          )}
        </AsyncView>
      )}
    </F7Frame>
  );
}
