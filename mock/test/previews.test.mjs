import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { data } from '../schedule.mjs';
import * as store from '../previews.mjs';

// mock/previews.mjs: the in-memory store of previews and saved photo choices. These tests call
// the module directly; its HTTP routes are tested in staff-jobs.test.mjs. Anything that changes
// the store runs in a process of its own, so each test starts from the seed.

const href = (file) => new URL(file, import.meta.url).href;
const bookingOf = (code) => data.bookings.bookings.find((b) => b.code === code);
const seedFile = (photoId) =>
  fs.readFileSync(fileURLToPath(new URL(`../data/previews/${photoId}.jpg`, import.meta.url)));
const SEEDED = {
  photoIds: ['ph-GS-1022-003', 'ph-GS-1022-001'],
  savedAt: '2026-10-22T17:30:00+07:00',
};

// Runs an ES module script in a fresh Node process: `out` is its last stdout line, parsed.
async function run(script) {
  const child = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => (stdout += chunk));
  child.stderr.on('data', (chunk) => (stderr += chunk));
  const [code] = await once(child, 'exit');
  const last = stdout.trim().split('\n').pop();
  return { code, stderr, out: code === 0 && last ? JSON.parse(last) : null };
}

const preamble = [
  `const { data } = await import(${JSON.stringify(href('../schedule.mjs'))});`,
  'const byCode = (code) => data.bookings.bookings.find((b) => b.code === code);',
].join('\n');
const importStore = `const store = await import(${JSON.stringify(href('../previews.mjs'))});`;

test('the store exports what the staff and gallery handlers of the source branch import', () => {
  for (const name of [
    'publicPreview',
    'findPreview',
    'previewsOf',
    'addPreview',
    'selectionOf',
    'hasSavedSelection',
    'selectedPhotos',
    'saveSelection',
    'imageType',
  ]) {
    assert.equal(typeof store[name], 'function', name);
  }
  assert.equal(store.MAX_PHOTO_BYTES, 2 * 1024 * 1024);
});

test('GS-1022 has its seeded choice, locked by its paid remaining payment', () => {
  const booking = bookingOf('GS-1022');
  assert.deepEqual(store.selectionOf(booking), { ...SEEDED, locked: true });
  assert.equal(store.hasSavedSelection(booking), true);

  const remaining = data.studio.payments.find((p) => p.id === 'pay-9002');
  assert.equal(remaining.bookingCode, 'GS-1022');
  assert.equal(remaining.status, 'Đã thanh toán');
  const savedAt = Date.parse(SEEDED.savedAt);
  assert.ok(savedAt < Date.parse(remaining.createdAt), 'saved before the remaining was created');

  const own = store.previewsOf('GS-1022');
  assert.ok(own.length >= 1);
  for (const id of SEEDED.photoIds) {
    const preview = store.findPreview(id);
    assert.equal(preview.bookingCode, 'GS-1022', id);
    assert.ok(own.includes(preview), id);
    assert.ok(Date.parse(preview.uploadedAt) <= savedAt, `${id} uploaded before it was saved`);
    assert.equal(preview.type, 'image/jpeg', id);
    assert.equal(store.imageType(preview.bytes), 'image/jpeg', id);
    assert.ok(preview.bytes.equals(seedFile(id)), `${id} holds the bytes of its own file`);
  }
  assert.deepEqual(store.selectedPhotos(booking), [
    {
      photoId: 'ph-GS-1022-003',
      bookingCode: 'GS-1022',
      url: '/api/previews/ph-GS-1022-003',
      alt: 'Ảnh xem trước 003 của booking GS-1022',
      uploadedAt: '2026-10-22T16:32:00+07:00',
    },
    {
      photoId: 'ph-GS-1022-001',
      bookingCode: 'GS-1022',
      url: '/api/previews/ph-GS-1022-001',
      alt: 'Ảnh xem trước 001 của booking GS-1022',
      uploadedAt: '2026-10-22T16:30:00+07:00',
    },
  ]);
});

