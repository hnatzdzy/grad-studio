import { createContext, useContext, useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { useApi } from '../../api/useApi.js';
import { listCustomerNotifications } from '../../api/customerNotifications.js';
import './customer-notifications.css';

const CustomerNotificationsContext = createContext(null);
export const useCustomerNotifications = () => useContext(CustomerNotificationsContext);

function Provider({ children }) {
  const state = useApi(listCustomerNotifications);
  const [reads, setReads] = useState({});
  const [warning, setWarning] = useState('');
  const notifications =
    state.data?.notifications.map((n) => ({ ...n, readAt: reads[n.id] ?? n.readAt })) ?? [];
  function remember(items) {
    setReads((previous) => ({
      ...previous,
      ...Object.fromEntries(items.filter((n) => n.readAt).map((n) => [n.id, n.readAt])),
    }));
  }
  return (
    <CustomerNotificationsContext.Provider
      value={{ state, notifications, remember, warning, setWarning }}
    >
      {children}
    </CustomerNotificationsContext.Provider>
  );
}
export function CustomerNotificationsBoundary({ children }) {
  const { user, status } = useAuth();
  return status === 'signedIn' && user.role === 'customer' ? (
    <Provider key={user.id}>{children}</Provider>
  ) : (
    children
  );
}
export function CustomerNotificationWarning() {
  const context = useCustomerNotifications();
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
