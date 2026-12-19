import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';
import { readPreview, vn } from './fixtures/staff-gallery.js';

// R5 and R6 on the completed booking of the seed, Phúc's GS-1019 (docs/api/gallery.md, *Examples*,
// the GS-1019 item; staff-jobs.md; bookings-customer.md; bookings-admin.md; notifications-admin.md,
// Changes of 2026-12-19). A booking that is paid, edited, delivered and received must have the
// previews, the locked choice and the finished editing that led there, and every API that shows
// them must agree. Everything is read through HTTP on the fresh seed; nothing is written except the
// refused save, which must change nothing.

const NOW = new Date(vn('2026-10-23T14:00'));
const CODE = 'GS-1019';
const id = (n) => `ph-${CODE}-${String(n).padStart(3, '0')}`;
const PREVIEW_IDS = [1, 2, 3, 4].map(id);
const CHOICE = [id(2), id(4), id(1)];
const UPLOADED_AT = ['14:00', '14:01', '14:02', '14:03'].map((t) => vn(`2026-10-10T${t}`));
const SAVED_AT = vn('2026-10-11T10:30');
const SHOOT_END = vn('2026-10-10T10:00');
const PAY_9007_CREATED = vn('2026-10-11T18:00');
const FINAL_LINK = 'https://files.example.org/GS-1019';
// gallery.md: the four files are the bytes of ph-GS-1020-005 … 008 of mock/data/previews/.
const SOURCE_OF = Object.fromEntries(
  PREVIEW_IDS.map((photoId, i) => [
    photoId,
    fileURLToPath(new URL(`../../mock/data/previews/ph-GS-1020-00${i + 5}.jpg`, import.meta.url)),
  ]),
);

const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };
const FORBIDDEN = {
  error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
};
const NO_PHOTO = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy ảnh này.' } };
const NOT_BOOKED = {
  error: {
    code: 'INVALID_STATUS',
    message: 'Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.',
  },
};
const FINAL_LINK_LOCK = 'Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.';
const PAID_LOCK = 'Khách đã trả đủ 70%, việc này đã khóa.';
const UPLOAD_NOT_BOOKED = 'Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.';

const preview = (photoId, i) => ({
  photoId,
  bookingCode: CODE,
  url: `/api/previews/${photoId}`,
  alt: `Ảnh xem trước ${String(i + 1).padStart(3, '0')} của booking ${CODE}`,
  uploadedAt: UPLOADED_AT[i],
});
const PREVIEWS = PREVIEW_IDS.map(preview);
const SELECTED = CHOICE.map((photoId) => PREVIEWS.find((p) => p.photoId === photoId));
const SELECTION = { photoIds: CHOICE, savedAt: SAVED_AT, locked: true };
const PROGRESS_EDITING = { done: 3, total: 3 };