test('the seed holds the 12 GS-1020 previews without a choice and the 3 GS-1022 previews', () => {
  const ids = (code) => store.previewsOf(code).map((p) => p.photoId);
  const range = (code, n) =>
    Array.from({ length: n }, (_, i) => `ph-${code}-${String(i + 1).padStart(3, '0')}`);
  assert.deepEqual(ids('GS-1020'), range('GS-1020', 12));
  assert.deepEqual(ids('GS-1022'), range('GS-1022', 3));
  assert.equal(data.previews.previews.length, 15);
  for (const id of [...range('GS-1020', 12), ...range('GS-1022', 3)]) {
    const preview = store.findPreview(id);
    assert.equal(preview.type, 'image/jpeg', id);
    assert.ok(preview.bytes.equals(seedFile(id)), `${id} holds the bytes of its own file`);
  }
  assert.equal(store.previewsOf('GS-1020')[0].uploadedAt, '2026-10-17T15:00:00+07:00');
  const gs1020 = bookingOf('GS-1020');
  assert.equal(store.hasSavedSelection(gs1020), false);
  assert.deepEqual(store.selectionOf(gs1020), { photoIds: [], savedAt: null, locked: false });
});

test('a booking without a saved choice is not chosen, even when photosChosen is true', () => {
  for (const code of ['GS-1021', 'GS-1023']) {
    const booking = bookingOf(code);
    const flag = booking.photosChosen;
    booking.photosChosen = true;
    try {
      assert.equal(store.hasSavedSelection(booking), false, code);
      assert.deepEqual(store.selectionOf(booking), { photoIds: [], savedAt: null, locked: false });
      assert.deepEqual(store.selectedPhotos(booking), [], code);
      assert.deepEqual(store.previewsOf(code), [], code);
    } finally {
      booking.photosChosen = flag;
    }
  }
});

test('a caller changing the list it read does not change the store', () => {
  const booking = bookingOf('GS-1022');
  const read = store.selectionOf(booking);
  read.photoIds.push('ph-GS-1022-002');
  read.photoIds.reverse();
  assert.deepEqual(store.selectionOf(booking).photoIds, SEEDED.photoIds);
});

test('saveSelection replaces the record, keeps the order and copies the list', async () => {
  const { code, stderr, out } = await run(
    [
      preamble,
      importStore,
      'const booking = byCode("GS-1022");',
      'const ids = ["ph-GS-1022-002", "ph-GS-1022-003"];',
      'const before = Date.now();',
      'const answer = store.saveSelection(booking, ids);',
      'ids.push("ph-GS-1022-001");',
      'answer.photoIds.length = 0;',
      'const after = store.selectionOf(booking);',
      'const photos = store.selectedPhotos(booking).map((p) => p.photoId);',
      'data.studio.payments.find((p) => p.id === "pay-9002").status = "Thất bại";',
      'const unlocked = store.selectionOf(booking).locked;',
      'console.log(JSON.stringify({ before, after, photos, unlocked }));',
    ].join('\n'),
  );
  assert.equal(code, 0, stderr);
  assert.deepEqual(out.after.photoIds, ['ph-GS-1022-002', 'ph-GS-1022-003']);
  assert.deepEqual(out.photos, ['ph-GS-1022-002', 'ph-GS-1022-003']);
  assert.notEqual(out.after.savedAt, SEEDED.savedAt);
  assert.match(out.after.savedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/);
  assert.ok(Date.parse(out.after.savedAt) >= Math.floor(out.before / 1000) * 1000);
  assert.equal(out.after.locked, true);
  assert.equal(out.unlocked, false, 'locked is read from the payments, not stored');
});

