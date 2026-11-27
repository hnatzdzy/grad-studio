import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { data } from '../schedule.mjs';
import { catalogueBody, packageAnswer } from '../catalogue.mjs';

// A studio.json shape for the builder tests only. The mock never loads it: the mock
// reads mock/data/studio.json, which Yến owns. Values follow docs/api/catalogue.md.
const photo = (url, alt = 'Ảnh mẫu') => ({ url, alt });
function fixture() {
  return {
    services: [
      {
        serviceId: 'svc-ky-yeu-lop',
        name: 'Kỷ yếu lớp',
        description: 'Cả lớp',
        cover: photo('/catalogue/khuon-vien-truong.jpg'),
      },
      {
        serviceId: 'svc-tot-nghiep',
        name: 'Tốt nghiệp',
        description: 'Cá nhân',
        cover: photo('/catalogue/mu-tot-nghiep.jpg'),
      },
      {
        serviceId: 'svc-chan-dung',
        name: 'Chân dung',
        description: 'Hồ sơ',
        cover: photo('/catalogue/may-anh.jpg'),
      },
    ],
    extras: [
      { name: 'Trang điểm', description: 'Makeup' },
      { name: 'Thuê áo cử nhân', description: 'Áo' },
      { name: 'Thuê áo dài', description: 'Áo dài' },
    ],
    reviews: [
      { reviewId: 'rev-1', serviceId: 'svc-tot-nghiep', authorName: 'Hoàng Anh', text: 'Ảnh đẹp.' },
      { reviewId: 'rev-2', serviceId: 'svc-ky-yeu-lop', authorName: 'Gia Bảo', text: 'Gọn gàng.' },
    ],
    // Seed order on purpose differs from service order; Premium keeps Admin's fields.
    packages: [
      {
        packageId: 'pkg-tot-nghiep-premium',
        name: 'Gói Tốt nghiệp Premium',
        shootType: 'Tốt nghiệp cá nhân',
        price: 1800000,
        serviceId: 'svc-tot-nghiep',
        pricing: 'fixed',
        headcountLimits: null,
        durationMinutes: 120,
        editedPhotos: 30,
        cover: photo('/catalogue/mu-tot-nghiep.jpg'),
        description: 'Hai giờ.',
        highlights: ['Có makeup'],
        extras: ['Thuê áo cử nhân', 'Trang điểm'],
        samples: [photo('/catalogue/bo-hoa.jpg'), photo('/catalogue/studio.jpg')],
      },
      {
        packageId: 'pkg-ky-yeu',
        name: 'Gói Kỷ yếu lớp',
        shootType: 'Kỷ yếu lớp',
        price: 350000,
        serviceId: 'svc-ky-yeu-lop',
        pricing: 'perPerson',
        headcountLimits: { min: 1, max: 100 },
        durationMinutes: 240,
        editedPhotos: 60,
        cover: photo('/catalogue/khuon-vien-truong.jpg'),
        description: 'Nửa ngày.',
        highlights: [],
        extras: ['Trang điểm', 'Thuê áo dài'],
        samples: [],
      },
      {
        packageId: 'pkg-chan-dung-cv',
        name: 'Gói Chân dung CV',
        shootType: 'Chân dung CV',
        price: 690000,
        serviceId: 'svc-chan-dung',
        pricing: 'fixed',
        headcountLimits: null,
        durationMinutes: 60,
        editedPhotos: 10,
        cover: photo('/catalogue/may-anh.jpg'),
        description: 'Một giờ.',
        highlights: ['Phông trơn'],
        extras: ['Trang điểm'],
        samples: [photo('/catalogue/may-anh.jpg')],
      },
    ],
  };
}

test('the catalogue keeps the contract order, units and from-prices', () => {
  const body = catalogueBody(fixture());
  assert.deepEqual(Object.keys(body), ['services', 'packages', 'extras', 'reviews']);
  assert.deepEqual(
    body.services.map((s) => s.serviceId),
    ['svc-ky-yeu-lop', 'svc-tot-nghiep', 'svc-chan-dung'],
  );
  assert.deepEqual(
    body.services.map((s) => s.fromPrice),
    [
      { amount: 350000, pricing: 'perPerson' },
      { amount: 1800000, pricing: 'fixed' },
      { amount: 690000, pricing: 'fixed' },
    ],
  );
  assert.deepEqual(
    body.packages.map((p) => p.packageId),
    ['pkg-ky-yeu', 'pkg-tot-nghiep-premium', 'pkg-chan-dung-cv'],
  );
  const [kyYeu, premium] = body.packages;
  assert.deepEqual(Object.keys(premium), [
    'packageId',
    'serviceId',
    'name',
    'shootType',
    'pricing',
    'price',
    'headcountLimits',
    'durationMinutes',
    'editedPhotos',
    'cover',
  ]);
  // The per-person list price stays the price of one person; no total is made here.
  assert.equal(kyYeu.price, 350000);
  assert.deepEqual(kyYeu.headcountLimits, { min: 1, max: 100 });
  assert.equal(kyYeu.editedPhotos, 60);
  assert.equal(premium.headcountLimits, null);
  assert.deepEqual(
    body.extras.map((e) => e.name),
    ['Trang điểm', 'Thuê áo cử nhân', 'Thuê áo dài'],
  );
  assert.equal(body.reviews.length, 2);
});

test('fromPrice is the lowest price of the service', () => {
  const studio = fixture();
  studio.packages.push({ ...studio.packages[0], packageId: 'pkg-tot-nghiep-nhe', price: 1200000 });
  const graduation = catalogueBody(studio).services.find((s) => s.serviceId === 'svc-tot-nghiep');
  assert.deepEqual(graduation.fromPrice, { amount: 1200000, pricing: 'fixed' });
});

