// staff-jobs.md and the preview bytes of gallery.md over HTTP. Every test starts its own mock
// from the shared seed; payment IDs, deadlines and photo IDs are read from the answers.
//
// The gallery's endpoints (gallery.md) are tested over HTTP in gallery.test.mjs.
//
// Harness-only state. readyForRemaining (payment-rules.mjs, Vy, #29) reads the saved choice of
// the store, never the seed flag `photosChosen`. Where a test needs a saved choice, a payable
// remaining or a completed booking, it sets it inside the mock's own process: `setup` code runs
// before the loader, and control lines on stdin (`control` below) run later: `select` calls the
// store's saveSelection, `bookingStatus` sets a status, and `advance` moves the mock's clock.
// None of this is the customer saving a choice; mock/data/*.json is never touched.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import readline from 'node:readline';
import { describe, test } from 'node:test';
import zlib from 'node:zlib';

const href = (file) => new URL(file, import.meta.url).href;
const SEED_JPEG = (n) =>
  fs.readFileSync(new URL(`../data/previews/ph-GS-1020-${n}.jpg`, import.meta.url));
const MiB = 1024 * 1024;
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SEED_IDS = Array.from(
  { length: 12 },
  (_, n) => `ph-GS-1020-${String(n + 1).padStart(3, '0')}`,
);
const EDIT_START = 'Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.';
const PAID_JOB = 'Khách đã trả đủ 70%, việc này đã khóa.';
const CANCELLED_JOB = 'Booking đã hủy, không cập nhật được việc này.';
const FINAL_LINK = 'Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.';
const CHOOSE = 'Chọn một ảnh JPEG hoặc PNG.';
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };

// A real 4 × 4 RGB PNG, built here so the test needs no extra asset.
function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) {
    let c = (crc ^ byte) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, payload) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), payload]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
