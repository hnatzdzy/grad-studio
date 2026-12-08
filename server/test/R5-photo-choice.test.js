import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import {
  addClassBooking,
  addPreviewRows,
  addRemainingPayment,
  photoIdOf,
  saveSelectionRows,
  vn,
} from './fixtures/staff-gallery.js';

// R5, the photo choice (docs/api/gallery.md): reading the gallery with the right owner, saving a
// choice, refusing a wrong one without saving any part of it, the limit read from the booking's
// own `editedPhotos` snapshot (10/11, 30/31, 60/61, unchanged by a later catalogue change), the
// per-photo notes, and the lock once the remaining is paid (and only then: PO 34, 35). Remaining
// payments are fixtures, so this file does not wait for POST /api/payments.

const START = new Date(vn('2026-10-23T14:00'));
const clock = { now: START };

const INVALID = 'Dữ liệu chưa hợp lệ.';
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };
const FORBIDDEN = {
  error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
};
const NO_BOOKING = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy booking này.' } };
const NOT_BOOKED = 'Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.';
const LOCKED = 'Bạn đã thanh toán 70%, danh sách ảnh đã khóa.';
const NOT_HERS = 'Ảnh này không thuộc booking của bạn.';
const TWICE = 'Mỗi ảnh chỉ chọn một lần.';
const conflict = (message) => ({ error: { code: 'INVALID_STATUS', message } });
const fieldErrors = (fields) => ({
  error: { code: 'VALIDATION_FAILED', message: INVALID, details: { fields } },
});
const overLimit = (limit, chosen) => ({
  error: {
    code: 'PHOTO_LIMIT_EXCEEDED',
    message: `Gói này cho chọn tối đa ${limit} ảnh, bạn đang chọn ${chosen} ảnh.`,
    details: { limit, chosen },
  },
});

const GALLERY_FIELDS = [
  'bookingCode',
  'bookingStatus',
  'canPayRemaining',
  'canReceive',
  'finalFileUrl',
  'package',
  'packageId',
  'payRemainingNotice',
  'photoLimit',
  'previews',
  'receiveNotice',
  'remaining',
  'remainingPayments',
  'selection',
  'shootStatus',
  'editStatus',
].sort();
const ids1020 = (...numbers) => numbers.map((n) => photoIdOf('GS-1020', n));
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const linh = () => tokenFor('linh');

