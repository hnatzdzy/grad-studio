import { request } from './client.js';
import { getToken } from './tokenStore.js';
let inFlight;
export function listCustomerNotifications() {
  const token = getToken();
  if (inFlight?.token !== token) {
    const promise = request('/api/customer/notifications').finally(() => {
      if (inFlight?.promise === promise) inFlight = null;
    });
    inFlight = { token, promise };
  }
  return inFlight.promise;
}
export const readCustomerNotification = (id) =>
  request('/api/customer/notifications/' + encodeURIComponent(id) + '/read', { method: 'PUT' });
export async function readCustomerNotifications(ids) {
  const token = getToken();
  let response;
  for (let offset = 0; offset < ids.length; offset += 100) {
    if (getToken() !== token) throw Error('Phiên đăng nhập đã thay đổi.');
    response = await request('/api/customer/notifications/read', {
      method: 'PUT',
      body: { ids: ids.slice(offset, offset + 100) },
    });
  }
  return response;
}
