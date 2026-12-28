import { ApiError, request } from './client.js';
import { getToken, refuseToken } from './tokenStore.js';

// docs/api/gallery.md (F9): the customer's gallery of one booking, her saved photo choice,
// Nhận ảnh, and the bytes of one private preview. Paths are built here from the booking
// code or photo ID; a screen never forwards its own URL query (the API refuses every
// query parameter but the mock's ?mode=).

// The contract's {code} format. A code that does not match is never sent.
export const BOOKING_CODE = /^GS-[0-9]{4,}$/;

const bookingPath = (code) => '/api/bookings/' + encodeURIComponent(code);

// { gallery }
export const getGallery = (code, signal) => request(bookingPath(code) + '/gallery', { signal });

// Replaces the saved choice as a whole: { gallery } with the new selection.
export const saveSelection = (code, photoIds, signal, notes) =>
  request(bookingPath(code) + '/selection', {
    method: 'PUT',
    body: { photoIds, ...(notes === undefined ? {} : { notes }) },
    signal,
  });

// Nhận ảnh, no body: { gallery } with bookingStatus Hoàn thành.
export const receivePhotos = (code, signal) =>
  request(bookingPath(code) + '/receive', { method: 'POST', signal });

const NETWORK_MESSAGE = 'Không kết nối được máy chủ. Vui lòng thử lại.';
const GENERIC_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại.';

// GET /api/previews/{photoId}: the only answer of the API that is not JSON. The bytes need
// the Bearer header, so they are fetched here and returned as a Blob for an object URL;
// the token never goes into a URL and an <img> never points at the private path. The
// path is built from the photo ID, not from the `url` field of the answer.
export async function fetchPreview(photoId, signal) {
  const headers = { Accept: 'image/jpeg, image/png' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch('/api/previews/' + encodeURIComponent(photoId), { headers, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE });
  }

  if (response.status === 401) refuseToken(token);

  const type = response.headers.get('Content-Type') ?? '';
  if (!response.ok || !type.startsWith('image/')) {
    let body;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw new ApiError({
      status: response.status,
      code: body?.error?.code ?? 'INTERNAL',
      message: body?.error?.message ?? GENERIC_MESSAGE,
      details: body?.error?.details,
    });
  }
  return response.blob();
}
