import { request } from './client.js';

// docs/api/admin.md: the Admin accounts and the system settings, Superadmin only.
export const listAdminAccounts = () => request('/api/admin/accounts');
export const changeAdminStatus = (ids, status, signal) =>
  request('/api/admin/accounts/status', {
    method: 'PATCH',
    body: { ids, status },
    signal,
  });
export const createAdminAccount = (account) =>
  request('/api/admin/accounts', { method: 'POST', body: account });
export const getSettings = () => request('/api/admin/settings');
export const saveSettings = (settings) =>
  request('/api/admin/settings', { method: 'PUT', body: settings });