test('a package answer adds the service name, its extras in catalogue order and its reviews', () => {
  const { status, body } = packageAnswer(fixture(), 'pkg-tot-nghiep-premium');
  assert.equal(status, 200);
  const pkg = body.package;
  assert.equal(pkg.serviceName, 'Tốt nghiệp');
  assert.deepEqual(
    pkg.extras.map((e) => e.name),
    ['Trang điểm', 'Thuê áo cử nhân'],
  );
  assert.deepEqual(
    pkg.reviews.map((r) => r.reviewId),
    ['rev-1'],
  );
  assert.equal(pkg.samples.length, 2);
  assert.deepEqual(packageAnswer(fixture(), 'pkg-ky-yeu').body.package.samples, []);
});

test('an unknown package ID answers the catalogue 404', () => {
  assert.deepEqual(packageAnswer(fixture(), 'pkg-khong-co'), {
    status: 404,
    body: { error: { code: 'NOT_FOUND', message: 'Không tìm thấy gói chụp này.' } },
  });
});

test('a seed without a contract field throws instead of guessing', () => {
  const cases = [
    (s) => delete s.services,
    (s) => delete s.packages[0].pricing,
    (s) => (s.packages[1].headcountLimits = null),
    (s) => (s.packages[0].headcountLimits = { min: 1, max: 4 }),
    (s) => (s.packages[0].extras = ['Chụp flycam']),
    (s) => (s.packages[0].cover = photo('/catalogue/khong-co.jpg')),
    (s) => (s.packages[0].samples = [photo('/etc/passwd')]),
    (s) => (s.services[2].serviceId = 'svc-khac'),
  ];
  for (const change of cases) {
    const studio = fixture();
    change(studio);
    assert.throws(() => catalogueBody(studio), /catalogue seed/);
  }
});

async function startMock(t, mode = 'normal') {
  const server = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: mode },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  const exited = once(server, 'exit');
  t.after(async () => {
    server.kill();
    await exited;
  });
  const first = await Promise.race([
    once(server.stdout, 'data'),
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  server.stdout.resume();
  server.stderr.resume();
  return /http:\/\/localhost:\d+/.exec(first[0].toString())[0];
}

const headers = [{}, { Authorization: 'Bearer token-khong-co' }, { Authorization: 'Basic abc' }];

test('the mock answers an unknown package with the catalogue 404, with or without a token', async (t) => {
  const base = await startMock(t);
  for (const h of headers) {
    const response = await fetch(base + '/api/catalogue/packages/pkg-khong-co', { headers: h });
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      error: { code: 'NOT_FOUND', message: 'Không tìm thấy gói chụp này.' },
    });
  }
});

test('the mock serves catalogue photos as JPEG and nothing outside their folder', async (t) => {
  const base = await startMock(t, 'error');
  const response = await fetch(base + '/catalogue/studio.jpg');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [0xff, 0xd8, 0xff]);
  for (const bad of [
    '/catalogue/khong-co.jpg',
    '/catalogue/README.md',
    '/catalogue/..%2Fcatalogue.mjs',
    '/mock/catalogue.mjs',
  ]) {
    assert.notEqual((await fetch(base + bad)).status, 200, bad);
  }
});

test('error mode answers 500 on both catalogue endpoints', async (t) => {
  const base = await startMock(t, 'error');
  for (const p of ['/api/catalogue', '/api/catalogue/packages/pkg-tot-nghiep-premium']) {
    const response = await fetch(base + p);
    assert.equal(response.status, 500);
    assert.equal((await response.json()).error.code, 'INTERNAL');
  }
});

// These need the catalogue fields in mock/data/studio.json (Yến's handoff). Until then
// node:test reports them as TODO, and they still run, so the output shows what fails.
const seedReady = Array.isArray(data.studio?.services)
  ? false
  : 'waiting for the shared catalogue seed in studio.json';

test(
  'the mock answers the catalogue publicly, with the agreed prices',
  { todo: seedReady },
  async (t) => {
    const base = await startMock(t);
    for (const h of headers) {
      const response = await fetch(base + '/api/catalogue', { headers: h });
      assert.equal(response.status, 200);
      const body = await response.json();
      const byId = Object.fromEntries(body.packages.map((p) => [p.packageId, p]));
      assert.deepEqual(
        ['pkg-ky-yeu', 'pkg-tot-nghiep-premium', 'pkg-chan-dung-cv'].map((id) => [
          byId[id]?.pricing,
          byId[id]?.price,
          byId[id]?.durationMinutes,
          byId[id]?.editedPhotos,
        ]),
        [
          ['perPerson', 350000, 240, 60],
          ['fixed', 1800000, 120, 30],
          ['fixed', 690000, 60, 10],
        ],
      );
      assert.deepEqual(byId['pkg-ky-yeu'].headcountLimits, { min: 1, max: 100 });
      assert.deepEqual(body.services[0].fromPrice, { amount: 350000, pricing: 'perPerson' });
    }
  },
);

test(
  'empty mode empties the four lists and the lists inside a package',
  { todo: seedReady },
  async (t) => {
    const base = await startMock(t, 'empty');
    const all = await (await fetch(base + '/api/catalogue')).json();
    assert.deepEqual(all, { services: [], packages: [], extras: [], reviews: [] });
    const one = await (await fetch(base + '/api/catalogue/packages/pkg-chan-dung-cv')).json();
    assert.equal(one.package.packageId, 'pkg-chan-dung-cv');
    for (const key of ['highlights', 'extras', 'samples', 'reviews'])
      assert.deepEqual(one.package[key], []);
  },
);
