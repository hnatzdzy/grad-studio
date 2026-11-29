import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { data } from '../schedule.mjs';
import { paid } from '../bookings-admin.mjs';
import { readyForRemaining } from '../payment-rules.mjs';
import * as store from '../previews.mjs';

// payment-rules.mjs: the remaining 70% needs a saved photo choice in the store of previews.mjs,
// not the seed flag `photosChosen`. GS-1020 (Linh) is `Đã đặt lịch` with the deposit pay-9005
// paid, no remaining payment and the shoot `Hoàn thành`, so only the choice is missing. The tests
// save it with the store's internal saveSelection, as a gallery handler does after its own
// checks. GS-1020 already has 12 seeded previews, so a preview added here takes the next number;
// the tests use the IDs addPreview returns, and each test saves the choice it relies on.

const href = (file) => new URL(file, import.meta.url).href;
const bookingOf = (code) => data.bookings.bookings.find((b) => b.code === code);
const SEED_PHOTO = fileURLToPath(new URL('../data/previews/ph-GS-1022-001.jpg', import.meta.url));
const notReady = 'Chưa thể thanh toán phần còn lại ở bước này.';

function assertOtherConditionsMet(booking) {
  assert.equal(booking.status, 'Đã đặt lịch');
  assert.equal(paid(booking, 'deposit'), true);
  assert.equal(paid(booking, 'remaining'), false);
  assert.equal(booking.jobs.find((job) => job.type === 'shoot').status, 'Hoàn thành');
}

test('the rule reads the saved choice, not the photosChosen flag', () => {
  const booking = bookingOf('GS-1020');
  const flag = booking.photosChosen;
  try {
    assertOtherConditionsMet(booking);

    booking.photosChosen = true;
    assert.equal(store.hasSavedSelection(booking), false);
    assert.equal(readyForRemaining(booking), false, 'no saved choice, flag true');

    booking.photosChosen = false;
    const bytes = fs.readFileSync(SEED_PHOTO);
    const before = store.previewsOf('GS-1020').map((p) => p.photoId);
    const next = before.length + 1;
    const ids = [1, 2].map(() => store.addPreview('GS-1020', bytes, 'image/jpeg').photoId);
    assert.deepEqual(
      ids,
      [next, next + 1].map((n) => `ph-GS-1020-${String(n).padStart(3, '0')}`),
      'the next numbers after the previews already there',
    );
    for (const id of ids) {
      assert.ok(!before.includes(id), id);
      assert.equal(store.findPreview(id).bookingCode, 'GS-1020', id);
    }
    assert.ok(ids.length <= booking.editedPhotos);
    const saved = store.saveSelection(booking, ids);
    assert.deepEqual(saved.photoIds, ids);
    assert.equal(saved.locked, false);
    assert.equal(store.hasSavedSelection(booking), true);
    assert.equal(readyForRemaining(booking), true, 'saved choice, flag false');
  } finally {
    booking.photosChosen = flag;
  }
});

test('a saved choice does not replace the other conditions', () => {
  // GS-1022 has the seeded choice but its remaining pay-9002 is paid.
  const paidOff = bookingOf('GS-1022');
  assert.equal(store.hasSavedSelection(paidOff), true);
  assert.equal(readyForRemaining(paidOff), false, 'remaining already paid');

  // GS-1020 gets a choice of its own seeded previews here, so this test does not rely on the
  // one above.
  const booking = bookingOf('GS-1020');
  const own = store
    .previewsOf('GS-1020')
    .slice(0, 2)
    .map((p) => p.photoId);
  assert.equal(own.length, 2);
  store.saveSelection(booking, own);
  assert.equal(store.hasSavedSelection(booking), true);
  assertOtherConditionsMet(booking);
  const shoot = booking.jobs.find((job) => job.type === 'shoot');
  const { status } = booking;
  const shootStatus = shoot.status;
  try {
    shoot.status = 'Chưa bắt đầu';
    assert.equal(readyForRemaining(booking), false, 'shoot not done');
    shoot.status = shootStatus;
    booking.status = 'Đã hủy';
    assert.equal(readyForRemaining(booking), false, 'cancelled');
  } finally {
    booking.status = status;
    shoot.status = shootStatus;
  }
  assert.equal(readyForRemaining(booking), true);
});

