import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import {
  addRemainingPayment,
  makePng,
  pngStandIn,
  readPreview,
  upload,
  vn,
} from './fixtures/staff-gallery.js';

// S5, the preview upload (docs/api/staff-jobs.md, POST /api/staff/jobs/{jobId}/photos) and reading
// the bytes back (docs/api/gallery.md, GET /api/previews/{photoId}). Real multipart requests; the
// type is decided by the first bytes, the size limit is 2 097 152 bytes, the file is stored in
// UPLOAD_DIR under a name the server makes up. UPLOAD_DIR is a folder this file makes in the
// system's temp folder and removes at the end; nothing is written in the repository.

const START = new Date(vn('2026-10-23T14:00'));
const MAX = 2 * 1024 * 1024;
const REAL_JPEG = fileURLToPath(
  new URL('../../mock/data/previews/ph-GS-1020-001.jpg', import.meta.url),
);

const INVALID = 'Dữ liệu chưa hợp lệ.';
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const CHOOSE = 'Chọn một ảnh JPEG hoặc PNG.';
const ONE = 'Mỗi lần chỉ đăng một ảnh.';
const NOT_IMAGE = 'Ảnh phải là JPEG hoặc PNG.';
const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };
const FORBIDDEN = {
  error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
};
const NO_JOB = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy việc này.' } };
const NO_PHOTO = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy ảnh này.' } };
const SHOOT_ONLY = {
  error: {
    code: 'FORBIDDEN',
    message: 'Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.',
  },
};
const NOT_BOOKED = {
  error: {
    code: 'INVALID_STATUS',
    message: 'Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.',
  },
};
const PAID = {
  error: {
    code: 'INVALID_STATUS',
    message: 'Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.',
  },
};
const TOO_LARGE = {
  error: {
    code: 'FILE_TOO_LARGE',
    message: 'Ảnh tối đa 2 MB.',
    details: { field: 'photo', maxBytes: MAX },
  },
};
const fieldErrors = (fields) => ({
  error: { code: 'VALIDATION_FAILED', message: INVALID, details: { fields } },
});

const tuan = () => tokenFor('tuan');
const jpegPart = (data, extra = {}) => ({
  name: 'photo',
  filename: 'anh.jpg',
  type: 'image/jpeg',
  data,
  ...extra,
});
const pngPart = (data, extra = {}) => ({
  name: 'photo',
  filename: 'anh.png',
  type: 'image/png',
  data,
  ...extra,
});