describe('R5 photo choice', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(clock.now.getTime()) });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  beforeEach(async () => {
    clock.now = START;
    await seed(db);
  });

  const gallery = (code, token = linh(), query = '') =>
    server.request('GET', `/api/bookings/${encodeURIComponent(code)}/gallery${query}`, { token });
  const save = (code, body, token = linh(), options = {}) =>
    server.request('PUT', `/api/bookings/${encodeURIComponent(code)}/selection`, {
      token,
      body,
      ...options,
    });
  const galleryOf = async (code) => {
    const res = await gallery(code);
    assert.equal(res.status, 200, res.text);
    return res.body.gallery;
  };
  // The saved choice as stored, and everything else a refused save must not touch.
  const stored = async () => ({
    selections: (await db.query('SELECT * FROM photo_selections ORDER BY booking_code')).rows,
    photos: (await db.query('SELECT * FROM selection_photos ORDER BY booking_code, position')).rows,
    bookings: (await db.query('SELECT code, status FROM bookings ORDER BY code')).rows,
    payments: (await db.query('SELECT id, status FROM payments ORDER BY id')).rows,
  });
  const savedIds = async (code) =>
    (
      await db.query(
        'SELECT photo_id FROM selection_photos WHERE booking_code = $1 ORDER BY position',
        [code],
      )
    ).rows.map((r) => r.photo_id);

  describe('GET /api/bookings/{code}/gallery', () => {
    test('R5 Linh reads GS-1020: twelve previews oldest first, no choice, limit 10 from the booking', async () => {
      const g = await galleryOf('GS-1020');
      assert.deepEqual(Object.keys(g).sort(), GALLERY_FIELDS);
      assert.equal(g.bookingCode, 'GS-1020');
      assert.equal(g.bookingStatus, 'Đã đặt lịch');
      assert.equal(g.packageId, 'pkg-chan-dung-cv');
      assert.equal(g.package, 'Chân dung CV');
      assert.equal(g.photoLimit, 10);
      assert.deepEqual(
        g.previews.map((p) => p.photoId),
        ids1020(...range(1, 12)),
      );
      assert.deepEqual(Object.keys(g.previews[0]).sort(), [
        'alt',
        'bookingCode',
        'photoId',
        'uploadedAt',
        'url',
      ]);
      assert.equal(g.previews[0].url, '/api/previews/ph-GS-1020-001');
      assert.equal(g.previews[0].alt, 'Ảnh xem trước 001 của booking GS-1020');
      assert.deepEqual(g.selection, { photoIds: [], savedAt: null, locked: false });
      assert.equal(g.shootStatus, 'Hoàn thành');
      assert.equal(g.editStatus, 'Chưa bắt đầu');
      assert.equal(g.remaining, 483000);
      assert.deepEqual(g.remainingPayments, []);
      assert.equal(g.canPayRemaining, false);
      assert.equal(g.payRemainingNotice, 'Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.');
      assert.equal(g.finalFileUrl, null);
      assert.equal(g.canReceive, false);
      assert.equal(g.receiveNotice, 'Bạn cần thanh toán 70% trước khi nhận ảnh.');
    });

    test('R5 only the owning customer: 401, 403 for staff and Admin and another customer, 404, 400', async () => {
      assert.equal((await gallery('GS-1020')).status, 200);
      assert.deepEqual((await gallery('GS-1020', null)).body, UNAUTHENTICATED);
      for (const name of ['tuan', 'mai', 'thao', 'superadmin', 'customer2']) {
        const res = await gallery('GS-1020', tokenFor(name));
        assert.equal(res.status, 403, name);
        assert.deepEqual(res.body, FORBIDDEN);
      }
      assert.deepEqual((await gallery('GS-1022')).body, FORBIDDEN);
      assert.deepEqual((await gallery('GS-9999')).body, NO_BOOKING);
      for (const code of ['GS-12', 'gs-1020', 'abc']) {
        const res = await gallery(code);
        assert.equal(res.status, 400, code);
        assert.deepEqual(res.body, fieldErrors({ code: 'Mã booking không đúng định dạng.' }));
      }
      const query = await gallery('GS-1020', linh(), '?all=1');
      assert.equal(query.status, 400, query.text);
      assert.equal(query.body.error.code, 'VALIDATION_FAILED');
    });

    test('R5 a booking waiting for its deposit has an empty gallery and no jobs', async () => {
      const g = await galleryOf('GS-1024');
      assert.equal(g.bookingStatus, 'Chờ cọc 30%');
      assert.deepEqual(g.previews, []);
      assert.deepEqual(g.selection, { photoIds: [], savedAt: null, locked: false });
      assert.equal(g.shootStatus, null);
      assert.equal(g.editStatus, null);
      assert.equal(g.payRemainingNotice, 'Booking chưa được xác nhận.');
    });
  });

  describe('PUT /api/bookings/{code}/selection', () => {
    test('R5 exactly ten is saved in her order; a later save replaces the whole choice', async () => {
      const ten = ids1020(...range(1, 10));
      let res = await save('GS-1020', { photoIds: ten });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.gallery.selection.photoIds, ten);
      assert.equal(typeof res.body.gallery.selection.savedAt, 'string');
      assert.equal(res.body.gallery.selection.locked, false);
      assert.equal(res.body.gallery.canPayRemaining, true);
      assert.equal(res.body.gallery.payRemainingNotice, null);
      assert.deepEqual(await savedIds('GS-1020'), ten);

      const three = ids1020(12, 4, 7);
      res = await save('GS-1020', { photoIds: three });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.gallery.selection.photoIds, three);
      assert.deepEqual(await savedIds('GS-1020'), three);
      assert.deepEqual((await galleryOf('GS-1020')).selection.photoIds, three);
    });

    test('R5 eleven for a limit of ten is 422 with details, and the previous choice stays', async () => {
      assert.equal((await save('GS-1020', { photoIds: ids1020(12, 4, 7) })).status, 200);
      const before = await stored();
      const res = await save('GS-1020', { photoIds: ids1020(...range(1, 11)) });
      assert.equal(res.status, 422, res.text);
      assert.deepEqual(res.body, overLimit(10, 11));
      assert.deepEqual(await stored(), before);
    });

    test('R5 each wrong ID gets its own message, together, and nothing is saved', async () => {
      assert.equal((await save('GS-1020', { photoIds: ids1020(1) })).status, 200);
      const before = await stored();
      // The contract example: a repeat, an unknown ID and another booking's photo.
      let res = await save('GS-1020', {
        photoIds: ['ph-GS-1020-001', 'ph-GS-1020-001', 'ph-GS-1020-099', 'ph-GS-1022-001'],
      });
      assert.equal(res.status, 400, res.text);
      assert.deepEqual(
        res.body,
        fieldErrors({ 'photoIds[1]': TWICE, 'photoIds[2]': NOT_HERS, 'photoIds[3]': NOT_HERS }),
      );
      // Not a string.
      res = await save('GS-1020', { photoIds: ['ph-GS-1020-002', 3] });
      assert.deepEqual(res.body, fieldErrors({ 'photoIds[1]': NOT_HERS }));
      // A body error is answered before the limit: 11 entries with a repeat are 10 distinct IDs.
      res = await save('GS-1020', { photoIds: [...ids1020(...range(1, 10)), 'ph-GS-1020-010'] });
      assert.deepEqual(res.body, fieldErrors({ 'photoIds[10]': TWICE }));
      assert.deepEqual(await stored(), before);
    });

    test('R5 a missing, non-list or empty choice and an unknown field are 400; nothing is saved', async () => {
      const before = await stored();
      for (const [body, fields] of [
        [{}, { photoIds: 'Chọn ảnh cần chỉnh.' }],
        [{ photoIds: 'ph-GS-1020-001' }, { photoIds: 'Chọn ảnh cần chỉnh.' }],
        [{ photoIds: [] }, { photoIds: 'Chọn ít nhất 1 ảnh.' }],
        [{ photoIds: ids1020(1), locked: false }, { locked: UNSUPPORTED }],
      ]) {
        const res = await save('GS-1020', body);
        assert.equal(res.status, 400, JSON.stringify(body));
        assert.deepEqual(res.body, fieldErrors(fields));
      }
      assert.deepEqual(await stored(), before);
    });

    test('R5 the owner only, in the contract order: 401/403 role, 400 code, 404, 403 owner', async () => {
      const body = { photoIds: ids1020(1) };
      assert.deepEqual((await save('GS-1020', body, null)).body, UNAUTHENTICATED);
      assert.deepEqual((await save('GS-1020', body, tokenFor('tuan'))).body, FORBIDDEN);
      assert.equal((await save('GS-12', body)).status, 400);
      assert.deepEqual((await save('GS-9999', body)).body, NO_BOOKING);
      const before = await stored();
      assert.deepEqual((await save('GS-1020', body, tokenFor('customer2'))).body, FORBIDDEN);
      assert.deepEqual((await save('GS-1022', { photoIds: ['ph-GS-1022-001'] })).body, FORBIDDEN);
      assert.deepEqual(await stored(), before);
    });

    test('R5 only while Đã đặt lịch: waiting, cancelled and completed bookings are 409', async () => {
      assert.deepEqual(
        (await save('GS-1024', { photoIds: ['ph-GS-1020-001'] })).body,
        conflict(NOT_BOOKED),
      );
      await saveSelectionRows(db, 'GS-1020', ids1020(1));
      const before = await stored();
      for (const status of ['Đã hủy', 'Hoàn thành']) {
        await setBookingState(db, 'GS-1020', status);
        const res = await save('GS-1020', { photoIds: ids1020(2) });
        assert.equal(res.status, 409, status);
        assert.deepEqual(res.body, conflict(NOT_BOOKED));
        assert.deepEqual(await savedIds('GS-1020'), ids1020(1));
      }
      assert.deepEqual((await stored()).photos, before.photos);
    });

    describe('the limit comes from the booking’s snapshot (30/31, 60/61)', () => {
      test('R5 Premium GS-1024: 30 saved, 31 refused; a catalogue change does not move it', async () => {
        await setBookingState(db, 'GS-1024', { status: 'Đã đặt lịch', shootDone: true });
        const ids = await addPreviewRows(db, 'GS-1024', 31);
        await db.query("UPDATE packages SET edited_photos = 5 WHERE id = 'pkg-tot-nghiep-premium'");
        assert.equal((await galleryOf('GS-1024')).photoLimit, 30);
        const before = await stored();
        const res = await save('GS-1024', { photoIds: ids });
        assert.equal(res.status, 422, res.text);
        assert.deepEqual(res.body, overLimit(30, 31));
        assert.deepEqual(await stored(), before);
        const ok = await save('GS-1024', { photoIds: ids.slice(0, 30) });
        assert.equal(ok.status, 200, ok.text);
        assert.equal(ok.body.gallery.selection.photoIds.length, 30);
      });

      test('R5 class booking: 60 saved, 61 refused, also after the catalogue raises the count', async () => {
        const code = await addClassBooking(db);
        const ids = await addPreviewRows(db, code, 61);
        await db.query("UPDATE packages SET edited_photos = 100 WHERE id = 'pkg-ky-yeu'");
        assert.equal((await galleryOf(code)).photoLimit, 60);
        const res = await save(code, { photoIds: ids });
        assert.equal(res.status, 422, res.text);
        assert.deepEqual(res.body, overLimit(60, 61));
        assert.deepEqual(await savedIds(code), []);
        const ok = await save(code, { photoIds: ids.slice(0, 60) });
        assert.equal(ok.status, 200, ok.text);
        assert.deepEqual(await savedIds(code), ids.slice(0, 60));
      });
    });

    describe('per-photo notes', () => {
      const NOTE = 'Làm mịn da nhẹ, giữ tông tự nhiên.';

      test('R5 a note is trimmed and read back; a blank one is dropped; {} clears them', async () => {
        let res = await save('GS-1020', {
          photoIds: ids1020(12, 4),
          notes: { 'ph-GS-1020-012': `  ${NOTE}  `, 'ph-GS-1020-004': '   ' },
        });
        assert.equal(res.status, 200, res.text);
        assert.deepEqual(res.body.gallery.selection.notes, { 'ph-GS-1020-012': NOTE });
        // Omitted notes keep the note of a photo still chosen.
        res = await save('GS-1020', { photoIds: ids1020(12, 7) });
        assert.deepEqual(res.body.gallery.selection.notes, { 'ph-GS-1020-012': NOTE });
        // ... and drop the note of a photo no longer chosen.
        res = await save('GS-1020', { photoIds: ids1020(7) });
        assert.equal('notes' in res.body.gallery.selection, false);
        res = await save('GS-1020', { photoIds: ids1020(7), notes: { 'ph-GS-1020-007': NOTE } });
        assert.deepEqual(res.body.gallery.selection.notes, { 'ph-GS-1020-007': NOTE });
        res = await save('GS-1020', { photoIds: ids1020(7), notes: {} });
        assert.equal(res.status, 200, res.text);
        assert.equal('notes' in res.body.gallery.selection, false);
      });

      test('R5 a wrong note fails the whole save: choice and notes stay as they were', async () => {
        assert.equal(
          (await save('GS-1020', { photoIds: ids1020(12), notes: { 'ph-GS-1020-012': NOTE } }))
            .status,
          200,
        );
        const before = await stored();
        for (const [notes, fields] of [
          ['x', { notes: 'Ghi chú chưa hợp lệ.' }],
          [
            { 'ph-GS-1020-001': NOTE },
            { 'notes.ph-GS-1020-001': 'Chỉ ghi chú cho ảnh đang chọn.' },
          ],
          [
            { 'ph-GS-1020-004': 'a'.repeat(501) },
            { 'notes.ph-GS-1020-004': 'Ghi chú tối đa 500 ký tự.' },
          ],
        ]) {
          const res = await save('GS-1020', { photoIds: ids1020(4, 5), notes });
          assert.equal(res.status, 400, JSON.stringify(fields));
          assert.deepEqual(res.body, fieldErrors(fields));
        }
        assert.deepEqual(await stored(), before);
        // 500 characters is the limit, not over it.
        const ok = await save('GS-1020', {
          photoIds: ids1020(4),
          notes: { 'ph-GS-1020-004': 'a'.repeat(500) },
        });
        assert.equal(ok.status, 200, ok.text);
      });
    });

    describe('the lock (PO 9, 28, 34, 35)', () => {
      beforeEach(() => saveSelectionRows(db, 'GS-1020', ids1020(1, 2)));

      test('R5 once the remaining is paid the choice is locked: 409, nothing saved, notes too', async () => {
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Đã thanh toán',
          createdAt: vn('2026-10-23T13:40'),
          expiresAt: vn('2026-10-23T13:55'),
          settledAt: vn('2026-10-23T13:45'),
        });
        const g = await galleryOf('GS-1020');
        assert.equal(g.selection.locked, true);
        assert.deepEqual(g.selection.photoIds, ids1020(1, 2));
        const before = await stored();
        for (const body of [
          { photoIds: ids1020(3) },
          { photoIds: ids1020(1, 2), notes: { 'ph-GS-1020-001': 'Sáng hơn.' } },
        ]) {
          const res = await save('GS-1020', body);
          assert.equal(res.status, 409, res.text);
          assert.deepEqual(res.body, conflict(LOCKED));
        }
        assert.deepEqual(await stored(), before);
      });

      test('R5 a live payment locks nothing: the choice can still be replaced', async () => {
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Chờ thanh toán',
          createdAt: vn('2026-10-23T13:55'),
          expiresAt: vn('2026-10-23T14:10'),
        });
        assert.equal((await galleryOf('GS-1020')).selection.locked, false);
        const res = await save('GS-1020', { photoIds: ids1020(3, 4) });
        assert.equal(res.status, 200, res.text);
        assert.deepEqual(await savedIds('GS-1020'), ids1020(3, 4));
      });

      test('R5 a payment past its deadline, a failed one or a late success stored Thất bại lock nothing', async () => {
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Chờ thanh toán',
          createdAt: vn('2026-10-23T13:30'),
          expiresAt: vn('2026-10-23T13:45'),
        });
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:46'),
          expiresAt: vn('2026-10-23T14:01'),
          settledAt: vn('2026-10-23T13:50'),
        });
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:20'),
          expiresAt: vn('2026-10-23T13:35'),
          settledAt: vn('2026-10-23T13:35'),
        });
        const g = await galleryOf('GS-1020');
        assert.equal(g.selection.locked, false);
        assert.equal(g.remainingPayments.length, 3);
        const res = await save('GS-1020', { photoIds: ids1020(5) });
        assert.equal(res.status, 200, res.text);
        assert.deepEqual(await savedIds('GS-1020'), ids1020(5));
      });
    });
  });
});
