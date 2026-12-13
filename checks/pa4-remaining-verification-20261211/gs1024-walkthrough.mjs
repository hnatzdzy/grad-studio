/* global process, Buffer, console, fetch, FormData, Blob, URL, URLSearchParams -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Offline walk-through of the main flow on Express through HTTP only (brief
// docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md, §3).
//
// It starts from a fresh seed and reaches every state through the production endpoints, as
// the demo accounts: no SQL, no test helper, no setBookingState. The one stand-in is the
// payment gateway: VNPay return queries are signed here with the random VNP_HASH_SECRET the
// wrapper gave this Express process (WALK_VNP_SECRET). That is an OFFLINE GATEWAY STUB, not a
// sandbox payment and not proof of settlement with VNPay.
//
//   phase "flow": G1–G11 for GS-1024 plus a second booking from conv-linh-pending, with the
//                 refusals at each boundary (R1–R7, S4 spot checks).
//   phase "after-restart": the same Express data read again after Express was stopped and
//                 started without a seed.
//
//   WALK_VNP_SECRET=<hex> node checks/pa4-remaining-verification-20261211/gs1024-walkthrough.mjs \
//     --phase flow|after-restart --out <dir> [--base http://127.0.0.1:3001]
//
// Output: <out>/<phase>.json with each step (method, path, account, status, check). No token,
// password or secret is written.
import { createHmac } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv
    .slice(2)
    .reduce(
      (acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc),
      [],
    ),
);
const BASE = args.base ?? 'http://127.0.0.1:3001';
const PHASE = args.phase;
const OUT = resolve(args.out ?? join(HERE, 'walkthrough'));
const SECRET = process.env.WALK_VNP_SECRET;
if (!['flow', 'after-restart'].includes(PHASE)) throw new Error('--phase flow|after-restart');
if (PHASE === 'flow' && !SECRET) throw new Error('WALK_VNP_SECRET is required for the flow');

const steps = [];
let failed = 0;
function record(step, ok, detail) {
  if (!ok) failed++;
  steps.push({ step, ok: !!ok, ...detail });
  console.info(`${ok ? 'PASS' : 'FAIL'} ${step}${detail?.status ? ` (${detail.status})` : ''}`);
}

const tokens = {};
async function login(name) {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${name}@gradstudio.test`, password: 'demo1234' }),
  });
  const body = await r.json();
  tokens[name] = body.token;
  return { status: r.status, role: body.user?.role };
}
async function call(method, path, who, body) {
  const headers = {};
  if (who) headers.authorization = `Bearer ${tokens[who]}`;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['content-type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const r = await fetch(BASE + path, { method, headers, body: payload });
  const type = r.headers.get('content-type') ?? '';
  const res = { status: r.status, type };
  if (type.includes('json')) res.body = await r.json();
  else res.bytes = (await r.arrayBuffer()).byteLength;
  return res;
}
// One step: the request, then the check on its answer.
async function step(name, method, path, who, body, ok) {
  const res = await call(method, path, who, body);
  let pass;
  try {
    pass = ok(res);
  } catch {
    pass = false;
  }
  record(name, pass, {
    request: `${method} ${path}`,
    account: who ?? 'none',
    status: res.status,
    code: res.body?.error?.code,
    message: res.body?.error?.message,
  });
  return res;
}

// ---------- offline VNPay return stub ----------
const encode = (v) => encodeURIComponent(v).replace(/%20/g, '+');
function signedReturn(redirectUrl, overrides = {}) {
  const q = new URL(redirectUrl).searchParams;
  const fields = {
    vnp_TmnCode: q.get('vnp_TmnCode'),
    vnp_TxnRef: q.get('vnp_TxnRef'),
    vnp_Amount: q.get('vnp_Amount'),
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
    vnp_TransactionNo: String(Math.floor(Math.random() * 9e7) + 1e7),
    vnp_PayDate: q.get('vnp_CreateDate'),
    vnp_OrderInfo: q.get('vnp_OrderInfo'),
    vnp_BankCode: 'NCB',
    vnp_CardType: 'ATM',
    ...overrides,
  };
  const data = Object.keys(fields)
    .sort()
    .map((k) => encode(k) + '=' + encode(fields[k]))
    .join('&');
  fields.vnp_SecureHash = createHmac('sha512', SECRET).update(data).digest('hex');
  return new URLSearchParams(fields).toString();
}

const JPEG = readFileSync(resolve(HERE, '../../client/src/assets/home/family-6.jpg'));
function photoForm(bytes = JPEG, name = 'buoi-chup.jpg', type = 'image/jpeg') {
  const form = new FormData();
  form.append('photo', new Blob([bytes], { type }), name);
  return form;
}

const ACCOUNTS = ['linh', 'customer2', 'thao', 'mai', 'tuan', 'staff3', 'superadmin'];
const state = {};

async function flow() {
  // G2: sign-in for every demo account; the role comes back from the server.
  for (const name of ACCOUNTS) {
    const r = await login(name);
    record(`G2 sign-in ${name}`, r.status === 200 && !!tokens[name], {
      status: r.status,
      role: r.role,
    });
  }
  // G1: catalogue without a token.
  await step(
    'G1 catalogue answers without a token',
    'GET',
    '/api/catalogue',
    null,
    undefined,
    (r) => r.status === 200 && r.body.packages.length > 0,
  );
  await step(
    'G2 a customer token on an Admin endpoint is refused',
    'GET',
    '/api/admin/bookings',
    'linh',
    undefined,
    (r) => r.status === 403,
  );

  // G3: Linh writes in her thread; G4: Thảo reads and replies.
  await step(
    'G3 Linh sends a text in conv-linh-1024',
    'POST',
    '/api/conversations/messages',
    'linh',
    { kind: 'text', conversationId: 'conv-linh-1024', text: 'Em hỏi lại giờ trang điểm ạ.' },
    (r) => r.status === 201 || r.status === 200,
  );
  await step(
    'S4 customer2 cannot read Linh’s conversation',
    'GET',
    '/api/conversations/conv-linh-1024',
    'customer2',
    undefined,
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'G4 Thảo sees the conversation list',
    'GET',
    '/api/admin/conversations',
    'thao',
    undefined,
    (r) => r.status === 200,
  );
  await step(
    'G4 Thảo replies in conv-linh-1024',
    'POST',
    '/api/admin/conversations/conv-linh-1024/messages',
    'thao',
    { text: 'Trang điểm lúc 13:00 bạn nhé.' },
    (r) => r.status === 201 || r.status === 200,
  );

  // G5 / R1: the 09:00 clash, then the free afternoon.
  const clash = await step(
    'G5 R1 make-up with Mai at 09:00 clashes, names Mai 08:00–12:00 and offers a free time',
    'POST',
    '/api/availability/check',
    'thao',
    {
      items: [
        {
          resources: ['staff:mai'],
          start: '2026-10-24T09:00:00+07:00',
          end: '2026-10-24T10:00:00+07:00',
        },
        {
          resources: ['staff:tuan', 'room:phong-b'],
          start: '2026-10-24T10:00:00+07:00',
          end: '2026-10-24T12:00:00+07:00',
        },
      ],
    },
    (r) =>
      r.status === 200 &&
      r.body.available === false &&
      /Mai/.test(r.body.clashes[0].message) &&
      /08:00–12:00/.test(r.body.clashes[0].message) &&
      r.body.suggestion?.items?.length === 2,
  );
  state.suggestion = clash.body?.suggestion?.note;
  await step(
    'G5 R1 make-up 13:00–14:00 with Mai and shoot 14:00–16:00 with Tuấn in Phòng B are free',
    'POST',
    '/api/availability/check',
    'thao',
    {
      items: [
        {
          resources: ['staff:mai'],
          start: '2026-10-24T13:00:00+07:00',
          end: '2026-10-24T14:00:00+07:00',
        },
        {
          resources: ['staff:tuan', 'room:phong-b'],
          start: '2026-10-24T14:00:00+07:00',
          end: '2026-10-24T16:00:00+07:00',
        },
      ],
    },
    (r) => r.status === 200 && r.body.available === true,
  );

  // G6 / R2: no booking before agreement; agreement; booking in Chờ cọc 30%.
  await step(
    'G6 R2 Tạo booking on conv-linh-pending before Linh agrees is refused with 409',
    'POST',
    '/api/admin/bookings',
    'thao',
    {
      conversationId: 'conv-linh-pending',
      assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    },
    (r) => r.status === 409 && r.body.error.code === 'NOT_AGREED',
  );
  await step(
    'S4 customer2 cannot answer Linh’s proposal',
    'POST',
    '/api/conversations/conv-linh-pending/proposal-answers',
    'customer2',
    { proposalId: 'prop-linh-pending', decision: 'accepted' },
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'G6 Linh agrees to prop-linh-pending',
    'POST',
    '/api/conversations/conv-linh-pending/proposal-answers',
    'linh',
    { proposalId: 'prop-linh-pending', decision: 'accepted' },
    (r) => r.status === 200 || r.status === 201,
  );
  await step(
    'S4 Linh cannot create a booking (Admin endpoint)',
    'POST',
    '/api/admin/bookings',
    'linh',
    {
      conversationId: 'conv-linh-pending',
      assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    },
    (r) => r.status === 403,
  );
  const second = await step(
    'G6 R2 after agreement Thảo creates the booking, linked, Chờ cọc 30%, money from the package',
    'POST',
    '/api/admin/bookings',
    'thao',
    {
      conversationId: 'conv-linh-pending',
      assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    },
    (r) =>
      r.status === 201 &&
      r.body.booking.status === 'Chờ cọc 30%' &&
      r.body.booking.conversationId === 'conv-linh-pending' &&
      r.body.booking.price === 1800000 &&
      r.body.booking.deposit === 540000 &&
      r.body.booking.remaining === 1260000,
  );
  state.second = second.body?.booking?.code;
  await step(
    'G6 a second Tạo booking on the same conversation is refused',
    'POST',
    '/api/admin/bookings',
    'thao',
    {
      conversationId: 'conv-linh-pending',
      assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    },
    (r) => r.status === 409,
  );

  // G7 / R3, R4, R8 for GS-1024 (seeded in Chờ cọc 30%).
  await step(
    'S4 customer2 cannot read GS-1024',
    'GET',
    '/api/bookings/GS-1024',
    'customer2',
    undefined,
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'G7 Linh reads GS-1024 with 1.800.000đ, deposit 540.000đ, remainder 1.260.000đ',
    'GET',
    '/api/bookings/GS-1024',
    'linh',
    undefined,
    (r) =>
      r.status === 200 &&
      r.body.booking.price === 1800000 &&
      r.body.booking.deposit === 540000 &&
      r.body.booking.remaining === 1260000,
  );
  await step(
    'R3 a deposit request with its own amount is refused',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'deposit', amount: 1 },
    (r) => r.status === 400,
  );
  await step(
    'S4 customer2 cannot pay GS-1024’s deposit',
    'POST',
    '/api/payments',
    'customer2',
    { bookingCode: 'GS-1024', type: 'deposit' },
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'R6 the 70% before the deposit is refused',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'remaining' },
    (r) => r.status === 409,
  );
  const p1 = await step(
    'G7 deposit attempt for GS-1024: 540.000đ, Chờ thanh toán, VNPay redirect',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'deposit' },
    (r) =>
      r.status === 201 &&
      r.body.payment.amount === 540000 &&
      /vnp_Amount=54000000/.test(r.body.redirectUrl),
  );
  await step(
    'PO37 a second deposit attempt while the first is live answers 409 with its payment ID',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'deposit' },
    (r) => r.status === 409 && r.body.error.details?.paymentId === p1.body.payment.id,
  );
  await step(
    'R8 a tampered amount (signed, other vnp_Amount) is refused and changes nothing',
    'POST',
    '/api/payments/vnpay/confirm',
    'linh',
    { parameters: signedReturn(p1.body.redirectUrl, { vnp_Amount: '100' }) },
    (r) => r.status === 400 || r.status === 409,
  );
  await step(
    'R8 a changed signature is refused',
    'POST',
    '/api/payments/vnpay/confirm',
    'linh',
    {
      parameters: signedReturn(p1.body.redirectUrl).replace(
        /vnp_SecureHash=[0-9a-f]{4}/,
        'vnp_SecureHash=0000',
      ),
    },
    (r) => r.status === 400,
  );
  await step(
    'R8 R4 a failed result: attempt Thất bại, booking still Chờ cọc 30% (402)',
    'POST',
    '/api/payments/vnpay/confirm',
    'linh',
    {
      parameters: signedReturn(p1.body.redirectUrl, {
        vnp_ResponseCode: '24',
        vnp_TransactionStatus: '02',
      }),
    },
    (r) => r.status === 402 && r.body.error.details.bookingStatus === 'Chờ cọc 30%',
  );
  await step(
    'G7 after the failure GS-1024 is still Chờ cọc 30%, no reminder for it yet',
    'GET',
    '/api/reminders',
    'linh',
    undefined,
    (r) => r.status === 200 && !JSON.stringify(r.body).includes('GS-1024'),
  );
  await step(
    'R4 after the failed result GS-1024 itself is still Chờ cọc 30%',
    'GET',
    '/api/bookings/GS-1024',
    'linh',
    undefined,
    (r) => r.status === 200 && r.body.booking.status === 'Chờ cọc 30%',
  );
  const p2 = await step(
    'G7 a new deposit attempt after the failure',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'deposit' },
    (r) => r.status === 201,
  );
  const ok = signedReturn(p2.body.redirectUrl);
  await step(
    'G7 R4 R8 the signed success moves GS-1024 to Đã đặt lịch',
    'POST',
    '/api/payments/vnpay/confirm',
    'linh',
    { parameters: ok },
    (r) => r.status === 200 && r.body.booking.status === 'Đã đặt lịch',
  );
  await step(
    'R8 the same success sent again is applied once (200 or 409, never 500)',
    'POST',
    '/api/payments/vnpay/confirm',
    'linh',
    { parameters: ok },
    (r) => r.status === 200 || r.status === 409,
  );
  await step(
    'R4 a reminder for GS-1024 is listed for Linh, due 24 h before the 13:00 make-up',
    'GET',
    '/api/reminders',
    'linh',
    undefined,
    (r) =>
      r.status === 200 &&
      JSON.stringify(r.body).includes('GS-1024') &&
      JSON.stringify(r.body).includes('2026-10-23T13:00'),
  );

  // R4 taken in the meantime: the second booking's deposit after GS-1024 holds the slot.
  if (state.second) {
    const p3 = await step(
      `R4 deposit attempt for ${state.second} (same people and room)`,
      'POST',
      '/api/payments',
      'linh',
      { bookingCode: state.second, type: 'deposit' },
      (r) => r.status === 201,
    );
    await step(
      `R4 the signed success for ${state.second} re-checks: taken, stays Chờ cọc 30% with SLOT_CLASH`,
      'POST',
      '/api/payments/vnpay/confirm',
      'linh',
      { parameters: signedReturn(p3.body.redirectUrl) },
      (r) =>
        r.status === 409 &&
        r.body.error.code === 'SLOT_CLASH' &&
        r.body.error.details.bookingStatus === 'Chờ cọc 30%',
    );
  }

  // G8: staff jobs, status, previews.
  const jobs = await step(
    'G8 Tuấn’s jobs list GS-1024 shoot and edit',
    'GET',
    '/api/staff/jobs',
    'tuan',
    undefined,
    (r) =>
      r.status === 200 &&
      r.body.jobs.some((j) => j.jobId === 'job-GS-1024-shoot') &&
      r.body.jobs.some((j) => j.jobId === 'job-GS-1024-edit'),
  );
  state.jobs = jobs.body?.jobs
    ?.filter((j) => j.bookingCode === 'GS-1024')
    .map((j) => `${j.jobId}:${j.status}`);
  await step(
    'S4 staff3 cannot update GS-1024’s shoot job',
    'PATCH',
    '/api/staff/jobs/job-GS-1024-shoot',
    'staff3',
    { status: 'Đang làm' },
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'S4 staff3 cannot add previews to GS-1024',
    'POST',
    '/api/staff/jobs/job-GS-1024-shoot/photos',
    'staff3',
    photoForm(),
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'S5 an HTML file named photo.jpg sent as image/jpeg is refused',
    'POST',
    '/api/staff/jobs/job-GS-1024-shoot/photos',
    'tuan',
    photoForm(Buffer.from('<!doctype html><script>x</script>'), 'photo.jpg'),
    (r) => r.status === 400,
  );
  const up1 = await step(
    'G8 Tuấn adds a preview (real JPEG) to GS-1024',
    'POST',
    '/api/staff/jobs/job-GS-1024-shoot/photos',
    'tuan',
    photoForm(),
    (r) => r.status === 201,
  );
  const up2 = await step(
    'G8 Tuấn adds a second preview, named ../../index.js',
    'POST',
    '/api/staff/jobs/job-GS-1024-shoot/photos',
    'tuan',
    photoForm(JPEG, '../../index.js'),
    (r) => r.status === 201,
  );
  const photoId = (res) =>
    res.body?.photo?.photoId ?? res.body?.photo?.id ?? res.body?.preview?.photoId;
  state.photos = [photoId(up1), photoId(up2)].filter(Boolean);
  record('G8 both uploads answered a photo ID', state.photos.length === 2, {
    photos: state.photos,
  });
  await step(
    'G9 R6 the 70% before the shoot is done is refused',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'remaining' },
    (r) => r.status === 409,
  );
  await step(
    'G8 Mai marks the make-up Đang làm',
    'PATCH',
    '/api/staff/jobs/job-GS-1024-makeup',
    'mai',
    { status: 'Đang làm' },
    (r) => r.status === 200,
  );
  await step(
    'G8 Mai marks the make-up Hoàn thành',
    'PATCH',
    '/api/staff/jobs/job-GS-1024-makeup',
    'mai',
    { status: 'Hoàn thành' },
    (r) => r.status === 200,
  );
  await step(
    'G8 Tuấn marks the shoot Đang làm',
    'PATCH',
    '/api/staff/jobs/job-GS-1024-shoot',
    'tuan',
    { status: 'Đang làm' },
    (r) => r.status === 200,
  );
  await step(
    'G8 Tuấn marks the shoot Hoàn thành',
    'PATCH',
    '/api/staff/jobs/job-GS-1024-shoot',
    'tuan',
    { status: 'Hoàn thành' },
    (r) => r.status === 200,
  );

  // Previews: who may open them.
  if (state.photos[0]) {
    const p = encodeURIComponent(state.photos[0]);
    await step(
      'S4 a preview without a token answers 401',
      'GET',
      `/api/previews/${p}`,
      null,
      undefined,
      (r) => r.status === 401,
    );
    await step(
      'S4 customer2 cannot open GS-1024’s preview',
      'GET',
      `/api/previews/${p}`,
      'customer2',
      undefined,
      (r) => r.status === 403 || r.status === 404,
    );
    await step(
      'G8 Linh opens her preview: image type, same bytes length',
      'GET',
      `/api/previews/${p}`,
      'linh',
      undefined,
      (r) => r.status === 200 && /^image\//.test(r.type) && r.bytes === JPEG.length,
    );
  }

  // G9 / R5, R6: choose, pay 70%, final link, Nhận ảnh.
  await step(
    'S4 customer2 cannot choose GS-1024’s photos',
    'PUT',
    '/api/bookings/GS-1024/selection',
    'customer2',
    { photoIds: state.photos.slice(0, 1) },
    (r) => r.status === 403 || r.status === 404,
  );
  await step(
    'R5 a photo of another booking is refused',
    'PUT',
    '/api/bookings/GS-1024/selection',
    'linh',
    { photoIds: ['ph-GS-1020-001'] },
    (r) => r.status === 400,
  );
  await step(
    'R6 the 70% before the choice is saved is refused',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'remaining' },
    (r) => r.status === 409,
  );
  await step(
    'G9 R5 Linh saves her choice of the two previews',
    'PUT',
    '/api/bookings/GS-1024/selection',
    'linh',
    { photoIds: state.photos },
    (r) =>
      r.status === 200 &&
      r.body.gallery.selection.photoIds.length === 2 &&
      r.body.gallery.photoLimit === 30,
  );
  await step(
    'R6 Nhận ảnh before the 70% is refused',
    'POST',
    '/api/bookings/GS-1024/receive',
    'linh',
    undefined,
    (r) => r.status === 409,
  );
  await step(
    'R7 the final link before the 70% is refused',
    'PUT',
    '/api/admin/bookings/GS-1024/final-link',
    'thao',
    { finalFileUrl: 'https://files.example.org/GS-1024' },
    (r) => r.status === 409,
  );
  const p4 = await step(
    'G9 R3 the 70% attempt: 1.260.000đ from the booking',
    'POST',
    '/api/payments',
    'linh',
    { bookingCode: 'GS-1024', type: 'remaining' },
    (r) => r.status === 201 && r.body.payment.amount === 1260000,
  );
  await step(
    'G9 R8 the signed success records the 70%',
    'POST',
    '/api/payments/vnpay/confirm',
    'linh',
    { parameters: signedReturn(p4.body.redirectUrl) },
    (r) => r.status === 200,
  );
  await step(
    'R5 after the 70% the choice is locked: a new save is refused',
    'PUT',
    '/api/bookings/GS-1024/selection',
    'linh',
    { photoIds: state.photos.slice(0, 1) },
    (r) => r.status === 409,
  );
  await step(
    'R6 Nhận ảnh with no final link is refused',
    'POST',
    '/api/bookings/GS-1024/receive',
    'linh',
    undefined,
    (r) => r.status === 409,
  );
  const edit = await call('GET', '/api/staff/jobs/job-GS-1024-edit', 'tuan');
  const version = edit.body?.job?.editing?.version;
  record(
    'G8 the edit job shows Linh’s two photos to Tuấn',
    edit.status === 200 && edit.body.job.selection?.photoIds?.length === 2,
    {
      request: 'GET /api/staff/jobs/job-GS-1024-edit',
      account: 'tuan',
      status: edit.status,
      version,
    },
  );
  await step(
    'G8 Tuấn marks both photos Đã xong',
    'PATCH',
    '/api/staff/jobs/job-GS-1024-edit/editing',
    'tuan',
    { version, changes: state.photos.map((photoId) => ({ photoId, status: 'Đã xong' })) },
    (r) => r.status === 200,
  );
  const edit2 = await call('GET', '/api/staff/jobs/job-GS-1024-edit', 'tuan');
  await step(
    'G8 Tuấn reports the editing done (edit job Hoàn thành)',
    'POST',
    '/api/staff/jobs/job-GS-1024-edit/editing/report',
    'tuan',
    {
      version: edit2.body?.job?.editing?.version,
      handoffUrl: 'https://files.example.org/handoff/GS-1024',
    },
    (r) => r.status === 200 && r.body.job.status === 'Hoàn thành',
  );
  await step(
    'S4 Linh cannot add the file link (Admin endpoint)',
    'PUT',
    '/api/admin/bookings/GS-1024/final-link',
    'linh',
    { finalFileUrl: 'https://files.example.org/GS-1024' },
    (r) => r.status === 403,
  );
  await step(
    'G10 Thảo stores the final link',
    'PUT',
    '/api/admin/bookings/GS-1024/final-link',
    'thao',
    { finalFileUrl: 'https://files.example.org/GS-1024' },
    (r) => r.status === 200 && r.body.booking.finalFileUrl === 'https://files.example.org/GS-1024',
  );
  await step(
    'G9 R6 Nhận ảnh makes GS-1024 Hoàn thành',
    'POST',
    '/api/bookings/GS-1024/receive',
    'linh',
    undefined,
    (r) => r.status === 200 && r.body.gallery.bookingStatus === 'Hoàn thành',
  );
  await step(
    'R6 Nhận ảnh again does not jump further (409 or same state, never 500)',
    'POST',
    '/api/bookings/GS-1024/receive',
    'linh',
    undefined,
    (r) => r.status === 409 || (r.status === 200 && r.body.gallery.bookingStatus === 'Hoàn thành'),
  );

  // G10 / R7: the booking list; a change of a completed booking is refused; cancel frees resources.
  await step(
    'G10 Thảo reads GS-1024 as Hoàn thành',
    'GET',
    '/api/admin/bookings/GS-1024',
    'thao',
    undefined,
    (r) => r.status === 200 && r.body.booking.status === 'Hoàn thành',
  );
  await step(
    'R7 rescheduling a Hoàn thành booking is refused with 409',
    'PATCH',
    '/api/admin/bookings/GS-1024/schedule',
    'thao',
    {
      items: [
        {
          resources: ['staff:mai'],
          start: '2026-10-25T13:00:00+07:00',
          end: '2026-10-25T14:00:00+07:00',
        },
        {
          resources: ['staff:tuan', 'room:phong-b'],
          start: '2026-10-25T14:00:00+07:00',
          end: '2026-10-25T16:00:00+07:00',
        },
      ],
    },
    (r) => r.status === 409,
  );
  if (state.second) {
    const move = (start1, end1, start2, end2) => ({
      items: [
        { resources: ['staff:mai'], start: start1, end: end1 },
        { resources: ['staff:tuan', 'room:phong-b'], start: start2, end: end2 },
      ],
    });
    await step(
      `R7 moving ${state.second} to 09:00 on 24/10 clashes with Mai and is refused with the reason`,
      'PATCH',
      `/api/admin/bookings/${state.second}/schedule`,
      'thao',
      move(
        '2026-10-24T09:00:00+07:00',
        '2026-10-24T10:00:00+07:00',
        '2026-10-24T10:00:00+07:00',
        '2026-10-24T12:00:00+07:00',
      ),
      (r) =>
        r.status === 409 &&
        r.body.error.code === 'SLOT_CLASH' &&
        /Mai/.test(r.body.error.message + JSON.stringify(r.body.error.details ?? {})),
    );
    await step(
      `R7 moving ${state.second} to a free time on 25/10 is accepted`,
      'PATCH',
      `/api/admin/bookings/${state.second}/schedule`,
      'thao',
      move(
        '2026-10-25T13:00:00+07:00',
        '2026-10-25T14:00:00+07:00',
        '2026-10-25T14:00:00+07:00',
        '2026-10-25T16:00:00+07:00',
      ),
      (r) => r.status === 200,
    );
  }
  if (state.second) {
    await step(
      `R7 Thảo cancels ${state.second} (Chờ cọc 30%, its deposit recorded but the slot was taken)`,
      'POST',
      `/api/admin/bookings/${state.second}/cancel`,
      'thao',
      {},
      (r) => r.status === 200 && r.body.booking.status === 'Đã hủy',
    );
    await step(
      `R7 Linh sees ${state.second} as Đã hủy`,
      'GET',
      `/api/bookings/${state.second}`,
      'linh',
      undefined,
      (r) => r.status === 200 && r.body.booking.status === 'Đã hủy',
    );
  }

  // G11: Superadmin settings; Admin refused.
  await step(
    'G11 Superadmin reads the settings',
    'GET',
    '/api/admin/settings',
    'superadmin',
    undefined,
    (r) => r.status === 200,
  );
  await step(
    'S4 Thảo cannot change the settings',
    'PUT',
    '/api/admin/settings',
    'thao',
    { reminderLeadHours: 24 },
    (r) => r.status === 403,
  );
  await step(
    'S4 Thảo cannot create an Admin account',
    'POST',
    '/api/admin/accounts',
    'thao',
    { name: 'X', email: 'x@gradstudio.test', password: 'demo12345' },
    (r) => r.status === 403,
  );
}

async function afterRestart() {
  for (const name of ['linh', 'thao', 'tuan']) await login(name);
  const state = JSON.parse(readFileSync(join(OUT, 'flow.json'), 'utf8')).state;
  await step(
    'restart without seed: GS-1024 is still Hoàn thành for Linh',
    'GET',
    '/api/bookings/GS-1024',
    'linh',
    undefined,
    (r) => r.status === 200 && r.body.booking.status === 'Hoàn thành',
  );
  await step(
    'restart: the final link and the saved choice are still in the gallery',
    'GET',
    '/api/bookings/GS-1024/gallery',
    'linh',
    undefined,
    (r) =>
      r.status === 200 &&
      r.body.gallery.finalFileUrl === 'https://files.example.org/GS-1024' &&
      r.body.gallery.selection.photoIds.length === 2,
  );
  if (state.photos?.[0])
    await step(
      'restart: the uploaded preview file is still served from UPLOAD_DIR',
      'GET',
      `/api/previews/${encodeURIComponent(state.photos[0])}`,
      'linh',
      undefined,
      (r) => r.status === 200 && /^image\//.test(r.type) && r.bytes === JPEG.length,
    );
  await step(
    'restart: the reminder of GS-1024 is still listed',
    'GET',
    '/api/reminders',
    'linh',
    undefined,
    (r) => r.status === 200 && JSON.stringify(r.body).includes('GS-1024'),
  );
  if (state.second)
    await step(
      `restart: ${state.second} is still Đã hủy for Thảo`,
      'GET',
      `/api/admin/bookings/${state.second}`,
      'thao',
      undefined,
      (r) => r.status === 200 && r.body.booking.status === 'Đã hủy',
    );
  await step(
    'restart: Tuấn’s GS-1024 jobs are all Hoàn thành',
    'GET',
    '/api/staff/jobs',
    'tuan',
    undefined,
    (r) =>
      r.status === 200 &&
      r.body.jobs
        .filter((j) => j.bookingCode === 'GS-1024')
        .every((j) => j.status === 'Hoàn thành'),
  );
  return state;
}

mkdirSync(OUT, { recursive: true });
let finalState = state;
try {
  if (PHASE === 'flow') await flow();
  else finalState = await afterRestart();
} catch (error) {
  record('the walk-through ran to the end', false, {
    error: String(error?.stack ?? error).slice(0, 600),
  });
}
writeFileSync(
  join(OUT, `${PHASE}.json`),
  JSON.stringify(
    {
      phase: PHASE,
      base: BASE,
      gateway: 'offline VNPay return stub signed with a random per-run key; not a sandbox payment',
      passed: steps.length - failed,
      total: steps.length,
      state: finalState,
      steps,
    },
    null,
    2,
  ) + '\n',
);
console.info(`\n${steps.length - failed}/${steps.length} steps passed`);
process.exitCode = failed ? 1 : 0;
