import { getToken, refuseToken } from './tokenStore.js';

// Every call to the API goes through request(): relative /api paths only, the token
// in the Authorization header, and every failure turned into one ApiError that
// carries the contract's error shape (docs/api/README.md).

const NETWORK_MESSAGE = 'Không kết nối được máy chủ. Vui lòng thử lại.';
const GENERIC_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại.';

export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details ?? {};
    // Field messages of a 400, keyed by field name, to show next to each input.
    this.fields = details?.fields ?? {};
  }
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  if (!path.startsWith('/api/')) {
    throw new Error(`API paths must be relative and start with /api/: ${path}`);
  }

  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  // The /api/auth/ calls answer 401 for reasons of their own (a wrong password); their callers read it.
  if (response.status === 401 && !path.startsWith('/api/auth/')) refuseToken(token);

  if (!response.ok) {
    const error = data?.error;
    throw new ApiError({
      status: response.status,
      code: error?.code ?? 'INTERNAL',
      message: error?.message ?? GENERIC_MESSAGE,
      details: error?.details,
    });
  }
  return data;
}
