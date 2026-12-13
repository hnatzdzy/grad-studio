// Fixtures of the staff-jobs and gallery tests (Hằng). Test code only: the server never calls them.
// They prepare a precondition with parameterised SQL, so a test of one endpoint does not wait for
// another one (for example the payments endpoint of Vy). They never replace the request under test:
// every behaviour is checked through HTTP. The shared helpers of test/helpers/ and the seed are not
// changed; each test reseeds, so what is added here does not outlive its test.
import { Buffer } from 'node:buffer';
import { crc32, deflateSync } from 'node:zlib';
import { depositFor, remainingFor } from '../../src/services/money.js';
import { setBookingState } from '../helpers/index.js';

/** A time of the story in Vietnam time: `vn('2026-10-23T14:10')`. */
export const vn = (local) => `${local}:00+07:00`;

/** `ph-GS-1024-007` for (`GS-1024`, 7). */
export const photoIdOf = (code, number) => `ph-${code}-${String(number).padStart(3, '0')}`;

/**
 * Adds a remaining (70%) payment to a booking, with the amount of its `remaining`. The payment
 * endpoint of Vy is not called. `settledAt` defaults to null while `Chờ thanh toán`; for
 * `Thất bại` the caller gives it (payments.md: a payment that ran out of time settles at its
 * `expiresAt`). A success received after its deadline is stored `Thất bại` (PO 35); its extra
 * reconciliation data (amount received, `nhận sau hạn`) is not in the schema yet and is not
 * invented here.
 * @param {import('pg').Pool} db
 * @param {string} code
 * @param {{ status: 'Chờ thanh toán' | 'Đã thanh toán' | 'Thất bại', createdAt: string,
 *   expiresAt: string, settledAt?: string | null }} payment
 * @returns {Promise<string>} the payment id
 */
export async function addRemainingPayment(db, code, { status, createdAt, expiresAt, settledAt }) {
  const { rows } = await db.query(
    `INSERT INTO payments (id, booking_code, type, amount, status, created_at, expires_at, settled_at)
     SELECT 'pay-' || nextval('payment_number_seq'), code, 'remaining', remaining, $2, $3, $4, $5
     FROM bookings WHERE code = $1
     RETURNING id`,
    [code, status, createdAt, expiresAt, settledAt ?? null],
  );
  if (rows.length === 0) throw new Error(`addRemainingPayment: no booking ${code}`);
  return rows[0].id;
}

/** Sets the status of one job, as a precondition. */
export async function setJobStatus(db, jobId, status) {
  const { rowCount } = await db.query('UPDATE jobs SET status = $2 WHERE id = $1', [jobId, status]);
  if (rowCount !== 1) throw new Error(`setJobStatus: no job ${jobId}`);
}

/**
 * Adds preview rows numbered `from` … `from + count - 1` to a booking, without files: enough for
 * the photo choice, which reads IDs only. A test that reads bytes uploads through HTTP instead.
 * @returns {Promise<string[]>} the photo IDs, in order
 */
export async function addPreviewRows(db, code, count, { from = 1 } = {}) {
  const ids = [];
  for (let number = from; number < from + count; number += 1) {
    const id = photoIdOf(code, number);
    await db.query(
      `INSERT INTO previews (id, booking_code, number, file_name, content_type, size_bytes,
         uploaded_by, uploaded_at)
       VALUES ($1, $2, $3, $4, 'image/jpeg', 1, 'u-tuan',
               '2026-10-23T09:00:00+07:00'::timestamptz + make_interval(mins => $3))`,
      [id, code, number, `fixture-${id}.jpg`],
    );
    ids.push(id);
  }
  return ids;
}

/**
 * Saves a photo choice directly, as a precondition of a staff or payment test (the choice itself
 * is tested through `PUT …/selection`).
 * @param {import('pg').Pool} db
 * @param {string} code
 * @param {string[]} photoIds in the saved order
 * @param {{ notes?: Record<string, string>, savedAt?: string,
 *   statuses?: Record<string, string> }} [options]
 */
export async function saveSelectionRows(
  db,
  code,
  photoIds,
  { notes = {}, savedAt = vn('2026-10-23T10:00'), statuses = {} } = {},
) {
  await db.query('DELETE FROM photo_selections WHERE booking_code = $1', [code]);
  await db.query('INSERT INTO photo_selections (booking_code, saved_at) VALUES ($1, $2)', [
    code,
    savedAt,
  ]);
  for (const [position, id] of photoIds.entries()) {
    await db.query(
      `INSERT INTO selection_photos (booking_code, photo_id, position, note, edit_status)
       VALUES ($1, $2, $3, $4, $5)`,
      [code, id, position, notes[id] ?? null, statuses[id] ?? 'Chưa chỉnh'],
    );
  }
}

/**
 * A class (`pkg-ky-yeu`) booking of Linh, `Đã đặt lịch`, with its own conversation and accepted
 * proposal, so the 60/61 limit has a booking without touching the shared seed. Its snapshot of
 * `editedPhotos` is copied from the catalogue at creation, as Admin does; shoot and edit by Tuấn,
 * no make-up.
 * @returns {Promise<string>} the booking code
 */
