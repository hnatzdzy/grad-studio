import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  connectCalendar,
  disconnectCalendar,
  getBookingSync,
  getCalendarConnection,
  retryBookingSync,
} from '../../../api/calendarSync.js';
import { useApi } from '../../../api/useApi.js';
import AsyncView from '../../AsyncView.jsx';
import './GoogleCalendar.css';

const PERMISSIONS = 'https://myaccount.google.com/permissions';
// The callback sends the browser back here with ?google-calendar=<result>.
const results = {
  connected: 'Đã kết nối Google Calendar. Lịch chụp đã đặt sẽ tự xuất hiện trong lịch GradStudio.',
  denied:
    'Chưa kết nối: bạn chưa cho phép GradStudio tạo lịch riêng. Bạn có thể kết nối lại bất cứ lúc nào.',
  failed: 'Chưa kết nối được Google Calendar. Vui lòng thử lại sau.',
};

function useAction(action, done) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  async function run() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      done(await action());
    } catch (e) {
      setError(e.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}

export function CalendarConnection() {
  const state = useApi(getCalendarConnection);
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState(() => ({ text: results[params.get('google-calendar')] }));
  useEffect(() => {
    if (!params.has('google-calendar')) return;
    const next = new URLSearchParams(params);
    next.delete('google-calendar');
    setParams(next, { replace: true });
  }, [params, setParams]);
  const { configured, connected, reconnectRequired } = state.data ?? {};
  const action = useAction(connected ? disconnectCalendar : connectCalendar, (result) => {
    if (result.url) return window.location.assign(result.url);
    setNotice({
      text: 'Đã ngắt kết nối. Lịch GradStudio và các sự kiện đã tạo vẫn còn trong Google Calendar nhưng không được cập nhật nữa.',
      revokeFailed: result.revoke === 'failed',
    });
    state.reload();
  });
  // A studio without Google settings offers nothing here.
  if (state.status === 'ready' && !configured) return null;
  return (
    <section className="f7-card gcal" aria-labelledby="gcal-heading">
      <h2 id="gcal-heading">Google Calendar</h2>
      {notice.text && (
        <p role="status" className="gcal-notice">
          {notice.text}
          {notice.revokeFailed && (
            <>
              {' '}
              Chưa thu hồi được quyền trên Google, bạn có thể gỡ quyền tại{' '}
              <a href={PERMISSIONS} target="_blank" rel="noreferrer">
                trang quyền của tài khoản Google (mở tab mới)
              </a>
              .
            </>
          )}
        </p>
      )}
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang kiểm tra kết nối Google Calendar…"
        isEmpty={!state.data}
        emptyMessage="Chưa có thông tin kết nối."
      >
        <p>
          {connected
            ? 'Đã kết nối. GradStudio tự thêm lịch khi bạn đặt cọc thành công, cập nhật khi đổi giờ và xóa khi lịch bị hủy.'
            : reconnectRequired
              ? 'Google không còn cho phép GradStudio cập nhật lịch của bạn. Hãy kết nối lại để tiếp tục.'
              : 'Kết nối một lần để lịch chụp tự xuất hiện trong Google Calendar, trong một lịch riêng tên GradStudio. GradStudio không xem được các lịch khác của bạn.'}
        </p>
        <button
          type="button"
          className={connected ? 'button button-secondary' : 'button'}
          disabled={action.busy}
          onClick={action.run}
        >
          {action.busy
            ? 'Đang xử lý…'
            : connected
              ? 'Ngắt kết nối'
              : reconnectRequired
                ? 'Kết nối lại Google Calendar'
                : 'Kết nối Google Calendar'}
        </button>
        {action.error && (
          <p role="alert" className="field-error">
            {action.error}
          </p>
        )}
      </AsyncView>
    </section>
  );
}

const labels = {
  pending: 'Đang cập nhật lịch này lên Google Calendar…',
  synced: 'Đã có trong lịch GradStudio trên Google Calendar.',
  removed: 'Đã xóa khỏi Google Calendar vì lịch chụp đã hủy.',
  paused: 'Đồng bộ Google Calendar đang tạm dừng.',
  error: 'Chưa cập nhật được Google Calendar. Lịch tại studio vẫn giữ theo booking.',
};

export function BookingCalendarSync({ code }) {
  const load = useCallback(() => getBookingSync(code), [code]);
  const state = useApi(load);
  const heading = useRef(null);
  const [updated, setUpdated] = useState(null);
  const status = (updated ?? state.data)?.status;
  // The worker writes within seconds; check back quietly while the booking is queued.
  useEffect(() => {
    if (status !== 'pending') return;
    let active = true;
    let timer;
    async function poll() {
      try {
        const next = await load();
        if (!active) return;
        if (next.status !== 'pending') return setUpdated(next);
      } catch {
        // Keep the last known status during a background network failure.
      }
      if (active) timer = setTimeout(poll, 5000);
    }
    timer = setTimeout(poll, 5000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [status, load]);
  const retry = useAction(
    () => retryBookingSync(code),
    (next) => {
      // Thử lại disappears on success: keep keyboard focus inside this block.
      if (document.activeElement?.dataset.retry) heading.current?.focus();
      setUpdated(next);
    },
  );
  if (state.status === 'ready' && !status) return null;
  return (
    <aside className="gcal-sync" aria-label="Google Calendar">
      <strong tabIndex={-1} ref={heading}>
        Google Calendar
      </strong>
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải trạng thái Google Calendar…"
        isEmpty={!status}
        emptyMessage="Chưa đồng bộ lịch này."
      >
        <p role="status">{labels[status]}</p>
        {status === 'paused' && (
          <p>
            <Link to="/lich-chup">Kết nối lại ở trang Lịch chụp của tôi</Link> để tiếp tục.
          </p>
        )}
        {status === 'error' && (
          <>
            <button
              type="button"
              className="button button-secondary"
              data-retry="1"
              aria-disabled={retry.busy}
              onClick={retry.run}
            >
              {retry.busy ? 'Đang xử lý…' : 'Thử lại'}
            </button>
            {retry.error && (
              <p role="alert" className="field-error">
                {retry.error}
              </p>
            )}
          </>
        )}
      </AsyncView>
    </aside>
  );
}
