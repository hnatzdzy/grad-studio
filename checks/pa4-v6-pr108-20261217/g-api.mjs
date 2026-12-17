// Run only against a disposable, freshly seeded Express instance. G6 creates a booking.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { URL } from 'node:url';

const base = process.argv[2];
assert.match(
  base ?? '',
  /^http:\/\/127\.0\.0\.1:\d+$/,
  'Supply an isolated loopback origin with its port',
);
const tokens = new Map();
async function request(who, path, body) {
  if (who) assert.ok(tokens.has(who), 'Sign in first');
  return globalThis.fetch(base + '/api/' + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    headers: {
      ...(who && { Authorization: 'Bearer ' + tokens.get(who) }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: JSON.stringify(body),
  });
}
async function api(who, path, status = 200, body) {
  const response = await request(who, path, body);
  assert.equal(response.status, status, (who ?? 'anonymous') + ' ' + path);
  assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/);
  return response.json();
}
async function refused(who, path, status, code, body) {
  const result = await api(who, path, status, body);
  assert.deepEqual(Object.keys(result), ['error']);
  assert.equal(result.error.code, code);
  assert.ok(result.error.message?.trim());
  console.info('  refused', who ?? 'anonymous', path, status, code);
}

const premium = 'pkg-tot-nghiep-premium';
const catalogue = await api(null, 'catalogue');
assert.ok(catalogue.services.some((s) => s.serviceId === 'svc-tot-nghiep'));
assert.ok(catalogue.packages.some((p) => p.packageId === premium && p.price === 1800000));
const detail = (await api(null, 'catalogue/packages/' + premium)).package;
assert.equal(detail.packageId, premium);
assert.equal(detail.name, 'Gói Tốt nghiệp Premium');
assert.equal(detail.price, 1800000);
assert.equal(detail.editedPhotos, 30);
assert.ok(detail.samples.length && detail.extras.length);
assert.deepEqual((await api(null, 'reviews')).reviews, []);
console.info('PASS G1 public catalogue, Premium 1800000 / 30, samples, extras, empty reviews');

const roles = {
  linh: 'customer',
  customer2: 'customer',
  an: 'customer',
  thao: 'admin',
  tuan: 'staff',
  mai: 'staff',
  staff3: 'staff',
  superadmin: 'superadmin',
};
for (const [name, role] of Object.entries(roles)) {
  const login = await api(null, 'auth/login', 200, {
    email: name + '@gradstudio.test',
    password: 'demo1234',
  });
  assert.ok(typeof login.token === 'string' && login.token.length > 0);
  tokens.set(name, login.token);
  const { user } = await api(name, 'auth/me');
  for (const account of [login.user, user]) {
    assert.equal(account.id, 'u-' + name);
    assert.equal(account.role, role);
  }
  console.info('  login and me', name, role);
}
await refused(null, 'auth/login', 401, 'UNAUTHENTICATED', {
  email: 'linh@gradstudio.test',
  password: 'wrong-pass',
});
console.info('PASS G2 identities, roles and bad password');

const conversationId = 'conv-linh-pending';
const proposalId = 'prop-linh-pending';
const { conversations } = await api('linh', 'conversations');
assert.equal(conversations.length, 3);
assert.ok(conversations.every((c) => c.customerId === 'u-linh'));
const pending = conversations.find((c) => c.conversationId === conversationId);
assert.equal(pending.currentProposal.proposalId, proposalId);
assert.equal(pending.currentProposal.status, 'pending');
console.info('PASS G3 three Linh conversations including pending proposal');
const adminList = (await api('thao', 'admin/conversations')).conversations;
assert.deepEqual(
  new Set(adminList.map((c) => c.status)),
  new Set(['Đang tư vấn', 'Chưa trả lời', 'Đã chốt lịch']),
);
console.info('PASS G4 three distinct seeded conversation statuses');

const time = (h) => '2026-10-24T' + h + ':00:00+07:00';
const items = (a, b, c) => [
  { resources: ['staff:mai'], start: time(a), end: time(b) },
  { resources: ['staff:tuan', 'room:phong-b'], start: time(b), end: time(c) },
];
const availability = (slots) => api('thao', 'availability/check', 200, { items: slots });
const busy = await availability(items('09', '10', '12'));
assert.equal(busy.available, false);
const mai = busy.clashes.find((c) => c.resource === 'staff:mai');
assert.equal(mai.busyFrom, time('08'));
assert.equal(mai.busyTo, time('12'));
assert.equal(mai.message, 'Mai bận 08:00–12:00 ngày 24/10/2026.');
assert.deepEqual(busy.suggestion.items, items('13', '14', '16'));
assert.match(busy.suggestion.note, /13:00–14:00.*14:00–16:00/);
assert.deepEqual(await availability(busy.suggestion.items), {
  available: true,
  clashes: [],
  outsideHours: [],
  suggestion: null,
});
console.info('PASS G5', mai.message, busy.suggestion.note);

const create = {
  conversationId,
  assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
};
await refused('thao', 'admin/bookings', 409, 'NOT_AGREED', create);
const thread = 'conversations/' + conversationId;
const { conversation } = await api('linh', thread + '/proposal-answers', 201, {
  proposalId,
  decision: 'accepted',
});
assert.equal(conversation.conversationId, conversationId);
assert.equal(conversation.currentProposal.proposalId, proposalId);
assert.equal(conversation.currentProposal.status, 'accepted');
const { booking } = await api('thao', 'admin/bookings', 201, create);
assert.equal(booking.code, 'GS-1025');
assert.equal(booking.status, 'Chờ cọc 30%');
assert.equal(booking.customerId, 'u-linh');
assert.equal(booking.conversationId, conversationId);
assert.equal((await api('linh', thread)).conversation.bookingCode, booking.code);
console.info('PASS G6 accepted proposal, GS-1025 Chờ cọc 30%, two-way link');

