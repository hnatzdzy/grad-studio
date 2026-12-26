import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import {
  addRemainingPayment,
  saveSelectionRows,
  setJobStatus,
  vn,
} from './fixtures/staff-gallery.js';

// docs/api/staff-jobs.md (F8): the job list, a job's detail, changing its status (rules 1–9, with
// PO 34 and 35: the shoot and make-up lock while a remaining payment is live, ended by the app's
// clock), and the detailed editing of the edit job (`PATCH …/editing`, `POST …/editing/report`).
// The upload (S5) is in S5-upload.test.js; preview bytes are there too. Remaining payments are
// fixtures (test/fixtures/staff-gallery.js), so these tests do not wait for POST /api/payments.

// The app's clock: the story's "now", moved by a test to reach a deadline, never the machine's.
const START = new Date(vn('2026-10-23T14:00'));
const clock = { now: START };
const at = (local) => {
  clock.now = new Date(vn(local));
};

const INVALID = 'Dữ liệu chưa hợp lệ.';
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const STATUS_MESSAGE = 'Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành.';
const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };
const FORBIDDEN = {
  error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
};
const NO_JOB = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy việc này.' } };
const conflict = (message, details) => ({
  error: { code: 'INVALID_STATUS', message, ...(details ? { details } : {}) },
});
const CANCELLED = 'Booking đã hủy, không cập nhật được việc này.';
const PAID_LOCK = 'Khách đã trả đủ 70%, việc này đã khóa.';
const FINAL_LINK_LOCK = 'Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.';
const EDIT_WAIT = 'Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.';
const shootWait = (time, date) =>
  `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau ${time} ngày ${date}.`;
const makeupWait = (time, date) =>
  `Khách đang thanh toán 70%. Bạn có thể cập nhật việc trang điểm sau ${time} ngày ${date}.`;
const NOT_EDIT_JOB = 'Chỉ cập nhật tiến độ ảnh của việc chỉnh ảnh.';
const VERSION_CONFLICT = 'Tiến độ đã thay đổi. Vui lòng tải lại trước khi lưu.';
const NOT_DONE = 'Còn ảnh chưa chỉnh xong.';
const HANDOFF_MESSAGE = 'Hãy nhập link ảnh đã chỉnh bắt đầu bằng https://, tối đa 2048 ký tự.';

