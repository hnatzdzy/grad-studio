import { ApiError, request } from './client.js';
import { getToken, refuseToken } from './tokenStore.js';

// staff-jobs.md: the server owns assignment, status permissions and upload eligibility.
export const JOB_ID = /^job-GS-[0-9]{4,}-(makeup|shoot|edit)$/;
export const MAX_PHOTO_BYTES = 2097152;
const jobPath = (id) => '/api/staff/jobs/' + encodeURIComponent(id);
export const listStaffJobs = (signal) => request('/api/staff/jobs', { signal });
export const getStaffJob = (id, signal) => request(jobPath(id), { signal });
export const updatePhotoEditing = (id, body, signal) =>
  request(jobPath(id) + '/editing', { method: 'PATCH', body, signal });
export const reportPhotoEditing = (id, version, handoffUrl, signal) =>
  request(jobPath(id) + '/editing/report', {
    method: 'POST',
    body: { version, handoffUrl },
    signal,
  });
export const setStaffJobStatus = (id, status, signal) =>
  request(jobPath(id), { method: 'PATCH', body: { status }, signal });

// Match the contract's byte signatures, not a user-controlled suffix or MIME label.
// Signature validation does not claim to decode or prove the rest of an image is valid.
export async function validatePreview(file) {
  if (!file || file.size < 1) return 'Chọn một ảnh JPEG hoặc PNG.';
  if (file.size > MAX_PHOTO_BYTES) return 'Ảnh tối đa 2 MB.';
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const jpeg = [255, 216, 255].every((b, i) => bytes[i] === b);
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b);
  return jpeg || png ? null : 'Ảnh phải là JPEG hoặc PNG.';
}

// The only multipart call: the browser supplies the boundary and sends the real file.
// Reuse the shared auth store and error shape; do not put a token in a URL.
export async function uploadStaffPreview(id, file, signal) {
  const body = new FormData();
  body.append('photo', file, file.name);
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(jobPath(id) + '/photos', { method: 'POST', headers, body, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({
      status: 0,
      code: 'NETWORK',
      message: 'Không kết nối được máy chủ. Vui lòng thử lại.',
    });
  }
  if (response.status === 401) refuseToken(token);
  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok || !data?.photo)
    throw new ApiError({
      status: response.status,
      code: data?.error?.code ?? 'INTERNAL',
      message: data?.error?.message ?? 'Có lỗi xảy ra, vui lòng thử lại.',
      details: data?.error?.details,
    });
  return data;
}
