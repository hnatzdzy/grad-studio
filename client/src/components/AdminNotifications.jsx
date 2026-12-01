import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { listAdminNotifications } from '../api/notifications.js';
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
      <span>{notice.message}</span>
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
    <Link className="studio-notice" to={to} onClick={onFollow}>
      {text}
      <span aria-hidden="true">›</span>
    </Link>
  );
}

// Mounted only while the popover is open, so every opening asks the API once.
function NotificationList({ onFollow, onRetry }) {
  const state = useApi(listAdminNotifications);
  return (
    <AsyncView
      {...state}
      onRetry={() => {
        onRetry();
        state.reload();
      }}
      isEmpty={!state.data?.notifications.length}
      loadingMessage="Đang tải thông báo…"
      emptyMessage="Chưa có thông báo nào."
    >
      <ul>
        {state.data?.notifications.map((notice) => (
          <li key={notice.id}>
            <Notice notice={notice} onFollow={onFollow} />
          </li>
        ))}
      </ul>
    </AsyncView>
  );
}

export default function AdminNotifications() {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const panel = useRef(null);

  // The same page can stay on screen after following a link (only the query changes), so
  // the popover closes itself and gives the focus back to the bell. A click that opens a
  // new tab or window leaves it open.
  function follow(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    menu.current.open = false;
    menu.current.querySelector('summary').focus();
  }

  return (
    <details
      name="studio-header-menu"
      className="studio-popover studio-notifications"
      ref={menu}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="studio-icon-button" aria-label="Thông báo">
        <UiIcon name="bell" />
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
        <strong>Thông báo</strong>
        {open && <NotificationList onFollow={follow} onRetry={() => panel.current.focus()} />}
      </div>
    </details>
  );
}
