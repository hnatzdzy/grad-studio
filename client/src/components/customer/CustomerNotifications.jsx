import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  readCustomerNotification,
  readCustomerNotifications,
} from '../../api/customerNotifications.js';
import { useCustomerNotifications } from './CustomerNotificationsContext.jsx';
import AsyncView from '../AsyncView.jsx';
import UiIcon from '../UiIcon.jsx';

export default function CustomerNotifications() {
  const { state, notifications, remember, setWarning } = useCustomerNotifications();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const menu = useRef(null);
  const panel = useRef(null);
  const navigate = useNavigate();
  const count = notifications.filter((n) => n.readAt === null).length;
  const visible = unread ? notifications.filter((n) => n.readAt === null) : notifications;
  async function markAll() {
    if (inFlight.current || !count) return;
    inFlight.current = true;
    panel.current.focus();
    setBusy(true);
    setError('');
    try {
      const result = await readCustomerNotifications(
        notifications.filter((n) => n.readAt === null).map((n) => n.id),
      );
      remember(result.notifications);
    } catch (err) {
      setError(err.message);
      state.reload();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function follow(event, notice, to) {
    const sameTab =
      event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
    if (sameTab) event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      if (notice.readAt === null) {
        const result = await readCustomerNotification(notice.id);
        remember([result.notification]);
      }
    } catch (err) {
      if (sameTab) setWarning(err.message);
      else setError(err.message);
    } finally {
      inFlight.current = false;
    }
    if (sameTab && menu.current) {
      menu.current.open = false;
      menu.current.querySelector('summary').focus();
      navigate(to);
    }
  }
  return (
    <details
      ref={menu}
      name="customer-header-menu"
      className="customer-popover customer-notifications studio-popover studio-notifications"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (event.currentTarget.open) {
          setUnread(false);
          setError('');
          state.reload();
        }
      }}
    >
      <summary
        className="studio-icon-button"
        aria-label={count ? `Thông báo, ${count} chưa đọc` : 'Thông báo'}
      >
        <UiIcon name="bell" />
        {count > 0 && (
          <span className="customer-unread-count studio-unread-count" aria-hidden="true">
            {count}
          </span>
        )}
      </summary>
      <div
        ref={panel}
        className="customer-popover-panel customer-notice-panel studio-popover-panel"
        role="region"
        aria-label="Danh sách thông báo"
        tabIndex={0}
      >
        <div className="customer-notice-heading studio-notice-heading">
          <strong>Thông báo</strong>
          <button
            type="button"
            className="studio-mark-all"
            aria-label="Đánh dấu tất cả là đã đọc"
            title="Đánh dấu tất cả là đã đọc"
            disabled={busy || !count || state.status !== 'ready'}
            onClick={markAll}
          >
            ✓
          </button>
        </div>
        <div
          className="customer-notice-filters studio-notice-filters"
          role="group"
          aria-label="Lọc thông báo"
        >
          <button type="button" aria-pressed={!unread} onClick={() => setUnread(false)}>
            Tất cả
          </button>
          <button type="button" aria-pressed={unread} onClick={() => setUnread(true)}>
            Chưa đọc
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {open && (
          <AsyncView
            {...state}
            onRetry={() => {
              panel.current.focus();
              state.reload();
            }}
            isEmpty={!visible.length}
            loadingMessage="Đang tải thông báo…"
            emptyMessage={unread ? 'Bạn đã đọc hết thông báo.' : 'Chưa có thông báo nào.'}
          >
            <ul>
              {visible.map((n) => {
                const to = '/lich-chup/' + encodeURIComponent(n.bookingCode);
                return (
                  <li key={n.id}>
                    <Link
                      className={
                        'customer-notification-link studio-notice' +
                        (n.readAt === null ? ' is-unread' : '')
                      }
                      to={to}
                      onClick={(event) => follow(event, n, to)}
                      onAuxClick={(event) => {
                        if (event.button === 1) follow(event, n, to);
                      }}
                    >
                      <span className="studio-notice-copy">
                        <span className="pub-visually-hidden">
                          {n.readAt === null ? 'Chưa đọc. ' : 'Đã đọc. '}
                        </span>
                        <span className={n.readAt === null ? 'studio-unread-message' : undefined}>
                          {n.message}
                        </span>
                        <small>Booking {n.bookingCode}</small>
                        <time dateTime={n.at}>
                          {n.at.slice(11, 16)} ngày {n.at.slice(8, 10)}/{n.at.slice(5, 7)}/
                          {n.at.slice(0, 4)}
                        </time>
                      </span>
                      <span aria-hidden="true">›</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </AsyncView>
        )}
        <Link
          className="customer-all-notices"
          to="/thong-bao"
          onClick={() => {
            menu.current.open = false;
          }}
        >
          Xem tất cả thông báo
        </Link>
      </div>
    </details>
  );
}
