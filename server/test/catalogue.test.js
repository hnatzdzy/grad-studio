import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

// docs/api/catalogue.md: the two public endpoints of F1. The expected values come from the contract
// (*The catalogue data*) and, for the texts and photos it leaves to the seed, from the seed file
// the server loads (db/seed/data/catalogue.json). The seed itself is not changed.
const SEED = JSON.parse(
  await readFile(new URL('../db/seed/data/catalogue.json', import.meta.url), 'utf8'),
);
const seedPackage = (id) => SEED.packages.find((p) => p.packageId === id);
const seedService = (id) => SEED.services.find((s) => s.serviceId === id);

// *The catalogue data*: the three packages, as the contract's table sets them.
const PACKAGES = {
  'pkg-ky-yeu': {
    serviceId: 'svc-ky-yeu-lop',
    name: 'Gói Kỷ yếu lớp',
    shootType: 'Kỷ yếu lớp',
    pricing: 'perPerson',
    price: 350000,
    headcountLimits: { min: 1, max: 100 },
    durationMinutes: 240,
    editedPhotos: 60,
  },
  'pkg-tot-nghiep-premium': {
    serviceId: 'svc-tot-nghiep',
    name: 'Gói Tốt nghiệp Premium',
    shootType: 'Tốt nghiệp cá nhân',
    pricing: 'fixed',
    price: 1800000,
    headcountLimits: null,
    durationMinutes: 120,
    editedPhotos: 30,
  },
  'pkg-chan-dung-cv': {
    serviceId: 'svc-chan-dung',
    name: 'Gói Chân dung CV',
    shootType: 'Chân dung CV',
    pricing: 'fixed',
    price: 690000,
    headcountLimits: null,
    durationMinutes: 60,
    editedPhotos: 10,
  },
};
const SERVICE_ORDER = ['svc-ky-yeu-lop', 'svc-tot-nghiep', 'svc-chan-dung'];
const SERVICE_NAMES = {
  'svc-ky-yeu-lop': 'Kỷ yếu lớp',
  'svc-tot-nghiep': 'Tốt nghiệp',
  'svc-chan-dung': 'Chân dung',
};
// "Packages are listed in the order of their service, then in seed order."
const PACKAGE_ORDER = ['pkg-ky-yeu', 'pkg-tot-nghiep-premium', 'pkg-chan-dung-cv'];
const EXTRA_ORDER = ['Trang điểm', 'Thuê áo cử nhân', 'Thuê áo dài'];

// PA#4 summaries and details share the package's scheduling flag.
const SERVICE_FIELDS = ['cover', 'description', 'fromPrice', 'name', 'serviceId'];
const SUMMARY_FIELDS = [
  'cover',
  'durationMinutes',
  'editedPhotos',
  'headcountLimits',
  'includesMakeup',
  'name',
  'packageId',
  'price',
  'pricing',
  'serviceId',
  'shootType',
];
const DETAIL_FIELDS = [
  ...SUMMARY_FIELDS,
  'description',
  'extras',
  'highlights',
  'reviews',
  'samples',
  'serviceName',
].sort();
const keysOf = (o) => Object.keys(o).sort();

const summaryOf = (id) => ({
  packageId: id,
  ...PACKAGES[id],
  includesMakeup: seedPackage(id).includesMakeup,
  cover: seedPackage(id).cover,
});
const extraOf = (name) => SEED.extras.find((e) => e.name === name);
const reviewsOf = (serviceId) => SEED.reviews.filter((r) => r.serviceId === serviceId);
// The contract does not set the order of reviews or of sample photos, so they are compared as sets.
const byKey = (key) => (a, b) => String(a[key]).localeCompare(String(b[key]));
const sortedBy = (list, key) => [...list].sort(byKey(key));

const NOT_FOUND = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy gói chụp này.' } };