const b = (await api('linh', 'bookings/GS-1024')).booking;
assert.equal(b.code, 'GS-1024');
assert.equal(b.status, 'Chờ cọc 30%');
assert.deepEqual([b.price, b.deposit, b.remaining], [1800000, 540000, 1260000]);
const { providers } = await api('linh', 'payments/providers');
assert.deepEqual(providers, [
  { id: 'vnpay', available: false },
  { id: 'zalopay', available: false },
]);
const { reminders } = await api('linh', 'reminders');
assert.equal(reminders.length, 1);
assert.equal(reminders[0].bookingCode, 'GS-1020');
assert.deepEqual(reminders[0].channels, ['email', 'account']);
assert.equal(reminders[0].emailStatus, 'Đã gửi');
console.info(
  'PASS G7 GS-1024 1800000/540000/1260000, both gateways disabled, seeded GS-1020 email Đã gửi',
);

const { jobs } = await api('tuan', 'staff/jobs');
assert.deepEqual(jobs.map((j) => j.jobId).sort(), [
  'job-GS-1020-edit',
  'job-GS-1020-shoot',
  'job-GS-1022-edit',
  'job-GS-1022-shoot',
]);
await refused('staff3', 'staff/jobs/job-GS-1020-shoot', 403, 'FORBIDDEN');
console.info('PASS G8 Tuấn shoot and edit jobs, staff3 refused');

function checkCV(gallery) {
  assert.equal(gallery.bookingCode, 'GS-1020');
  assert.equal(gallery.photoLimit, 10);
}
const cvPath = 'bookings/GS-1020/gallery';
const { gallery } = await api('linh', cvPath);
checkCV(gallery);
assert.equal(gallery.previews.length, 12);
assert.equal(gallery.previews[0].photoId, 'ph-GS-1020-001');
console.info(
  'PASS G9 Linh GS-1020 200 photoLimit',
  gallery.photoLimit,
  'previews',
  gallery.previews.length,
);
const missing = { ...gallery };
delete missing.photoLimit;
for (const changed of [missing, { ...gallery, photoLimit: 30 }, { ...gallery, photoLimit: '10' }]) {
  assert.throws(() => checkCV(changed), { code: 'ERR_ASSERTION' });
}
console.info('PASS G9 local negative controls rejected missing photoLimit, 30 and string "10"');
const premiumGallery = (await api('linh', 'bookings/GS-1024/gallery')).gallery;
assert.equal(premiumGallery.bookingCode, 'GS-1024');
assert.equal(premiumGallery.photoLimit, 30);
assert.deepEqual(premiumGallery.previews, []);
console.info('PASS G9 Linh GS-1024 200 photoLimit', premiumGallery.photoLimit, 'previews 0');
await refused('customer2', cvPath, 403, 'FORBIDDEN');
await refused('tuan', cvPath, 403, 'FORBIDDEN');
await refused(null, cvPath, 401, 'UNAUTHENTICATED');

const photo = 'previews/ph-GS-1020-001';
const seed = await readFile(new URL('../../mock/data/' + photo + '.jpg', import.meta.url));
for (const name of ['linh', 'tuan']) {
  const response = await request(name, photo);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.equals(seed), 'JPEG differs from seed');
  console.info(
    'PASS preview',
    name,
    '200 image/jpeg private, no-store nosniff',
    bytes.length,
    'bytes SHA-256',
    createHash('sha256').update(bytes).digest('hex'),
  );
}
for (const name of ['customer2', 'mai', 'staff3']) await refused(name, photo, 404, 'NOT_FOUND');
for (const name of ['thao', 'superadmin']) await refused(name, photo, 403, 'FORBIDDEN');
await refused(null, photo, 401, 'UNAUTHENTICATED');

const { bookings } = await api('thao', 'admin/bookings');
assert.equal(bookings.length, 6);
assert.deepEqual(bookings.find((x) => x.code === 'GS-1025').payments, []);
const payments = bookings.find((x) => x.code === 'GS-1022').payments;
assert.equal(payments.length, 2);
for (const [type, amount] of [
  ['deposit', 540000],
  ['remaining', 1260000],
]) {
  const payment = payments.find((p) => p.type === type);
  assert.equal(payment.amount, amount);
  assert.equal(payment.status, 'Đã thanh toán');
}
console.info('PASS G10 six bookings, GS-1025 no payments, GS-1022 both seeded payments paid');

const { accounts } = await api('superadmin', 'admin/accounts');
assert.ok(accounts.every((a) => a.role === 'admin'));
assert.deepEqual(accounts.map((a) => [a.id, a.status]).sort(), [
  ['u-khoi', 'locked'],
  ['u-thao', 'active'],
]);
const { settings } = await api('superadmin', 'admin/settings');
assert.deepEqual(settings.openingHours, {
  weekday: { open: '08:00', close: '20:00' },
  weekend: { open: '07:30', close: '20:00' },
});
assert.equal(settings.reminderLeadHours, 24);
await refused('thao', 'admin/settings', 403, 'FORBIDDEN');
console.info('PASS G11 two Admin accounts, weekday 08:00 / weekend 07:30 to 20:00, lead 24 h');
console.info('PASS G1–G11 API checks and preview access');
