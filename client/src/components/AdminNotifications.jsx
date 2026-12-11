import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  listAdminNotifications,
  markNotificationRead,
  markUnreadNotificationsRead,
} from '../api/notifications.js';
import { useApi } from '../api/useApi.js';
import AsyncView from './AsyncView.jsx';
import UiIcon from './UiIcon.jsx';

// `at` is ISO 8601 at +07:00 (the contract), so the Vietnam time is read from the string.
function Time({ at }) {
  const [year, month, day] = at.slice(0, 10).split('-');
  return (
    <small>
      <time dateTime={at}>
        {at.slice(11, 16)} ngày {day}/{month}/{year}
      </time>
    </small>
  );
}

// A notification about a conversation opens it. One that names only a booking (a payment,
// the previews, a time to change) opens the booking detail, which A3 serves.
function Notice({ notice, onFollow }) {
  const text = (
    <span className="studio-notice-copy">
      <span className={notice.readAt === null ? 'studio-unread-message' : undefined}>
        {notice.readAt !== undefined && (
          <span className="visually-hidden">
            {notice.readAt === null ? 'Chưa đọc. ' : 'Đã đọc. '}
          </span>
        )}
        {notice.message}
      </span>
      <Time at={notice.at} />
    </span>
  );
  const to = notice.conversationId
    ? '/admin/hoi-thoai?conversationId=' + encodeURIComponent(notice.conversationId)
    : notice.bookingCode
      ? '/admin/booking/' + encodeURIComponent(notice.bookingCode)
      : null;
  if (!to) return <div className="studio-notice">{text}</div>;
  return (
    <Link
      className="studio-notice"
      to={to}
      onClick={(event) => onFollow(event, notice, to)}
      onAuxClick={(event) => {
        if (event.button === 1) onFollow(event, notice, to);
      }}
    >
      {text}
      <span aria-hidden="true">›</span>
    </Link>
  );
}

// The bell loads the count on mount and refreshes on opening; this list renders while open.
function NotificationList({ state, unreadOnly, onFollow, onRetry }) {
  const notices = state.data?.notifications ?? [];
  const visible = unreadOnly ? notices.filter((notice) => notice.readAt === null) : notices;
  return (
    <AsyncView
      {...state}
      onRetry={() => {
        onRetry();
        state.reload();
      }}
      isEmpty={!visible.length}
      loadingMessage="Đang tải thông báo…"
      emptyMessage={unreadOnly ? 'Bạn đã đọc hết thông báo.' : 'Chưa có thông báo nào.'}
    >
      <ul>
        {visible.map((notice) => (
          <li key={notice.id}>
            <Notice notice={notice} onFollow={onFollow} />
          </li>
        ))}
      </ul>
    </AsyncView>
  );
}

export default function AdminNotifications({ onReadError }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const panel = useRef(null);

  // The same page can stay on screen after following a link (only the query changes), so
  // the popover closes itself and gives the focus back to the bell. A click that opens a
  // new tab or window leaves it open.
  const state = useApi(listAdminNotifications);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const pending = useRef(new Set());
  async function markAll() {
    if (markingAll || !state.data) return;
    panel.current?.focus();
    setMarkingAll(true);
    setError('');
    try {
      await markUnreadNotificationsRead(state.data.notifications);
    } catch (err) {
      setError(err.message);
    } finally {
      state.reload();
      setMarkingAll(false);
    }
  }
  const count = state.data?.notifications.filter((n) => n.readAt === null).length ?? 0;
  async function follow(event, notice, to) {
    const sameTab =
      event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
    if (sameTab) event.preventDefault();
    if (pending.current.has(notice.id)) return;
    setError('');
    if (notice.readAt === null) {
      pending.current.add(notice.id);
      try {
        await markNotificationRead(notice.id);
        state.reload();
      } catch (err) {
        if (sameTab && onReadError) onReadError(err.message);
        else setError(err.message);
      } finally {
        pending.current.delete(notice.id);
      }
    }
    if (!sameTab) return;
    menu.current.open = false;
    menu.current.querySelector('summary').focus();
    navigate(to);
  }

  return (
    <>
      <details
        name="studio-header-menu"
        className="studio-popover studio-notifications"
        ref={menu}
        onToggle={(event) => {
          const opened = event.currentTarget.open;
          setOpen(opened);
          if (opened) {
            setError('');
            setUnreadOnly(false);
            state.reload();
          }
        }}
      >
        <summary
          className="studio-icon-button"
          aria-label={count ? 'Thông báo, ' + count + ' chưa đọc' : 'Thông báo'}
        >
          <UiIcon name="bell" />
          {count > 0 && (
            <span className="studio-unread-count" aria-hidden="true">
              {count}
            </span>
          )}
        </summary>
        {/* Focusable so that the keyboard can scroll a long list. Thử lại leaves the screen
          while the list loads again, so the focus moves here. */}
        <div
          className="studio-popover-panel"
          role="region"
          aria-label="Danh sách thông báo"
          tabIndex={0}
          ref={panel}
        >
          <div className="studio-notice-heading">
            <strong>Thông báo</strong>
            {state.data?.notifications.some((n) => n.readAt !== undefined) && (
              <button
                type="button"
                className="studio-mark-all"
                aria-label="Đánh dấu tất cả là đã đọc"
                title="Đánh dấu tất cả là đã đọc"
                disabled={markingAll || count === 0}
                onClick={markAll}
              >
                <span aria-hidden="true">✓</span>
              </button>
            )}
          </div>
          {state.data && !state.data.notifications.some((n) => n.readAt === undefined) && (
            <div role="group" aria-label="Lọc thông báo" className="studio-notice-filters">
              <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>
                Tất cả
              </button>
              <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>
                Chưa đọc
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {open && (
            <NotificationList
              unreadOnly={unreadOnly}
              state={state}
              onFollow={follow}
              onRetry={() => panel.current.focus()}
            />
          )}
        </div>
      </details>
      {!open && error && (
        <div className="studio-notification-error" role="alert">
          <p>Chưa lưu được trạng thái đã đọc. {error}</p>
          <button type="button" className="button button-secondary" onClick={() => setError('')}>
            Đóng
          </button>
        </div>
      )}
    </>
  );
}