function realPng() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(4, 0);
  ihdr.writeUInt32BE(4, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const rows = [];
  for (let y = 0; y < 4; y++) {
    rows.push(Buffer.from([0, ...Array.from({ length: 12 }, (_, i) => (y * 60 + i * 20) % 256)]));
  }
  return Buffer.concat([
    PNG_SIG,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}
// A file of `size` bytes that only starts with the PNG signature, like the contract's stand-ins.
const standIn = (size) => {
  const file = Buffer.alloc(size, 0x20);
  PNG_SIG.copy(file);
  return file;
};

// A multipart body written by hand, for the cases FormData cannot make.
function multipart(boundary, parts, { preamble = '', epilogue = '', close = true } = {}) {
  const chunks = [Buffer.from(preamble ? preamble + '\r\n' : '')];
  for (const { name, filename, type, data } of parts) {
    let head = `--${boundary}\r\nContent-Disposition: form-data; name="${name}"`;
    if (filename !== undefined) head += `; filename="${filename}"`;
    head += '\r\n';
    if (type) head += `Content-Type: ${type}\r\n`;
    chunks.push(Buffer.from(head + '\r\n'), Buffer.from(data), Buffer.from('\r\n'));
  }
  if (close) chunks.push(Buffer.from(`--${boundary}--\r\n${epilogue}`));
  return Buffer.concat(chunks);
}

async function startMock(t, setup = '') {
  const script = [
    // The harness clock: `advance` moves Date.now for every module of this mock.
    'const realNow = Date.now; let offset = 0; Date.now = () => realNow() + offset;',
    `const { data } = await import(${JSON.stringify(href('../schedule.mjs'))});`,
    setup,
    `const store = await import(${JSON.stringify(href('../previews.mjs'))});`,
    `const readline = await import('node:readline');`,
    'const byCode = (code) => data.bookings.bookings.find((b) => b.code === code);',
    "readline.createInterface({ input: process.stdin }).on('line', (line) => {",
    '  const { id, cmd, code, value } = JSON.parse(line);',
    "  if (cmd === 'advance') offset += value;",
    "  if (cmd === 'select') store.saveSelection(byCode(code), value);",
    "  if (cmd === 'bookingStatus') byCode(code).status = value;",
    '  process.stdout.write(`harness-ack ${id}\\n`);',
    '});',
    `await import(${JSON.stringify(href('../server.mjs'))});`,
  ].join('\n');
  const server = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const exited = once(server, 'exit');
  t.after(async () => {
    if (server.exitCode === null) server.kill();
    await exited;
  });
  const lines = readline.createInterface({ input: server.stdout });
  const acks = new Map();
  let started;
  const ready = new Promise((resolve) => (started = resolve));
  lines.on('line', (line) => {
    const url = /http:\/\/localhost:\d+/.exec(line);
    if (url) started(url[0]);
    const ack = /^harness-ack (\d+)$/.exec(line);
    if (ack) acks.get(Number(ack[1]))?.();
  });
  const origin = await Promise.race([
    ready,
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  let nextAck = 1;
  let offset = 0;
  function control(cmd, fields = {}) {
    const id = nextAck++;
    if (cmd === 'advance') offset += fields.value;
    const done = new Promise((resolve) => acks.set(id, resolve));
    server.stdin.write(JSON.stringify({ id, cmd, ...fields }) + '\n');
    return done;
  }

  // The mock's token is `token-<user id>` (auth.md), so it needs no sign-in.
  async function send(method, path, { as = 'u-tuan', body, raw, type, headers = {} } = {}) {
    const all = { ...headers };
    if (as) all.Authorization = 'Bearer token-' + as;
    if (body !== undefined && !(body instanceof FormData)) all['Content-Type'] = 'application/json';
    if (type) all['Content-Type'] = type;
    const response = await fetch(origin + '/api' + path, {
      method,
      headers: all,
      body:
        raw ??
        (body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body)),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    const isJson = (response.headers.get('content-type') || '').startsWith('application/json');
    return {
      status: response.status,
      headers: response.headers,
      bytes,
      json: isJson ? JSON.parse(bytes.toString('utf8')) : null,
    };
  }
  async function call(method, path, options = {}, expected = 200) {
    const answer = await send(method, path, options);
    assert.equal(
      answer.status,
      expected,
      `${method} ${path} ${answer.bytes.toString().slice(0, 300)}`,
    );
    return answer.json;
  }
  const api = {
    server,
    exited,
    control,
    // The mock's clock: real time plus every `advance` sent so far.
    now: () => Date.now() + offset,
    send,
    call,
    jobs: async (as = 'u-tuan') => (await call('GET', '/staff/jobs', { as })).jobs,
    job: async (jobId, as = 'u-tuan') => (await call('GET', '/staff/jobs/' + jobId, { as })).job,
    patch: (jobId, status, as = 'u-tuan', expected = 200) =>
      call('PATCH', '/staff/jobs/' + jobId, { as, body: { status } }, expected),
    upload(
      jobId,
      file,
      { as = 'u-tuan', name = 'photo', filename = 'anh.png', type = 'image/png' } = {},
    ) {
      const form = new FormData();
      form.append(name, new Blob([file], { type }), filename);
      return send('POST', `/staff/jobs/${jobId}/photos`, { as, body: form });
    },
    photo: (photoId, as = 'u-linh', headers) =>
      send('GET', '/previews/' + photoId, { as, headers }),
    // GS-1024 created from conv-linh-1024 and confirmed by a successful deposit, as in the
    // contract's examples: its jobs are made by assignJobs.
    async confirmGS1024(people = assignments) {
      const { booking } = await call(
        'POST',
        '/admin/bookings',
        { as: 'u-thao', body: { conversationId: 'conv-linh-1024', assignments: people } },
        201,
      );
      assert.equal(booking.code, 'GS-1024');
      const deposit = await api.pay('GS-1024', 'deposit');
      await api.settle(deposit, 'success');
    },
    pay: async (code, type = 'remaining') =>
      (await call('POST', '/payments', { as: 'u-linh', body: { bookingCode: code, type } }, 201))
        .payment,
    settle: (payment, outcome, expected = outcome === 'success' ? 200 : 402) =>
      call('POST', `/payments/${payment.id}/result`, { as: 'u-linh', body: { outcome } }, expected),
    bookingStatus: async (code) =>
      (await call('GET', '/admin/bookings/' + code, { as: 'u-thao' })).booking.status,
  };
  return api;
}

const errorOf = (answer) => answer.json?.error;
const vnTime = (iso) => {
  const d = new Date(Date.parse(iso) + 7 * 3600000);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} ngày ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
const SUMMARY_KEYS = [
  'allowedStatuses',
  'bookingCode',
  'bookingStatus',
  'customerName',
  'end',
  'extras',
  'jobId',
  'notice',
  'package',
  'readOnly',
  'rooms',
  'shootType',
  'start',
  'status',
  'type',
];
const DETAIL_KEYS = [...SUMMARY_KEYS, 'previews', 'selectedPhotos', 'selection', 'editing'].sort();

describe('jobs: list and detail', () => {
  test('each staff member sees only their jobs, in the contract order, without contact or payment data', async (t) => {
    const api = await startMock(t);
    const tuan = await api.jobs();
    assert.deepEqual(
      tuan.map((j) => j.jobId),
      ['job-GS-1020-shoot', 'job-GS-1022-shoot', 'job-GS-1020-edit', 'job-GS-1022-edit'],
    );
    for (const job of tuan) assert.deepEqual(Object.keys(job).sort(), SUMMARY_KEYS);
    assert.deepEqual(tuan[0], {
      jobId: 'job-GS-1020-shoot',
      bookingCode: 'GS-1020',
      type: 'shoot',
      status: 'Hoàn thành',
      start: '2026-10-17T09:00:00+07:00',
      end: '2026-10-17T10:00:00+07:00',
      rooms: [{ resource: 'room:phong-b', name: 'Phòng B' }],
      bookingStatus: 'Đã đặt lịch',
      customerName: 'Nguyễn Thùy Linh',
      shootType: 'Chân dung CV',
      package: 'Chân dung CV',
      extras: ['Trang điểm'],
      readOnly: false,
      notice: null,
      allowedStatuses: ['Chưa bắt đầu', 'Đang làm'],
    });
    const mai = await api.jobs('u-mai');
    assert.deepEqual(
      mai.map((j) => [j.jobId, j.rooms]),
      [
        ['job-GS-1020-makeup', []],
        ['job-GS-1022-makeup', []],
      ],
    );
    const text = JSON.stringify([tuan, mai]);
    for (const secret of ['@', 'email', 'phone', 'amount', 'payments', 'assigneeId', 'pay-']) {
      assert.ok(!text.includes(secret), `the list shows ${secret}`);
    }

    const shoot = await api.job('job-GS-1020-shoot');
    assert.deepEqual(Object.keys(shoot).sort(), DETAIL_KEYS);
    assert.deepEqual(
      shoot.previews.photos.map((p) => p.photoId),
      SEED_IDS,
    );
    assert.deepEqual(shoot.previews.photos[0], {
      photoId: 'ph-GS-1020-001',
      bookingCode: 'GS-1020',
      url: '/api/previews/ph-GS-1020-001',
      alt: 'Ảnh xem trước 001 của booking GS-1020',
      uploadedAt: '2026-10-17T15:00:00+07:00',
    });
    assert.equal(shoot.previews.canUpload, true);
    assert.equal(shoot.selection, null);
    assert.equal(shoot.selectedPhotos, null);
    assert.equal(shoot.editing, null);
    const makeup = await api.job('job-GS-1020-makeup', 'u-mai');
    assert.deepEqual(
      [makeup.previews, makeup.selection, makeup.selectedPhotos],
      [null, null, null],
    );
    const edit = await api.job('job-GS-1020-edit');
    assert.equal(edit.previews, null);
    assert.deepEqual(edit.selection, { photoIds: [], savedAt: null, locked: false });
    assert.deepEqual(edit.selectedPhotos, []);
    assert.equal(edit.notice, EDIT_START);
    assert.deepEqual(edit.allowedStatuses, []);
  });

  test('token, role, unknown and foreign jobs, query and body are refused in the contract order', async (t) => {
    const api = await startMock(t);
    const before = await api.jobs();
    for (const [as, status, code] of [
      [null, 401, 'UNAUTHENTICATED'],
      ['u-nobody', 401, 'UNAUTHENTICATED'],
      ['u-linh', 403, 'FORBIDDEN'],
      ['u-thao', 403, 'FORBIDDEN'],
      ['u-superadmin', 403, 'FORBIDDEN'],
    ]) {
      for (const [method, path, body] of [
        ['GET', '/staff/jobs'],
        ['GET', '/staff/jobs/job-GS-1020-shoot'],
        ['PATCH', '/staff/jobs/job-GS-1020-shoot', { status: 'Đang làm' }],
      ]) {
        const answer = await api.send(method, path, { as, body });
        assert.equal(answer.status, status, `${as} ${method} ${path}`);
        assert.equal(errorOf(answer).code, code);
      }
    }
    for (const id of ['job-GS-9999-shoot', 'job-GS-1020-photo', 'abc', '%E0%A4%A']) {
      const answer = await api.send('GET', '/staff/jobs/' + id);
      assert.equal(answer.status, 404, id);
      assert.equal(errorOf(answer).message, 'Không tìm thấy việc này.');
    }
    const foreign = await api.send('GET', '/staff/jobs/job-GS-1020-makeup');
    assert.equal(foreign.status, 403);
    assert.equal(errorOf(foreign).message, 'Bạn không có quyền thực hiện thao tác này.');

    const fields = async (path, options, expected = 400) => {
      const answer = await api.send('PATCH', path, options);
      assert.equal(answer.status, expected, JSON.stringify(answer.json));
      return errorOf(answer).details?.fields ?? errorOf(answer).message;
    };
    const STATUS = 'Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành.';
    const own = '/staff/jobs/job-GS-1020-shoot';
    assert.deepEqual(await fields(own, { body: {} }), { status: STATUS });
    assert.deepEqual(await fields(own, { body: { status: 'Xong' } }), { status: STATUS });
    assert.deepEqual(await fields(own, { body: ['Đang làm'] }), { status: STATUS });
    assert.deepEqual(await fields(own, {}), { status: STATUS });
    assert.deepEqual(await fields(own, { body: { status: 'Đang làm', note: 'x' } }), {
      note: 'Trường này không được hỗ trợ.',
    });
    assert.equal(
      await fields(own, { raw: '{"status":', type: 'application/json' }),
      'Nội dung gửi lên không phải JSON hợp lệ.',
    );
    assert.deepEqual(await fields(own + '?x=1', { body: { status: 'Đang làm' } }), {
      x: 'Trường này không được hỗ trợ.',
    });
    // Validation comes before existence and owner.
    assert.deepEqual(await fields('/staff/jobs/job-GS-9999-shoot', { body: {} }), {
      status: STATUS,
    });
    assert.deepEqual(await fields('/staff/jobs/job-GS-1020-makeup', { body: {} }), {
      status: STATUS,
    });
    assert.equal(
      await fields('/staff/jobs/job-GS-1020-makeup', { body: { status: 'Đang làm' } }, 403),
      'Bạn không có quyền thực hiện thao tác này.',
    );
    for (const path of ['/staff/jobs?x=1', '/staff/jobs/job-GS-1020-shoot?x=1']) {
      const answer = await api.send('GET', path);
      assert.equal(answer.status, 400, path);
      assert.deepEqual(errorOf(answer).details.fields, { x: 'Trường này không được hỗ trợ.' });
    }
    assert.deepEqual(await api.jobs(), before, 'a refused request changed a job');
    assert.deepEqual(
      (await api.jobs('u-mai')).map((j) => j.status),
      ['Hoàn thành', 'Hoàn thành'],
    );
  });
});

describe('jobs: the same records as Admin and payments', () => {
  test('confirmed GS-1024 gets its jobs; the IDs stay after a schedule change and a cancellation', async (t) => {
    const api = await startMock(t);
    await api.confirmGS1024();
    const ids = (await api.jobs()).map((j) => j.jobId);
    assert.ok(ids.includes('job-GS-1024-shoot') && ids.includes('job-GS-1024-edit'));
    const shoot = await api.job('job-GS-1024-shoot');
    assert.deepEqual(
      [shoot.start, shoot.end, shoot.status, shoot.allowedStatuses],
      [
        '2026-10-24T14:00:00+07:00',
        '2026-10-24T16:00:00+07:00',
        'Chưa bắt đầu',
        ['Đang làm', 'Hoàn thành'],
      ],
    );
    assert.deepEqual(shoot.previews, { canUpload: true, notice: null, photos: [] });

    // Admin moves the booking: the staff job moves with it and keeps its ID.
    const items = [
      {
        resources: ['staff:mai'],
        start: '2026-10-28T13:00:00+07:00',
        end: '2026-10-28T14:00:00+07:00',
      },
      {
        resources: ['staff:tuan', 'room:phong-b'],
        start: '2026-10-28T14:00:00+07:00',
        end: '2026-10-28T16:00:00+07:00',
      },
    ];
    await api.call('PATCH', '/admin/bookings/GS-1024/schedule', { as: 'u-thao', body: { items } });
    const moved = await api.job('job-GS-1024-shoot');
    assert.deepEqual(
      [moved.jobId, moved.start],
      ['job-GS-1024-shoot', '2026-10-28T14:00:00+07:00'],
    );
    assert.equal((await api.job('job-GS-1024-makeup', 'u-mai')).start, '2026-10-28T13:00:00+07:00');

    // A status set here is the status Admin's own rule reads: a started shoot blocks a move.
    await api.patch('job-GS-1024-shoot', 'Đang làm');
    const refused = await api.send('PATCH', '/admin/bookings/GS-1024/schedule', {
      as: 'u-thao',
      body: { items },
    });
    assert.equal(refused.status, 409);
    assert.equal(
      await api.bookingStatus('GS-1024'),
      'Đã đặt lịch',
      'a job status moved the booking',
    );

    await api.call('POST', '/admin/bookings/GS-1024/cancel', { as: 'u-thao' });
    const after = await api.jobs();
    const cancelled = after.filter((j) => j.bookingCode === 'GS-1024');
    assert.deepEqual(
      cancelled.map((j) => [j.jobId, j.bookingStatus, j.readOnly, j.notice, j.allowedStatuses]),
      [
        ['job-GS-1024-shoot', 'Đã hủy', true, CANCELLED_JOB, []],
        ['job-GS-1024-edit', 'Đã hủy', true, CANCELLED_JOB, []],
      ],
    );
    // Rule 5 also refuses naming the current status.
    for (const status of ['Đang làm', 'Hoàn thành']) {
      const answer = await api.send('PATCH', '/staff/jobs/job-GS-1024-shoot', { body: { status } });
      assert.equal(answer.status, 409);
      assert.equal(errorOf(answer).message, CANCELLED_JOB);
    }
    const detail = await api.job('job-GS-1024-shoot');
    assert.deepEqual(detail.previews, {
      canUpload: false,
      notice: 'Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.',
      photos: [],
    });
  });

  test('seed locks: GS-1022 paid remaining locks make-up and shoot; GS-1020 shoot moves freely', async (t) => {
    const api = await startMock(t);
    for (const [jobId, as] of [
      ['job-GS-1022-shoot', 'u-tuan'],
      ['job-GS-1022-makeup', 'u-mai'],
    ]) {
      for (const status of ['Đang làm', 'Hoàn thành']) {
        const answer = await api.send('PATCH', '/staff/jobs/' + jobId, { as, body: { status } });
        assert.equal(answer.status, 409, `${jobId} ${status}`);
        assert.equal(errorOf(answer).message, PAID_JOB);
      }
      const job = await api.job(jobId, as);
      assert.deepEqual([job.readOnly, job.notice, job.allowedStatuses], [true, PAID_JOB, []]);
    }
    // GS-1022 has no final link in the seed, so its edit job is not locked as a whole. Its seed
    // holds a saved choice (mock/data/previews.json) and its remaining is paid, so rule 9 lets
    // the edit start again; the choice is locked by that payment. Without a saved choice the
    // start is refused: see "a paid remaining without a saved choice does not start the edit".
    const edit = await api.job('job-GS-1022-edit');
    assert.deepEqual(
      [edit.readOnly, edit.notice, edit.allowedStatuses, edit.selection],
      [
        false,
        null,
        ['Chưa bắt đầu', 'Đang làm'],
        {
          photoIds: ['ph-GS-1022-003', 'ph-GS-1022-001'],
          savedAt: '2026-10-22T17:30:00+07:00',
          locked: true,
        },
      ],
    );
    assert.deepEqual(
      edit.selectedPhotos.map((p) => p.photoId),
      ['ph-GS-1022-003', 'ph-GS-1022-001'],
    );
    await api.patch('job-GS-1022-edit', 'Đang làm');
    await api.patch('job-GS-1022-edit', 'Chưa bắt đầu');

    // No remaining payment exists for GS-1020: back and forth, no-op included, booking unchanged.
    await api.patch('job-GS-1020-shoot', 'Đang làm');
    await api.patch('job-GS-1020-shoot', 'Chưa bắt đầu');
    const done = await api.patch('job-GS-1020-shoot', 'Hoàn thành');
    assert.deepEqual(done.job.allowedStatuses, ['Chưa bắt đầu', 'Đang làm']);
    const same = await api.patch('job-GS-1020-shoot', 'Hoàn thành');
    assert.equal(same.job.status, 'Hoàn thành');
    assert.equal(await api.bookingStatus('GS-1020'), 'Đã đặt lịch');
  });
});

describe('jobs: remaining payments, the shoot lock and the edit start', () => {
  // GS-1020: deposit paid, shoot `Hoàn thành`. The remaining can be created once a choice is
  // saved in the store, so the harness saves one.
  async function payableGS1020(
    api,
    photoIds = ['ph-GS-1020-012', 'ph-GS-1020-004', 'ph-GS-1020-007'],
  ) {
    await api.control('select', { code: 'GS-1020', value: photoIds });
  }

  test('pending payments lock the shoot until they fail or expire; a paid one locks every job but edit', async (t) => {
    const api = await startMock(t);
    await payableGS1020(api);
    const p1 = await api.pay('GS-1020');
    await api.control('advance', { value: 60_000 });
    const p2 = await api.pay('GS-1020');
    assert.ok(Date.parse(p2.expiresAt) > Date.parse(p1.expiresAt));
    const rule7 = `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau ${vnTime(p2.expiresAt)}.`;

    const refused = await api.send('PATCH', '/staff/jobs/job-GS-1020-shoot', {
      body: { status: 'Đang làm' },
    });
    assert.equal(refused.status, 409);
    assert.equal(errorOf(refused).message, rule7);
    let shoot = await api.job('job-GS-1020-shoot');
    assert.deepEqual([shoot.readOnly, shoot.notice, shoot.allowedStatuses], [false, rule7, []]);
    // Naming the current status passes rule 7.
    assert.equal((await api.patch('job-GS-1020-shoot', 'Hoàn thành')).job.status, 'Hoàn thành');
    // The make-up job is not locked by a pending payment.
    await api.patch('job-GS-1020-makeup', 'Đang làm', 'u-mai');
    await api.patch('job-GS-1020-makeup', 'Hoàn thành', 'u-mai');
    // Uploads continue while a payment is pending.
    assert.equal(shoot.previews.canUpload, true);
    assert.equal((await api.upload('job-GS-1020-shoot', realPng())).status, 201);

    // A failed P1 does not unlock while P2 is live.
    await api.settle(p1, 'failure');
    assert.equal(
      errorOf(
        await api.send('PATCH', '/staff/jobs/job-GS-1020-shoot', { body: { status: 'Đang làm' } }),
      ).message,
      rule7,
    );
    // P2 runs out of time: five seconds before its deadline it still locks, five seconds after
    // not. The margin covers the real time the requests take.
    await api.control('advance', { value: Date.parse(p2.expiresAt) - api.now() - 5000 });
    assert.equal((await api.job('job-GS-1020-shoot')).notice, rule7);
    await api.control('advance', { value: 10_000 });
    shoot = await api.job('job-GS-1020-shoot');
    assert.deepEqual([shoot.notice, shoot.allowedStatuses], [null, ['Chưa bắt đầu', 'Đang làm']]);
    const expired = await api.call('GET', '/payments/' + p2.id, { as: 'u-linh' });
    assert.deepEqual(
      [expired.payment.status, expired.payment.settledAt],
      ['Thất bại', p2.expiresAt],
    );
    await api.patch('job-GS-1020-shoot', 'Đang làm');

    // Saved but not paid: the edit job cannot start, also not straight to `Hoàn thành`.
    for (const status of ['Đang làm', 'Hoàn thành']) {
      const answer = await api.send('PATCH', '/staff/jobs/job-GS-1020-edit', { body: { status } });
      assert.equal(errorOf(answer).message, EDIT_START, status);
    }

    // Shoot done again, P3 succeeds.
    await api.patch('job-GS-1020-shoot', 'Hoàn thành');
    const p3 = await api.pay('GS-1020');
    await api.settle(p3, 'success');
    for (const [jobId, as] of [
      ['job-GS-1020-shoot', 'u-tuan'],
      ['job-GS-1020-makeup', 'u-mai'],
    ]) {
      for (const status of ['Đang làm', 'Hoàn thành']) {
        const answer = await api.send('PATCH', '/staff/jobs/' + jobId, { as, body: { status } });
        assert.equal(errorOf(answer)?.message, PAID_JOB, `${jobId} ${status}`);
      }
    }
    const upload = await api.upload('job-GS-1020-shoot', realPng());
    assert.equal(upload.status, 409);
    assert.equal(
      errorOf(upload).message,
      'Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.',
    );
    shoot = await api.job('job-GS-1020-shoot');
    assert.deepEqual(
      [
        shoot.readOnly,
        shoot.previews.canUpload,
        shoot.previews.notice,
        shoot.previews.photos.length,
      ],
      [true, false, 'Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.', 13],
    );

    // The editor sees the locked choice in its order and may now start.
    let edit = await api.job('job-GS-1020-edit');
    assert.deepEqual(edit.selection.photoIds, [
      'ph-GS-1020-012',
      'ph-GS-1020-004',
      'ph-GS-1020-007',
    ]);
    assert.equal(edit.selection.locked, true);
    assert.deepEqual(
      edit.selectedPhotos.map((p) => [p.photoId, p.url]),
      edit.selection.photoIds.map((id) => [id, '/api/previews/' + id]),
    );
    assert.deepEqual([edit.notice, edit.allowedStatuses], [null, ['Đang làm', 'Hoàn thành']]);
    await api.patch('job-GS-1020-edit', 'Đang làm');
    await api.patch('job-GS-1020-edit', 'Hoàn thành');

    // Admin reads the same edit job for the final link; then rule 8 locks it as a whole.
    await api.call('PUT', '/admin/bookings/GS-1020/final-link', {
      as: 'u-thao',
      body: { finalFileUrl: 'https://drive.example.com/gs-1020' },
    });
    for (const status of ['Hoàn thành', 'Chưa bắt đầu']) {
      const answer = await api.send('PATCH', '/staff/jobs/job-GS-1020-edit', { body: { status } });
      assert.equal(errorOf(answer).message, FINAL_LINK, status);
    }
    edit = await api.job('job-GS-1020-edit');
    assert.deepEqual([edit.readOnly, edit.notice, edit.allowedStatuses], [true, FINAL_LINK, []]);
    assert.equal(await api.bookingStatus('GS-1020'), 'Đã đặt lịch');
  });

  test('failing every pending payment lifts the shoot lock', async (t) => {
    const api = await startMock(t);
    await payableGS1020(api);
    const payments = [await api.pay('GS-1020'), await api.pay('GS-1020')];
    for (const p of payments) await api.settle(p, 'failure');
    const shoot = await api.job('job-GS-1020-shoot');
    assert.deepEqual([shoot.readOnly, shoot.notice], [false, null]);
    await api.patch('job-GS-1020-shoot', 'Đang làm');
  });

  test('a paid remaining without a saved choice does not start the edit', async (t) => {
    // A state the API cannot reach now that the remaining needs a saved choice: a paid remaining
    // of GS-1020 is added to this mock's own payments before it starts, the store has no choice
    // and the flag photosChosen is set as well. The edit rule must still refuse the start.
    const api = await startMock(
      t,
      [
        'data.studio.payments.push({ id: "pay-test-paid-remaining", bookingCode: "GS-1020",',
        '  type: "remaining", amount: 483000, status: "Đã thanh toán",',
        '  createdAt: "2026-10-18T09:00:00+07:00", expiresAt: "2026-10-18T09:15:00+07:00",',
        '  settledAt: "2026-10-18T09:01:00+07:00" });',
        "data.bookings.bookings.find((b) => b.code === 'GS-1020').photosChosen = true;",
      ].join('\n'),
    );
    const edit = await api.job('job-GS-1020-edit');
    assert.deepEqual(edit.selection, { photoIds: [], savedAt: null, locked: true });
    assert.deepEqual(edit.selectedPhotos, []);
    assert.deepEqual([edit.notice, edit.allowedStatuses], [EDIT_START, []]);
    const answer = await api.send('PATCH', '/staff/jobs/job-GS-1020-edit', {
      body: { status: 'Đang làm' },
    });
    assert.equal(errorOf(answer).message, EDIT_START);
  });

  test('the edit detail follows the one saved choice record until it is locked', async (t) => {
    const api = await startMock(t);
    await api.control('select', { code: 'GS-1020', value: ['ph-GS-1020-012', 'ph-GS-1020-004'] });
    let edit = await api.job('job-GS-1020-edit');
    assert.deepEqual(edit.selection.photoIds, ['ph-GS-1020-012', 'ph-GS-1020-004']);
    assert.match(edit.selection.savedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/);
    assert.equal(edit.selection.locked, false);
    assert.equal(edit.notice, EDIT_START);
    await api.control('select', { code: 'GS-1020', value: ['ph-GS-1020-001'] });
    edit = await api.job('job-GS-1020-edit');
    assert.deepEqual(
      edit.selectedPhotos.map((p) => p.photoId),
      ['ph-GS-1020-001'],
    );
    // GS-1024, which has no choice, is not affected by GS-1020's record.
    await api.confirmGS1024();
    assert.deepEqual((await api.job('job-GS-1024-edit')).selection, {
      photoIds: [],
      savedAt: null,
      locked: false,
    });
  });
});

describe('upload', () => {
  const count = async (api) => (await api.job('job-GS-1020-shoot')).previews.photos.length;

  test('real JPEG and PNG are typed by their bytes, read back byte for byte with the private headers', async (t) => {
    const api = await startMock(t);
    const jpeg = SEED_JPEG('002');
    const png = realPng();
    const a = await api.upload('job-GS-1020-shoot', jpeg, { filename: 'x.png', type: 'image/png' });
    const b = await api.upload('job-GS-1020-shoot', png, { filename: 'x.jpg', type: 'image/jpeg' });
    assert.deepEqual([a.status, b.status], [201, 201]);
    assert.deepEqual(a.json.photo.photoId, 'ph-GS-1020-013');
    assert.deepEqual(b.json.photo, {
      photoId: 'ph-GS-1020-014',
      bookingCode: 'GS-1020',
      url: '/api/previews/ph-GS-1020-014',
      alt: 'Ảnh xem trước 014 của booking GS-1020',
      uploadedAt: b.json.photo.uploadedAt,
    });
    assert.ok(!JSON.stringify(b.json).includes('x.jpg'), 'the client file name was kept');
    for (const [id, bytes, type] of [
      ['ph-GS-1020-013', jpeg, 'image/jpeg'],
      ['ph-GS-1020-014', png, 'image/png'],
      ['ph-GS-1020-001', SEED_JPEG('001'), 'image/jpeg'],
    ]) {
      for (const as of ['u-linh', 'u-tuan']) {
        const answer = await api.photo(id, as);
        assert.equal(answer.status, 200, `${id} ${as}`);
        assert.ok(answer.bytes.equals(bytes), `${id} bytes differ`);
        assert.equal(answer.headers.get('content-type'), type);
        assert.equal(answer.headers.get('content-length'), String(bytes.length));
        assert.equal(answer.headers.get('cache-control'), 'private, no-store');
        assert.equal(answer.headers.get('x-content-type-options'), 'nosniff');
      }
    }
    const listed = (await api.job('job-GS-1020-shoot')).previews.photos.map((p) => p.photoId);
    assert.deepEqual(listed, [...SEED_IDS, 'ph-GS-1020-013', 'ph-GS-1020-014']);
  });

  test('the 2 MiB limit, the signature and every malformed request; nothing is kept', async (t) => {
    const api = await startMock(t);
    const exact = await api.upload('job-GS-1020-shoot', standIn(2 * MiB));
    assert.equal(exact.status, 201);
    const stored = await api.photo(exact.json.photo.photoId, 'u-tuan');
    assert.equal(stored.bytes.length, 2 * MiB);
    const kept = await count(api);

    const tooLarge = {
      code: 'FILE_TOO_LARGE',
      message: 'Ảnh tối đa 2 MB.',
      details: { field: 'photo', maxBytes: 2097152 },
    };
    for (const size of [2 * MiB + 1, Math.round(2.1 * MiB), 4 * MiB]) {
      const answer = await api.upload('job-GS-1020-shoot', standIn(size));
      assert.equal(answer.status, 413, String(size));
      assert.deepEqual(errorOf(answer), tooLarge);
    }

    const b = 'gs-boundary';
    const mp = `multipart/form-data; boundary=${b}`;
    const send = (raw, type, query = '') =>
      api.send('POST', '/staff/jobs/job-GS-1020-shoot/photos' + query, { raw, type });
    const fieldsOf = async (answer) => {
      assert.equal(answer.status, 400, answer.bytes.toString());
      assert.equal(errorOf(answer).message, 'Dữ liệu chưa hợp lệ.');
      return errorOf(answer).details.fields;
    };
    const text = Buffer.from('ghi chú, không phải ảnh');
    const png = realPng();
    for (const [label, answer, fields] of [
      [
        'text declared as JPEG',
        await api.upload('job-GS-1020-shoot', text, { type: 'image/jpeg', filename: 'a.jpg' }),
        { photo: 'Ảnh phải là JPEG hoặc PNG.' },
      ],
      [
        'JSON body',
        await send(Buffer.from('{"photo":"x"}'), 'application/json'),
        { photo: CHOOSE },
      ],
      ['no content type', await send(png, undefined), { photo: CHOOSE }],
      [
        'no boundary',
        await send(
          multipart(b, [{ name: 'photo', filename: 'a.png', data: png }]),
          'multipart/form-data',
        ),
        { photo: CHOOSE },
      ],
      [
        'no closing delimiter',
        await send(
          multipart(b, [{ name: 'photo', filename: 'a.png', data: png }], { close: false }),
          mp,
        ),
        { photo: CHOOSE },
      ],
      ['garbage', await send(Buffer.from('not multipart at all'), mp), { photo: CHOOSE }],
      ['empty body', await send(Buffer.alloc(0), mp), { photo: CHOOSE }],
      [
        'no photo part',
        await send(multipart(b, [{ name: 'note', data: 'xin chào' }]), mp),
        { photo: CHOOSE, note: 'Trường này không được hỗ trợ.' },
      ],
      [
        'file in another field',
        await api.upload('job-GS-1020-shoot', png, { name: 'anh' }),
        { photo: CHOOSE, anh: 'Trường này không được hỗ trợ.' },
      ],
      [
        'empty file',
        await send(multipart(b, [{ name: 'photo', filename: 'a.png', data: '' }]), mp),
        { photo: CHOOSE },
      ],
      [
        'two files',
        await send(
          multipart(b, [
            { name: 'photo', filename: 'a.png', data: png },
            { name: 'photo', filename: 'b.png', data: png },
          ]),
          mp,
        ),
        { photo: 'Mỗi lần chỉ đăng một ảnh.' },
      ],
      [
        'photo and a field',
        await send(
          multipart(b, [
            { name: 'photo', filename: 'a.png', data: png },
            { name: 'alt', data: 'Ảnh của tôi' },
          ]),
          mp,
        ),
        { alt: 'Trường này không được hỗ trợ.' },
      ],
      [
        'query parameter',
        await send(multipart(b, [{ name: 'photo', filename: 'a.png', data: png }]), mp, '?x=1'),
        { x: 'Trường này không được hỗ trợ.' },
      ],
    ]) {
      assert.deepEqual(await fieldsOf(answer), fields, label);
    }
    assert.equal(await count(api), kept, 'a refused upload kept a photo');

    // Boundary forms the parser must accept: quoted, with a preamble and an epilogue, and file
    // bytes that contain CR, LF, `--`, the boundary text followed by other bytes, and bytes
    // above 0x7F.
    const tricky = Buffer.concat([
      png.subarray(0, 8),
      Buffer.from('\r\n--gsx\r\n\x00\xff\xfe--\r\n--gs-', 'latin1'),
      png.subarray(8),
    ]);
    const body = multipart(
      'gs',
      [{ name: 'photo', filename: 'ảnh.png', type: 'image/png', data: tricky }],
      {
        preamble: 'ignored preamble',
        epilogue: 'ignored epilogue',
      },
    );
    const ok = await send(body, 'multipart/form-data; boundary="gs"');
    assert.equal(ok.status, 201, ok.bytes.toString());
    assert.ok((await api.photo(ok.json.photo.photoId, 'u-tuan')).bytes.equals(tricky));
  });

  test('job, owner, job type and booking checks come before any file error', async (t) => {
    const api = await startMock(t);
    const big = standIn(3 * MiB);
    const cases = [
      ['job-GS-9999-shoot', 'u-tuan', 404, 'Không tìm thấy việc này.'],
      ['job-GS-1020-shoot', 'u-mai', 403, 'Bạn không có quyền thực hiện thao tác này.'],
      [
        'job-GS-1020-edit',
        'u-tuan',
        403,
        'Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.',
      ],
      [
        'job-GS-1022-shoot',
        'u-tuan',
        409,
        'Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.',
      ],
    ];
    for (const [jobId, as, status, message] of cases) {
      for (const file of [big, Buffer.from('not an image')]) {
        const answer = await api.upload(jobId, file, { as });
        assert.equal(answer.status, status, `${jobId} ${as}`);
        assert.equal(errorOf(answer).message, message);
      }
    }
    for (const [as, status] of [
      [null, 401],
      ['u-linh', 403],
      ['u-thao', 403],
    ]) {
      assert.equal((await api.upload('job-GS-1020-shoot', realPng(), { as })).status, status);
    }
    await api.confirmGS1024();
    await api.call('POST', '/admin/bookings/GS-1024/cancel', { as: 'u-thao' });
    const cancelled = await api.upload('job-GS-1024-shoot', big);
    assert.equal(cancelled.status, 409);
    assert.equal(
      errorOf(cancelled).message,
      'Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.',
    );
    assert.equal(await count(api), 12);
  });

  test('uploads sent at the same time get distinct consecutive IDs', async (t) => {
    const api = await startMock(t);
    const answers = await Promise.all(
      Array.from({ length: 6 }, () => api.upload('job-GS-1020-shoot', realPng())),
    );
    const ids = answers.map((a) => a.json.photo.photoId).sort();
    assert.deepEqual(
      ids,
      [13, 14, 15, 16, 17, 18].map((n) => `ph-GS-1020-0${n}`),
    );
  });

  // RFC 2046 § 5.1.1: a delimiter is CRLF "--" boundary, then transport padding (spaces or
  // tabs) and CRLF; the close delimiter is CRLF "--" boundary "--", then transport padding and
  // either the end of the body or CRLF and an epilogue. The `filename` rule is this endpoint's
  // own (staff-jobs.md, Hằng's decision): a `photo` part without the parameter is refused,
  // whatever its bytes; RFC 7578 § 4.2 only says a file part SHOULD carry one.
  test('a photo part must be a file, and only a real delimiter ends it', async (t) => {
    const api = await startMock(t);
    const ids = async () =>
      (await api.job('job-GS-1020-shoot')).previews.photos.map((p) => p.photoId);
    const send = (raw) =>
      api.send('POST', '/staff/jobs/job-GS-1020-shoot/photos', {
        raw,
        type: 'multipart/form-data; boundary=b',
      });
    const jpeg = SEED_JPEG('005');
    const file = (data = jpeg) => [{ name: 'photo', filename: 'a.jpg', type: 'image/jpeg', data }];
    const head = (extra) =>
      Buffer.from(`--b\r\nContent-Disposition: form-data; name="photo"${extra}\r\n\r\n`);
    const fakeClose = '\r\n--b--NOT-A-DELIMITER\r\n';
    let expected = [...SEED_IDS];
    let next = 13;

    const refused = [
      ['no filename, JPEG bytes', multipart('b', [{ name: 'photo', data: jpeg }])],
      [
        'only a broken close',
        Buffer.concat([head('; filename="a.jpg"'), jpeg, Buffer.from(fakeClose)]),
      ],
      [
        'close followed by other bytes',
        Buffer.concat([multipart('b', file(), { close: false }), Buffer.from('--b--x')]),
      ],
      [
        'close, padding, then other bytes',
        Buffer.concat([multipart('b', file(), { close: false }), Buffer.from('--b-- \tx\r\n')]),
      ],
      [
        'delimiter followed by other bytes',
        Buffer.concat([Buffer.from('--bx\r\n'), multipart('b', file()).subarray(5)]),
      ],
      ['a close before any part', Buffer.from('--b--\r\n')],
    ];
    for (const [label, raw] of refused) {
      const answer = await send(raw);
      assert.equal(answer.status, 400, `${label}: ${answer.bytes.toString().slice(0, 200)}`);
      assert.deepEqual(errorOf(answer).details.fields, { photo: CHOOSE }, label);
      assert.deepEqual(await ids(), expected, `${label} changed the previews`);
    }

    // Valid endings and padding are kept, and a fake close inside the file stays file content.
    const insideFake = Buffer.concat([
      jpeg.subarray(0, 100),
      Buffer.from(fakeClose),
      jpeg.subarray(100),
    ]);
    const accepted = [
      ['fake close inside the file', multipart('b', file(insideFake)), insideFake],
      ['close at the very end, no CRLF', multipart('b', file()).subarray(0, -2), jpeg],
      [
        'padding after the delimiter and the close, then an epilogue',
        Buffer.concat([
          Buffer.from('preamble\r\n--b \t\r\n'),
          multipart('b', file()).subarray(5, -2 - 5),
          Buffer.from('--b-- \t\r\nepilogue'),
        ]),
        jpeg,
      ],
    ];
    for (const [label, raw, bytes] of accepted) {
      const answer = await send(raw);
      assert.equal(answer.status, 201, `${label}: ${answer.bytes.toString().slice(0, 200)}`);
      const photoId = `ph-GS-1020-0${next++}`;
      assert.equal(answer.json.photo.photoId, photoId, `${label}: an ID was skipped`);
      expected = [...expected, photoId];
      const read = await api.photo(photoId, 'u-tuan');
      assert.ok(read.bytes.equals(bytes), `${label}: bytes differ`);
      assert.equal(read.headers.get('content-length'), String(bytes.length), label);
    }
    assert.deepEqual(await ids(), expected);
  });
});

describe('preview bytes: who may read', () => {
  // A second staff member who only edits, so the shoot and the edit are held by different people.
  const editor = [
    "data.users.users.push({ id: 'u-hoa', email: 'hoa@harness.test', password: 'x', name: 'Hòa', role: 'staff', createdAt: '2026-10-01T09:00:00+07:00' });",
    "data.studio.staff.push({ resource: 'staff:hoa', userId: 'u-hoa', jobs: ['edit'] });",
    "data.users.users.push({ id: 'u-bao', email: 'bao@harness.test', password: 'x', name: 'Bảo', role: 'customer', createdAt: '2026-10-01T09:00:00+07:00' });",
  ].join('\n');

  test('owner, shoot and edit assignees read; make-up only and others 404; Admin 403; no token 401', async (t) => {
    const api = await startMock(t, editor);
    await api.confirmGS1024({ makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-hoa' });
    assert.deepEqual(
      (await api.jobs('u-hoa')).map((j) => j.jobId),
      ['job-GS-1024-edit'],
    );
    const png = realPng();
    const { photoId } = (await api.upload('job-GS-1024-shoot', png)).json.photo;
    assert.equal(photoId, 'ph-GS-1024-001');

    const expect = async (label, status) => {
      for (const [as, code] of [
        ['u-linh', status.linh],
        ['u-tuan', status.tuan],
        ['u-hoa', status.hoa],
        ['u-mai', 404],
        ['u-bao', 404],
        ['u-thao', 403],
        ['u-superadmin', 403],
        [null, 401],
        ['u-nobody', 401],
      ]) {
        const answer = await api.photo(photoId, as);
        assert.equal(answer.status, code, `${label} ${as}`);
        if (code === 200) assert.ok(answer.bytes.equals(png));
        else assert.equal(answer.headers.get('content-type'), 'application/json; charset=utf-8');
      }
    };
    await expect('booked', { linh: 200, tuan: 200, hoa: 200 });
    // Hòa is not on GS-1020: its photos do not exist for her.
    assert.equal((await api.photo('ph-GS-1020-001', 'u-hoa')).status, 404);
    assert.equal((await api.photo('ph-GS-1020-999', 'u-linh')).status, 404);
    assert.equal((await api.photo('ph-GS-1020-001', 'u-bao')).status, 404);
    // The token is never read from the URL.
    assert.equal((await api.photo('ph-GS-1020-001?token=token-u-linh', null)).status, 401);
    const query = await api.photo('ph-GS-1020-001?token=token-u-linh', 'u-linh');
    assert.deepEqual(
      [query.status, errorOf(query).details.fields],
      [400, { token: 'Trường này không được hỗ trợ.' }],
    );

    await api.call('POST', '/admin/bookings/GS-1024/cancel', { as: 'u-thao' });
    await expect('cancelled', { linh: 200, tuan: 200, hoa: 200 });
    // A completed booking (status set by the harness: POST …/receive does not exist yet).
    await api.control('bookingStatus', { code: 'GS-1020', value: 'Hoàn thành' });
    for (const [as, code] of [
      ['u-linh', 200],
      ['u-tuan', 200],
      ['u-mai', 404],
      ['u-thao', 403],
    ]) {
      assert.equal((await api.photo('ph-GS-1020-005', as)).status, code, `completed ${as}`);
    }
  });
});

describe('modes and restart', () => {
  test('empty empties every JSON list without changing data; error answers JSON 500 and Retry works', async (t) => {
    const api = await startMock(t);
    assert.deepEqual(await api.call('GET', '/staff/jobs?mode=empty'), { jobs: [] });
    await api.control('select', { code: 'GS-1020', value: ['ph-GS-1020-003'] });
    const { job: shoot } = await api.call('GET', '/staff/jobs/job-GS-1020-shoot?mode=empty');
    assert.deepEqual(
      [shoot.rooms, shoot.extras, shoot.allowedStatuses, shoot.previews],
      [[], [], [], { canUpload: true, notice: null, photos: [] }],
    );
    const { job: edit } = await api.call('GET', '/staff/jobs/job-GS-1020-edit?mode=empty');
    assert.deepEqual(edit.selection.photoIds, []);
    assert.deepEqual(edit.selectedPhotos, []);
    assert.equal(typeof edit.selection.savedAt, 'string');
    assert.equal(edit.selection.locked, false);
    // Nothing was changed by `empty`.
    assert.equal((await api.job('job-GS-1020-shoot')).previews.photos.length, 12);
    assert.deepEqual((await api.job('job-GS-1020-edit')).selection.photoIds, ['ph-GS-1020-003']);
    const emptyBytes = await api.photo('ph-GS-1020-003?mode=empty');
    assert.ok(emptyBytes.bytes.equals(SEED_JPEG('003')));

    for (const [method, path, options] of [
      ['GET', '/staff/jobs?mode=error'],
      ['GET', '/staff/jobs/job-GS-1020-shoot?mode=error'],
      ['PATCH', '/staff/jobs/job-GS-1020-shoot?mode=error', { body: { status: 'Đang làm' } }],
      ['GET', '/previews/ph-GS-1020-001?mode=error', { as: 'u-linh' }],
    ]) {
      const answer = await api.send(method, path, options);
      assert.equal(answer.status, 500, path);
      assert.equal(errorOf(answer).code, 'INTERNAL');
    }
    const form = new FormData();
    form.append('photo', new Blob([realPng()]), 'a.png');
    const failedUpload = await api.send('POST', '/staff/jobs/job-GS-1020-shoot/photos?mode=error', {
      body: form,
    });
    assert.equal(failedUpload.status, 500);
    assert.equal((await api.job('job-GS-1020-shoot')).status, 'Hoàn thành');
    assert.equal((await api.job('job-GS-1020-shoot')).previews.photos.length, 12);
    // Retry in normal mode.
    assert.equal((await api.jobs()).length, 4);
    assert.equal((await api.photo('ph-GS-1020-001')).status, 200);
  });

  test('slow delays the bytes and keeps them', async (t) => {
    const api = await startMock(t);
    const started = Date.now();
    const answer = await api.photo('ph-GS-1020-004?mode=slow');
    assert.ok(Date.now() - started >= 1900, 'slow answered too fast');
    assert.ok(answer.bytes.equals(SEED_JPEG('004')));
  });

  test('a restart drops uploads and brings back the 12 seeded previews; the old token still works', async (t) => {
    const first = await startMock(t);
    const { photoId } = (await first.upload('job-GS-1020-shoot', realPng())).json.photo;
    assert.equal((await first.photo(photoId)).status, 200);
    first.server.kill();
    await first.exited;
    const second = await startMock(t);
    assert.equal((await second.photo(photoId)).status, 404);
    const photos = (await second.job('job-GS-1020-shoot')).previews.photos.map((p) => p.photoId);
    assert.deepEqual(photos, SEED_IDS);
    assert.equal((await second.photo('ph-GS-1020-012')).status, 200);
  });
});