const LIST_FIELDS = [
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
const PHONG_B = [{ resource: 'room:phong-b', name: 'Phòng B' }];
const GS1020_CHOICE = ['ph-GS-1020-012', 'ph-GS-1020-004', 'ph-GS-1020-007'];
const NOTE_012 = 'Làm mịn da nhẹ, giữ tông tự nhiên.';

const tuan = () => tokenFor('tuan');
const mai = () => tokenFor('mai');

describe('staff jobs', () => {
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

  const list = (token = tuan()) => server.request('GET', '/api/staff/jobs', { token });
  const detail = (jobId, token = tuan()) =>
    server.request('GET', `/api/staff/jobs/${encodeURIComponent(jobId)}`, { token });
  const patch = (jobId, body, token = tuan(), options = {}) =>
    server.request('PATCH', `/api/staff/jobs/${encodeURIComponent(jobId)}`, {
      token,
      body,
      ...options,
    });
  const editing = (jobId, body, token = tuan(), options = {}) =>
    server.request('PATCH', `/api/staff/jobs/${encodeURIComponent(jobId)}/editing`, {
      token,
      body,
      ...options,
    });
  const report = (jobId, body, token = tuan()) =>
    server.request('POST', `/api/staff/jobs/${encodeURIComponent(jobId)}/editing/report`, {
      token,
      body,
    });
  const jobOf = async (jobId, token = tuan()) => {
    const res = await detail(jobId, token);
    assert.equal(res.status, 200, res.text);
    return res.body.job;
  };

  // Everything a refused request must leave as it was.
  const snapshot = async () => ({
    jobs: (await db.query('SELECT id, status FROM jobs ORDER BY id')).rows,
    bookings: (await db.query('SELECT code, status, final_link FROM bookings ORDER BY code')).rows,
    conversations: (await db.query('SELECT id, status FROM conversations ORDER BY id')).rows,
    selections: (await db.query('SELECT * FROM photo_selections ORDER BY booking_code')).rows,
    photos: (await db.query('SELECT * FROM selection_photos ORDER BY booking_code, position')).rows,
    editing: (await db.query('SELECT * FROM editing_records ORDER BY booking_code')).rows,
    previews: (await db.query('SELECT id FROM previews ORDER BY id')).rows,
  });
  const statusOf = async (jobId) =>
    (await db.query('SELECT status FROM jobs WHERE id = $1', [jobId])).rows[0].status;

  describe('GET /api/staff/jobs', () => {
    test('F8 Tuấn lists his jobs only: dated jobs earliest first, then edit jobs by booking code', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      const res = await list();
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(
        res.body.jobs.map((j) => j.jobId),
        [
          'job-GS-1019-shoot',
          'job-GS-1020-shoot',
          'job-GS-1022-shoot',
          'job-GS-1024-shoot',
          'job-GS-1019-edit',
          'job-GS-1020-edit',
          'job-GS-1022-edit',
          'job-GS-1024-edit',
        ],
      );
      for (const job of res.body.jobs) {
        assert.deepEqual(Object.keys(job).sort(), LIST_FIELDS, job.jobId);
      }
      // The contract example, field by field. GS-1019 is completed: both its jobs are read-only.
      const completed = {
        bookingCode: 'GS-1019',
        status: 'Hoàn thành',
        bookingStatus: 'Hoàn thành',
        customerName: 'Phúc',
        shootType: 'Chân dung CV',
        package: 'Chân dung CV',
        extras: ['Trang điểm'],
        readOnly: true,
        allowedStatuses: [],
      };
      assert.deepEqual(res.body.jobs[0], {
        ...completed,
        jobId: 'job-GS-1019-shoot',
        type: 'shoot',
        start: '2026-10-10T09:00:00+07:00',
        end: '2026-10-10T10:00:00+07:00',
        rooms: PHONG_B,
        notice: PAID_LOCK,
      });
      assert.deepEqual(res.body.jobs[4], {
        ...completed,
        jobId: 'job-GS-1019-edit',
        type: 'edit',
        start: null,
        end: null,
        rooms: [],
        notice: FINAL_LINK_LOCK,
      });
      assert.deepEqual(res.body.jobs[1], {
        jobId: 'job-GS-1020-shoot',
        bookingCode: 'GS-1020',
        type: 'shoot',
        status: 'Hoàn thành',
        start: '2026-10-17T09:00:00+07:00',
        end: '2026-10-17T10:00:00+07:00',
        rooms: PHONG_B,
        bookingStatus: 'Đã đặt lịch',
        customerName: 'Nguyễn Thùy Linh',
        shootType: 'Chân dung CV',
        package: 'Chân dung CV',
        extras: ['Trang điểm'],
        readOnly: false,
        notice: null,
        allowedStatuses: ['Chưa bắt đầu', 'Đang làm'],
      });
      assert.deepEqual(res.body.jobs[2], {
        jobId: 'job-GS-1022-shoot',
        bookingCode: 'GS-1022',
        type: 'shoot',
        status: 'Hoàn thành',
        start: '2026-10-22T14:00:00+07:00',
        end: '2026-10-22T16:00:00+07:00',
        rooms: PHONG_B,
        bookingStatus: 'Đã đặt lịch',
        customerName: 'An',
        shootType: 'Tốt nghiệp cá nhân',
        package: 'Gói Tốt nghiệp Premium',
        extras: ['Trang điểm'],
        readOnly: true,
        notice: PAID_LOCK,
        allowedStatuses: [],
      });
      const edit = res.body.jobs[5];
      assert.equal(edit.start, null);
      assert.equal(edit.end, null);
      assert.deepEqual(edit.rooms, []);
    });

    test('F8 Mai sees only her make-up jobs; a staff member with no job gets an empty list', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      const res = await list(mai());
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(
        res.body.jobs.map((j) => j.jobId),
        ['job-GS-1019-makeup', 'job-GS-1020-makeup', 'job-GS-1022-makeup', 'job-GS-1024-makeup'],
      );
      const none = await list(tokenFor('staff3'));
      assert.equal(none.status, 200, none.text);
      assert.deepEqual(none.body, { jobs: [] });
    });

    test('F8 jobs of a cancelled booking stay listed, locked by rule 5 (PO 26)', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      await setBookingState(db, 'GS-1024', 'Đã hủy');
      const res = await list();
      assert.equal(res.status, 200, res.text);
      const shoot = res.body.jobs.find((j) => j.jobId === 'job-GS-1024-shoot');
      assert.equal(shoot.bookingStatus, 'Đã hủy');
      assert.equal(shoot.readOnly, true);
      assert.equal(shoot.notice, CANCELLED);
      assert.deepEqual(shoot.allowedStatuses, []);
    });

    test('F8 401 without a valid token, 403 for every other role, 400 for a query parameter', async () => {
      assert.deepEqual((await list(null)).body, UNAUTHENTICATED);
      const bad = await server.request('GET', '/api/staff/jobs', { token: 'not-a-token' });
      assert.equal(bad.status, 401);
      for (const name of ['linh', 'thao', 'superadmin']) {
        const res = await list(tokenFor(name));
        assert.equal(res.status, 403, name);
        assert.deepEqual(res.body, FORBIDDEN);
      }
      const query = await server.request('GET', '/api/staff/jobs?sort=start', { token: tuan() });
      assert.equal(query.status, 400, query.text);
      assert.equal(query.body.error.code, 'VALIDATION_FAILED');
      // The same request without the parameter is answered: the 400 is not a missing route.
      assert.equal((await list()).status, 200);
    });
  });

  describe('GET /api/staff/jobs/{jobId}', () => {
    test('F8 the shoot job of GS-1024 as in the contract example, with an empty preview list', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      const res = await detail('job-GS-1024-shoot');
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body, {
        job: {
          jobId: 'job-GS-1024-shoot',
          bookingCode: 'GS-1024',
          type: 'shoot',
          status: 'Chưa bắt đầu',
          start: '2026-10-24T14:00:00+07:00',
          end: '2026-10-24T16:00:00+07:00',
          rooms: PHONG_B,
          bookingStatus: 'Đã đặt lịch',
          customerName: 'Nguyễn Thùy Linh',
          shootType: 'Tốt nghiệp cá nhân',
          package: 'Gói Tốt nghiệp Premium',
          extras: ['Trang điểm'],
          readOnly: false,
          notice: null,
          allowedStatuses: ['Đang làm', 'Hoàn thành'],
          previews: { canUpload: true, notice: null, photos: [] },
          selection: null,
          selectedPhotos: null,
          editing: null,
        },
      });
    });

    test('F8 the make-up job has no preview, selection or editing part', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      const job = await jobOf('job-GS-1024-makeup', mai());
      assert.equal(job.type, 'makeup');
      assert.equal(job.start, '2026-10-24T13:00:00+07:00');
      assert.equal(job.end, '2026-10-24T14:00:00+07:00');
      assert.deepEqual(job.rooms, []);
      assert.equal(job.previews, null);
      assert.equal(job.selection, null);
      assert.equal(job.selectedPhotos, null);
      assert.equal(job.editing, null);
    });

    test('F8 the edit job before any choice: empty unlocked choice, cannot start', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      const job = await jobOf('job-GS-1024-edit');
      assert.equal(job.status, 'Chưa bắt đầu');
      assert.equal(job.readOnly, false);
      assert.equal(job.notice, EDIT_WAIT);
      assert.deepEqual(job.allowedStatuses, []);
      assert.equal(job.previews, null);
      assert.deepEqual(job.selection, { photoIds: [], savedAt: null, locked: false });
      assert.deepEqual(job.selectedPhotos, []);
    });

    test('F8 the editor sees the saved choice and its notes in order, before and after the lock', async () => {
      await saveSelectionRows(db, 'GS-1020', GS1020_CHOICE, {
        notes: { 'ph-GS-1020-012': NOTE_012 },
      });
      let job = await jobOf('job-GS-1020-edit');
      assert.deepEqual(job.selection.photoIds, GS1020_CHOICE);
      assert.equal(typeof job.selection.savedAt, 'string');
      assert.equal(job.selection.locked, false);
      assert.deepEqual(job.selection.notes, { 'ph-GS-1020-012': NOTE_012 });
      assert.deepEqual(
        job.selectedPhotos.map((p) => [p.photoId, p.bookingCode, p.url]),
        GS1020_CHOICE.map((id) => [id, 'GS-1020', `/api/previews/${id}`]),
      );
      assert.equal(job.notice, EDIT_WAIT);
      assert.deepEqual(job.allowedStatuses, []);

      await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', remainingPaid: true });
      job = await jobOf('job-GS-1020-edit');
      assert.equal(job.selection.locked, true);
      assert.equal(job.notice, null);
      assert.deepEqual(job.allowedStatuses, ['Đang làm', 'Hoàn thành']);
    });

    test('F8 another staff member’s job is 403, an unknown or malformed ID 404, other roles 403', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      assert.equal((await detail('job-GS-1024-shoot')).status, 200);
      const foreign = await detail('job-GS-1024-makeup');
      assert.equal(foreign.status, 403);
      assert.deepEqual(foreign.body, FORBIDDEN);
      for (const id of ['job-GS-9999-shoot', 'job-GS-1024-photo', 'abc', 'job-GS-1021-shoot']) {
        const res = await detail(id);
        assert.equal(res.status, 404, id);
        assert.deepEqual(res.body, NO_JOB);
      }
      assert.deepEqual((await detail('job-GS-1024-shoot', null)).body, UNAUTHENTICATED);
      for (const name of ['linh', 'thao', 'superadmin']) {
        assert.deepEqual((await detail('job-GS-1024-shoot', tokenFor(name))).body, FORBIDDEN);
      }
    });
  });

  describe('PATCH /api/staff/jobs/{jobId}', () => {
    test('F8 any order of statuses, and naming the current one answers 200 unchanged (PO 26)', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      let res = await patch('job-GS-1024-shoot', { status: 'Hoàn thành' });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.status, 'Hoàn thành');
      assert.equal(res.body.job.bookingStatus, 'Đã đặt lịch');
      assert.deepEqual(res.body.job.allowedStatuses, ['Chưa bắt đầu', 'Đang làm']);
      assert.deepEqual(res.body.job.previews, { canUpload: true, notice: null, photos: [] });

      res = await patch('job-GS-1024-shoot', { status: 'Đang làm' });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.job.allowedStatuses, ['Chưa bắt đầu', 'Hoàn thành']);
      res = await patch('job-GS-1024-shoot', { status: 'Hoàn thành' });
      assert.equal(res.status, 200, res.text);
      res = await patch('job-GS-1024-shoot', { status: 'Hoàn thành' });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.readOnly, false);
      assert.equal(await statusOf('job-GS-1024-shoot'), 'Hoàn thành');

      res = await patch('job-GS-1024-makeup', { status: 'Hoàn thành' }, mai());
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.type, 'makeup');
      // A job's status never moves the booking (PO 2).
      const booking = await db.query("SELECT status FROM bookings WHERE code = 'GS-1024'");
      assert.equal(booking.rows[0].status, 'Đã đặt lịch');
    });

    test('F8 400 for a bad body: unknown status, missing, another field, broken JSON; nothing changes', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      const state = await snapshot();
      for (const [body, fields] of [
        [{ status: 'Xong' }, { status: STATUS_MESSAGE }],
        [{}, { status: STATUS_MESSAGE }],
        [{ status: 'Đang làm', note: 'x' }, { note: UNSUPPORTED }],
        [{ status: 1 }, { status: STATUS_MESSAGE }],
      ]) {
        const res = await patch('job-GS-1024-shoot', body);
        assert.equal(res.status, 400, JSON.stringify(body));
        assert.deepEqual(res.body, {
          error: { code: 'VALIDATION_FAILED', message: INVALID, details: { fields } },
        });
      }
      const broken = await patch('job-GS-1024-shoot', undefined, tuan(), {
        rawBody: '{ "status": ',
        headers: { 'Content-Type': 'application/json' },
      });
      assert.equal(broken.status, 400, broken.text);
      assert.equal(broken.body.error.code, 'VALIDATION_FAILED');
      assert.equal(broken.body.error.message, INVALID);
      assert.deepEqual(await snapshot(), state);
      // The same job takes a valid body.
      assert.equal((await patch('job-GS-1024-shoot', { status: 'Đang làm' })).status, 200);
    });

    test('F8 checked in order: 401/403 role, then 400 body, then 404 job, then 403 owner', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      assert.deepEqual(
        (await patch('job-GS-9999-shoot', { status: 'Xong' }, null)).body,
        UNAUTHENTICATED,
      );
      assert.deepEqual(
        (await patch('job-GS-9999-shoot', { status: 'Xong' }, tokenFor('thao'))).body,
        FORBIDDEN,
      );
      assert.equal((await patch('job-GS-9999-shoot', { status: 'Xong' })).status, 400);
      assert.equal((await patch('job-GS-1024-makeup', { status: 'Xong' })).status, 400);
      assert.deepEqual((await patch('job-GS-9999-shoot', { status: 'Đang làm' })).body, NO_JOB);
      const state = await snapshot();
      assert.deepEqual((await patch('job-GS-1024-makeup', { status: 'Đang làm' })).body, FORBIDDEN);
      assert.deepEqual(await snapshot(), state);
      assert.equal((await patch('job-GS-1024-makeup', { status: 'Đang làm' }, mai())).status, 200);
    });

    test('F8 rule 5: a cancelled booking’s job is refused, also naming its current status', async () => {
      await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
      await setBookingState(db, 'GS-1024', 'Đã hủy');
      const state = await snapshot();
      for (const status of ['Đang làm', 'Chưa bắt đầu']) {
        const res = await patch('job-GS-1024-shoot', { status });
        assert.equal(res.status, 409, status);
        assert.deepEqual(res.body, conflict(CANCELLED));
      }
      assert.deepEqual(await snapshot(), state);
    });

    test('F8 rule 6: shoot and make-up locked once the remaining is paid, also the same status', async () => {
      // GS-1022: remaining paid (pay-9002), both jobs `Hoàn thành`.
      const state = await snapshot();
      for (const [jobId, token, status] of [
        ['job-GS-1022-shoot', tuan(), 'Đang làm'],
        ['job-GS-1022-shoot', tuan(), 'Hoàn thành'],
        ['job-GS-1022-makeup', mai(), 'Chưa bắt đầu'],
        ['job-GS-1022-makeup', mai(), 'Hoàn thành'],
      ]) {
        const res = await patch(jobId, { status }, token);
        assert.equal(res.status, 409, `${jobId} ${status}`);
        assert.deepEqual(res.body, conflict(PAID_LOCK));
      }
      assert.deepEqual(await snapshot(), state);
      const job = await jobOf('job-GS-1022-makeup', mai());
      assert.equal(job.readOnly, true);
      assert.equal(job.notice, PAID_LOCK);
      assert.deepEqual(job.allowedStatuses, []);
    });

    test('F8 rule 8: the edit job is locked as a whole once Admin set the final link', async () => {
      await setBookingState(db, 'GS-1022', { status: 'Đã đặt lịch', finalLink: true });
      const state = await snapshot();
      for (const status of ['Đang làm', 'Hoàn thành']) {
        const res = await patch('job-GS-1022-edit', { status });
        assert.equal(res.status, 409, status);
        assert.deepEqual(res.body, conflict(FINAL_LINK_LOCK));
      }
      assert.deepEqual(await snapshot(), state);
      const job = await jobOf('job-GS-1022-edit');
      assert.equal(job.readOnly, true);
      assert.equal(job.notice, FINAL_LINK_LOCK);
    });

    describe('rule 9: the edit job starts only with a saved choice and the remaining paid', () => {
      test('F8 refused with no choice, with a choice but nothing paid, a live payment or a failed one', async () => {
        const tries = async () => {
          const state = await snapshot();
          for (const status of ['Đang làm', 'Hoàn thành']) {
            const res = await patch('job-GS-1020-edit', { status });
            assert.equal(res.status, 409, status);
            assert.deepEqual(res.body, conflict(EDIT_WAIT));
          }
          assert.deepEqual(await snapshot(), state);
        };
        await tries(); // no choice
        await saveSelectionRows(db, 'GS-1020', GS1020_CHOICE);
        await tries(); // choice, no remaining payment
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Chờ thanh toán',
          createdAt: vn('2026-10-23T13:55'),
          expiresAt: vn('2026-10-23T14:10'),
        });
        await tries(); // a live payment is not paid (PO 34)
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:30'),
          expiresAt: vn('2026-10-23T13:45'),
          settledAt: vn('2026-10-23T13:45'),
        });
        await tries(); // nor a failed one, nor a late success stored `Thất bại` (PO 35)
      });

      test('F8 allowed once the choice is saved and the remaining paid; back to Chưa bắt đầu is never held', async () => {
        await saveSelectionRows(db, 'GS-1020', GS1020_CHOICE);
        await setJobStatus(db, 'job-GS-1020-edit', 'Đang làm');
        let res = await patch('job-GS-1020-edit', { status: 'Chưa bắt đầu' });
        assert.equal(res.status, 200, res.text);
        assert.equal(res.body.job.status, 'Chưa bắt đầu');

        await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', remainingPaid: true });
        res = await patch('job-GS-1020-edit', { status: 'Đang làm' });
        assert.equal(res.status, 200, res.text);
        res = await patch('job-GS-1020-edit', { status: 'Hoàn thành' });
        assert.equal(res.status, 200, res.text);
        // The edit job done does not complete the booking or its conversation (PO 2).
        const b = await db.query("SELECT status FROM bookings WHERE code = 'GS-1020'");
        assert.equal(b.rows[0].status, 'Đã đặt lịch');
        const c = await db.query("SELECT status FROM conversations WHERE id = 'conv-linh-1020'");
        assert.equal(c.rows[0].status, 'Đã chốt lịch');
      });
    });

    describe('rule 7: shoot and make-up held at Hoàn thành while a remaining payment is live (PO 34)', () => {
      // GS-1020: shoot and make-up `Hoàn thành`, deposit paid; a saved choice, as a remaining
      // payment needs one.
      beforeEach(() => saveSelectionRows(db, 'GS-1020', GS1020_CHOICE));
      const live = (createdAt, expiresAt) =>
        addRemainingPayment(db, 'GS-1020', { status: 'Chờ thanh toán', createdAt, expiresAt });

      test('PO34 moving either job back is 409 with its own sentence and details.expiresAt', async () => {
        await live(vn('2026-10-23T13:55'), vn('2026-10-23T14:10'));
        const state = await snapshot();
        const shoot = await patch('job-GS-1020-shoot', { status: 'Đang làm' });
        assert.equal(shoot.status, 409, shoot.text);
        assert.deepEqual(
          shoot.body,
          conflict(shootWait('14:10', '23/10/2026'), { expiresAt: '2026-10-23T14:10:00+07:00' }),
        );
        const makeup = await patch('job-GS-1020-makeup', { status: 'Chưa bắt đầu' }, mai());
        assert.equal(makeup.status, 409, makeup.text);
        assert.deepEqual(
          makeup.body,
          conflict(makeupWait('14:10', '23/10/2026'), { expiresAt: '2026-10-23T14:10:00+07:00' }),
        );
        assert.deepEqual(await snapshot(), state);
      });

      test('PO34 naming Hoàn thành again answers 200 unchanged; the detail shows the hold', async () => {
        await live(vn('2026-10-23T13:55'), vn('2026-10-23T14:10'));
        for (const [jobId, token, sentence] of [
          ['job-GS-1020-shoot', tuan(), shootWait('14:10', '23/10/2026')],
          ['job-GS-1020-makeup', mai(), makeupWait('14:10', '23/10/2026')],
        ]) {
          const res = await patch(jobId, { status: 'Hoàn thành' }, token);
          assert.equal(res.status, 200, `${jobId} ${res.text}`);
          assert.equal(res.body.job.status, 'Hoàn thành');
          const job = await jobOf(jobId, token);
          assert.equal(job.readOnly, false);
          assert.equal(job.notice, sentence);
          assert.deepEqual(job.allowedStatuses, []);
        }
      });

      test('PO34 several payments: the latest live deadline counts, a failed one does not unlock', async () => {
        await live(vn('2026-10-23T13:50'), vn('2026-10-23T14:05'));
        await live(vn('2026-10-23T13:57'), vn('2026-10-23T14:12'));
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:40'),
          expiresAt: vn('2026-10-23T13:55'),
          settledAt: vn('2026-10-23T13:42'),
        });
        const expect12 = (res) =>
          assert.deepEqual(
            res.body,
            conflict(shootWait('14:12', '23/10/2026'), { expiresAt: '2026-10-23T14:12:00+07:00' }),
          );
        expect12(await patch('job-GS-1020-shoot', { status: 'Đang làm' }));
        at('2026-10-23T14:06'); // the first has run out of time, the second is still live
        expect12(await patch('job-GS-1020-shoot', { status: 'Đang làm' }));
        at('2026-10-23T14:11'); // one minute before the deadline
        expect12(await patch('job-GS-1020-shoot', { status: 'Đang làm' }));
        assert.equal(await statusOf('job-GS-1020-shoot'), 'Hoàn thành');
      });

      test('PO34 the hold ends by itself at the latest expiresAt, by the app’s clock, with no write', async () => {
        await live(vn('2026-10-23T13:57'), vn('2026-10-23T14:12'));
        at('2026-10-23T14:12');
        const job = await jobOf('job-GS-1020-shoot');
        assert.equal(job.readOnly, false);
        assert.equal(job.notice, null);
        assert.deepEqual(job.allowedStatuses, ['Chưa bắt đầu', 'Đang làm']);
        const res = await patch('job-GS-1020-shoot', { status: 'Đang làm' });
        assert.equal(res.status, 200, res.text);
        const makeup = await patch('job-GS-1020-makeup', { status: 'Đang làm' }, mai());
        assert.equal(makeup.status, 200, makeup.text);
        // The payment row was not rewritten to reach this.
        const p = await db.query(
          "SELECT status FROM payments WHERE type = 'remaining' AND booking_code = $1",
          ['GS-1020'],
        );
        assert.deepEqual(p.rows, [{ status: 'Chờ thanh toán' }]);
      });

      test('PO34 PO35 only failed payments, or a late success stored Thất bại, hold nothing', async () => {
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:30'),
          expiresAt: vn('2026-10-23T13:45'),
          settledAt: vn('2026-10-23T13:45'),
        });
        const job = await jobOf('job-GS-1020-makeup', mai());
        assert.equal(job.notice, null);
        assert.deepEqual(job.allowedStatuses, ['Chưa bắt đầu', 'Đang làm']);
        assert.equal(
          (await patch('job-GS-1020-makeup', { status: 'Đang làm' }, mai())).status,
          200,
        );
        assert.equal((await patch('job-GS-1020-shoot', { status: 'Chưa bắt đầu' })).status, 200);
      });

      test('PO34 a job that is not Hoàn thành is not held: it can take any status during a payment', async () => {
        await setJobStatus(db, 'job-GS-1020-makeup', 'Đang làm');
        await live(vn('2026-10-23T13:55'), vn('2026-10-23T14:10'));
        let res = await patch('job-GS-1020-makeup', { status: 'Chưa bắt đầu' }, mai());
        assert.equal(res.status, 200, res.text);
        res = await patch('job-GS-1020-makeup', { status: 'Hoàn thành' }, mai());
        assert.equal(res.status, 200, res.text);
        // Back at Hoàn thành, it is held again.
        res = await patch('job-GS-1020-makeup', { status: 'Đang làm' }, mai());
        assert.equal(res.status, 409, res.text);
      });

      test('PO34 once paid, rule 6 replaces rule 7 for both jobs, same status included', async () => {
        await live(vn('2026-10-23T13:55'), vn('2026-10-23T14:10'));
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Đã thanh toán',
          createdAt: vn('2026-10-23T13:40'),
          expiresAt: vn('2026-10-23T13:55'),
          settledAt: vn('2026-10-23T13:45'),
        });
        for (const [jobId, token] of [
          ['job-GS-1020-shoot', tuan()],
          ['job-GS-1020-makeup', mai()],
        ]) {
          for (const status of ['Đang làm', 'Hoàn thành']) {
            const res = await patch(jobId, { status }, token);
            assert.equal(res.status, 409, `${jobId} ${status}`);
            assert.deepEqual(res.body, conflict(PAID_LOCK));
          }
        }
      });

      test('PO34 a cancelled booking stays locked by rule 5 whatever its payments', async () => {
        await live(vn('2026-10-23T13:55'), vn('2026-10-23T14:10'));
        await setBookingState(db, 'GS-1020', 'Đã hủy');
        const res = await patch('job-GS-1020-shoot', { status: 'Hoàn thành' });
        assert.deepEqual(res.body, conflict(CANCELLED));
        at('2026-10-23T14:30');
        const job = await jobOf('job-GS-1020-shoot');
        assert.equal(job.readOnly, true);
        assert.equal(job.notice, CANCELLED);
        assert.deepEqual(job.allowedStatuses, []);
      });
    });
  });

  describe('detailed editing: PATCH …/editing and POST …/editing/report', () => {
    // GS-1020: Linh's three photos with a note, and the remaining paid, so editing may start.
    const ready = async ({ paid = true } = {}) => {
      await saveSelectionRows(db, 'GS-1020', GS1020_CHOICE, {
        notes: { 'ph-GS-1020-012': NOTE_012 },
      });
      if (paid)
        await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', remainingPaid: true });
    };
    const allDone = GS1020_CHOICE.map((photoId) => ({ photoId, status: 'Đã xong' }));

    test('F8 the edit job’s detail carries editing; other job types answer editing: null', async () => {
      await ready();
      const job = await jobOf('job-GS-1020-edit');
      const e = job.editing;
      assert.equal(e.version, 1);
      assert.deepEqual(e.photos, [
        { photoId: 'ph-GS-1020-012', status: 'Chưa chỉnh', note: NOTE_012 },
        { photoId: 'ph-GS-1020-004', status: 'Chưa chỉnh', note: '' },
        { photoId: 'ph-GS-1020-007', status: 'Chưa chỉnh', note: '' },
      ]);
      assert.deepEqual(e.counts, { total: 3, pending: 3, inProgress: 0, done: 0 });
      assert.equal(e.dueDate, null);
      assert.equal(e.reportedAt, null);
      assert.equal(e.reportedBy, null);
      assert.equal(e.handoff, null);
      assert.equal(e.canUpdate, true);
      assert.equal(e.updateNotice, null);
      assert.equal(e.canReport, false);
      assert.equal(typeof e.reportNotice, 'string');
      assert.equal(e.photoLimit, 10);
      assert.equal(e.shootStart, '2026-10-17T09:00:00+07:00');
      assert.equal((await jobOf('job-GS-1020-shoot')).editing, null);
      assert.equal((await jobOf('job-GS-1020-makeup', mai())).editing, null);
    });

    test('F8 before the remaining is paid the editor reads but cannot change editing', async () => {
      await ready({ paid: false });
      await addRemainingPayment(db, 'GS-1020', {
        status: 'Chờ thanh toán',
        createdAt: vn('2026-10-23T13:55'),
        expiresAt: vn('2026-10-23T14:10'),
      });
      const job = await jobOf('job-GS-1020-edit');
      assert.equal(job.editing.canUpdate, false);
      assert.equal(job.editing.updateNotice, EDIT_WAIT);
      const state = await snapshot();
      const res = await editing('job-GS-1020-edit', { version: 1, changes: allDone });
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, conflict(EDIT_WAIT));
      assert.deepEqual(await snapshot(), state);
    });

    test('F8 a batch of changes and a due date: Đang làm, version 2, counts, stored together', async () => {
      await ready();
      const res = await editing('job-GS-1020-edit', {
        version: 1,
        dueDate: '2026-10-28',
        changes: allDone,
      });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.status, 'Đang làm');
      const e = res.body.job.editing;
      assert.equal(e.version, 2);
      assert.deepEqual(e.counts, { total: 3, pending: 0, inProgress: 0, done: 3 });
      assert.equal(e.canReport, true);
      assert.equal(e.dueDate, '2026-10-28');
      assert.equal(e.reportedAt, null);
      const rows = await db.query(
        "SELECT edit_status FROM selection_photos WHERE booking_code = 'GS-1020' ORDER BY position",
      );
      assert.deepEqual(
        rows.rows.map((r) => r.edit_status),
        ['Đã xong', 'Đã xong', 'Đã xong'],
      );
      assert.equal(await statusOf('job-GS-1020-edit'), 'Đang làm');
      // The same status again is a no-op that keeps the version.
      const again = await editing('job-GS-1020-edit', {
        version: 2,
        changes: [{ photoId: 'ph-GS-1020-012', status: 'Đã xong' }],
      });
      assert.equal(again.status, 200, again.text);
      assert.equal(again.body.job.editing.version, 2);
    });

    test('F8 every body error is 400 and nothing of the batch is written', async () => {
      await ready();
      const state = await snapshot();
      for (const body of [
        { changes: allDone },
        { version: 0, changes: allDone },
        { version: 1 },
        { version: 1, changes: [] },
        { version: 1, changes: [{ photoId: 'ph-GS-1020-012', status: 'Xong' }] },
        { version: 1, changes: [{ photoId: 'ph-GS-1020-012', status: 'Đã xong', note: 'x' }] },
        { version: 1, changes: [allDone[0], allDone[0]] },
        { version: 1, changes: [allDone[0], { photoId: 'ph-GS-1020-001', status: 'Đã xong' }] },
        { version: 1, changes: [allDone[0], { photoId: 'ph-GS-1022-001', status: 'Đã xong' }] },
        { version: 1, dueDate: '2026-02-30' },
        { version: 1, dueDate: '28/10/2026' },
        { version: 1, dueDate: '2026-10-28', owner: 'u-tuan' },
      ]) {
        const res = await editing('job-GS-1020-edit', body);
        assert.equal(res.status, 400, `${JSON.stringify(body)} ${res.text}`);
        assert.equal(res.body.error.code, 'VALIDATION_FAILED');
        assert.equal(res.body.error.message, INVALID);
        assert.equal(typeof res.body.error.details.fields, 'object');
      }
      assert.deepEqual(await snapshot(), state);
      // A past due date is allowed (overdue only warns).
      const past = await editing('job-GS-1020-edit', { version: 1, dueDate: '2026-10-01' });
      assert.equal(past.status, 200, past.text);
    });

    test('F8 a stale version is 409 and changes nothing', async () => {
      await ready();
      assert.equal(
        (await editing('job-GS-1020-edit', { version: 1, changes: [allDone[0]] })).status,
        200,
      );
      const state = await snapshot();
      const res = await editing('job-GS-1020-edit', { version: 1, changes: [allDone[1]] });
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, conflict(VERSION_CONFLICT));
      assert.deepEqual(await snapshot(), state);
    });

    test('F8 who and which job: 401, 403 role and owner, 404, 409 for a job that is not edit', async () => {
      await ready();
      const body = { version: 1, changes: [allDone[0]] };
      assert.deepEqual((await editing('job-GS-1020-edit', body, null)).body, UNAUTHENTICATED);
      assert.deepEqual((await editing('job-GS-1020-edit', body, tokenFor('linh'))).body, FORBIDDEN);
      assert.deepEqual((await editing('job-GS-1020-edit', body, mai())).body, FORBIDDEN);
      assert.deepEqual((await editing('job-GS-9999-edit', body)).body, NO_JOB);
      assert.deepEqual(
        (await editing('job-GS-1020-shoot', { version: 1, dueDate: '2026-10-28' })).body,
        conflict(NOT_EDIT_JOB),
      );
      assert.deepEqual(
        (await report('job-GS-1020-makeup', { version: 1 }, mai())).body,
        conflict(NOT_EDIT_JOB),
      );
    });

    test('F8 the final link and a cancellation lock editing and the report', async () => {
      await ready();
      await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: true });
      assert.equal((await jobOf('job-GS-1020-edit')).editing.canUpdate, false);
      let res = await editing('job-GS-1020-edit', { version: 1, changes: allDone });
      assert.deepEqual(res.body, conflict(FINAL_LINK_LOCK));
      res = await report('job-GS-1020-edit', { version: 1 });
      assert.deepEqual(res.body, conflict(FINAL_LINK_LOCK));

      await db.query("UPDATE bookings SET final_link = NULL WHERE code = 'GS-1020'");
      await setBookingState(db, 'GS-1020', 'Đã hủy');
      res = await editing('job-GS-1020-edit', { version: 1, dueDate: '2026-10-28' });
      assert.deepEqual(res.body, conflict(CANCELLED));
    });

    test('F8 report: refused while photos are unfinished, then done, with a hand-off link', async () => {
      await ready();
      let res = await report('job-GS-1020-edit', { version: 1 });
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, conflict(NOT_DONE));

      res = await editing('job-GS-1020-edit', { version: 1, changes: allDone });
      assert.equal(res.status, 200, res.text);
      for (const handoffUrl of ['http://files.example.org/x', '', 'https://', 'not a url']) {
        const bad = await report('job-GS-1020-edit', { version: 2, handoffUrl });
        assert.equal(bad.status, 400, handoffUrl);
        assert.deepEqual(bad.body.error.details.fields, { handoffUrl: HANDOFF_MESSAGE });
      }
      const extra = await report('job-GS-1020-edit', { version: 2, finalFileUrl: 'https://x.org' });
      assert.equal(extra.status, 400, extra.text);

      const url = 'https://files.example.org/GS-1020-edited';
      res = await report('job-GS-1020-edit', { version: 2, handoffUrl: url });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.status, 'Hoàn thành');
      const e = res.body.job.editing;
      assert.equal(e.version, 3);
      assert.equal(e.reportedBy, 'u-tuan');
      assert.equal(typeof e.reportedAt, 'string');
      assert.equal(e.handoff.url, url);
      assert.equal(e.handoff.by, 'u-tuan');
      // The retry with the same input gives the same report, no new version.
      const retry = await report('job-GS-1020-edit', { version: 2, handoffUrl: url });
      assert.equal(retry.status, 200, retry.text);
      assert.equal(retry.body.job.editing.version, 3);
      assert.equal(retry.body.job.editing.reportedAt, e.reportedAt);
      // A stale version with another link is a conflict.
      const stale = await report('job-GS-1020-edit', { version: 2, handoffUrl: `${url}-2` });
      assert.deepEqual(stale.body, conflict(VERSION_CONFLICT));
      // The hand-off never becomes the customer's final link.
      const b = await db.query("SELECT final_link FROM bookings WHERE code = 'GS-1020'");
      assert.equal(b.rows[0].final_link, null);
    });

    for (const scheme of ['HTTPS', 'Https']) {
      test(`F8 report: a ${scheme}:// hand-off link is stored as https://, the rest as sent`, async () => {
        await ready();
        let res = await editing('job-GS-1020-edit', { version: 1, changes: allDone });
        assert.equal(res.status, 200, res.text);
        const rest = '://files.example.org/GS-1020/Edited?Key=AbC';
        const sent = { version: 2, handoffUrl: `${scheme}${rest}` };
        res = await report('job-GS-1020-edit', sent);
        assert.equal(res.status, 200, res.text);
        const e = res.body.job.editing;
        assert.equal(e.handoff.url, `https${rest}`);
        const { rows } = await db.query(
          "SELECT handoff_url FROM editing_records WHERE booking_code = 'GS-1020'",
        );
        assert.equal(rows[0].handoff_url, `https${rest}`);
        // The same request again is a retry: no new version, the same report time.
        const retry = await report('job-GS-1020-edit', sent);
        assert.equal(retry.status, 200, retry.text);
        assert.equal(retry.body.job.editing.version, e.version);
        assert.equal(retry.body.job.editing.reportedAt, e.reportedAt);
      });
    }

    test('F8 report: a hand-off link without both slashes is 400 and changes nothing', async () => {
      await ready();
      const res = await editing('job-GS-1020-edit', { version: 1, changes: allDone });
      assert.equal(res.status, 200, res.text);
      const state = await snapshot();
      for (const handoffUrl of ['https:files.example.org/x', 'https:/files.example.org/x']) {
        const bad = await report('job-GS-1020-edit', { version: 2, handoffUrl });
        assert.equal(bad.status, 400, `${handoffUrl} ${bad.text}`);
        assert.deepEqual(bad.body.error.details.fields, { handoffUrl: HANDOFF_MESSAGE });
        assert.deepEqual(await snapshot(), state);
      }
    });

    test('F8 report retry: after a due-date-only edit, the preceding input version is stale', async () => {
      await ready();
      let res = await editing('job-GS-1020-edit', { version: 1, changes: allDone });
      assert.equal(res.status, 200, res.text);
      const input = res.body.job.editing.version;

      const url = 'https://files.example.org/GS-1020-edited';
      res = await report('job-GS-1020-edit', { version: input, handoffUrl: url });
      assert.equal(res.status, 200, res.text);
      const reported = res.body.job.editing;
      assert.equal(reported.version, input + 1);
      // The retry with the same input right after the report still answers 200 (no later mutation).
      res = await report('job-GS-1020-edit', { version: input, handoffUrl: url });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.editing.version, reported.version);
      assert.equal(res.body.job.editing.reportedAt, reported.reportedAt);

      // Only the due date changes: a new version, the report and the hand-off are kept.
      res = await editing('job-GS-1020-edit', { version: reported.version, dueDate: '2026-10-30' });
      assert.equal(res.status, 200, res.text);
      const dated = res.body.job.editing;
      assert.equal(dated.version, reported.version + 1);
      assert.equal(dated.dueDate, '2026-10-30');
      assert.equal(dated.reportedAt, reported.reportedAt);
      assert.equal(dated.reportedBy, reported.reportedBy);
      assert.deepEqual(dated.handoff, reported.handoff);

      // The report's version and its input version are both stale now: 409, nothing changes.
      for (const version of [reported.version, input]) {
        const state = await snapshot();
        const stale = await report('job-GS-1020-edit', { version, handoffUrl: url });
        assert.equal(stale.status, 409, `version ${version} ${stale.text}`);
        assert.deepEqual(stale.body, conflict(VERSION_CONFLICT));
        assert.deepEqual(await snapshot(), state);
        const e = (await jobOf('job-GS-1020-edit')).editing;
        assert.equal(e.version, dated.version);
        assert.equal(e.reportedAt, reported.reportedAt);
        assert.deepEqual(e.handoff, reported.handoff);
      }

      // At the current version, the same link is still idempotent.
      res = await report('job-GS-1020-edit', { version: dated.version, handoffUrl: url });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.editing.version, dated.version);
      assert.equal(res.body.job.editing.reportedAt, reported.reportedAt);
      assert.deepEqual(res.body.job.editing.handoff, reported.handoff);
    });

    test('F8 PO26 compatibility: Hoàn thành marks every photo done, Chưa bắt đầu resets them', async () => {
      await ready();
      let res = await patch('job-GS-1020-edit', { status: 'Hoàn thành' });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.job.editing.counts, {
        total: 3,
        pending: 0,
        inProgress: 0,
        done: 3,
      });
      assert.equal(typeof res.body.job.editing.reportedAt, 'string');
      res = await patch('job-GS-1020-edit', { status: 'Chưa bắt đầu' });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.job.editing.counts, {
        total: 3,
        pending: 3,
        inProgress: 0,
        done: 0,
      });
      assert.equal(res.body.job.editing.reportedAt, null);
    });
  });
});