describe('R5 R6 GS-1019: the completed booking has its previews, locked choice and finished editing', () => {
  let db;
  let server;
  let phuc;
  let an;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(NOW.getTime()) });
    const login = async (email) => {
      const res = await server.request('POST', '/api/auth/login', {
        body: { email, password: 'demo1234' },
      });
      assert.equal(res.status, 200, res.text);
      return res.body.token;
    };
    phuc = await login('phuc@gradstudio.test');
    an = await login('an@gradstudio.test');
  });
  after(async () => {
    await server?.close();
    await db?.end();
  });
  beforeEach(async () => {
    await seed(db);
  });

  const get = (path, token) => server.request('GET', path, { token });
  const gallery = (token = phuc) => get(`/api/bookings/${CODE}/gallery`, token);
  const job = (type, token = tokenFor('tuan')) => get(`/api/staff/jobs/job-${CODE}-${type}`, token);
  // The rows of the choice and the booking, to show that a refused request wrote nothing.
  const stored = async () => ({
    selection: (
      await db.query('SELECT saved_at, version FROM photo_selections WHERE booking_code = $1', [
        CODE,
      ])
    ).rows,
    photos: (
      await db.query(
        'SELECT photo_id, position, note, edit_status FROM selection_photos WHERE booking_code = $1 ORDER BY position',
        [CODE],
      )
    ).rows,
    booking: (
      await db.query('SELECT status, final_link, completed_at FROM bookings WHERE code = $1', [
        CODE,
      ])
    ).rows,
  });

  test('R5 Phúc reads his gallery: four previews of GS-1019, the choice 002, 004, 001 saved once and locked', async () => {
    const res = await gallery();
    assert.equal(res.status, 200, res.text);
    const { remainingPayments, ...rest } = res.body.gallery;
    assert.deepEqual(rest, {
      bookingCode: CODE,
      bookingStatus: 'Hoàn thành',
      packageId: 'pkg-chan-dung-cv',
      package: 'Chân dung CV',
      photoLimit: 10,
      previews: PREVIEWS,
      selection: SELECTION,
      shootStatus: 'Hoàn thành',
      editStatus: 'Hoàn thành',
      remaining: 483000,
      canPayRemaining: false,
      payRemainingNotice: 'Bạn đã thanh toán 70%.',
      finalFileUrl: FINAL_LINK,
      canReceive: false,
      receiveNotice: 'Bạn đã nhận ảnh cho booking này.',
    });
    assert.deepEqual(
      remainingPayments.map((p) => [p.id, p.type, p.status, p.createdAt]),
      [['pay-9007', 'remaining', 'Đã thanh toán', PAY_9007_CREATED]],
    );
  });

  test('R5 R6 the order of the story: shoot, uploads, the choice saved, then pay-9007 created', async () => {
    const { gallery: g } = (await gallery()).body;
    assert.equal(g.previews.length, 4);
    assert.equal(g.remainingPayments.length, 1);
    assert.ok(g.selection.photoIds.length >= 1 && g.selection.photoIds.length <= g.photoLimit);
    assert.ok(g.selection.photoIds.every((p) => g.previews.some((x) => x.photoId === p)));
    const t = (iso) => Date.parse(iso);
    assert.ok(t(SHOOT_END) <= t(g.previews[0].uploadedAt));
    for (let i = 1; i < g.previews.length; i += 1) {
      assert.ok(t(g.previews[i - 1].uploadedAt) < t(g.previews[i].uploadedAt));
    }
    assert.ok(t(g.previews.at(-1).uploadedAt) < t(g.selection.savedAt));
    assert.ok(t(g.selection.savedAt) < t(g.remainingPayments[0].createdAt));
  });

  test('R5 the locked choice of a completed booking cannot be saved again: 409 and nothing changes', async () => {
    const before = { rows: await stored(), gallery: (await gallery()).body };
    for (const body of [
      { photoIds: [id(3)] },
      { photoIds: CHOICE },
      { photoIds: [id(1)], notes: {} },
    ]) {
      const res = await server.request('PUT', `/api/bookings/${CODE}/selection`, {
        token: phuc,
        body,
      });
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, NOT_BOOKED);
    }
    assert.deepEqual({ rows: await stored(), gallery: (await gallery()).body }, before);
    assert.equal(before.rows.selection.length, 1);
    assert.equal(before.rows.selection[0].version, 1);
  });

  test('R6 Tuấn sees the chosen photos in the edit job, all Đã xong, read-only, done = total > 0', async () => {
    const res = await job('edit');
    assert.equal(res.status, 200, res.text);
    const { job: j } = res.body;
    assert.equal(j.status, 'Hoàn thành');
    assert.equal(j.bookingStatus, 'Hoàn thành');
    assert.equal(j.readOnly, true);
    assert.equal(j.notice, FINAL_LINK_LOCK);
    assert.deepEqual(j.allowedStatuses, []);
    assert.equal(j.previews, null);
    assert.deepEqual(j.selection, SELECTION);
    assert.deepEqual(j.selectedPhotos, SELECTED);
    assert.deepEqual(j.editing, {
      version: 1,
      photos: CHOICE.map((photoId) => ({ photoId, status: 'Đã xong', note: '' })),
      counts: { total: 3, pending: 0, inProgress: 0, done: 3 },
      dueDate: null,
      reportedAt: null,
      reportedBy: null,
      handoff: null,
      canUpdate: false,
      updateNotice: FINAL_LINK_LOCK,
      canReport: false,
      reportNotice: FINAL_LINK_LOCK,
      photoLimit: 10,
      shootStart: vn('2026-10-10T09:00'),
    });
    assert.ok(j.editing.counts.total > 0);
    assert.equal(j.editing.counts.done, j.editing.counts.total);
  });

  test('R6 Tuấn sees the four previews in the shoot job, which is locked and takes no upload', async () => {
    const res = await job('shoot');
    assert.equal(res.status, 200, res.text);
    const { job: j } = res.body;
    assert.equal(j.readOnly, true);
    assert.equal(j.notice, PAID_LOCK);
    assert.deepEqual(j.previews, { canUpload: false, notice: UPLOAD_NOT_BOOKED, photos: PREVIEWS });
    assert.equal(j.selection, null);
    assert.equal(j.selectedPhotos, null);
  });

  test('R6 Phúc and Admin read the same editing progress: previews uploaded, 3 of 3 done', async () => {
    const mine = await get(`/api/bookings/${CODE}`, phuc);
    assert.equal(mine.status, 200, mine.text);
    assert.equal(mine.body.booking.status, 'Hoàn thành');
    assert.deepEqual(mine.body.booking.progress, {
      canPayRemaining: false,
      shootStatus: 'Hoàn thành',
      editStatus: 'Hoàn thành',
      previewsUploaded: true,
      editing: PROGRESS_EDITING,
    });
    const list = await get('/api/bookings', phuc);
    assert.equal(list.status, 200, list.text);
    assert.deepEqual(
      list.body.bookings.find((b) => b.code === CODE).progress,
      mine.body.booking.progress,
    );

    const admin = await get(`/api/admin/bookings/${CODE}`, tokenFor('thao'));
    assert.equal(admin.status, 200, admin.text);
    assert.deepEqual(admin.body.booking.progress, {
      shootStatus: 'Hoàn thành',
      editStatus: 'Hoàn thành',
      previewsUploaded: true,
      editing: PROGRESS_EDITING,
    });
    assert.equal(admin.body.booking.finalFileUrl, FINAL_LINK);
    const all = await get('/api/admin/bookings', tokenFor('thao'));
    assert.equal(all.status, 200, all.text);
    assert.deepEqual(
      all.body.bookings.find((b) => b.code === CODE).progress,
      admin.body.booking.progress,
    );
  });

  test('R6 Admin notifications: one previewsUploaded item for GS-1019, no invented editing report', async () => {
    const res = await get('/api/admin/notifications', tokenFor('thao'));
    assert.equal(res.status, 200, res.text);
    const items = res.body.notifications;
    assert.equal(items[0].id, 'ntf-pay-9003');
    assert.deepEqual(
      items.filter((n) => n.bookingCode === CODE && n.kind === 'previewsUploaded'),
      [
        {
          id: `ntf-previews-${CODE}`,
          readAt: null,
          kind: 'previewsUploaded',
          message: `Tuấn đã đăng 4 ảnh xem trước cho booking ${CODE}.`,
          at: UPLOADED_AT[3],
          bookingCode: CODE,
          conversationId: null,
        },
      ],
    );
    assert.ok(!items.some((n) => n.bookingCode === CODE && n.kind === 'editingCompleted'));
  });

  test('R5 who may read GS-1019 data: each endpoint keeps its own roles and error codes', async () => {
    const galleryPath = `/api/bookings/${CODE}/gallery`;
    assert.deepEqual((await get(galleryPath)).body, UNAUTHENTICATED);
    assert.equal((await get(galleryPath)).status, 401);
    for (const token of [an, tokenFor('linh'), tokenFor('tuan'), tokenFor('thao')]) {
      const res = await get(galleryPath, token);
      assert.equal(res.status, 403, res.text);
      assert.deepEqual(res.body, FORBIDDEN);
    }
    for (const type of ['edit', 'shoot']) {
      assert.equal((await job(type, null)).status, 401);
      for (const token of [tokenFor('mai'), tokenFor('staff3'), phuc, tokenFor('thao')]) {
        const res = await job(type, token);
        assert.equal(res.status, 403, res.text);
        assert.deepEqual(res.body, FORBIDDEN);
      }
    }
    const booking = await get(`/api/bookings/${CODE}`, an);
    assert.equal(booking.status, 403, booking.text);
    assert.equal((await get(`/api/admin/bookings/${CODE}`, phuc)).status, 403);
  });

  test('R5 without UPLOAD_DIR the seed still stores the four GS-1019 rows with the sample sizes', async () => {
    const { rows } = await db.query(
      'SELECT id, content_type, size_bytes, uploaded_by FROM previews WHERE booking_code = $1 ORDER BY id',
      [CODE],
    );
    const expected = [];
    for (const photoId of PREVIEW_IDS) {
      expected.push({
        id: photoId,
        content_type: 'image/jpeg',
        size_bytes: (await readFile(SOURCE_OF[photoId])).length,
        uploaded_by: 'u-tuan',
      });
    }
    assert.deepEqual(rows, expected);
  });

  test('R5 GS-1020 and GS-1022 keep their previews and choices', async () => {
    const linh = await get('/api/bookings/GS-1020/gallery', tokenFor('linh'));
    assert.equal(linh.status, 200, linh.text);
    assert.equal(linh.body.gallery.previews.length, 12);
    assert.deepEqual(linh.body.gallery.selection, { photoIds: [], savedAt: null, locked: false });
    const ann = await get('/api/bookings/GS-1022/gallery', an);
    assert.equal(ann.status, 200, ann.text);
    assert.equal(ann.body.gallery.previews.length, 3);
    assert.deepEqual(ann.body.gallery.selection.photoIds, ['ph-GS-1022-003', 'ph-GS-1022-001']);
  });
});

