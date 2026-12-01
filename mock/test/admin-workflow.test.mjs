import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { conversationRoutes } from '../conversations-admin.mjs';
import { data } from '../schedule.mjs';
import { bookingRoutes, payments, reminders } from '../bookings-admin.mjs';

// Private pricing fixtures; the shared catalogue seed and image assets belong to Hằng.
const cataloguePackages = [
  {
    packageId: 'pkg-tot-nghiep-premium',
    name: 'Gói Tốt nghiệp Premium',
    shootType: 'Tốt nghiệp cá nhân',
    pricing: 'fixed',
    price: 1800000,
    editedPhotos: 30,
    headcountLimits: null,
  },
  {
    packageId: 'pkg-chan-dung-cv',
    name: 'Gói Chân dung CV',
    shootType: 'Chân dung CV',
    pricing: 'fixed',
    price: 690000,
    editedPhotos: 10,
    headcountLimits: null,
  },
  {
    packageId: 'pkg-ky-yeu',
    name: 'Gói Kỷ yếu lớp',
    shootType: 'Kỷ yếu lớp',
    pricing: 'perPerson',
    price: 350000,
    editedPhotos: 60,
    headcountLimits: { min: 1, max: 100 },
  },
];

const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const createBody = (conversationId) => ({ conversationId, assignments });
const bookingPath = '/admin/bookings';
const threadPath = '/admin/conversations';
const code = 'GS-1024';
async function remindersFor(call, bookingCode) {
  const { reminders } = await call('GET', '/reminders', undefined, 'linh');
  return reminders.filter((r) => r.bookingCode === bookingCode);
}

function changeDay(items, day) {
  return items.map(({ resources, start, end }) => ({
    resources,
    start: start.replace(/2026-10-\d\d/, day),
    end: end.replace(/2026-10-\d\d/, day),
  }));
}