export async function addClassBooking(db, { code = 'GS-1090', headcount = 3 } = {}) {
  const pkg = (
    await db.query('SELECT name, shoot_type, price, edited_photos FROM packages WHERE id = $1', [
      'pkg-ky-yeu',
    ])
  ).rows[0];
  const price = pkg.price * headcount;
  const deposit = depositFor(price);
  const conversationId = 'conv-fixture-ky-yeu';
  const proposalId = 'prop-fixture-ky-yeu';
  const items = [
    {
      label: 'Chụp ảnh',
      resources: ['staff:tuan', 'room:phong-b'],
      start: vn('2026-10-28T09:00'),
      end: vn('2026-10-28T11:00'),
    },
  ];
  await db.query(
    `INSERT INTO conversations (id, customer_id, status, created_at)
     VALUES ($1, 'u-linh', 'Đã chốt lịch', '2026-10-20T09:00:00+07:00')`,
    [conversationId],
  );
  await db.query(
    `INSERT INTO proposals (id, conversation_id, status, package_id, package_name, price,
       edited_photos, extras, headcount, makeup_required, items, created_by, created_at, answered_at)
     VALUES ($1, $2, 'accepted', 'pkg-ky-yeu', $3, $4, $5, '{}', $6, false, $7, 'u-thao',
             '2026-10-20T09:10:00+07:00', '2026-10-20T09:20:00+07:00')`,
    [
      proposalId,
      conversationId,
      pkg.name,
      price,
      pkg.edited_photos,
      headcount,
      JSON.stringify(items),
    ],
  );
  await db.query('UPDATE conversations SET current_proposal_id = $2 WHERE id = $1', [
    conversationId,
    proposalId,
  ]);
  await db.query(
    `INSERT INTO bookings (code, conversation_id, proposal_id, customer_id, created_by, package_id,
       package_name, shoot_type, price, deposit, remaining, edited_photos, extras, headcount,
       makeup_required, status, created_at)
     VALUES ($1, $2, $3, 'u-linh', 'u-thao', 'pkg-ky-yeu', $4, $5, $6, $7, $8, $9, '{}', $10, false,
             'Chờ cọc 30%', '2026-10-20T09:25:00+07:00')`,
    [
      code,
      conversationId,
      proposalId,
      pkg.name,
      pkg.shoot_type,
      price,
      deposit,
      remainingFor(price, deposit),
      pkg.edited_photos,
      headcount,
    ],
  );
  const item = await db.query(
    `INSERT INTO booking_items (booking_code, position, label, start_at, end_at)
     VALUES ($1, 0, $2, $3, $4) RETURNING id`,
    [code, items[0].label, items[0].start, items[0].end],
  );
  for (const resource of items[0].resources) {
    await db.query('INSERT INTO booking_item_resources (item_id, resource) VALUES ($1, $2)', [
      item.rows[0].id,
      resource,
    ]);
  }
  for (const type of ['shoot', 'edit']) {
    await db.query(
      "INSERT INTO booking_assignments (booking_code, job_type, user_id) VALUES ($1, $2, 'u-tuan')",
      [code, type],
    );
  }
  await setBookingState(db, code, 'Đã đặt lịch');
  return code;
}

/**
 * A real 1×1 PNG (signature, IHDR, IDAT, IEND, with their CRCs), made here so no binary file is
 * added to the repository.
 * @returns {Buffer}
 */
export function makePng() {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0); // width
  header.writeUInt32BE(1, 4); // height
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from([0, 0xc8, 0x8c, 0x3c]))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** A stand-in of `size` bytes that starts with the PNG signature (as the contract-check sends). */
export function pngStandIn(size) {
  const data = Buffer.alloc(size, 0x20);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(data);
  return data;
}

/**
 * A `multipart/form-data` body written byte by byte, so a test can send what a browser would not:
 * a part without `filename`, two files, a path as a file name.
 * @param {{ name: string, filename?: string, type?: string, data: Buffer | string }[]} parts
 * @returns {{ body: Buffer, contentType: string }}
 */
export function multipart(parts) {
  const boundary = `----gradstudio-test-${Math.random().toString(16).slice(2)}`;
  const chunks = [];
  for (const part of parts) {
    let disposition = `form-data; name="${part.name}"`;
    if (part.filename !== undefined) disposition += `; filename="${part.filename}"`;
    let head = `--${boundary}\r\nContent-Disposition: ${disposition}\r\n`;
    if (part.type) head += `Content-Type: ${part.type}\r\n`;
    chunks.push(Buffer.from(`${head}\r\n`), Buffer.from(part.data), Buffer.from('\r\n'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(chunks), contentType: `multipart/form-data; boundary=${boundary}` };
}

/**
 * Sends an upload to `POST /api/staff/jobs/{jobId}/photos` of a test server.
 * @param {string} url the test server's base URL
 * @param {string} jobId
 * @param {{ token?: string, parts?: Parameters<typeof multipart>[0], body?: Buffer | string,
 *   contentType?: string }} options either `parts`, or a raw `body` with its `contentType`
 * @returns {Promise<{ status: number, headers: Headers, text: string, body: any }>}
 */
export async function upload(url, jobId, { token, parts, body, contentType }) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = body;
  if (parts) {
    const built = multipart(parts);
    payload = built.body;
    headers['Content-Type'] = built.contentType;
  } else if (contentType) {
    headers['Content-Type'] = contentType;
  }
  const res = await fetch(`${url}/api/staff/jobs/${encodeURIComponent(jobId)}/photos`, {
    method: 'POST',
    headers,
    body: payload,
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    // not JSON
  }
  return { status: res.status, headers: res.headers, text, body: parsed };
}

/**
 * Reads a preview's bytes through `GET /api/previews/{photoId}`.
 * @returns {Promise<{ status: number, headers: Headers, bytes: Buffer, body: any }>}
 */
export async function readPreview(url, photoId, { token, query = '' } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${url}/api/previews/${encodeURIComponent(photoId)}${query}`, {
    headers,
  });
  const bytes = Buffer.from(await res.arrayBuffer());
  let parsed = null;
  try {
    parsed = JSON.parse(bytes.toString('utf8'));
  } catch {
    // image bytes
  }
  return { status: res.status, headers: res.headers, bytes, body: parsed };
}
