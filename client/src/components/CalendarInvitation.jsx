import { useState, useEffect, useCallback, useRef } from 'react';
import {
  calendarSettings,
  connectCalendar,
  disconnectCalendar,
  getInvitation,
  retryInvitation,
} from '../api/calendarInvitations.js';
import { useApi } from '../api/useApi.js';
import './CalendarInvitation.css';
import AsyncView from './AsyncView.jsx';

function CalendarAction({ label, action, reload, successFocusRef }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  async function perform(event) {
    if (inFlight.current) return;
    const trigger = event.currentTarget;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await action();
      if (result.url) window.location.assign(result.url);
      else {
        // Retry disappears on success. Only move focus if it is still on that button.
        if (document.activeElement === trigger) successFocusRef?.current?.focus();
        reload();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        type="button"
        className="button button-secondary"
        disabled={busy && !successFocusRef}
        aria-disabled={successFocusRef ? busy : undefined}
        onClick={perform}
      >
        {busy ? 'Đang xử lý…' : label}
      </button>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
export function CalendarSettings() {
  const state = useApi(calendarSettings);
  const { connected, configured, recipientConfigured, reconnectRequired, needsAttention } =
    state.data ?? {};
  return (
    <section className="settings-card" aria-labelledby="studio-calendar">
      <h2 className="card-label" id="studio-calendar">
        Google Calendar
      </h2>
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang kiểm tra kết nối…"
        isEmpty={!state.data}
        emptyMessage="Chưa có thông tin kết nối."
      >
        <p className="card-note">
          {!configured
            ? 'Chưa cấu hình Google Calendar trên máy chủ.'
            : reconnectRequired
              ? 'Cần kết nối lại Google Calendar. Sau khi kết nối đúng tài khoản studio, các lời mời đang chờ sẽ tiếp tục được xử lý.'
              : connected
                ? 'Đã kết nối. Ngắt kết nối sẽ tạm dừng cập nhật, các sự kiện đã gửi vẫn còn.'
                : 'Kết nối lịch của studio để quản lý lời mời.'}
        </p>
        {configured && !recipientConfigured && (
          <p className="card-note">
            Chưa cấu hình người nhận được duyệt. Studio đang tạm dừng gửi lời mời.
          </p>
        )}
        {connected && recipientConfigured && (
          <p className="card-note">Studio chỉ gửi lời mời cho người nhận đã được duyệt.</p>
        )}
        {needsAttention && (
          <p className="card-note">
            Có lời mời cần kiểm tra. Hãy kiểm tra sự kiện trên lịch gốc và tài khoản studio đã kết
            nối.
          </p>
        )}
        {configured && (
          <CalendarAction
            label={
              connected
                ? 'Ngắt kết nối'
                : reconnectRequired
                  ? 'Kết nối lại Google Calendar'
                  : 'Kết nối Google Calendar'
            }
            action={connected ? disconnectCalendar : connectCalendar}
            reload={state.reload}
          />
        )}
      </AsyncView>
    </section>
  );
}
const labels = {
  paused: 'Studio đang tạm dừng cập nhật lời mời. Vui lòng theo dõi lịch trong booking.',
  attention:
    'Studio cần kiểm tra sự kiện trên Google Calendar. Vui lòng theo dõi lịch trong booking.',
  sent: 'Đã gửi lời mời',
  pending: 'Đang chờ cập nhật lời mời',
  cancelled: 'Đã hủy lời mời',
  error: 'Chưa cập nhật được lời mời. Lịch tại studio vẫn giữ theo thông tin booking.',
};
export function BookingInvitation({ code }) {
  const load = useCallback(() => getInvitation(code), [code]);
  const state = useApi(load);
  const heading = useRef(null);
  const [updated, setUpdated] = useState(null);
  const status = (updated ?? state.data)?.status;
  useEffect(() => {
    if (status !== 'pending') return;
    let active = true;
    let timer;
    async function poll() {
      try {
        const next = await load();
        if (!active) return;
        if (next.status !== 'pending') {
          setUpdated(next);
          return;
        }
      } catch {
        // Keep the last known status during a background network failure.
      }
      if (active) timer = setTimeout(poll, 10000);
    }
    timer = setTimeout(poll, 10000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [status, load]);
  function retried() {
    setUpdated({ status: 'pending' });
  }
  if (state.status === 'ready' && !status) return null;
  return (
    <aside aria-label="Lời mời Google Calendar">
      <strong tabIndex={-1} ref={heading}>
        Google Calendar
      </strong>
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải lời mời…"
        isEmpty={!status}
        emptyMessage="Chưa có lời mời."
      >
        <p role="status">{labels[status]}</p>
        {status === 'sent' && <p>Bạn có thể xác nhận tham dự trong email mời của studio.</p>}
        {status === 'error' && (
          <CalendarAction
            label="Thử lại"
            action={() => retryInvitation(code)}
            reload={retried}
            successFocusRef={heading}
          />
        )}
      </AsyncView>
    </aside>
  );
}
