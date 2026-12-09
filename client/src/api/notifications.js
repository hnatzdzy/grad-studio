// The Admin notification bell (docs/api/notifications-admin.md).
import { request } from './client.js';
import { getToken } from './tokenStore.js';

let inFlight = null;

// One request at a time: opening the bell again while the answer is still out waits for
// that answer instead of sending another request. Another sign-in sends its own.
export function listAdminNotifications() {
  const token = getToken();
  if (inFlight?.token !== token) {
    const promise = request('/api/admin/notifications').finally(() => {
      if (inFlight?.promise === promise) inFlight = null;
    });
    inFlight = { token, promise };
  }
  return inFlight.promise;
}
export function markNotificationRead(id) {
  return request('/api/admin/notifications/' + encodeURIComponent(id) + '/read', { method: 'PUT' });
}