describe('S5 preview upload', () => {
  let db;
  let server;
  let uploadDir;
  let realJpeg;
  let png;
  before(async () => {
    realJpeg = await readFile(REAL_JPEG);
    png = makePng();
    uploadDir = await mkdtemp(join(tmpdir(), 'gradstudio-s5-'));
    db = await seededTestDb();
    server = await startTestServer({
      db,
      now: () => new Date(START.getTime()),
      env: { UPLOAD_DIR: uploadDir },
    });
  });
  after(async () => {
    await server.close();
    await db.end();
    // The folder was made by this file, so all of it goes.
    await rm(uploadDir, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await rm(uploadDir, { recursive: true, force: true });
    await mkdir(uploadDir, { recursive: true });
    // The seed copies the 15 seeded previews into UPLOAD_DIR.
    await seed(db, { uploadDir });
    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  });

  const send = (jobId, options) => upload(server.url, jobId, options);
  const files = async () => (await readdir(uploadDir)).sort();
  const rows = async () => (await db.query('SELECT id, file_name FROM previews ORDER BY id')).rows;
  // A refused request leaves no file and no row.
  const unchanged = async (work) => {
    const before = { files: await files(), rows: await rows() };
    await work();
    assert.deepEqual({ files: await files(), rows: await rows() }, before);
  };

  describe('accepted uploads', () => {
    test('S5 a real JPEG: 201, a server-made name in UPLOAD_DIR, the same bytes read back', async () => {
      const res = await send('job-GS-1024-shoot', { token: tuan(), parts: [jpegPart(realJpeg)] });
      assert.equal(res.status, 201, res.text);
      const { photo } = res.body;
      assert.deepEqual(Object.keys(photo).sort(), [
        'alt',
        'bookingCode',
        'photoId',
        'uploadedAt',
        'url',
      ]);
      assert.equal(photo.photoId, 'ph-GS-1024-001');
      assert.equal(photo.bookingCode, 'GS-1024');
      assert.equal(photo.url, '/api/previews/ph-GS-1024-001');
      assert.equal(photo.alt, 'Ảnh xem trước 001 của booking GS-1024');
      assert.match(photo.uploadedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/);

      const row = (await db.query('SELECT * FROM previews WHERE id = $1', ['ph-GS-1024-001']))
        .rows[0];
      assert.equal(row.content_type, 'image/jpeg');
      assert.equal(row.size_bytes, realJpeg.length);
      assert.notEqual(row.file_name, 'anh.jpg');
      assert.deepEqual(await readFile(join(uploadDir, row.file_name)), realJpeg);

      for (const token of [tuan(), tokenFor('linh')]) {
        const read = await readPreview(server.url, 'ph-GS-1024-001', { token });
        assert.equal(read.status, 200);
        assert.deepEqual(read.bytes, realJpeg);
        assert.equal(read.headers.get('content-type'), 'image/jpeg');
        assert.equal(read.headers.get('content-length'), String(realJpeg.length));
        assert.equal(read.headers.get('cache-control'), 'private, no-store');
        assert.equal(read.headers.get('x-content-type-options'), 'nosniff');
      }
    });

    test('S5 a real PNG is stored and served as image/png; both previews are listed in order', async () => {
      assert.equal(
        (await send('job-GS-1024-shoot', { token: tuan(), parts: [jpegPart(realJpeg)] })).status,
        201,
      );
      const res = await send('job-GS-1024-shoot', { token: tuan(), parts: [pngPart(png)] });
      assert.equal(res.status, 201, res.text);
      assert.equal(res.body.photo.photoId, 'ph-GS-1024-002');
      const read = await readPreview(server.url, 'ph-GS-1024-002', { token: tuan() });
      assert.equal(read.status, 200);
      assert.deepEqual(read.bytes, png);
      assert.equal(read.headers.get('content-type'), 'image/png');
      assert.equal(read.headers.get('x-content-type-options'), 'nosniff');

      const job = await server.request('GET', '/api/staff/jobs/job-GS-1024-shoot', {
        token: tuan(),
      });
      assert.equal(job.status, 200, job.text);
      assert.deepEqual(
        job.body.job.previews.photos.map((p) => p.photoId),
        ['ph-GS-1024-001', 'ph-GS-1024-002'],
      );
      const gallery = await server.request('GET', '/api/bookings/GS-1024/gallery', {
        token: tokenFor('linh'),
      });
      assert.equal(gallery.status, 200, gallery.text);
      assert.deepEqual(
        gallery.body.gallery.previews.map((p) => p.photoId),
        ['ph-GS-1024-001', 'ph-GS-1024-002'],
      );
    });

    test('S5 the file name ../../index.js and a declared text/html type are ignored', async () => {
      const outside = resolve(uploadDir, '../../index.js');
      const existedBefore = existsSync(outside);
      const before = await files();
      const res = await send('job-GS-1024-shoot', {
        token: tuan(),
        parts: [jpegPart(realJpeg, { filename: '../../index.js', type: 'text/html' })],
      });
      assert.equal(res.status, 201, res.text);
      const added = (await files()).filter((f) => !before.includes(f));
      assert.equal(added.length, 1);
      const [name] = added;
      const row = (
        await db.query('SELECT file_name, content_type FROM previews WHERE id = $1', [
          res.body.photo.photoId,
        ])
      ).rows[0];
      assert.equal(row.file_name, name);
      assert.equal(row.content_type, 'image/jpeg');
      assert.doesNotMatch(name, /\.\.|[/\\]|index\.js/);
      assert.equal(existsSync(outside), existedBefore);
      const read = await readPreview(server.url, res.body.photo.photoId, { token: tuan() });
      assert.equal(read.headers.get('content-type'), 'image/jpeg');
    });

    test('S5 exactly 2 097 152 bytes is accepted', async () => {
      const res = await send('job-GS-1024-shoot', {
        token: tuan(),
        parts: [pngPart(pngStandIn(MAX))],
      });
      assert.equal(res.status, 201, res.text);
      const row = (
        await db.query('SELECT size_bytes FROM previews WHERE id = $1', [res.body.photo.photoId])
      ).rows[0];
      assert.equal(row.size_bytes, MAX);
    });

    test('S5 a live remaining payment, or only failed ones, does not stop uploads', async () => {
      await addRemainingPayment(db, 'GS-1024', {
        status: 'Thất bại',
        createdAt: vn('2026-10-23T13:30'),
        expiresAt: vn('2026-10-23T13:45'),
        settledAt: vn('2026-10-23T13:45'),
      });
      let res = await send('job-GS-1024-shoot', { token: tuan(), parts: [jpegPart(realJpeg)] });
      assert.equal(res.status, 201, res.text);
      await addRemainingPayment(db, 'GS-1024', {
        status: 'Chờ thanh toán',
        createdAt: vn('2026-10-23T13:55'),
        expiresAt: vn('2026-10-23T14:10'),
      });
      const job = await server.request('GET', '/api/staff/jobs/job-GS-1024-shoot', {
        token: tuan(),
      });
      assert.equal(job.body.job.previews.canUpload, true);
      res = await send('job-GS-1024-shoot', { token: tuan(), parts: [pngPart(png)] });
      assert.equal(res.status, 201, res.text);
    });
  });

  describe('refused uploads leave no file and no row', () => {
    test('S5 one byte over the limit is 413 with details', async () => {
      await unchanged(async () => {
        const res = await send('job-GS-1024-shoot', {
          token: tuan(),
          parts: [pngPart(pngStandIn(MAX + 1))],
        });
        assert.equal(res.status, 413, res.text);
        assert.deepEqual(res.body, TOO_LARGE);
      });
    });

    test('S5 HTML sent as a JPEG is refused by its first bytes', async () => {
      await unchanged(async () => {
        const res = await send('job-GS-1024-shoot', {
          token: tuan(),
          parts: [jpegPart('<!DOCTYPE html><html><script>alert(1)</script></html>')],
        });
        assert.equal(res.status, 400, res.text);
        assert.deepEqual(res.body, fieldErrors({ photo: NOT_IMAGE }));
      });
    });

    test('S5 each wrong form gets its field message; then a valid upload is the first number', async () => {
      const cases = [
        ['empty file', { parts: [jpegPart(Buffer.alloc(0))] }, { photo: CHOOSE }],
        ['two files', { parts: [jpegPart(realJpeg), pngPart(png)] }, { photo: ONE }],
        [
          'another field only',
          { parts: [{ name: 'anh', filename: 'a.png', type: 'image/png', data: png }] },
          { photo: CHOOSE, anh: UNSUPPORTED },
        ],
        [
          'a text field next to the photo',
          { parts: [jpegPart(realJpeg), { name: 'note', data: 'xin chào' }] },
          { note: UNSUPPORTED },
        ],
        [
          'no filename',
          { parts: [jpegPart(realJpeg, { filename: undefined })] },
          { photo: CHOOSE },
        ],
        [
          'not multipart',
          { body: JSON.stringify({ photo: 'x' }), contentType: 'application/json' },
          { photo: CHOOSE },
        ],
        ['no body', { body: undefined, contentType: undefined }, { photo: CHOOSE }],
      ];
      await unchanged(async () => {
        for (const [name, options, fields] of cases) {
          const res = await send('job-GS-1024-shoot', { token: tuan(), ...options });
          assert.equal(res.status, 400, `${name}: ${res.text}`);
          assert.deepEqual(res.body, fieldErrors(fields), name);
        }
      });
      const ok = await send('job-GS-1024-shoot', { token: tuan(), parts: [jpegPart(realJpeg)] });
      assert.equal(ok.status, 201, ok.text);
      assert.equal(ok.body.photo.photoId, 'ph-GS-1024-001');
    });

    test('S5 who may upload, checked before the file: 401, 403 role, 404, 403 owner and job type', async () => {
      const parts = [jpegPart(realJpeg)];
      await unchanged(async () => {
        assert.deepEqual((await send('job-GS-1024-shoot', { parts })).body, UNAUTHENTICATED);
        for (const name of ['linh', 'thao', 'superadmin']) {
          assert.deepEqual(
            (await send('job-GS-1024-shoot', { token: tokenFor(name), parts })).body,
            FORBIDDEN,
            name,
          );
        }
        assert.deepEqual(
          (await send('job-GS-9999-shoot', { token: tokenFor('mai'), parts })).body,
          NO_JOB,
        );
        assert.deepEqual(
          (await send('job-GS-1024-shoot', { token: tokenFor('mai'), parts })).body,
          FORBIDDEN,
        );
        // The owner check comes before the size check.
        assert.deepEqual(
          (
            await send('job-GS-1024-shoot', {
              token: tokenFor('mai'),
              parts: [pngPart(pngStandIn(MAX + 1))],
            })
          ).body,
          FORBIDDEN,
        );
        assert.deepEqual(
          (await send('job-GS-1024-edit', { token: tuan(), parts })).body,
          SHOOT_ONLY,
        );
        assert.deepEqual(
          (await send('job-GS-1024-makeup', { token: tokenFor('mai'), parts })).body,
          SHOOT_ONLY,
        );
      });
      assert.equal((await send('job-GS-1024-shoot', { token: tuan(), parts })).status, 201);
    });

    test('S5 a cancelled or completed booking, or a paid remaining, takes no more previews', async () => {
      const parts = [jpegPart(realJpeg)];
      await unchanged(async () => {
        // GS-1022: remaining paid (pay-9002). The state check comes before the size check.
        assert.deepEqual((await send('job-GS-1022-shoot', { token: tuan(), parts })).body, PAID);
        assert.deepEqual(
          (
            await send('job-GS-1022-shoot', {
              token: tuan(),
              parts: [pngPart(pngStandIn(MAX + 1))],
            })
          ).body,
          PAID,
        );
      });
      for (const status of ['Đã hủy', 'Hoàn thành']) {
        await setBookingState(db, 'GS-1024', status);
        await unchanged(async () => {
          const res = await send('job-GS-1024-shoot', { token: tuan(), parts });
          assert.equal(res.status, 409, status);
          assert.deepEqual(res.body, NOT_BOOKED);
        });
      }
    });
  });

  describe('GET /api/previews/{photoId}: who may read the bytes', () => {
    test('S5 the owner and the shoot or edit assignee read it; others get 404, Admin 403, no token 401', async () => {
      const id = 'ph-GS-1020-001';
      for (const name of ['linh', 'tuan']) {
        const res = await readPreview(server.url, id, { token: tokenFor(name) });
        assert.equal(res.status, 200, name);
        assert.deepEqual(res.bytes, realJpeg);
        assert.equal(res.headers.get('content-type'), 'image/jpeg');
      }
      for (const name of ['mai', 'staff3', 'customer2']) {
        const res = await readPreview(server.url, id, { token: tokenFor(name) });
        assert.equal(res.status, 404, name);
        assert.deepEqual(res.body, NO_PHOTO);
      }
      for (const name of ['thao', 'superadmin']) {
        const res = await readPreview(server.url, id, { token: tokenFor(name) });
        assert.equal(res.status, 403, name);
        assert.deepEqual(res.body, FORBIDDEN);
      }
      assert.deepEqual((await readPreview(server.url, id)).body, UNAUTHENTICATED);
      const unknown = await readPreview(server.url, 'ph-GS-1020-099', { token: tokenFor('linh') });
      assert.deepEqual(unknown.body, NO_PHOTO);
    });

    test('S5 a token in the query string is not accepted', async () => {
      const res = await readPreview(server.url, 'ph-GS-1020-001', {
        query: `?token=${tokenFor('linh')}`,
      });
      assert.notEqual(res.status, 200);
      assert.equal((res.headers.get('content-type') ?? '').startsWith('image/'), false);
      assert.ok([400, 401].includes(res.status), String(res.status));
    });

    test('S5 previews stay readable by the same people after the booking is cancelled', async () => {
      await setBookingState(db, 'GS-1020', 'Đã hủy');
      const res = await readPreview(server.url, 'ph-GS-1020-001', { token: tokenFor('linh') });
      assert.equal(res.status, 200);
      assert.deepEqual(res.bytes, realJpeg);
      const mai = await readPreview(server.url, 'ph-GS-1020-001', { token: tokenFor('mai') });
      assert.equal(mai.status, 404);
    });
  });
});