test('a new process starts from the seed and forgets changes made in memory', async () => {
  const first = await run(
    [
      preamble,
      importStore,
      'const booking = byCode("GS-1022");',
      'store.saveSelection(booking, ["ph-GS-1022-002"]);',
      'const added = store.addPreview("GS-1022", Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg");',
      'console.log(JSON.stringify({ added: added.photoId, count: store.previewsOf("GS-1022").length,',
      '  selection: store.selectionOf(booking) }));',
    ].join('\n'),
  );
  assert.equal(first.code, 0, first.stderr);
  assert.equal(first.out.added, 'ph-GS-1022-004');
  assert.equal(first.out.count, 4);
  assert.deepEqual(first.out.selection.photoIds, ['ph-GS-1022-002']);

  const second = await run(
    [
      preamble,
      importStore,
      'const booking = byCode("GS-1022");',
      'console.log(JSON.stringify({ ids: store.previewsOf("GS-1022").map((p) => p.photoId),',
      '  added: store.findPreview("ph-GS-1022-004"), selection: store.selectionOf(booking) }));',
    ].join('\n'),
  );
  assert.equal(second.code, 0, second.stderr);
  assert.deepEqual(second.out.ids, ['ph-GS-1022-001', 'ph-GS-1022-002', 'ph-GS-1022-003']);
  assert.equal(second.out.added, null);
  assert.deepEqual(second.out.selection, { ...SEEDED, locked: true });
});

