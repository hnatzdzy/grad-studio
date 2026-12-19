import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { seed } from '../db/seed/index.js';
import { inTransaction } from '../src/db.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const NOW = '2026-10-23T14:00:00+07:00';
const PATH = '/api/bookings/GS-1022/review';
const INPUT = { rating: 5, text: '  Ảnh đẹp, giao đúng hẹn.  ' };
const PUBLIC_KEYS = ['authorName', 'createdAt', 'rating', 'reviewId', 'serviceId', 'text'];
// Phúc's review of the completed GS-1019, the one review of the fresh seed (reviews.md).
const SEEDED = {
  reviewId: 'rvw-seed-gs-1019',
  serviceId: 'svc-chan-dung',
  authorName: 'Phúc',
  rating: 5,
  text: 'Ảnh CV đẹp, trang điểm nhẹ nhàng và giao ảnh đúng hẹn.',
  createdAt: '2026-10-13T09:10:00+07:00',
};

describe('B5 booking reviews', () => {
  let db;
  let server;
  let an;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(NOW) });
    const login = await server.request('POST', '/api/auth/login', {
      body: { email: 'an@gradstudio.test', password: 'demo1234' },
    });
    assert.equal(login.status, 200, login.text);
    an = login.body.token;
  });
  after(async () => {
    await server?.close();
    await db?.end();
  });
  beforeEach(async () => {
    await seed(db);
    server.app.locals.now = () => new Date(NOW);
  });

  const read = (code = 'GS-1022', token = an) =>
    server.request('GET', `/api/bookings/${code}/review`, { token });
  const post = (body = INPUT, token = an, code = 'GS-1022') =>
    server.request('POST', `/api/bookings/${code}/review`, { token, body });
  async function complete() {
    const link = await server.request('PUT', '/api/admin/bookings/GS-1022/final-link', {
      token: tokenFor('thao'),
      body: { finalFileUrl: 'https://files.example.org/GS-1022' },
    });
    assert.equal(link.status, 200, link.text);
    const received = await server.request('POST', '/api/bookings/GS-1022/receive', { token: an });
    assert.equal(received.status, 200, received.text);
    assert.equal(received.body.gallery.bookingStatus, 'Hoàn thành');
  }
  async function snapshot() {
    const names = ['bookings', 'conversations', 'payments', 'jobs', 'previews', 'reviews'];
    const entries = [];
    for (const name of names) {
      // These are fixed test-owned names, never request values.
      entries.push([name, (await db.query(`SELECT * FROM ${name} ORDER BY 1`)).rows]);
    }
    return entries;
  }
  async function created(body = INPUT) {
    const res = await post(body);
    assert.equal(res.status, 201, res.text);
    return res.body.review;
  }

  test('B5 an owned incomplete booking is readable but cannot be reviewed', async () => {
    const res = await read();
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(res.body, { canReview: false, review: null });
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
  });

  for (const method of ['GET', 'POST']) {
    test(`B5 ${method} requires a valid customer session and correct ownership`, async () => {
      for (const token of [undefined, 'invalid', tokenFor('linh', { expiresIn: -1 })]) {
        const res = await server.request(method, PATH, {
          token,
          body: method === 'POST' ? INPUT : undefined,
        });
        assert.equal(res.status, 401, res.text);
        assert.equal(res.body.error.code, 'UNAUTHENTICATED');
      }
      for (const name of ['thao', 'mai', 'tuan', 'staff3', 'superadmin', 'linh', 'customer2']) {
        const res = await server.request(method, PATH, {
          token: tokenFor(name),
          body: method === 'POST' ? INPUT : undefined,
        });
        assert.equal(res.status, 403, `${name}: ${res.text}`);
        assert.equal(res.body.error.code, 'FORBIDDEN');
      }
      await complete();
      const control = await server.request(method, PATH, {
        token: an,
        body: method === 'POST' ? INPUT : undefined,
      });
      assert.equal(control.status, method === 'POST' ? 201 : 200, control.text);
    });
  }

  test('B5 missing booking and malformed or undecodable code follow the contract', async () => {
    for (const method of ['GET', 'POST']) {
      for (const [code, status, error] of [
        ['GS-9999', 404, 'NOT_FOUND'],
        ['bad', 400, 'VALIDATION_FAILED'],
        ['%ZZ', 400, 'VALIDATION_FAILED'],
      ]) {
        const res = await server.request(method, `/api/bookings/${code}/review`, {
          token: an,
          body: method === 'POST' ? INPUT : undefined,
        });
        assert.equal(res.status, status, res.text);
        assert.equal(res.body.error.code, error);
      }
    }
  });

  for (const status of ['Chờ cọc 30%', 'Đã đặt lịch', 'Đã hủy']) {
    test(`B5 refuses review in ${status}, even with the seeded payments`, async () => {
      await db.query(
        "UPDATE bookings SET status = $1, cancelled_at = CASE WHEN $1 = 'Đã hủy' THEN $2::timestamptz ELSE NULL END WHERE code = $3",
        [status, NOW, 'GS-1022'],
      );
      const before = await snapshot();
      const res = await post();
      assert.equal(res.status, 409, res.text);
      assert.equal(res.body.error.code, 'INVALID_STATUS');
      assert.deepEqual(await snapshot(), before);
    });
  }

  test('B5 completion enables creation with server-derived identity, service and clock', async () => {
    await complete();
    assert.deepEqual((await read()).body, { canReview: true, review: null });
    const before = await snapshot();
    const review = await created();
    assert.deepEqual(Object.keys(review).sort(), [...PUBLIC_KEYS, 'bookingCode'].sort());
    assert.equal(review.bookingCode, 'GS-1022');
    assert.equal(review.authorName, 'An');
    assert.equal(review.serviceId, 'svc-tot-nghiep');
    assert.equal(review.createdAt, NOW);
    assert.equal(review.text, INPUT.text.trim());
    assert.equal(review.rating, 5);
    assert.ok(review.reviewId);
    assert.deepEqual(await snapshot(), before);
    assert.deepEqual((await read()).body, { canReview: false, review });
  });

  test('B5 validates missing, non-object, forged and unknown fields without storing a review', async () => {
    await complete();
    for (const body of [
      undefined,
      null,
      [],
      true,
      'text',
      {},
      { rating: 5 },
      { text: 'Tốt' },
      ...['customerId', 'authorName', 'serviceId', 'bookingCode', 'reviewId', 'createdAt'].map(
        (key) => ({ ...INPUT, [key]: 'forged' }),
      ),
    ]) {
      const res = await server.request('POST', PATH, { token: an, body });
      assert.equal(res.status, 400, JSON.stringify({ body, answer: res.body }));
      assert.equal(res.body.error.code, 'VALIDATION_FAILED');
      assert.ok(Object.keys(res.body.error.details.fields).length);
    }
    assert.deepEqual((await read()).body, { canReview: true, review: null });
  });

  test('B5 rejects rating types, fractional/out-of-range values and invalid text', async () => {
    await complete();
    for (const rating of [0, 6, 1.5, '5', null, true]) {
      const res = await post({ ...INPUT, rating });
      assert.equal(res.status, 400, res.text);
      assert.equal(res.body.error.details.fields.rating, 'Chọn số sao từ 1 đến 5.');
    }
    for (const text of ['', ' \n\t ', 'a'.repeat(1001), null, 5, []]) {
      const res = await post({ rating: 1, text });
      assert.equal(res.status, 400, res.text);
      assert.equal(res.body.error.details.fields.text, 'Nhập nhận xét từ 1 đến 1000 ký tự.');
    }
    const multi = await post({ rating: 0, text: ' ' });
    assert.deepEqual(Object.keys(multi.body.error.details.fields).sort(), ['rating', 'text']);
  });

  test('B5 accepts lower rating bound and 1000 Unicode code points after trimming', async () => {
    await complete();
    const text = '🙂'.repeat(1000);
    const res = await post({ rating: 1, text: ` \n${text}\t ` });
    assert.equal(res.status, 201, res.text);
    assert.equal(res.body.review.text, text);
    assert.equal(res.body.review.rating, 1);
  });

  test('B5 sequential duplicate refuses overwrite and reads the original review', async () => {
    await complete();
    const first = await created();
    const second = await post({ rating: 1, text: 'Không ghi đè.' });
    assert.equal(second.status, 409, second.text);
    assert.equal(second.body.error.code, 'REVIEW_EXISTS');
    assert.deepEqual((await read()).body, { canReview: false, review: first });
  });

  test('B5 simultaneous submissions commit exactly one row', async () => {
    await complete();
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) => post({ rating: (i % 5) + 1, text: `Yêu cầu ${i}` })),
    );
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    for (const res of results.filter((r) => r.status !== 201)) {
      assert.equal(res.status, 409, res.text);
      assert.equal(res.body.error.code, 'REVIEW_EXISTS');
    }
    const rows = await db.query('SELECT booking_code FROM booking_reviews ORDER BY booking_code');
    assert.deepEqual(
      rows.rows.map((r) => r.booking_code),
      ['GS-1019', 'GS-1022'],
    );
    assert.deepEqual((await read()).body.review, results.find((r) => r.status === 201).body.review);
  });

  test('B5 public output excludes private data and catalogue quotes, preserves plain text, and filters services', async () => {
    const before = await server.request('GET', '/api/reviews');
    assert.equal(before.status, 200, before.text);
    assert.deepEqual(before.body, { reviews: [SEEDED] });
    await complete();
    const review = await created({ rating: 4, text: '<script>alert("review")</script>' });
    const { bookingCode: _private, ...expected } = review;
    for (const [query, reviews] of [
      ['', [expected, SEEDED]],
      ['?serviceId=svc-tot-nghiep', [expected]],
      ['?serviceId=svc-chan-dung', [SEEDED]],
    ]) {
      const res = await server.request('GET', `/api/reviews${query}`);
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body, { reviews });
      for (const r of res.body.reviews) assert.deepEqual(Object.keys(r).sort(), PUBLIC_KEYS);
    }
    assert.deepEqual((await server.request('GET', '/api/reviews?serviceId=svc-ky-yeu-lop')).body, {
      reviews: [],
    });
    const missing = await server.request('GET', '/api/reviews?serviceId=svc-not-found');
    assert.equal(missing.status, 404, missing.text);
    assert.equal(missing.body.error.code, 'NOT_FOUND');
  });

  test('B5 rejects query keys, repeated/empty service filters and GET bodies over real HTTP', async () => {
    for (const path of [
      `${PATH}?mode=error`,
      `${PATH}?owner=u-an`,
      '/api/reviews?mode=empty',
      '/api/reviews?serviceId=',
      '/api/reviews?serviceId=svc-tot-nghiep&serviceId=svc-tot-nghiep',
      `/api/reviews?serviceId=${'a'.repeat(101)}`,
    ]) {
      const res = await server.request('GET', path, { token: an });
      assert.equal(res.status, 400, res.text);
      assert.equal(res.body.error.code, 'VALIDATION_FAILED');
    }
    for (const path of [PATH, '/api/reviews']) {
      const result = await new Promise((resolve, reject) => {
        const req = http.request(
          server.url + path,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${an}`,
              'Content-Type': 'application/json',
              'Content-Length': 2,
            },
          },
          (res) => {
            let text = '';
            res.on('data', (chunk) => {
              text += chunk;
            });
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(text) }));
          },
        );
        req.on('error', reject);
        req.end('{}');
      });
      assert.equal(result.status, 400);
      assert.equal(result.body.error.details.fields.body, 'Không gửi nội dung cho thao tác này.');
    }
  });

  test('B5 a stored review survives an app restart and account-name changes', async () => {
    await complete();
    const review = await created();
    await db.query('UPDATE users SET name = $1 WHERE id = $2', ['Tên mới', 'u-an']);
    await server.close();
    server = await startTestServer({ db, now: () => new Date('2026-10-24T14:00:00+07:00') });
    assert.deepEqual((await read()).body, { canReview: false, review });
  });

  test('B5 database uniqueness and transaction rollback prevent partial publication', async () => {
    await complete();
    assert.equal((await read()).status, 200);
    const row = {
      id: 'rvw-rollback',
      code: 'GS-1022',
      author: 'u-an',
      name: 'An',
      service: 'svc-tot-nghiep',
    };
    const insert = (q) =>
      q.query(
        'INSERT INTO booking_reviews (id, booking_code, customer_id, author_name, service_id, rating, text, created_at) VALUES ($1,$2,$3,$4,$5,5,$6,$7)',
        [row.id, row.code, row.author, row.name, row.service, 'Rollback', NOW],
      );
    await assert.rejects(
      inTransaction(db, async (q) => {
        await insert(q);
        throw new Error('deliberate rollback');
      }),
      /deliberate rollback/,
    );
    assert.deepEqual((await read()).body, { canReview: true, review: null });
    await created();
    await assert.rejects(insert(db), { code: '23505' });
  });

  test('B5 an actual insert failure returns a safe error and publishes nothing', async () => {
    await complete();
    assert.equal((await read()).status, 200);
    await db.query(`CREATE FUNCTION reject_review_for_test() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'private database diagnostic'; END $$;
      CREATE TRIGGER reject_review_for_test AFTER INSERT ON booking_reviews
      FOR EACH ROW EXECUTE FUNCTION reject_review_for_test()`);
    try {
      const res = await post();
      assert.equal(res.status, 500, res.text);
      assert.deepEqual(res.body, {
        error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' },
      });
      assert.deepEqual((await read()).body, { canReview: true, review: null });
      assert.deepEqual((await server.request('GET', '/api/reviews')).body, { reviews: [SEEDED] });
    } finally {
      await db.query(
        'DROP TRIGGER reject_review_for_test ON booking_reviews; DROP FUNCTION reject_review_for_test()',
      );
    }
    await created();
  });

  test('B5 one customer may review separate completed bookings with deterministic public ordering', async () => {
    await complete();
    const first = await created();
    // A private test fixture, never a shared seed edit: the second historical booking is complete.
    await db.query(
      'UPDATE bookings SET customer_id = $1, status = $2, completed_at = $3 WHERE code = $4',
      ['u-an', 'Hoàn thành', NOW, 'GS-1020'],
    );
    const next = await post({ rating: 3, text: 'Buổi chụp khác.' }, an, 'GS-1020');
    assert.equal(next.status, 201, next.text);
    const second = next.body.review;
    assert.notEqual(first.reviewId, second.reviewId);
    const list = await server.request('GET', '/api/reviews');
    assert.equal(list.status, 200, list.text);
    assert.deepEqual(
      list.body.reviews.map((r) => r.reviewId),
      [...[first.reviewId, second.reviewId].sort(), SEEDED.reviewId],
    );
    await db.query('UPDATE booking_reviews SET created_at = $1 WHERE id = $2', [
      '2026-10-24T14:00:00+07:00',
      first.reviewId,
    ]);
    assert.equal(
      (await server.request('GET', '/api/reviews')).body.reviews[0].reviewId,
      first.reviewId,
    );
  });
});