describe('catalogue', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  // Some tests change catalogue rows; every test starts from the seed again.
  beforeEach(() => seed(db));

  const get = (path, options) => server.request('GET', path, options);
  // The list, after checking that it answered: a test fails on the status, not on a missing body.
  const catalogue = async () => {
    const res = await get('/api/catalogue');
    assert.equal(res.status, 200, res.text);
    return res.body;
  };

  test('PO 32 both endpoints follow the database flag when only inclusion changes', async () => {
    const { rows } = await db.query(
      'UPDATE packages SET includes_makeup = NOT includes_makeup RETURNING id, includes_makeup',
    );
    const { packages } = await catalogue();
    assert.ok(rows.length > 0);
    for (const row of rows) {
      const summary = packages.find((pkg) => pkg.packageId === row.id);
      const detail = await get('/api/catalogue/packages/' + encodeURIComponent(row.id));
      assert.equal(detail.status, 200, detail.text);
      assert.equal(summary.includesMakeup, row.includes_makeup);
      assert.equal(detail.body.package.includesMakeup, row.includes_makeup);
    }
  });

  describe('GET /api/catalogue', () => {
    test('F1 answers a visitor without a token, as JSON with the four lists and the hours', async () => {
      const res = await get('/api/catalogue');
      assert.equal(res.status, 200, res.text);
      assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
      assert.deepEqual(keysOf(res.body), [
        'extras',
        'openingHours',
        'packages',
        'reviews',
        'services',
      ]);
    });

    test('V6 openingHours are the saved settings, also after the Superadmin changes them', async () => {
      assert.deepEqual((await catalogue()).openingHours, {
        weekday: { open: '08:00', close: '20:00' },
        weekend: { open: '07:30', close: '20:00' },
      });
      const day = { open: '08:30', close: '20:00', closed: false };
      const week = Object.fromEntries(
        ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [
          d,
          d === 'sunday' ? { ...day, closed: true } : day,
        ]),
      );
      await db.query('UPDATE settings SET opening_hours = $1 WHERE id = 1', [JSON.stringify(week)]);
      assert.deepEqual((await catalogue()).openingHours, week);
    });

    test('F1 services: order, fields, fromPrice with its pricing model, cover', async () => {
      const body = await catalogue();
      assert.deepEqual(
        body.services.map((s) => s.serviceId),
        SERVICE_ORDER,
      );
      for (const s of body.services) assert.deepEqual(keysOf(s), SERVICE_FIELDS, s.serviceId);
      assert.deepEqual(
        body.services,
        SERVICE_ORDER.map((id) => ({
          serviceId: id,
          name: SERVICE_NAMES[id],
          description: seedService(id).description,
          fromPrice: {
            'svc-ky-yeu-lop': { amount: 350000, pricing: 'perPerson' },
            'svc-tot-nghiep': { amount: 1800000, pricing: 'fixed' },
            'svc-chan-dung': { amount: 690000, pricing: 'fixed' },
          }[id],
          cover: seedService(id).cover,
        })),
      );
    });

    test('F1 packages: order, the contract values, fixed and per-person pricing, no internal field', async () => {
      const body = await catalogue();
      assert.deepEqual(
        body.packages.map((p) => p.packageId),
        PACKAGE_ORDER,
      );
      for (const p of body.packages) {
        assert.deepEqual(keysOf(p), SUMMARY_FIELDS, p.packageId);
        assert.equal(typeof p.includesMakeup, 'boolean', p.packageId);
      }
      assert.deepEqual(body.packages, PACKAGE_ORDER.map(summaryOf));

      const perPerson = body.packages.find((p) => p.pricing === 'perPerson');
      assert.equal(perPerson.packageId, 'pkg-ky-yeu');
      assert.deepEqual(perPerson.headcountLimits, { min: 1, max: 100 });
      for (const p of body.packages.filter((x) => x.pricing === 'fixed')) {
        assert.equal(p.headcountLimits, null, p.packageId);
        assert.ok(Number.isInteger(p.price) && p.price > 0, p.packageId);
      }
    });

    test('F1 extras in catalogue order and every review of every service', async () => {
      const body = await catalogue();
      assert.deepEqual(body.extras, EXTRA_ORDER.map(extraOf));
      for (const r of body.reviews) {
        assert.deepEqual(keysOf(r), ['authorName', 'reviewId', 'serviceId', 'text']);
      }
      assert.deepEqual(sortedBy(body.reviews, 'reviewId'), sortedBy(SEED.reviews, 'reviewId'));
    });

    test('F1 photo URLs are root-relative and every photo has alt text', async () => {
      const body = await catalogue();
      for (const { cover } of [...body.services, ...body.packages]) {
        assert.deepEqual(keysOf(cover), ['alt', 'url']);
        assert.match(cover.url, /^\/(?!\/)/, cover.url);
        assert.ok(cover.alt.trim() !== '', cover.url);
      }
    });

    test('F1 an Authorization header, valid, wrong, expired or broken, does not hide the catalogue', async () => {
      const plain = await get('/api/catalogue');
      assert.equal(plain.status, 200, plain.text);
      const headers = {
        valid: `Bearer ${tokenFor('linh')}`,
        expired: `Bearer ${tokenFor('linh', { expiresIn: -60 })}`,
        'wrong key': `Bearer ${jwt.sign({ sub: 'u-linh', role: 'customer' }, 'not-the-secret')}`,
        broken: 'Bearer not-a-token',
        'not bearer': 'Basic abc',
      };
      for (const [name, authorization] of Object.entries(headers)) {
        const res = await get('/api/catalogue', { headers: { Authorization: authorization } });
        assert.equal(res.status, 200, `${name}: ${res.text}`);
        assert.deepEqual(res.body, plain.body, name);
      }
    });

    test('F1 the real server ignores the mock-only ?mode=empty', async () => {
      const plain = await get('/api/catalogue');
      const res = await get('/api/catalogue?mode=empty');
      assert.equal(res.status, 200, res.text);
      assert.equal(plain.body.packages.length, 3);
      assert.deepEqual(res.body, plain.body);
    });

    test('F1 prices and fromPrice are read from the database, not from a fixed list', async () => {
      await db.query('UPDATE packages SET price = $1 WHERE id = $2', [590000, 'pkg-chan-dung-cv']);
      await db.query('UPDATE packages SET price = $1 WHERE id = $2', [320000, 'pkg-ky-yeu']);
      // A cheaper second package of the same service: fromPrice is the lowest of the service.
      await db.query(
        `INSERT INTO packages (id, service_id, name, shoot_type, pricing, price, duration_minutes,
           edited_photos, includes_makeup, description, cover_url, cover_alt, position)
         VALUES ($1, $2, $3, $4, 'fixed', $5, $6, $7, false, $8, $9, $10, $11)`,
        [
          'pkg-chan-dung-nhanh',
          'svc-chan-dung',
          'Gói Chân dung nhanh',
          'Chân dung CV',
          490000,
          30,
          5,
          'Chụp nhanh một bộ ảnh hồ sơ.',
          '/catalogue/chan-dung-nhanh.jpg',
          'Ảnh chân dung hồ sơ trên nền trơn',
          3,
        ],
      );

      const { status, body, text } = await get('/api/catalogue');
      assert.equal(status, 200, text);
      const fromPrice = Object.fromEntries(body.services.map((s) => [s.serviceId, s.fromPrice]));
      assert.deepEqual(fromPrice['svc-chan-dung'], { amount: 490000, pricing: 'fixed' });
      assert.deepEqual(fromPrice['svc-ky-yeu-lop'], { amount: 320000, pricing: 'perPerson' });
      assert.deepEqual(fromPrice['svc-tot-nghiep'], { amount: 1800000, pricing: 'fixed' });
      assert.deepEqual(
        body.packages.map((p) => [p.packageId, p.price]),
        [
          ['pkg-ky-yeu', 320000],
          ['pkg-tot-nghiep-premium', 1800000],
          ['pkg-chan-dung-cv', 590000],
          ['pkg-chan-dung-nhanh', 490000],
        ],
      );

      const detail = await get('/api/catalogue/packages/pkg-chan-dung-cv');
      assert.equal(detail.status, 200, detail.text);
      assert.equal(detail.body.package.price, 590000);
    });
  });

  describe('GET /api/catalogue/packages/{packageId}', () => {
    for (const id of PACKAGE_ORDER) {
      test(`F1 ${id}: the summary fields, its service name, extras, samples and reviews`, async () => {
        const res = await get(`/api/catalogue/packages/${id}`);
        assert.equal(res.status, 200, res.text);
        assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
        assert.deepEqual(keysOf(res.body), ['package']);
        const pkg = res.body.package;
        assert.deepEqual(keysOf(pkg), DETAIL_FIELDS);
        assert.equal(typeof pkg.includesMakeup, 'boolean');

        const { extras, samples, reviews, serviceName, description, highlights, ...summary } = pkg;
        assert.deepEqual(summary, summaryOf(id));
        assert.equal(serviceName, SERVICE_NAMES[PACKAGES[id].serviceId]);
        assert.equal(description, seedPackage(id).description);
        assert.deepEqual(highlights, seedPackage(id).highlights);
        // Extras: the package's own, as Extra objects, in catalogue order.
        const own = seedPackage(id).extras;
        assert.deepEqual(extras, EXTRA_ORDER.filter((n) => own.includes(n)).map(extraOf));
        assert.deepEqual(sortedBy(samples, 'url'), sortedBy(seedPackage(id).samples, 'url'));
        for (const photo of samples) assert.ok(photo.alt.trim() !== '', photo.url);
        // Reviews: those of the package's service, and only those.
        assert.ok(reviews.length > 0);
        assert.deepEqual(
          sortedBy(reviews, 'reviewId'),
          sortedBy(reviewsOf(PACKAGES[id].serviceId), 'reviewId'),
        );
      });
    }

    test('F1 the Premium detail matches its entry in the list', async () => {
      const list = await catalogue();
      const detail = await get('/api/catalogue/packages/pkg-tot-nghiep-premium');
      assert.equal(detail.status, 200, detail.text);
      const fromList = list.packages.find((p) => p.packageId === 'pkg-tot-nghiep-premium');
      for (const field of SUMMARY_FIELDS) {
        assert.deepEqual(detail.body.package[field], fromList[field], field);
      }
    });

    test('F1 an unknown package answers 404 with the catalogue message, a known one 200', async () => {
      const known = await get('/api/catalogue/packages/pkg-tot-nghiep-premium');
      assert.equal(known.status, 200, known.text);
      assert.equal(known.body.package.packageId, 'pkg-tot-nghiep-premium');

      const res = await get('/api/catalogue/packages/pkg-khong-co');
      assert.equal(res.status, 404, res.text);
      assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
      assert.deepEqual(res.body, NOT_FOUND);
    });

    test('F1 a package removed from the database answers 404', async () => {
      // A package the test adds itself: the seed packages are referenced by proposals and bookings.
      await db.query(
        `INSERT INTO packages (id, service_id, name, shoot_type, pricing, price, duration_minutes,
           edited_photos, includes_makeup, description, cover_url, cover_alt, position)
         VALUES ($1, 'svc-chan-dung', 'Gói Chân dung nhanh', 'Chân dung CV', 'fixed', 490000, 30, 5,
           false, 'Chụp nhanh một bộ ảnh hồ sơ.', '/catalogue/chan-dung-nhanh.jpg',
           'Ảnh chân dung hồ sơ trên nền trơn', 3)`,
        ['pkg-chan-dung-nhanh'],
      );
      const added = await get('/api/catalogue/packages/pkg-chan-dung-nhanh');
      assert.equal(added.status, 200, added.text);
      assert.equal(added.body.package.price, 490000);
      assert.deepEqual(added.body.package.samples, []);
      assert.deepEqual(added.body.package.highlights, []);

      await db.query('DELETE FROM packages WHERE id = $1', ['pkg-chan-dung-nhanh']);
      const res = await get('/api/catalogue/packages/pkg-chan-dung-nhanh');
      assert.equal(res.status, 404, res.text);
      assert.deepEqual(res.body, NOT_FOUND);
    });

    test('F1 a token does not change the detail, and the real server ignores ?mode=empty', async () => {
      const plain = await get('/api/catalogue/packages/pkg-chan-dung-cv');
      assert.equal(plain.status, 200, plain.text);
      assert.ok(plain.body.package.samples.length > 0);
      for (const path of [
        '/api/catalogue/packages/pkg-chan-dung-cv?mode=empty',
        '/api/catalogue/packages/pkg-chan-dung-cv',
      ]) {
        const res = await get(path, {
          headers: { Authorization: `Bearer ${tokenFor('linh', { expiresIn: -60 })}` },
        });
        assert.equal(res.status, 200, `${path}: ${res.text}`);
        assert.deepEqual(res.body, plain.body, path);
      }
    });
  });
});
