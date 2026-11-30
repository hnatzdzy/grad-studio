import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import readline from 'node:readline';
import { test } from 'node:test';

const href = (file) => new URL(file, import.meta.url).href;
const duties = { shoot: 'u-tuan', edit: 'u-tuan' };
const allDuties = { makeup: 'u-mai', ...duties };
const shoot = (start = '09:00', end = '10:00') => ({
  label: 'Chụp ảnh',
  resources: ['staff:tuan', 'room:phong-b'],
  start: `2026-10-24T${start}:00+07:00`,
  end: `2026-10-24T${end}:00+07:00`,
});
const makeup = (start = '13:00', end = '14:00') => ({
  label: 'Trang điểm',
  resources: ['staff:mai'],
  start: `2026-10-24T${start}:00+07:00`,
  end: `2026-10-24T${end}:00+07:00`,
});

async function startMock(t) {
  const script = [
    `const { data } = await import(${JSON.stringify(href('../schedule.mjs'))});`,
    `const { currentProposal } = await import(${JSON.stringify(href('../conversations-admin.mjs'))});`,
    `const readline = await import('node:readline');`,
    "readline.createInterface({ input: process.stdin }).on('line', line => {",
    ' const { id, command, value } = JSON.parse(line);',
    " const pkg = data.studio.packages.find(p => p.packageId === 'pkg-chan-dung-cv');",
    " if (command === 'included') pkg.includesMakeup = value;",
    " if (command === 'missing') delete pkg.includesMakeup;",
    " if (command === 'snapshot') { const thread=data.conversations.find(c=>c.conversationId==='conv-linh-pending'); const offer=thread.messages.findLast(m=>m.kind==='proposal'); delete offer.makeupRequired; }",
    ' process.stdout.write(`harness-ack ${id}\\n`);',
    '});',
    `await import(${JSON.stringify(href('../server.mjs'))});`,
  ].join('\n');
  const server = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const exited = once(server, 'exit');
  t.after(async () => {
    if (server.exitCode === null) server.kill();
    await exited;
  });
  const acks = new Map();
  const lines = readline.createInterface({ input: server.stdout });
  let started;
  const ready = new Promise((resolve) => (started = resolve));
  lines.on('line', (line) => {
    const url = /http:\/\/localhost:\d+/.exec(line);
    if (url) started(url[0]);
    const ack = /^harness-ack (\d+)$/.exec(line);
    if (ack) {
      acks.get(Number(ack[1]))?.();
      acks.delete(Number(ack[1]));
    }
  });
  const origin = await Promise.race([
    ready,
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  let nextId = 0;
  const control = (command, value) => {
    const id = ++nextId;
    const done = new Promise((resolve) => acks.set(id, resolve));
    server.stdin.write(JSON.stringify({ id, command, value }) + '\n');
    return done;
  };
  const send = async (method, path, body, as = 'u-thao') => {
    const answer = await fetch(origin + '/api' + path, {
      method,
      headers: {
        Authorization: 'Bearer token-' + as,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: answer.status, json: await answer.json() };
  };
  const call = async (method, path, body, as, expected = 200) => {
    const answer = await send(method, path, body, as);
    assert.equal(answer.status, expected, `${path}: ${JSON.stringify(answer.json)}`);
    return answer.json;
  };
  const threadPath = '/admin/conversations/conv-linh-pending';
  const request = (extras = [], packageId = 'pkg-chan-dung-cv') =>
    call(
      'POST',
      '/conversations/messages',
      {
        kind: 'bookingRequest',
        conversationId: 'conv-linh-pending',
        text: 'Yêu cầu chụp theo gói và dịch vụ đã chọn.',
        request: {
          packageId,
          preferredStart: '2026-10-24T09:00:00+07:00',
          extras,
          ...(packageId === 'pkg-ky-yeu' ? { headcount: 30 } : {}),
        },
      },
      'u-linh',
      201,
    );
  const propose = (items = [shoot()], packageId = 'pkg-chan-dung-cv') =>
    call(
      'POST',
      threadPath + '/proposals',
      { packageId, items, ...(packageId === 'pkg-ky-yeu' ? { headcount: 30 } : {}) },
      'u-thao',
      201,
    );
  const accept = (proposalId) =>
    call(
      'POST',
      '/conversations/conv-linh-pending/proposal-answers',
      { proposalId, decision: 'accepted' },
      'u-linh',
      201,
    );
  const create = (assignments = duties, expected = 201) =>
    call(
      'POST',
      '/admin/bookings',
      { conversationId: 'conv-linh-pending', assignments },
      'u-thao',
      expected,
    );
  const confirm = async (booking) => {
    const { payment } = await call(
      'POST',
      '/payments',
      { bookingCode: booking.code, type: 'deposit' },
      'u-linh',
      201,
    );
    await call('POST', '/payments/' + payment.id + '/result', { outcome: 'success' }, 'u-linh');
  };
  return { control, send, call, request, propose, accept, create, confirm, threadPath };
}

test('seed inclusion is explicit and does not mean the optional extras menu is selected', () => {
  const { packages } = JSON.parse(fs.readFileSync(new URL('../data/studio.json', import.meta.url)));
  assert.deepEqual(Object.fromEntries(packages.map((p) => [p.packageId, p.includesMakeup])), {
    'pkg-tot-nghiep-premium': true,
    'pkg-chan-dung-cv': false,
    'pkg-ky-yeu': false,
  });
  assert.ok(packages.find((p) => p.packageId === 'pkg-chan-dung-cv').extras.includes('Trang điểm'));
});

test('CV without selected makeup books at 09:00 despite Mai busy; two jobs and shoot reminder', async (t) => {
  const api = await startMock(t);
  await api.request();
  const { conversation } = await api.propose();
  assert.equal(conversation.currentProposal.makeupRequired, false);
  await api.accept(conversation.currentProposal.proposalId);
  const refused = await api.create(allDuties, 400);
  assert.equal(
    refused.error.details.fields['assignments.makeup'],
    'Booking này không có trang điểm.',
  );
  const { booking } = await api.create();
  assert.equal(booking.makeupRequired, false);
  assert.deepEqual(booking.assignments, duties);
  await api.confirm(booking);
  const { jobs } = await api.call('GET', '/staff/jobs', undefined, 'u-tuan');
  const own = jobs.filter((j) => j.bookingCode === booking.code);
  assert.deepEqual(
    own.map((j) => j.type),
    ['shoot', 'edit'],
  );
  assert.equal(own[0].start, '2026-10-24T09:00:00+07:00');
  assert.equal(own[1].start, null);
  const mai = await api.call('GET', '/staff/jobs', undefined, 'u-mai');
  assert.ok(!mai.jobs.some((j) => j.bookingCode === booking.code));
  const { reminders } = await api.call('GET', '/reminders', undefined, 'u-linh');
  const reminder = reminders.find((r) => r.bookingCode === booking.code);
  assert.equal(reminder.sendAt, '2026-10-23T09:00:00+07:00');
  assert.match(reminder.milestone, /^Chụp ảnh 09:00/);
  // A new time keeps two jobs and recomputes the reminder from the real shoot.
  await api.call('PATCH', '/admin/bookings/' + booking.code + '/schedule', {
    items: [(({ label: _label, ...item }) => item)(shoot('14:00', '15:00'))],
  });
  const moved = await api.call('GET', '/staff/jobs', undefined, 'u-tuan');
  const movedJobs = moved.jobs.filter((j) => j.bookingCode === booking.code);
  assert.deepEqual(
    movedJobs.map((j) => j.type),
    ['shoot', 'edit'],
  );
  assert.equal(movedJobs[0].start, '2026-10-24T14:00:00+07:00');
  const refreshed = await api.call('GET', '/reminders', undefined, 'u-linh');
  assert.equal(
    refreshed.reminders.find((r) => r.bookingCode === booking.code).sendAt,
    '2026-10-23T14:00:00+07:00',
  );
  await api.call('POST', '/admin/bookings/' + booking.code + '/cancel');
  const cancelled = await api.call('GET', '/staff/jobs', undefined, 'u-tuan');
  assert.ok(cancelled.jobs.filter((j) => j.bookingCode === booking.code).every((j) => j.readOnly));
  const afterCancel = await api.call('GET', '/reminders', undefined, 'u-linh');
  assert.ok(!afterCancel.reminders.some((r) => r.bookingCode === booking.code));
});

test('CV selected makeup is required, rejects the busy time and creates all three jobs at the free time', async (t) => {
  const api = await startMock(t);
  await api.request(['Trang điểm']);
  const before = await api.call('GET', api.threadPath);
  const busy = await api.call(
    'POST',
    api.threadPath + '/proposals',
    { packageId: 'pkg-chan-dung-cv', items: [makeup('08:00', '09:00'), shoot()] },
    'u-thao',
    409,
  );
  assert.equal(busy.error.code, 'SLOT_CLASH');
  assert.match(busy.error.message, /Mai/);
  assert.deepEqual(await api.call('GET', api.threadPath), before);
  const { conversation } = await api.propose([makeup(), shoot('14:00', '15:00')]);
  assert.equal(conversation.currentProposal.makeupRequired, true);
  await api.accept(conversation.currentProposal.proposalId);
  const missing = await api.create(duties, 400);
  assert.equal(missing.error.details.fields['assignments.makeup'], 'Chọn người trang điểm.');
  const { booking } = await api.create(allDuties);
  await api.confirm(booking);
  const mai = await api.call('GET', '/staff/jobs', undefined, 'u-mai');
  assert.equal(mai.jobs.filter((j) => j.bookingCode === booking.code).length, 1);
  const { reminders } = await api.call('GET', '/reminders', undefined, 'u-linh');
  assert.equal(
    reminders.find((r) => r.bookingCode === booking.code).sendAt,
    '2026-10-23T13:00:00+07:00',
  );
});

test('Premium includes makeup even with no selected extras', async (t) => {
  const api = await startMock(t);
  await api.request([], 'pkg-tot-nghiep-premium');
  const { conversation } = await api.propose(
    [makeup(), shoot('14:00', '16:00')],
    'pkg-tot-nghiep-premium',
  );
  assert.equal(conversation.currentProposal.makeupRequired, true);
  await api.accept(conversation.currentProposal.proposalId);
  await api.create(duties, 400);
  const { booking } = await api.create(allDuties);
  assert.equal(booking.makeupRequired, true);
  assert.deepEqual(booking.extras, []);
});

test('a class booking without makeup keeps its total and photo limit with only two assignments', async (t) => {
  const api = await startMock(t);
  await api.request([], 'pkg-ky-yeu');
  const { conversation } = await api.propose([shoot('09:00', '13:00')], 'pkg-ky-yeu');
  assert.equal(conversation.currentProposal.makeupRequired, false);
  await api.accept(conversation.currentProposal.proposalId);
  const { booking } = await api.create();
  assert.equal(booking.headcount, 30);
  assert.equal(booking.price, 10500000);
  assert.equal(booking.editedPhotos, 60);
  assert.deepEqual(booking.assignments, duties);
});

test('accepted makeup snapshot survives later catalogue and request changes', async (t) => {
  const api = await startMock(t);
  await api.request();
  const { conversation } = await api.propose();
  await api.accept(conversation.currentProposal.proposalId);
  await api.control('included', true);
  await api.request(['Trang điểm']);
  const { booking } = await api.create();
  assert.equal(booking.makeupRequired, false);
  assert.deepEqual(booking.extras, []);
  assert.deepEqual(booking.assignments, duties);
  await api.confirm(booking);
});

test('an included-makeup snapshot survives removing inclusion from the catalogue', async (t) => {
  const api = await startMock(t);
  await api.control('included', true);
  await api.request();
  const { conversation } = await api.propose([makeup(), shoot('14:00', '15:00')]);
  assert.equal(conversation.currentProposal.makeupRequired, true);
  await api.accept(conversation.currentProposal.proposalId);
  await api.control('included', false);
  await api.create(duties, 400);
  assert.equal((await api.create(allDuties)).booking.makeupRequired, true);
});

test('invalid metadata, a missing accepted snapshot and client overrides cannot write a booking', async (t) => {
  const api = await startMock(t);
  await api.request();
  const before = await api.call('GET', api.threadPath);
  await api.control('missing');
  await api.call(
    'POST',
    api.threadPath + '/proposals',
    { packageId: 'pkg-chan-dung-cv', items: [shoot()] },
    'u-thao',
    500,
  );
  assert.deepEqual(await api.call('GET', api.threadPath), before);
  await api.control('included', false);
  const { conversation } = await api.propose();
  await api.accept(conversation.currentProposal.proposalId);
  await api.call(
    'POST',
    '/admin/bookings',
    { conversationId: 'conv-linh-pending', assignments: duties, makeupRequired: false },
    'u-thao',
    400,
  );
  await api.control('snapshot');
  await api.create(allDuties, 500);
  const after = await api.call('GET', api.threadPath);
  assert.equal(after.conversation.bookingCode, null);
});

test('unneeded makeup resources and missing required makeup are refused before scheduling', async (t) => {
  const api = await startMock(t);
  await api.request();
  const before = await api.call('GET', api.threadPath);
  const extra = await api.call(
    'POST',
    api.threadPath + '/proposals',
    { packageId: 'pkg-chan-dung-cv', items: [makeup('08:00', '09:00'), shoot()] },
    'u-thao',
    400,
  );
  assert.match(extra.error.details.fields.items, /không có trang điểm/);
  assert.deepEqual(await api.call('GET', api.threadPath), before);
  await api.request(['Trang điểm']);
  const missing = await api.call(
    'POST',
    api.threadPath + '/proposals',
    { packageId: 'pkg-chan-dung-cv', items: [shoot()] },
    'u-thao',
    400,
  );
  assert.match(missing.error.details.fields.items, /Thêm mốc trang điểm/);
});

test('the original GS-1024 makeup story and historical makeup jobs stay unchanged', async (t) => {
  const api = await startMock(t);
  const { booking } = await api.call(
    'POST',
    '/admin/bookings',
    { conversationId: 'conv-linh-1024', assignments: allDuties },
    'u-thao',
    201,
  );
  assert.equal(booking.makeupRequired, true);
  assert.equal(booking.price, 1800000);
  assert.equal(booking.deposit, 540000);
  assert.equal(booking.remaining, 1260000);
  assert.equal(booking.items[0].start, '2026-10-24T13:00:00+07:00');
  await api.confirm(booking);
  const mai = await api.call('GET', '/staff/jobs', undefined, 'u-mai');
  assert.ok(mai.jobs.some((j) => j.jobId === 'job-GS-1024-makeup'));
  assert.ok(mai.jobs.some((j) => j.jobId === 'job-GS-1020-makeup'));
  assert.ok(mai.jobs.some((j) => j.jobId === 'job-GS-1022-makeup'));
});