describe('R5 R6 GS-1019: the preview JPEG bytes through the API', () => {
  let db;
  let server;
  let uploadDir;
  let phuc;
  let an;
  before(async () => {
    uploadDir = await mkdtemp(join(tmpdir(), 'gradstudio-gs1019-'));
    db = await seededTestDb();
    server = await startTestServer({
      db,
      now: () => new Date(NOW.getTime()),
      env: { UPLOAD_DIR: uploadDir },
    });
    const login = async (email) => {
      const res = await server.request('POST', '/api/auth/login', {
        body: { email, password: 'demo1234' },
      });
      assert.equal(res.status, 200, res.text);
      return res.body.token;
    };
    phuc = await login('phuc@gradstudio.test');
    an = await login('an@gradstudio.test');
  });
  after(async () => {
    await server?.close();
    await db?.end();
    // The folder was made by this file, so all of it goes.
    await rm(uploadDir, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await rm(uploadDir, { recursive: true, force: true });
    await mkdir(uploadDir, { recursive: true });
    await seed(db, { uploadDir });
  });

  test('R5 R6 Phúc and Tuấn read each GS-1019 JPEG: 200, image/jpeg, the bytes of its sample file', async () => {
    for (const photoId of PREVIEW_IDS) {
      const expected = await readFile(SOURCE_OF[photoId]);
      for (const token of [phuc, tokenFor('tuan')]) {
        const res = await readPreview(server.url, photoId, { token });
        assert.equal(res.status, 200, `${photoId}: ${res.status}`);
        assert.equal(res.headers.get('content-type'), 'image/jpeg');
        assert.equal(res.headers.get('content-length'), String(expected.length));
        assert.equal(res.headers.get('cache-control'), 'private, no-store');
        assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
        assert.deepEqual(res.bytes.subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
        assert.ok(res.bytes.equals(expected), photoId);
      }
    }
  });

  test('R5 reading a GS-1019 photo is decided by the photo access table, not by booking access', async () => {
    const photoId = PREVIEW_IDS[0];
    const noToken = await readPreview(server.url, photoId);
    assert.equal(noToken.status, 401);
    assert.deepEqual(noToken.body, UNAUTHENTICATED);
    // Mai holds job-GS-1019-makeup and Thảo reads the booking, yet neither may read its photos.
    const makeup = await server.request('GET', `/api/staff/jobs/job-${CODE}-makeup`, {
      token: tokenFor('mai'),
    });
    assert.equal(makeup.status, 200, makeup.text);
    assert.equal(
      (await server.request('GET', `/api/admin/bookings/${CODE}`, { token: tokenFor('thao') }))
        .status,
      200,
    );
    for (const token of [an, tokenFor('linh'), tokenFor('mai'), tokenFor('staff3')]) {
      const res = await readPreview(server.url, photoId, { token });
      assert.equal(res.status, 404);
      assert.deepEqual(res.body, NO_PHOTO);
    }
    for (const token of [tokenFor('thao'), tokenFor('superadmin')]) {
      const res = await readPreview(server.url, photoId, { token });
      assert.equal(res.status, 403);
      assert.deepEqual(res.body, FORBIDDEN);
    }
    // Phúc's access is to his own booking's photos only.
    const other = await readPreview(server.url, 'ph-GS-1020-005', { token: phuc });
    assert.equal(other.status, 404);
    assert.deepEqual(other.body, NO_PHOTO);
  });

  test('R5 the GS-1019 files are its own: other bookings keep their files and bytes', async () => {
    const { rows } = await db.query(
      'SELECT id, booking_code, file_name, size_bytes FROM previews ORDER BY id',
    );
    const mine = rows.filter((r) => r.booking_code === CODE);
    assert.deepEqual(
      mine.map((r) => r.id),
      PREVIEW_IDS,
    );
    const others = new Set(rows.filter((r) => r.booking_code !== CODE).map((r) => r.file_name));
    for (const r of mine) {
      assert.ok(!others.has(r.file_name), r.file_name);
      const expected = await readFile(SOURCE_OF[r.id]);
      assert.equal(r.size_bytes, expected.length);
      assert.ok((await readFile(join(uploadDir, r.file_name))).equals(expected), r.file_name);
    }
    for (const r of rows.filter((x) => x.booking_code !== CODE)) {
      const source = fileURLToPath(
        new URL(`../../mock/data/previews/${r.id}.jpg`, import.meta.url),
      );
      assert.ok(
        (await readFile(join(uploadDir, r.file_name))).equals(await readFile(source)),
        r.id,
      );
    }
  });
});
