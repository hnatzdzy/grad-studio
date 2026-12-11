import { ApiError } from './client.js';
import { getToken } from './tokenStore.js';

export async function getBookingCalendar(code, signal) {
  let response;
  try {
    response = await fetch(`/api/bookings/${encodeURIComponent(code)}/calendar`, {
      headers: { Accept: 'text/calendar', Authorization: 'Bearer ' + getToken() },
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({
      status: 0,
      code: 'NETWORK',
      message: 'Không kết nối được máy chủ. Vui lòng thử lại.',
    });
  }
  if (!response.ok) {
    let data;
    try {
      data = await response.json();
    } catch {
      /* Unexpected error response. */
    }
    throw new ApiError({
      status: response.status,
      code: data?.error?.code || 'INTERNAL',
      message: data?.error?.message || 'Chưa tải được lịch chụp. Vui lòng thử lại.',
      details: data?.error?.details,
    });
  }
  const blob = await response.blob();
  if (!/^text\/calendar(?:;|$)/i.test(blob.type) || !blob.size) {
    throw new ApiError({
      status: 502,
      code: 'INTERNAL',
      message: 'Phản hồi lịch chưa hợp lệ. Vui lòng thử lại.',
    });
  }
  return blob;
}