async function startMock(t, packages) {
  const script = [
    `const {data} = await import(${JSON.stringify(new URL('../schedule.mjs', import.meta.url).href)});`,
    'data.studio.packages = JSON.parse(process.argv[1]);',
    `await import(${JSON.stringify(new URL('../server.mjs', import.meta.url).href)});`,
  ].join('\n');
  const args = packages
    ? ['--input-type=module', '--eval', script, JSON.stringify(packages)]
    : [fileURLToPath(new URL('../server.mjs', import.meta.url))];
  const server = spawn(process.execPath, args, {
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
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
  async function call(method, path, body, role = 'thao', expected = 200) {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(tokens[role] ? { Authorization: 'Bearer ' + tokens[role] } : {}),
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    assert.equal(response.status, expected, method + ' ' + path + ' ' + JSON.stringify(result));
    return result;
  }
  for (const role of ['linh', 'thao']) {
    const { token } = await call(
      'POST',
      '/auth/login?mode=error',
      { email: role + '@gradstudio.test', password: 'demo1234' },
      null,
    );
    tokens[role] = token;
  }
  return { call, base, tokens };
}

test(
  'a fresh mock links Linh’s accepted conversation to exactly one paid booking and reminder',
  { timeout: 60000 },
  async (t) => {
    const { call, base, tokens } = await startMock(t);
    assert.equal(
      (await call('GET', threadPath + '/conv-linh-1024')).conversation.bookingCode,
      null,
    );
    assert.equal(
      (await call('GET', threadPath + '/conv-linh-1024')).conversation.currentProposal.status,
      'accepted',
    );
    assert.deepEqual(
      (await call('GET', bookingPath)).bookings.map((b) => b.code),
      ['GS-1023', 'GS-1022', 'GS-1021', 'GS-1020'],
    );
    await call('GET', bookingPath + '/' + code, undefined, 'thao', 404);
    const paymentBody = { bookingCode: code, type: 'deposit' };
    await call('POST', '/payments', paymentBody, 'linh', 404);
    const pending = await call('POST', bookingPath, createBody('conv-linh-pending'), 'thao', 409);
    assert.equal(pending.error.code, 'NOT_AGREED');
    await call('GET', bookingPath, undefined, null, 401);
    await call('GET', bookingPath, undefined, 'linh', 403);
    await call('GET', bookingPath + '?unexpected=yes', undefined, 'thao', 400);

    // Concurrent retries must share the same agreement and booking code.
    const responses = await Promise.all(
      [1, 2].map(() =>
        fetch(base + bookingPath, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + tokens.thao, 'Content-Type': 'application/json' },
          body: JSON.stringify(createBody('conv-linh-1024')),
        }),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    const { booking } = await responses.find((r) => r.status === 201).json();
    assert.equal(
      (await responses.find((r) => r.status === 409).json()).error.code,
      'INVALID_STATUS',
    );
    assert.equal(booking.code, code);
    assert.equal(booking.editedPhotos, 30);
    assert.equal(booking.createdBy, 'u-thao');
    assert.deepEqual(booking.assignments, assignments);
    assert.equal(
      (await call('GET', threadPath + '/conv-linh-1024')).conversation.bookingCode,
      code,
    );
    const path = bookingPath + '/' + code;
    const items = booking.items.map(({ resources, start, end }) => ({ resources, start, end }));
    assert.equal((await call('POST', '/availability/check', { items })).available, true);
    assert.deepEqual(await remindersFor(call, code), []);
    const { payment } = await call('POST', '/payments', paymentBody, 'linh', 201);
    assert.equal(payment.bookingCode, code);
    assert.equal(payment.amount, 540000);
    for (const [method, suffix, body] of [
      ['PATCH', '/schedule', { items }],
      ['POST', '/cancel', undefined],
    ]) {
      const locked = await call(method, path + suffix, body, 'thao', 409);
      assert.match(locked.error.message, /đang thanh toán/);
    }
    const result = await call(
      'POST',
      '/payments/' + payment.id + '/result',
      { outcome: 'success' },
      'linh',
    );
    assert.equal(result.booking.status, 'Đã đặt lịch');
    assert.deepEqual((await call('GET', path)).booking.payments, [result.payment]);
    assert.equal((await call('POST', '/availability/check', { items })).available, false);
    const matching = await remindersFor(call, code);
    assert.equal(matching.length, 1);
    const [reminder] = matching;
    assert.equal(reminder.bookingCode, code);
    assert.equal(reminder.sendAt, '2026-10-23T13:00:00+07:00');
    const moved = changeDay(items, '2026-10-25');
    await call('PATCH', path + '/schedule', { items: moved });
    const afterMove = await remindersFor(call, code);
    assert.equal(afterMove.length, 1);
    assert.notEqual(afterMove[0].id, reminder.id);
    assert.equal(afterMove[0].sendAt, '2026-10-24T13:00:00+07:00');

    await call('GET', path + '?mode=error', undefined, 'thao', 500);
    const empty = await call('GET', path + '?mode=empty');
    assert.equal(empty.booking.code, code);
    assert.deepEqual(empty.booking.payments, []);
    assert.deepEqual(empty.booking.items, []);
    const before = performance.now();
    const slow = await call('GET', path + '?mode=slow');
    assert.ok(performance.now() - before >= 1900);
    assert.equal(slow.booking.status, 'Đã đặt lịch');
    assert.deepEqual((await call('GET', path + '?mode=normal')).booking.payments, [result.payment]);
    await call('POST', path + '/cancel', undefined, 'thao');
    assert.equal((await call('POST', '/availability/check', { items: moved })).available, true);
    assert.deepEqual(await remindersFor(call, code), []);
  },
);

test('a slot taken during payment keeps the deposit for a new time on the same booking', async (t) => {
  const { call } = await startMock(t);
  const { booking } = await call('POST', bookingPath, createBody('conv-linh-1024'), 'thao', 201);
  const body = { bookingCode: booking.code, type: 'deposit' };
  const { payment } = await call('POST', '/payments', body, 'linh', 201);
  await call('PATCH', bookingPath + '/GS-1023/schedule', {
    items: changeDay(booking.items, '2026-10-24'),
  });
  const failure = await call(
    'POST',
    '/payments/' + payment.id + '/result',
    { outcome: 'success' },
    'linh',
    409,
  );
  assert.equal(failure.error.code, 'SLOT_CLASH');
  const path = bookingPath + '/' + booking.code;
  const waiting = (await call('GET', path)).booking;
  assert.equal(waiting.status, 'Chờ cọc 30%');
  assert.equal(waiting.payments[0].status, 'Đã thanh toán');
  await call('POST', '/payments', body, 'linh', 409);
  const { booking: moved } = await call('PATCH', path + '/schedule', {
    items: changeDay(booking.items, '2026-10-25'),
  });
  assert.equal(moved.status, 'Đã đặt lịch');
  assert.deepEqual(moved.payments, waiting.payments);
  assert.equal((await remindersFor(call, booking.code)).length, 1);
});

test('an abandoned deposit attempt does not lock the booking once another attempt pays', async (t) => {
  const { call } = await startMock(t);
  const { booking } = await call('POST', bookingPath, createBody('conv-linh-1024'), 'thao', 201);
  const body = { bookingCode: booking.code, type: 'deposit' };
  // Linh leaves the first test payment page without an outcome, then pays with a new attempt.
  const { payment: abandoned } = await call('POST', '/payments', body, 'linh', 201);
  const { payment: second } = await call('POST', '/payments', body, 'linh', 201);
  await call('POST', '/payments/' + second.id + '/result', { outcome: 'success' }, 'linh');
  const path = bookingPath + '/' + booking.code;
  const booked = (await call('GET', path)).booking;
  assert.equal(booked.status, 'Đã đặt lịch');
  assert.equal(booked.payments.find((p) => p.id === abandoned.id).status, 'Chờ thanh toán');
  const { booking: moved } = await call('PATCH', path + '/schedule', {
    items: changeDay(booking.items, '2026-10-25'),
  });
  assert.equal(moved.status, 'Đã đặt lịch');
  const { booking: cancelled } = await call('POST', path + '/cancel', undefined);
  assert.equal(cancelled.status, 'Đã hủy');
});

// These states have no staff, gateway-expiry or mail-worker endpoint on main yet.
test('a stored payment deadline controls both writes and an expired attempt releases the lock', (t) => {
  const seed = JSON.parse(fs.readFileSync(new URL('../data/studio.json', import.meta.url), 'utf8'));
  for (const payment of [...seed.payments, ...payments]) {
    assert.match(payment.createdAt, /\+07:00$/);
    assert.match(payment.expiresAt, /\+07:00$/);
    assert.equal(Date.parse(payment.expiresAt) - Date.parse(payment.createdAt), 15 * 60000);
  }
  const code = 'GS-1021',
    params = { code },
    url = new URL('http://localhost/');
  const cancel = bookingRoutes.find((r) => r.path.endsWith('/cancel')).handler;
  const schedule = bookingRoutes.find((r) => r.path.endsWith('/schedule')).handler;
  const booking = data.bookings.bookings.find((b) => b.code === code);
  const args = { params, url },
    body = { items: changeDay(booking.items, '2026-10-27') };
  for (const response of [cancel(args), schedule({ ...args, body })]) {
    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'INVALID_STATUS');
    assert.match(response.body.error.message, /đang thanh toán.*\d{2}:\d{2} ngày/);
  }
  const attempt = payments.find((p) => p.bookingCode === code);
  t.mock.method(Date, 'now', () => Date.parse(attempt.expiresAt));
  assert.equal(schedule({ ...args, body }).status, 200);
  assert.equal(attempt.status, 'Thất bại');
  assert.equal(attempt.settledAt, attempt.expiresAt);
  assert.equal(cancel(args).status, 200);
});

test('a retained deposit confirms the new slot, preserves sent reminders and keeps cancelled jobs', () => {
  const code = 'GS-1023',
    params = { code },
    url = new URL('http://localhost/');
  const booking = data.bookings.bookings.find((b) => b.code === code);
  const move = bookingRoutes.find((r) => r.path.endsWith('/schedule')).handler;
  const cancel = bookingRoutes.find((r) => r.path.endsWith('/cancel')).handler;
  const moveTo = (day) => move({ params, url, body: { items: changeDay(booking.items, day) } });
  assert.equal(booking.jobs.length, 0);
  const agreed = { package: booking.package, price: booking.price };
  assert.equal(moveTo('2026-10-25').body.booking.status, 'Đã đặt lịch');
  const jobIds = booking.jobs.map((job) => job.jobId);
  assert.deepEqual(jobIds, ['job-GS-1023-makeup', 'job-GS-1023-shoot', 'job-GS-1023-edit']);
  assert.equal(new Set(jobIds).size, 3);
  assert.deepEqual(
    booking.jobs.map((j) => [j.type, j.assigneeId]),
    Object.entries(assignments),
  );
  const sent = reminders.find((r) => r.bookingCode === code);
  sent.emailStatus = 'Đã gửi';
  const shoot = booking.jobs.find((j) => j.type === 'shoot');
  for (const state of ['Đang làm', 'Hoàn thành']) {
    shoot.status = state;
    assert.equal(moveTo('2026-10-26').status, 409);
  }
  shoot.status = 'Chưa bắt đầu';
  assert.equal(moveTo('2026-10-26').status, 200);
  assert.equal(shoot.start, '2026-10-26T14:00:00+07:00');
  assert.deepEqual(
    booking.jobs.map((job) => job.jobId),
    jobIds,
  );
  assert.deepEqual(
    reminders.filter((r) => r.bookingCode === code).map((r) => r.emailStatus),
    ['Đã gửi', 'Chưa gửi'],
  );
  assert.equal(cancel({ params, url }).status, 200);
  assert.deepEqual(
    reminders.filter((r) => r.bookingCode === code),
    [sent],
  );
  assert.equal(booking.jobs.length, 3);
  assert.deepEqual(
    booking.jobs.map((job) => job.jobId),
    jobIds,
  );
  assert.deepEqual({ package: booking.package, price: booking.price }, agreed);
  assert.ok(booking.jobs.every((j) => j.readOnly && j.notice === 'Booking đã hủy'));
});

test('historical CV booking hydrates the jobs and sent reminder on fresh starts', async (t) => {
  const booking = data.bookings.bookings.find((b) => b.code === 'GS-1020');
  assert.equal(booking.photosChosen, false);
  assert.deepEqual(
    booking.jobs.map((j) => [j.type, j.assigneeId, j.status]),
    [
      ['makeup', 'u-mai', 'Hoàn thành'],
      ['shoot', 'u-tuan', 'Hoàn thành'],
      ['edit', 'u-tuan', 'Chưa bắt đầu'],
    ],
  );
  for (let launch = 0; launch < 2; launch++) {
    const { call } = await startMock(t);
    const { booking } = await call('GET', bookingPath + '/GS-1020');
    assert.equal(booking.editedPhotos, 10);
    assert.equal(booking.remaining, 483000);
    assert.deepEqual(
      booking.payments.map((p) => [p.id, p.amount, p.status]),
      [['pay-9005', 207000, 'Đã thanh toán']],
    );
    assert.equal(
      Date.parse(booking.payments[0].expiresAt) - Date.parse(booking.payments[0].createdAt),
      900000,
    );
    const reminders = await remindersFor(call, booking.code);
    assert.deepEqual(
      reminders.map((r) => [r.sendAt, r.emailStatus]),
      [['2026-10-16T08:30:00+07:00', 'Đã gửi']],
    );
  }
});

test('Admin confirms integer class sizes and ignores the package suggested in the request', async (t) => {
  const { call } = await startMock(t, cataloguePackages);
  const path = threadPath + '/conv-linh-pending';
  const { conversation } = await call('GET', path);
  assert.equal(
    conversation.messages.find((m) => m.kind === 'bookingRequest').request.packageId,
    'pkg-tot-nghiep-premium',
  );
  const { items } = conversation.currentProposal;
  for (const headcount of [undefined, 0, 101, 1.5, '1', null]) {
    const { error } = await call(
      'POST',
      path + '/proposals',
      { packageId: 'pkg-ky-yeu', headcount, items },
      'thao',
      400,
    );
    assert.ok(error.details.fields.headcount);
  }
  for (const headcount of [1, 100]) {
    const result = await call(
      'POST',
      path + '/proposals',
      { packageId: 'pkg-ky-yeu', headcount, items },
      'thao',
      201,
    );
    assert.equal(result.conversation.currentProposal.price, 350000 * headcount);
    assert.equal(result.conversation.currentProposal.headcount, headcount);
    assert.equal(result.conversation.currentProposal.editedPhotos, 60);
  }
  for (const packageId of ['pkg-tot-nghiep-premium', 'pkg-chan-dung-cv']) {
    const { error } = await call(
      'POST',
      path + '/proposals',
      { packageId, headcount: 1, items },
      'thao',
      400,
    );
    assert.ok(error.details.fields.headcount);
  }
});

test('booking keeps the accepted 30-person total after a catalogue price change', () => {
  const previousPackages = data.studio.packages;
  data.studio.packages = structuredClone(cataloguePackages);
  try {
    const thread = data.conversations.find((t) => t.conversationId === 'conv-offer-accepted');
    assert.equal(thread.messages[0].request.packageId, null);
    const oldOffer = thread.messages.find((m) => m.kind === 'proposal');
    const ctx = {
      user: { id: 'u-thao' },
      params: { conversationId: thread.conversationId },
      url: new URL('http://localhost/'),
    };
    const propose = conversationRoutes.find((r) => r.path.endsWith('/proposals')).handler;
    const proposed = propose({
      ...ctx,
      body: { packageId: 'pkg-ky-yeu', headcount: 30, items: oldOffer.items },
    });
    assert.equal(proposed.status, 201);
    const offer = proposed.body.conversation.currentProposal;
    assert.equal(offer.price, 10500000);
    assert.equal(offer.headcount, 30);
    const message = proposed.body.conversation.messages.at(-1);
    assert.equal(message.proposalId, offer.proposalId);
    // The customer decision is shared data until Hằng's customer handler is integrated.
    thread.messages.push({
      kind: 'proposalAnswer',
      proposalId: offer.proposalId,
      decision: 'accepted',
      senderId: thread.customerId,
    });
    thread.status = 'Đã chốt lịch';
    const pkg = data.studio.packages.find((pkg) => pkg.packageId === 'pkg-ky-yeu');
    pkg.price = 999999;
    pkg.editedPhotos = 41;
    assert.equal(message.editedPhotos, 60);
    assert.equal(offer.editedPhotos, 60);
    const create = bookingRoutes.find(
      (r) => r.method === 'POST' && r.path.endsWith('/bookings'),
    ).handler;
    const result = create({ ...ctx, body: createBody(thread.conversationId) });
    assert.equal(result.status, 201);
    const { booking } = result.body;
    pkg.editedPhotos = 17;
    assert.equal(booking.editedPhotos, 60);
    assert.equal(data.bookings.bookings.find((b) => b.code === booking.code).editedPhotos, 60);
    assert.deepEqual(
      [booking.packageId, booking.headcount, booking.price, booking.deposit, booking.remaining],
      ['pkg-ky-yeu', 30, 10500000, 3150000, 7350000],
    );
  } finally {
    data.studio.packages = previousPackages;
  }
});

test('fixed Premium proposals and bookings keep the seed limits and reject client limits', async (t) => {
  const { call } = await startMock(t);
  const path = threadPath + '/conv-linh-pending';
  const { conversation } = await call('GET', path);
  const result = await call(
    'POST',
    path + '/proposals',
    { packageId: 'pkg-tot-nghiep-premium', items: conversation.currentProposal.items },
    'thao',
    201,
  );
  assert.equal(result.conversation.currentProposal.price, 1800000);
  assert.equal(result.conversation.currentProposal.editedPhotos, 30);
  assert.equal(result.conversation.messages.at(-1).editedPhotos, 30);
  for (const [route, body] of [
    [
      path + '/proposals',
      { packageId: 'pkg-tot-nghiep-premium', items: conversation.currentProposal.items },
    ],
    [bookingPath, createBody('conv-linh-1024')],
  ]) {
    const { error } = await call('POST', route, { ...body, editedPhotos: 1 }, 'thao', 400);
    assert.ok(error.details.fields.editedPhotos);
  }
  assert.equal(Object.hasOwn(result.conversation.currentProposal, 'headcount'), false);
  const { booking } = await call('POST', bookingPath, createBody('conv-linh-1024'), 'thao', 201);
  assert.equal(booking.price, 1800000);
  assert.equal(booking.deposit, 540000);
  assert.equal(booking.remaining, 1260000);
});

test('incomplete legacy pricing cannot append a proposal with an undefined total', async (t) => {
  const packages = structuredClone(cataloguePackages);
  const pkg = packages.find((p) => p.packageId === 'pkg-ky-yeu');
  delete pkg.price;
  delete pkg.pricing;
  const { call } = await startMock(t, packages);
  const path = threadPath + '/conv-linh-pending';
  const before = (await call('GET', path)).conversation;
  await call(
    'POST',
    path + '/proposals',
    { packageId: pkg.packageId, headcount: 30, items: before.currentProposal.items },
    'thao',
    500,
  );
  const after = (await call('GET', path)).conversation;
  assert.deepEqual(after, before);
});

test('a missing catalogue photo limit leaves the conversation untouched', async (t) => {
  const packages = structuredClone(cataloguePackages);
  delete packages[0].editedPhotos;
  const { call } = await startMock(t, packages);
  const path = threadPath + '/conv-offer-accepted';
  const before = (await call('GET', path)).conversation;
  const { error } = await call(
    'POST',
    path + '/proposals',
    { packageId: packages[0].packageId, items: before.currentProposal.items },
    'thao',
    500,
  );
  assert.equal(error.code, 'INTERNAL');
  assert.deepEqual((await call('GET', path)).conversation, before);
});

test('historical proposal messages and booking details expose the saved limits', async (t) => {
  const { call } = await startMock(t);
  for (const [id, proposalId, limit] of [
    ['conv-linh-1024', 'prop-linh-afternoon', 30],
    ['conv-linh-1020', 'prop-linh-1020', 10],
    ['conv-studio-1022', 'prop-studio-1022', 30],
  ]) {
    const { conversation } = await call('GET', threadPath + '/' + id);
    assert.equal(conversation.currentProposal.proposalId, proposalId);
    assert.equal(conversation.currentProposal.editedPhotos, limit);
    assert.equal(
      conversation.messages.find((m) => m.kind === 'proposal' && m.proposalId === proposalId)
        .editedPhotos,
      limit,
    );
    if (conversation.bookingCode)
      assert.equal(
        (await call('GET', bookingPath + '/' + conversation.bookingCode)).booking.editedPhotos,
        limit,
      );
  }
});

test('seeded job IDs are unique and stable across fresh loader processes', () => {
  const script = `
    import {data} from ${JSON.stringify(new URL('../schedule.mjs', import.meta.url).href)};
    for (const pkg of data.studio.packages) pkg.editedPhotos = 99;
    for (const t of data.conversations) for (const m of t.messages) if (m.kind === 'proposal') m.editedPhotos = 88;
    await import(${JSON.stringify(new URL('../bookings-admin.mjs', import.meta.url).href)});
    console.log(JSON.stringify(data.bookings.bookings.map(({code,package:name,price,jobs,editedPhotos})=>({code,name,price,jobs,editedPhotos}))));
  `;
  const load = () =>
    JSON.parse(
      execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
        encoding: 'utf8',
      }),
    );
  const first = load();
  assert.deepEqual(load(), first);
  assert.deepEqual(Object.fromEntries(first.map((b) => [b.code, b.editedPhotos])), {
    'GS-1020': 10,
    'GS-1021': 30,
    'GS-1022': 30,
    'GS-1023': 30,
  });
  const jobs = first.flatMap((booking) => booking.jobs);
  assert.equal(jobs.length, 6);
  assert.equal(new Set(jobs.map((job) => job.jobId)).size, jobs.length);
  for (const booking of first)
    for (const job of booking.jobs) {
      assert.equal(job.jobId, `job-${booking.code}-${job.type}`);
      assert.match(job.jobId, /^job-GS-[0-9]{4,}-(makeup|shoot|edit)$/);
    }
  const cv = first.find((b) => b.code === 'GS-1020');
  assert.deepEqual([cv.name, cv.price], ['Chân dung CV', 690000]);
  assert.deepEqual(
    cv.jobs.map((j) => j.jobId),
    ['job-GS-1020-makeup', 'job-GS-1020-shoot', 'job-GS-1020-edit'],
  );
  const premium = first.find((b) => b.code === 'GS-1022');
  assert.deepEqual([premium.name, premium.price], ['Gói Tốt nghiệp Premium', 1800000]);
});

