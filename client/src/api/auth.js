import { request } from './client.js';

// docs/api/auth.md
export const googleChallenge = (signal) => request('/api/auth/google', { signal });
export const googleLogin = (body) => request('/api/auth/google', { method: 'POST', body });

export function login(email, password) {
  return request('/api/auth/login', { method: 'POST', body: { email, password } });
}

export function getCurrentUser() {
  return request('/api/auth/me');
}

export function register(values, signal) {
  return request('/api/auth/register', { method: 'POST', body: values, signal });
}