// A mock in a process of its own, set up before server.mjs loads: GS-1020's flag is set to
// `flag`, and with `save` two previews are added and saved as its choice.
async function startMock(t, { flag, save }) {
  const script = [
    "process.env.PORT = '0';",
    "process.env.MOCK_MODE = 'normal';",
    `const { data } = await import(${JSON.stringify(href('../schedule.mjs'))});`,
    `const store = await import(${JSON.stringify(href('../previews.mjs'))});`,
    "const booking = data.bookings.bookings.find((b) => b.code === 'GS-1020');",
    `booking.photosChosen = ${flag};`,
    save
      ? [
          "const fs = await import('node:fs');",
          `const bytes = fs.readFileSync(${JSON.stringify(SEED_PHOTO)});`,
          "const ids = [1, 2].map(() => store.addPreview('GS-1020', bytes, 'image/jpeg').photoId);",
          'store.saveSelection(booking, ids);',
        ].join('\n')
      : '',
    `await import(${JSON.stringify(href('../server.mjs'))});`,
  ].join('\n');
  const server = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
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
  const base = /http:\/\/localhost:\d+/.exec(first[0].toString())[0] + '/api';
  server.stdout.resume();

  const tokens = {};
  async function call(method, path, body, role) {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(tokens[role] ? { Authorization: 'Bearer ' + tokens[role] } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json() };
  }
  for (const role of ['linh', 'thao']) {
    const { json } = await call('POST', '/auth/login', {
      email: role + '@gradstudio.test',
      password: 'demo1234',
    });
    tokens[role] = json.token;
  }
  return { call };
}

const remainingOf = async (call) => {
  const { status, json } = await call('GET', '/admin/bookings/GS-1020', undefined, 'thao');
  assert.equal(status, 200, JSON.stringify(json));
  return json.booking.payments.filter((p) => p.type === 'remaining');
};
const payRemaining = (call) =>
  call('POST', '/payments', { bookingCode: 'GS-1020', type: 'remaining' }, 'linh');

test('POST /api/payments refuses the remaining without a saved choice, even with the flag true', async (t) => {
  const { call } = await startMock(t, { flag: true, save: false });
  const refused = await payRemaining(call);
  assert.equal(refused.status, 409, JSON.stringify(refused.json));
  assert.equal(refused.json.error.code, 'INVALID_STATUS');
  assert.equal(refused.json.error.message, notReady);
  assert.deepEqual(await remainingOf(call), []);
});

test('POST /api/payments takes the remaining after a saved choice, even with the flag false', async (t) => {
  const { call } = await startMock(t, { flag: false, save: true });
  const created = await payRemaining(call);
  assert.equal(created.status, 201, JSON.stringify(created.json));
  const { payment } = created.json;
  assert.equal(payment.type, 'remaining');
  assert.equal(payment.amount, 483000);
  assert.equal(payment.status, 'Chờ thanh toán');
  let remaining = await remainingOf(call);
  assert.deepEqual(
    remaining.map((p) => [p.id, p.status]),
    [[payment.id, 'Chờ thanh toán']],
  );

  const settled = await call(
    'POST',
    '/payments/' + payment.id + '/result',
    { outcome: 'success' },
    'linh',
  );
  assert.equal(settled.status, 200, JSON.stringify(settled.json));
  remaining = await remainingOf(call);
  assert.deepEqual(
    remaining.map((p) => [p.id, p.status]),
    [[payment.id, 'Đã thanh toán']],
  );

  // Paid once, so the remaining is refused again although the choice is still saved.
  const again = await payRemaining(call);
  assert.equal(again.status, 409, JSON.stringify(again.json));
  assert.equal(again.json.error.message, notReady);
});
