import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import {
  confirmCalendar,
  connectCalendar,
  disconnectCalendar,
  getBookingSync,
  getCalendarConnection,
  retryBookingSync,
} from '../../../api/calendarSync.js';
import { useApi } from '../../../api/useApi.js';
import { keepDialogTabFocus } from '../../keepDialogTabFocus.js';
import { useViewToken } from '../useViewToken.js';
import calendarLogo from '../../../assets/google/google-calendar.png';
import './GoogleCalendar.css';

const PERMISSIONS = 'https://myaccount.google.com/permissions';
const CALENDAR = 'https://calendar.google.com/calendar/r';
const DEPOSIT_WAIT = 'Sẽ tự thêm sau khi đặt cọc thành công và lịch được xác nhận.';

// The callback sends the browser back with ?google-calendar=<result>. `confirm` means Google
// agreed and the page must now complete the connection with the signed-in customer. `connected`
// is shown only after confirm answered; an address alone never says the connection worked.
const FROM_ADDRESS = ['denied', 'failed'];
const results = {
  connected: {
    tone: 'success',
    text: 'Đã kết nối Google Calendar. Lịch chụp đã đặt sẽ tự xuất hiện trong lịch GradStudio.',
  },
  denied: {
    tone: 'danger',
    text: 'Chưa kết nối: bạn chưa cho phép GradStudio tạo lịch riêng. Bạn có thể kết nối lại bất cứ lúc nào.',
  },
  failed: { tone: 'danger', text: 'Chưa kết nối được Google Calendar. Vui lòng thử lại sau.' },
};
const CONFIRMING = { text: 'Đang hoàn tất kết nối Google Calendar…' };
const EXPIRED = 'Phiên kết nối đã hết hạn hoặc đã được dùng. Vui lòng kết nối lại.';

// Tells every calendar link on the page that the connection changed.
const calendarChanged = new EventTarget();
// One confirm per page load, also when React starts the effect twice in development.
let confirming = null;
function confirmOnce() {
  confirming ??= confirmCalendar()
    .then((answer) => {
      calendarChanged.dispatchEvent(new Event('changed'));
      return answer;
    })
    .finally(() => {
      confirming = null;
    });
  return confirming;
}

// What the link beside the map link says, from the connection and this booking's sync status.
const labels = {
  loading: 'Đang kiểm tra…',
  unknown: 'Kiểm tra Google Calendar',
  off: 'Kết nối Google Calendar',
  reconnect: 'Kết nối lại Google Calendar',
  waiting: 'Sẽ đồng bộ sau khi đặt cọc',
  idle: 'Google Calendar đã kết nối',
  syncing: 'Đang đồng bộ…',
  synced: 'Xem trên Google Calendar',
  error: 'Thử lại đồng bộ',
};
// A shape after the words, so the state never depends on colour alone.
const marks = { syncing: 'spin', synced: 'check', error: 'alert', reconnect: 'alert' };

function kindOf(state, data, bookingStatus) {
  if (state.status === 'loading') return 'loading';
  if (state.status === 'error' || !data) return 'unknown';
  const { connection, sync } = data;
  if (connection.reconnectRequired) return 'reconnect';
  if (!connection.connected) return 'off';
  if (sync.status === 'pending') return 'syncing';
  if (sync.status === 'synced') return 'synced';
  if (sync.status === 'error' || sync.status === 'paused') return 'error';
  return bookingStatus === 'Chờ cọc 30%' ? 'waiting' : 'idle';
}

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
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function Mark({ kind }) {
  return (
    <svg
      className={`gcal-mark is-${kind}`}
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'check' && <path d="m3 8.5 3.2 3.2L13 4.5" />}
      {kind === 'alert' && <path d="M8 3.5v5.5M8 12.4v.1" />}
      {kind === 'spin' && <path d="M8 2.5a5.5 5.5 0 1 0 5.5 5.5" />}
    </svg>
  );
}

function Close({ onClick }) {
  return (
    <button type="button" className="f7-provider-close" aria-label="Đóng" onClick={onClick}>
      <svg
        aria-hidden="true"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
  );
}

function ErrorLine({ error }) {
  return (
    error && (
      <p role="alert" className="field-error">
        {error}
      </p>
    )
  );
}

