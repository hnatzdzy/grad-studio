import { useState, useEffect, useCallback } from 'react';
import {
  calendarSettings,
  connectCalendar,
  disconnectCalendar,
  getInvitation,
  retryInvitation,
} from '../api/calendarInvitations.js';
import { useApi } from '../api/useApi.js';
import AsyncView from './AsyncView.jsx';

function CalendarAction({ label, action, reload }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function perform() {
    setBusy(true);
    setError('');
    try {
      const result = await action();
      if (result.url) window.location.assign(result.url);
      else reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button type="button" className="button button-secondary" disabled={busy} onClick={perform}>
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
  const connected = state.data?.connected;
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
          {connected
            ? 'Đã kết nối. Studio gửi lời mời khi lịch chụp được xác nhận. Ngắt kết nối sẽ tạm dừng cập nhật, các sự kiện đã gửi vẫn còn.'
            : state.data?.configured
              ? 'Kết nối lịch của studio để mời khách khi đặt lịch và báo khi đổi giờ hoặc hủy.'
              : 'Chưa cấu hình Google Calendar trên máy chủ.'}
        </p>
        {state.data?.configured && (
          <CalendarAction
            label={connected ? 'Ngắt kết nối' : 'Kết nối Google Calendar'}
            action={connected ? disconnectCalendar : connectCalendar}
            reload={state.reload}
          />
        )}
      </AsyncView>
    </section>
  );
}
const labels = {
  sent: 'Đã gửi lời mời',
  pending: 'Đang chờ cập nhật lời mời',
  cancelled: 'Đã hủy lời mời',
  error: 'Chưa cập nhật được lời mời. Lịch tại studio vẫn giữ theo thông tin booking.',
};
export function BookingInvitation({ code }) {
  const load = useCallback(() => getInvitation(code), [code]);
  const state = useApi(load);
  const status = state.data?.status;
  const reload = state.reload;
  useEffect(() => {
    if (status !== 'pending') return;
    const timer = setTimeout(reload, 10000);
    return () => clearTimeout(timer);
  }, [status, reload]);
  if (state.status === 'ready' && !status) return null;
  return (
    <aside aria-label="Lời mời Google Calendar">
      <strong>Google Calendar</strong>
      <AsyncView
        {...state}
        onRetry={reload}
        loadingMessage="Đang tải lời mời…"
        isEmpty={!status}
        emptyMessage="Chưa có lời mời."
      >
        <p role="status">{labels[status]}</p>
        {status === 'sent' && <p>Bạn có thể xác nhận tham dự trong email mời của studio.</p>}
        {status === 'error' && (
          <CalendarAction label="Thử lại" action={() => retryInvitation(code)} reload={reload} />
        )}
      </AsyncView>
    </aside>
  );
}
