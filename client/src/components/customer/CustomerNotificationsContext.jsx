import { createContext, useContext, useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { useApi } from '../../api/useApi.js';
import { listCustomerNotifications } from '../../api/customerNotifications.js';
import './customer-notifications.css';

const CustomerNotificationsContext = createContext(null);

// Only the customer bell mounts this hook. Its key resets the list on account changes.
export function useCustomerNotifications() {
  const { setWarning } = useContext(CustomerNotificationsContext);
  const state = useApi(listCustomerNotifications);
  const [reads, setReads] = useState({});
  const notifications =
    state.data?.notifications.map((n) => ({ ...n, readAt: reads[n.id] ?? n.readAt })) ?? [];
  function remember(items) {
    setReads((previous) => ({
      ...previous,
      ...Object.fromEntries(items.filter((n) => n.readAt).map((n) => [n.id, n.readAt])),
    }));
  }
  return { state, notifications, remember, setWarning };
}

// Keep the same layout while auth resolves. Only a failed write needs to survive navigation.
export function CustomerNotificationsBoundary({ children }) {
  const { user } = useAuth();
  const [notice, setNotice] = useState(null);
  const warning = notice && notice.user === user ? notice.message : '';
  function setWarning(message) {
    setNotice(message ? { user, message } : null);
  }
  return (
    <CustomerNotificationsContext.Provider value={{ warning, setWarning }}>
      {children}
    </CustomerNotificationsContext.Provider>
  );
}

export function CustomerNotificationWarning() {
  const context = useContext(CustomerNotificationsContext);
  if (!context?.warning) return null;
  return (
    <div className="customer-notification-warning" role="alert">
      <p>Chưa lưu được trạng thái đã đọc. {context.warning}</p>
      <button
        type="button"
        onClick={(event) => {
          context.setWarning('');
          event.currentTarget.closest('main')?.focus();
        }}
      >
        Đóng
      </button>
    </div>
  );
}