function CalendarDialog({ kind, bookingStatus, code, onClose, onRetry, onChanged, onReload }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const titleId = useId();
  const { key } = useLocation();
  const view = useViewToken(key);
  const attempt = useRef(null);
  // After disconnecting, the dialog keeps its answer even though the data reloads behind it.
  const [result, setResult] = useState(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  // The consent page is opened only while this dialog is open, on this page, for this session:
  // closing the dialog, leaving the page or signing out drops the answer.
  useEffect(
    () => () => {
      attempt.current?.controller.abort();
      attempt.current = null;
    },
    [],
  );
  const connect = useAction(
    async () => {
      const mine = { controller: new AbortController(), view: view.capture() };
      attempt.current = mine;
      return { mine, answer: await connectCalendar(mine.controller.signal) };
    },
    ({ mine, answer }) => {
      if (mine.controller.signal.aborted || attempt.current !== mine || !view.isCurrent(mine.view))
        return;
      window.location.assign(answer.url);
    },
  );
  const disconnect = useAction(disconnectCalendar, (answer) => {
    setResult(answer);
    onReload();
  });
  const retry = useAction(
    () => retryBookingSync(code),
    (answer) => onChanged(answer),
  );
  const busy = connect.busy || disconnect.busy || retry.busy;
  const waiting = bookingStatus === 'Chờ cọc 30%';

  // When the buttons change after a reload, the focused one disappears: keep focus in the dialog.
  useEffect(() => {
    if (!dialog.current.contains(document.activeElement)) heading.current.focus();
  }, [kind, result]);

  let title, body, actions;
  const privacy = (
    <p>
      <strong>Quyền riêng tư:</strong> GradStudio chỉ tạo một lịch riêng tên GradStudio, không xem
      hay sửa lịch khác của bạn. Bạn có thể ngắt kết nối bất cứ lúc nào.
    </p>
  );
  const otherAccount = (
    <p>
      Nếu kết nối tài khoản Google khác, lịch GradStudio ở tài khoản trước vẫn còn nhưng không được
      cập nhật nữa; bạn có thể tự xóa lịch đó.
    </p>
  );
  if (result) {
    title = 'Đã ngắt kết nối Google Calendar';
    body = (
      <>
        <p role="status">
          GradStudio đã dừng đồng bộ. Lịch GradStudio và các sự kiện đã tạo vẫn còn trong Google
          Calendar của bạn, nhưng không được cập nhật nữa.
        </p>
        {result.revoke === 'failed' && (
          <p>
            Chưa thu hồi được quyền trên Google. Bạn có thể gỡ quyền tại{' '}
            <a href={PERMISSIONS} target="_blank" rel="noreferrer">
              trang quyền của tài khoản Google (mở tab mới)
            </a>
            .
          </p>
        )}
      </>
    );
    actions = (
      <button type="button" className="button" onClick={onClose}>
        Đóng
      </button>
    );
  } else if (kind === 'off' || kind === 'reconnect') {
    const again = kind === 'reconnect';
    title = again ? 'Kết nối lại Google Calendar' : 'Thêm lịch chụp vào Google Calendar?';
    body = (
      <>
        <p>
          {again
            ? 'Google không còn cho phép GradStudio cập nhật lịch của bạn. Hãy kết nối lại để tiếp tục.'
            : 'Lịch chụp tự thêm khi đặt cọc thành công, tự cập nhật khi đổi giờ và tự xóa khi hủy.'}
        </p>
        {waiting && <p>{DEPOSIT_WAIT}</p>}
        {privacy}
        {otherAccount}
        <ErrorLine error={connect.error} />
      </>
    );
    actions = (
      <>
        <button type="button" className="button button-secondary" onClick={onClose}>
          Để sau
        </button>
        <button type="button" className="button" disabled={busy} onClick={connect.run}>
          {connect.busy ? 'Đang xử lý…' : again ? 'Kết nối lại' : 'Đồng ý và kết nối'}
        </button>
      </>
    );
  } else if (kind === 'error') {
    title = 'Chưa đồng bộ được Google Calendar';
    body = (
      <>
        <p role="status">
          Lịch tại studio vẫn giữ theo booking. Hãy thử lại, hoặc kết nối lại nếu Google đã thu hồi
          quyền.
        </p>
        <ErrorLine error={retry.error || connect.error} />
      </>
    );
    actions = (
      <>
        <button
          type="button"
          className="button button-secondary"
          disabled={busy}
          onClick={connect.run}
        >
          {connect.busy ? 'Đang xử lý…' : 'Kết nối lại'}
        </button>
        <button type="button" className="button" disabled={busy} onClick={retry.run}>
          {retry.busy ? 'Đang xử lý…' : 'Thử lại'}
        </button>
      </>
    );
  } else if (kind === 'unknown' || kind === 'loading') {
    title = 'Google Calendar';
    body = (
      <p role="status">
        {kind === 'loading'
          ? 'Đang kiểm tra kết nối Google Calendar…'
          : 'Chưa kiểm tra được kết nối Google Calendar.'}
      </p>
    );
    // The button stays while the state reloads, so the focus is not lost when it is pressed.
    actions = (
      <button
        type="button"
        className="button"
        aria-disabled={kind === 'loading' || undefined}
        onClick={kind === 'loading' ? undefined : onRetry}
      >
        {kind === 'loading' ? 'Đang kiểm tra…' : 'Thử lại'}
      </button>
    );
  } else {
    const text = {
      syncing: 'Đang cập nhật lịch này lên Google Calendar…',
      synced: 'Đã có trong lịch GradStudio trên Google Calendar.',
      waiting: DEPOSIT_WAIT,
      idle: 'Buổi chụp này đã qua nên không được thêm vào lịch.',
    }[kind];
    title = 'Google Calendar đã kết nối';
    body = (
      <>
        <p role="status">{text}</p>
        <p>Lịch tự thêm khi đặt cọc, tự cập nhật khi đổi giờ và tự xóa khi hủy.</p>
        <ErrorLine error={disconnect.error} />
      </>
    );
    actions = (
      <>
        <button
          type="button"
          className="button button-secondary"
          disabled={busy}
          onClick={disconnect.run}
        >
          {disconnect.busy ? 'Đang xử lý…' : 'Ngắt kết nối'}
        </button>
        <a className="button" href={CALENDAR} target="_blank" rel="noopener noreferrer">
          Mở Google Calendar (tab mới)
        </a>
      </>
    );
  }

  return (
    <dialog
      ref={dialog}
      className="f7-provider-dialog gcal-dialog"
      aria-labelledby={titleId}
      onKeyDown={keepDialogTabFocus}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="f7-provider-header">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <Close onClick={onClose} />
      </div>
      <div className="gcal-body">{body}</div>
      {actions && <div className="gcal-actions">{actions}</div>}
    </dialog>
  );
}

/** The Google Calendar link beside the map link: its state, and a dialog to connect or manage. */
export function CalendarSyncButton({ code, bookingStatus }) {
  const load = useCallback(async () => {
    const [connection, sync] = await Promise.all([getCalendarConnection(), getBookingSync(code)]);
    return { connection, sync };
  }, [code]);
  const state = useApi(load);
  const [fresh, setFresh] = useState(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const wasOpen = useRef(false);
  const data = fresh ?? state.data;
  const kind = kindOf(state, data, bookingStatus);
  const reload = () => {
    setFresh(null);
    state.reload();
  };

  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  });
  useEffect(() => {
    const onChanged = () => reloadRef.current();
    calendarChanged.addEventListener('changed', onChanged);
    return () => calendarChanged.removeEventListener('changed', onChanged);
  }, []);

  // The dialog leaves the page before the browser could hand focus back, so do it here, unless
  // the customer already moved to something else.
  useEffect(() => {
    const active = document.activeElement;
    if (wasOpen.current && !open && (!active || active === document.body)) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // The worker writes within seconds; check back quietly while the booking is queued.
  useEffect(() => {
    if (kind !== 'syncing') return;
    let active = true;
    let timer;
    async function poll() {
      try {
        const next = await load();
        if (!active) return;
        if (next.sync.status !== 'pending') return setFresh(next);
      } catch {
        // Keep the last known state during a background network failure.
      }
      if (active) timer = setTimeout(poll, 5000);
    }
    timer = setTimeout(poll, 5000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [kind, load]);

  // A studio without Google settings, or a booking that needs no calendar, shows nothing.
  if (state.status === 'ready' && !data.connection.configured) return null;
  if (!['Chờ cọc 30%', 'Đã đặt lịch'].includes(bookingStatus)) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="gcal-link"
        data-long={['reconnect', 'waiting'].includes(kind) || undefined}
        aria-haspopup="dialog"
        aria-disabled={kind === 'loading' || undefined}
        onClick={() => kind !== 'loading' && setOpen(true)}
      >
        <img className="gcal-logo" src={calendarLogo} alt="" width="24" height="24" />
        <span>{labels[kind]}</span>
        {marks[kind] && <Mark kind={marks[kind]} />}
      </button>
      {open && (
        <CalendarDialog
          kind={kind}
          bookingStatus={bookingStatus}
          code={code}
          onClose={() => setOpen(false)}
          onRetry={reload}
          onReload={reload}
          onChanged={(sync) => setFresh({ ...data, sync })}
        />
      )}
    </>
  );
}

/**
 * Tells the customer how the Google consent ended, once, then clears the address. When Google
 * agreed (`confirm`) it first completes the connection; the notice comes from that answer.
 */
export function CalendarResultNotice() {
  const [params, setParams] = useSearchParams();
  const [needsConfirm] = useState(() => params.get('google-calendar') === 'confirm');
  const [notice, setNotice] = useState(() => {
    if (needsConfirm) return CONFIRMING;
    const result = params.get('google-calendar');
    return FROM_ADDRESS.includes(result) ? results[result] : null;
  });
  useEffect(() => {
    if (!params.has('google-calendar')) return;
    const next = new URLSearchParams(params);
    next.delete('google-calendar');
    setParams(next, { replace: true });
  }, [params, setParams]);
  useEffect(() => {
    if (!needsConfirm) return;
    let active = true;
    confirmOnce().then(
      () => active && setNotice(results.connected),
      (error) =>
        active &&
        setNotice({ tone: 'danger', text: error.status === 400 ? EXPIRED : error.message }),
    );
    return () => {
      active = false;
    };
  }, [needsConfirm]);
  if (!notice) return null;
  const busy = notice === CONFIRMING;
  return (
    <div className={`f7-alert ${notice.tone ? 'is-' + notice.tone : ''} gcal-notice`} role="status">
      <p>{notice.text}</p>
      {!busy && (
        <button
          type="button"
          className="cu-button cu-button-outline"
          onClick={() => setNotice(null)}
        >
          Đóng
        </button>
      )}
    </div>
  );
}
