import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { paymentContext, submitPaymentResult, sandboxUrl } from '../../api/payments.js';
import GatewayReturnPage from './GatewayReturnPage.jsx';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useViewToken } from '../../components/customer/useViewToken.js';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import {
  ActionError,
  F7Frame,
  Missing,
  ReminderList,
  Status,
  money,
  paid,
  paymentId,
  when,
} from '../../components/customer/bookings/BookingParts.jsx';

function PaymentInfo({ payment, booking }) {
  return (
    <section className="f7-card">
      <h2>Thông tin thanh toán</h2>
      <Status>{booking.status}</Status>
      <dl className="f7-rows">
        <div>
          <dt>Booking</dt>
          <dd>
            <Link className="f7-booking-link" to={`/lich-chup/${booking.code}`}>
              {booking.code}
            </Link>
          </dd>
        </div>
        <div>
          <dt>Gói</dt>
          <dd>{booking.package}</dd>
        </div>
        <div>
          <dt>Mã khoản thanh toán</dt>
          <dd>{payment.id}</dd>
        </div>
        <div>
          <dt>Nội dung</dt>
          <dd>{payment.type === 'deposit' ? 'Cọc 30%' : 'Còn lại 70%'}</dd>
        </div>
        <div>
          <dt>Số tiền</dt>
          <dd className="f7-time">{money(payment.amount)}</dd>
        </div>
        <div>
          <dt>Trạng thái khoản tiền</dt>
          <dd>
            <Status>{payment.status}</Status>
          </dd>
        </div>
        <div>
          <dt>Hết hạn</dt>
          <dd>{when(payment.expiresAt)}</dd>
        </div>
        {payment.settledAt && (
          <div>
            <dt>Ghi nhận kết quả</dt>
            <dd>{when(payment.settledAt)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function usePaymentData(id) {
  const valid = paymentId.test(id);
  const load = useCallback(() => (valid ? paymentContext(id) : Promise.resolve(null)), [id, valid]);
  return { ...useBookingData(load), valid };
}

export default function TestPaymentPage() {
  const { id = '' } = useParams();
  const state = usePaymentData(id);
  const { user } = useAuth();
  const { key } = useLocation();
  const navigate = useNavigate();
  const view = useViewToken(key);
  const lock = useRef(null);
  const [action, setAction] = useState(null);
  const current = action?.key === key && action?.user === user ? action : null;
  const sending = current?.sending ?? false;
  const p = state.data?.payment;
  const b = state.data?.booking;
  const otherPaid = b?.payments.some(
    (a) => a.id !== id && a.type === p?.type && a.status === 'Đã thanh toán',
  );

  useEffect(
    () => () => {
      lock.current?.abort();
      lock.current = null;
    },
    [id, key, user],
  );
  // One refresh at the stored deadline, never a fabricated local payment outcome.
  useEffect(() => {
    if (!p || p.status !== 'Chờ thanh toán' || sending) return;
    const delay = Date.parse(p.expiresAt) - Date.now() + 20;
    // APP_NOW may hold the business clock in October. The server expires payments;
    // a past wall-clock deadline must not start an immediate reload loop.
    if (delay <= 0) return;
    const timer = setTimeout(state.reload, delay);
    return () => clearTimeout(timer);
  }, [p, sending, state.reload]);

  async function settle(outcome) {
    if (
      lock.current ||
      !p ||
      p.status !== 'Chờ thanh toán' ||
      otherPaid ||
      state.data?.provider !== 'mock'
    )
      return;
    const claim = view.capture();
    const controller = new AbortController();
    lock.current = controller;
    setAction({ key, user, sending: true, error: null });
    try {
      await submitPaymentResult(id, outcome, controller.signal);
      if (view.isCurrent(claim)) navigate(`/ket-qua-thanh-toan/${id}`);
    } catch (error) {
      if (error.name === 'AbortError' || !view.isCurrent(claim)) return;
      if ([402, 409].includes(error.status)) {
        navigate(`/ket-qua-thanh-toan/${id}`, { state: { paymentId: id, message: error.message } });
      } else {
        setAction({ key, user, sending: false, error });
        // A network error is not proof the POST failed: read before offering any new action.
        state.reload();
      }
    } finally {
      if (lock.current === controller) lock.current = null;
    }
  }

  const provider = state.data?.provider;
  const sandboxName = provider === 'zalopay' ? 'ZaloPay sandbox' : 'VNPay sandbox';
  return (
    <F7Frame
      back
      title={provider === 'mock' ? 'Thanh toán thử' : 'Tiếp tục thanh toán'}
      description="Số tiền và trạng thái khoản thanh toán được lấy từ studio."
    >
      {state.data?.provider === 'mock' && (
        <p className="f7-alert" role="note">
          Đây là trang thanh toán thử. Không cần nhập thẻ và không có tiền thật được chuyển. Bạn
          chọn kết quả để gửi tới hệ thống.
        </p>
      )}
      {!state.valid ? (
        <Missing noun="khoản thanh toán" />
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingMessage="Đang tải khoản thanh toán…"
          isEmpty={state.status === 'ready' && !p}
          emptyMessage="Chưa có khoản thanh toán nào. Hãy chọn booking trong lịch của bạn."
        >
          {p && (
            <div className="f7-grid">
              <PaymentInfo payment={p} booking={b} />
              <section className="f7-card" aria-labelledby="test-outcome-title">
                <h2 id="test-outcome-title">
                  {state.data?.provider === 'mock'
                    ? 'Chọn kết quả thanh toán thử'
                    : 'Cổng thanh toán'}
                </h2>
                <ActionError id="payment-outcome-error" error={current?.error} />
                {p.status !== 'Chờ thanh toán' ? (
                  <>
                    <p>Khoản này đã có kết quả, không gửi lại lần nữa.</p>
                    <Link className="cu-button" to={`/ket-qua-thanh-toan/${id}`}>
                      Xem kết quả thanh toán
                    </Link>
                  </>
                ) : otherPaid ? (
                  <>
                    <p className="f7-alert">
                      Phần tiền này đã được trả bằng khoản khác. Khoản {p.id} vẫn ở trạng thái{' '}
                      {p.status}; bạn không cần trả thêm.
                    </p>
                    <Link className="cu-button" to={`/lich-chup/${b.code}`}>
                      Xem lịch sử booking
                    </Link>
                  </>
                ) : provider === 'vnpay' || provider === 'zalopay' ? (
                  sandboxUrl(state.data.redirectUrl, provider) ? (
                    <>
                      <p>
                        Tiếp tục khoản này tại {sandboxName}. Trạng thái chỉ đổi sau khi studio xác
                        minh kết quả.
                      </p>
                      <div className="f7-actions">
                        <button
                          type="button"
                          className="cu-button"
                          onClick={() => window.location.assign(state.data.redirectUrl)}
                        >
                          Mở {sandboxName}
                        </button>
                        {provider === 'zalopay' && state.data.confirmationUrl && (
                          <Link
                            className="cu-button cu-button-outline"
                            to={state.data.confirmationUrl}
                          >
                            Kiểm tra thanh toán
                          </Link>
                        )}
                      </div>
                    </>
                  ) : (
                    <p>
                      Chưa có đường dẫn thanh toán cho khoản này. Hãy mở chi tiết booking để kiểm
                      tra trạng thái.
                    </p>
                  )
                ) : state.data?.provider === 'mock' ? (
                  <>
                    <p className="f7-small">
                      Trên cổng thật, ngân hàng trả về một trong hai kết quả này. Trạng thái booking
                      chỉ đổi khi server xác nhận.
                    </p>
                    <div className="f7-stack" role="group" aria-label="Kết quả thanh toán thử">
                      <button
                        type="button"
                        className="cu-button"
                        disabled={sending}
                        aria-describedby={current?.error ? 'payment-outcome-error' : undefined}
                        onClick={() => settle('success')}
                      >
                        Thanh toán thành công
                      </button>
                      <button
                        type="button"
                        className="cu-button cu-button-outline"
                        disabled={sending}
                        aria-describedby={current?.error ? 'payment-outcome-error' : undefined}
                        onClick={() => settle('failure')}
                      >
                        Thanh toán thất bại
                      </button>
                    </div>
                    {sending && <p role="status">Đang xử lý thanh toán…</p>}
                  </>
                ) : (
                  <p>Chưa xác định được cổng thanh toán. Hãy thử tải lại.</p>
                )}
              </section>
            </div>
          )}
        </AsyncView>
      )}
    </F7Frame>
  );
}

export function PaymentResultPage() {
  const { id = '' } = useParams();
  return id ? <StoredPaymentResultPage /> : <GatewayReturnPage />;
}

function StoredPaymentResultPage() {
  const { id = '' } = useParams();
  const state = usePaymentData(id);
  const location = useLocation();
  const p = state.data?.payment;
  const b = state.data?.booking;
  const success = p?.status === 'Đã thanh toán';
  const retained = success && p.type === 'deposit' && b.status === 'Chờ cọc 30%';
  const cancelled = success && b.status === 'Đã hủy';
  const ours = location.state?.paymentId === id;
  // The customer pressed cancel at the gateway (GatewayReturnPage): no generic failure wording.
  const gaveUp = ours && location.state.cancelledByCustomer && p?.status === 'Thất bại';
  const heading = retained
    ? 'Đã nhận cọc, lịch chưa được giữ'
    : cancelled
      ? 'Booking đã hủy, khoản tiền đã được ghi nhận'
      : success
        ? 'Thanh toán thành công'
        : gaveUp
          ? 'Bạn đã hủy thanh toán'
          : p?.status === 'Thất bại'
            ? 'Thanh toán chưa thành công'
            : 'Chưa có kết quả thanh toán';
  const message = !ours
    ? null
    : gaveUp
      ? p.type === 'deposit' && b.status === 'Chờ cọc 30%'
        ? 'Bạn đã hủy thanh toán. Lịch chưa được giữ.'
        : p.type === 'remaining' && !paid(b, 'remaining')
          ? 'Bạn đã hủy thanh toán. Phần còn lại chưa được thanh toán.'
          : 'Bạn đã hủy lần thanh toán này.'
      : location.state.message;
  return (
    <F7Frame
      back
      title="Kết quả thanh toán"
      description="Kết quả dưới đây được đọc lại từ hệ thống, kể cả khi bạn tải lại trang."
    >
      {!state.valid ? (
        <Missing noun="khoản thanh toán" />
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingMessage="Đang xác nhận kết quả thanh toán…"
          isEmpty={state.status === 'ready' && !p}
          emptyMessage="Chưa có dữ liệu kết quả thanh toán."
        >
          {p && (
            <div className="f7-grid">
              <div className="f7-stack">
                <PaymentInfo payment={p} booking={b} />
                <section className="f7-card">
                  <h2>Nhắc lịch sau thanh toán</h2>
                  <ReminderList reminders={state.data.reminders} code={b.code} />
                </section>
              </div>
              <section className="f7-card">
                <h2>{heading}</h2>
                <div
                  className={`f7-alert ${success && !retained && !cancelled ? 'is-success' : (p.status === 'Thất bại' && !gaveUp) || cancelled ? 'is-danger' : ''}`}
                >
                  {message && <p>{message}</p>}
                  <p>
                    Khoản thanh toán: {p.status}. Booking {b.code}: {b.status}.
                  </p>
                  {retained && (
                    <p>
                      Tiền cọc được giữ cho booking. Studio cần đổi sang lịch trống; bạn không thanh
                      toán cọc lần nữa và chưa có lịch được giữ.
                    </p>
                  )}
                  {cancelled && (
                    <p>Booking vẫn đã hủy. Hãy liên hệ studio để xử lý hoàn tiền ngoài hệ thống.</p>
                  )}
                  {success && p.type === 'remaining' && !cancelled && (
                    <p>
                      Phần còn lại đã thanh toán. Booking chỉ hoàn thành khi bạn nhận ảnh theo kết
                      quả từ studio.
                    </p>
                  )}
                  {p.status === 'Thất bại' && (
                    <p>
                      Bạn có thể tạo khoản thanh toán mới từ chi tiết booking. Lịch sử lần này vẫn
                      được giữ.
                    </p>
                  )}
                </div>
                <div className="f7-actions">
                  <Link className="cu-button" to={`/lich-chup/${b.code}`}>
                    Xem chi tiết booking
                  </Link>
                  {p.status === 'Chờ thanh toán' && !paid(b, p.type) && (
                    <Link className="cu-button cu-button-outline" to={`/thanh-toan-thu/${id}`}>
                      Tiếp tục thanh toán
                    </Link>
                  )}
                  <Link className="cu-button cu-button-outline" to="/thong-bao">
                    Xem thông báo nhắc lịch
                  </Link>
                  <Link className="cu-button cu-button-outline" to={`/chon-anh/${b.code}`}>
                    Chọn ảnh
                  </Link>
                  <Link className="cu-button cu-button-outline" to={`/nhan-anh/${b.code}`}>
                    Xem tiến độ nhận ảnh
                  </Link>
                </div>
              </section>
            </div>
          )}
        </AsyncView>
      )}
    </F7Frame>
  );
}
