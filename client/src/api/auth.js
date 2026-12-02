import { request } from './client.js';

// docs/api/auth.md
export function login(email, password) {
  return request('/api/auth/login', { method: 'POST', body: { email, password } });
}

export function getCurrentUser() {
  return request('/api/auth/me');
}

export function register(values, signal) {
  return request('/api/auth/register', { method: 'POST', body: values, signal });
}