test('the list and detail expose display names and persisted photo progress on a fresh mock', async (t) => {
  const { call } = await startMock(t);
  const { booking } = await call('GET', bookingPath + '/GS-1022');
  assert.deepEqual(booking.resourceDetails, [
    { id: 'staff:mai', name: 'Mai' },
    { id: 'staff:tuan', name: 'Tuấn' },
    { id: 'room:phong-b', name: 'Phòng B' },
  ]);
  assert.deepEqual(booking.progress, {
    shootStatus: 'Hoàn thành',
    editStatus: 'Hoàn thành',
    previewsUploaded: true,
    editing: { done: 30, total: 30 },
  });
  const { bookings } = await call('GET', bookingPath);
  assert.deepEqual(bookings.find((b) => b.code === booking.code).progress, booking.progress);
  const cv = bookings.find((b) => b.code === 'GS-1020');
  assert.equal(cv.progress.previewsUploaded, true);
  assert.equal(cv.progress.editing, null);
  await call('PUT', '/bookings/GS-1020/selection', { photoIds: ['ph-GS-1020-001'] }, 'linh');
  const afterSelection = (await call('GET', bookingPath + '/GS-1020')).booking;
  assert.deepEqual(afterSelection.progress, cv.progress);
  const { booking: created } = await call(
    'POST',
    bookingPath,
    createBody('conv-linh-1024'),
    'thao',
    201,
  );
  const { booking: cancelled } = await call('POST', bookingPath + '/' + created.code + '/cancel');
  for (const result of [created, cancelled]) {
    assert.deepEqual(result.resourceDetails, booking.resourceDetails);
    assert.deepEqual(result.progress, {
      shootStatus: null,
      editStatus: null,
      previewsUploaded: null,
      editing: null,
    });
  }
  const waiting = bookings.find((b) => b.code === 'GS-1021');
  assert.deepEqual(waiting.progress, {
    shootStatus: null,
    editStatus: null,
    previewsUploaded: null,
    editing: null,
  });
  assert.equal(Object.hasOwn(booking, 'jobs'), false);
});