test('payment-rules.mjs can import the store in either order without a cycle', async () => {
  const rules = `await import(${JSON.stringify(href('../payment-rules.mjs'))});`;
  for (const order of [
    [rules, importStore],
    [importStore, rules],
  ]) {
    const { code, stderr, out } = await run(
      [
        preamble,
        ...order,
        'console.log(JSON.stringify(store.selectionOf(byCode("GS-1022"))));',
      ].join('\n'),
    );
    assert.equal(code, 0, stderr);
    assert.deepEqual(out, { ...SEEDED, locked: true });
  }

  // The modules the store reaches through its relative imports.
  const seen = new Set();
  const visit = (url) => {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const source = fs.readFileSync(fileURLToPath(url), 'utf8');
    for (const [, spec] of source.matchAll(/^import[^'"]*['"](\.[^'"]+)['"]/gm)) {
      visit(new URL(spec, url));
    }
  };
  visit(new URL('../previews.mjs', import.meta.url));
  const names = [...seen].map((u) => u.slice(u.lastIndexOf('/') + 1));
  assert.ok(!names.includes('payment-rules.mjs'), names.join(', '));
  assert.ok(!names.includes('server.mjs'), names.join(', '));
});

// Each case changes the parsed seed (and, for the bytes, what fs reads) before the store loads.
// The seed lists the 12 GS-1020 previews before the three of GS-1022, so a case finds its entry
// by ID; a pushed copy lands at index 15.
const firstPhoto = "data.previews.previews.find((p) => p.photoId === 'ph-GS-1022-001')";
const selection = 'data.previews.selections[0]';
const fakeBytes = (name, bytes) =>
  [
    "const fs = (await import('node:fs')).default;",
    'const read = fs.readFileSync;',
    `fs.readFileSync = (file, ...rest) => String(file).endsWith(${JSON.stringify(name)})`,
    `  ? ${bytes} : read(file, ...rest);`,
  ].join('\n');
const jpegOf1022 = `read(String(file).replace(${JSON.stringify(
  'ph-GS-1021-001',
)}, 'ph-GS-1022-001'))`;
const badSeeds = [
  ['the file is missing', 'delete data.previews;', /previews\.json is missing/],
  ['an unknown field', 'data.previews.extra = 1;', /the file: must have exactly the fields/],
  ['a list that is not a list', 'data.previews.selections = {};', /selections: must be a list/],
  [
    'a photo listed twice',
    `data.previews.previews.push({ ...${firstPhoto} });`,
    /previews\[15\]: ph-GS-1022-001 is listed twice/,
  ],
  [
    'a photo ID of another booking',
    `${firstPhoto}.bookingCode = 'GS-1023';`,
    /ph-GS-1022-001 does not belong to booking "GS-1023"/,
  ],
  [
    'a booking that does not exist',
    "data.previews.previews.push({ photoId: 'ph-GS-1099-001', bookingCode: 'GS-1099', uploadedAt: '2026-10-22T16:30:00+07:00' });",
    /booking GS-1099 does not exist/,
  ],
  ['a malformed photo ID', `${firstPhoto}.photoId = 'GS-1022-1';`, /is not like ph-GS-1022-001/],
  [
    'a malformed uploadedAt',
    `${firstPhoto}.uploadedAt = '22/10/2026';`,
    /uploadedAt: "22\/10\/2026"/,
  ],
  [
    'a photo without bytes',
    "data.previews.previews.push({ photoId: 'ph-GS-1022-009', bookingCode: 'GS-1022', uploadedAt: '2026-10-22T16:33:00+07:00' });",
    /cannot read mock\/data\/previews\/ph-GS-1022-009\.jpg/,
  ],
  [
    'bytes that are not an image',
    fakeBytes('ph-GS-1022-002.jpg', "Buffer.from('GIF89a')"),
    /ph-GS-1022-002\.jpg is not a JPEG or PNG/,
  ],
  ['an empty choice', `${selection}.photoIds = [];`, /photoIds must be a non-empty list/],
  [
    'a choice that lists a photo twice',
    `${selection}.photoIds = ['ph-GS-1022-001', 'ph-GS-1022-001'];`,
    /photoIds lists a photo twice/,
  ],
  [
    'a choice of an ID without a preview',
    `${selection}.photoIds = ['ph-GS-1022-099'];`,
    /"ph-GS-1022-099" is not a seeded preview/,
  ],
  [
    "a choice of another booking's photo",
    [
      fakeBytes('ph-GS-1021-001.jpg', jpegOf1022),
      "data.previews.previews.push({ photoId: 'ph-GS-1021-001', bookingCode: 'GS-1021', uploadedAt: '2026-10-22T16:30:00+07:00' });",
      `${selection}.photoIds = ['ph-GS-1021-001'];`,
    ].join('\n'),
    /ph-GS-1021-001 belongs to GS-1021, not GS-1022/,
  ],
  [
    'a booking with two choices',
    `data.previews.selections.push({ ...${selection} });`,
    /selections\[1\]: GS-1022 is listed twice/,
  ],
  [
    'a malformed savedAt',
    `${selection}.savedAt = 'yesterday';`,
    /savedAt: "yesterday" is not a time/,
  ],
  [
    'a choice saved before its photo was uploaded',
    `${selection}.savedAt = '2026-10-22T16:31:00+07:00';`,
    /savedAt is before ph-GS-1022-003 was uploaded/,
  ],
];

for (const [name, change, message] of badSeeds) {
  test(`the store refuses a seed with ${name}`, async () => {
    const { code, stderr } = await run([preamble, change, importStore].join('\n'));
    assert.notEqual(code, 0, 'the import must fail');
    assert.match(stderr, message);
  });
}

// The booking's current status and its payments do not decide whether a past choice is valid,
// so these valid seeds must still load. The changes are made in memory before the import.
const bookingsAdmin = `await import(${JSON.stringify(href('../bookings-admin.mjs'))});`;
const readSeeded = [
  'const booking = byCode("GS-1022");',
  'console.log(JSON.stringify({ saved: store.hasSavedSelection(booking),',
  '  selection: store.selectionOf(booking), status: booking.status }));',
].join('\n');

test('a choice saved again after a failed remaining payment still loads', async () => {
  const { code, stderr, out } = await run(
    [
      preamble,
      // A remaining attempt that failed at 17:00, before the choice was saved again at 17:30.
      'data.studio.payments.push({ id: "pay-test-failed", bookingCode: "GS-1022",',
      '  type: "remaining", amount: 1260000, status: "Thất bại",',
      '  createdAt: "2026-10-22T17:00:00+07:00", settledAt: "2026-10-22T17:01:00+07:00" });',
      importStore,
      readSeeded,
    ].join('\n'),
  );
  assert.equal(code, 0, stderr);
  assert.equal(out.saved, true);
  assert.deepEqual(out.selection, { ...SEEDED, locked: true });
});

test('a cancelled booking still loads its saved choice', async () => {
  const { code, stderr, out } = await run(
    [
      preamble,
      bookingsAdmin,
      'byCode("GS-1022").status = "Đã hủy";',
      'data.studio.payments.find((p) => p.id === "pay-9002").status = "Thất bại";',
      importStore,
      readSeeded,
    ].join('\n'),
  );
  assert.equal(code, 0, stderr);
  assert.equal(out.status, 'Đã hủy');
  assert.equal(out.saved, true);
  assert.deepEqual(out.selection, { ...SEEDED, locked: false });
});