test('editing counts and job states reflect stored work rather than the appointment date', () => {
  const booking = data.bookings.bookings.find((b) => b.code === 'GS-1022');
  const detail = bookingRoutes.find((r) => r.method === 'GET' && r.path.endsWith('/:code')).handler;
  const before = structuredClone({ editing: booking.editing, jobs: booking.jobs });
  try {
    booking.editing = { done: 12, total: 20 };
    booking.jobs.find((j) => j.type === 'edit').status = 'Đang làm';
    const result = detail({ params: { code: booking.code }, url: new URL('http://localhost/') });
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.booking.progress.editing, { done: 12, total: 20 });
    assert.equal(result.body.booking.progress.editStatus, 'Đang làm');
    assert.equal(result.body.booking.progress.shootStatus, 'Hoàn thành');
  } finally {
    booking.editing = before.editing;
    booking.jobs = before.jobs;
  }
});

test('Admin conversations name the resources of every proposal and the customer view stays unchanged', async (t) => {
  const { call } = await startMock(t);
  const names = [
    { id: 'staff:mai', name: 'Mai' },
    { id: 'staff:tuan', name: 'Tuấn' },
    { id: 'room:phong-b', name: 'Phòng B' },
  ];
  const { conversation } = await call('GET', threadPath + '/conv-linh-1024');
  assert.deepEqual(conversation.currentProposal.resourceDetails, names);
  const offers = conversation.messages.filter((m) => m.kind === 'proposal');
  assert.ok(offers.length > 0);
  for (const offer of offers) {
    const keys = [...new Set(offer.items.flatMap((item) => item.resources))];
    assert.deepEqual(
      offer.resourceDetails.map((r) => r.id),
      keys,
    );
  }
  const { conversations } = await call('GET', threadPath);
  const listed = conversations.find((c) => c.conversationId === 'conv-linh-1024');
  assert.deepEqual(listed.currentProposal.resourceDetails, names);
  const fresh = await call(
    'POST',
    threadPath + '/conv-reschedule-offer/proposals',
    {
      packageId: 'pkg-tot-nghiep-premium',
      items: changeDay(conversation.currentProposal.items, '2026-10-26').map((item, i) => ({
        ...item,
        label: ['Trang điểm', 'Chụp ảnh'][i],
      })),
    },
    'thao',
    201,
  );
  assert.deepEqual(fresh.conversation.currentProposal.resourceDetails, names);
  const customer = await call('GET', '/conversations/conv-linh-1024', undefined, 'linh');
  assert.equal('resourceDetails' in customer.conversation.currentProposal, false);
});
