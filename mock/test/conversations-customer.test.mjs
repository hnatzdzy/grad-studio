// conversations-customer.md over HTTP. Every test starts its own mock from the shared seed;
// IDs of proposals, threads and bookings are read from the answers.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { describe, test } from 'node:test';

const SCHEDULE = new URL('../schedule.mjs', import.meta.url).href;
const SERVER = new URL('../server.mjs', import.meta.url).href;
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const premium = 'pkg-tot-nghiep-premium';
// A free afternoon on Wednesday 28/10/2026 (opening hours 08:00–20:00, nobody busy).
const freeItems = (day = '28') => [
  {
    label: 'Trang điểm',
    resources: ['staff:mai'],
    start: `2026-10-${day}T13:00:00+07:00`,
    end: `2026-10-${day}T14:00:00+07:00`,
  },
  {
    label: 'Chụp ảnh',
    resources: ['staff:tuan', 'room:phong-b'],
    start: `2026-10-${day}T14:00:00+07:00`,
    end: `2026-10-${day}T16:00:00+07:00`,
  },
];
const premiumRequest = {
  packageId: premium,
  preferredStart: '2026-10-31T09:00:00+07:00',
  extras: ['Trang điểm'],
};

// `setup` is test-only code run on `data` before the server loads, in this process only.
// It never touches mock/data/*.json.
async function startMock(t, setup = '') {
  const script = [
    `const { data } = await import(${JSON.stringify(SCHEDULE)});`,
    setup,
    `await import(${JSON.stringify(SERVER)});`,
  ].join('\n');
  const server = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const exited = once(server, 'exit');
  t.after(async () => {
    if (server.exitCode === null) server.kill();
    await exited;
  });
  const [first] = await Promise.race([
    once(server.stdout, 'data'),
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  const base = /http:\/\/localhost:\d+/.exec(first.toString())[0] + '/api';
  server.stdout.resume();

  // The mock's tokens are `token-<user id>` (auth.md), so a harness user needs no sign-in.
  const tokens = { moi: 'token-u-moi', bao: 'token-u-bao' };
  async function send(method, path, { body, as = 'linh', raw, token } = {}) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    else if (as && tokens[as]) headers.Authorization = 'Bearer ' + tokens[as];
    if (as === 'bad') headers.Authorization = 'Bearer token-u-nobody';
    if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + path, {
      method,
      headers,
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    return { status: response.status, body: await response.json() };
  }
  async function call(method, path, options = {}, expected = 200) {
    const answer = await send(method, path, options);
    assert.equal(answer.status, expected, `${method} ${path} ${JSON.stringify(answer.body)}`);
    return answer.body;
  }
  for (const name of ['linh', 'thao']) {
    const { token } = await call('POST', '/auth/login', {
      body: { email: name + '@gradstudio.test', password: 'demo1234' },
      as: null,
    });
    tokens[name] = token;
  }

  const api = {
    server,
    exited,
    send,
    call,
    list: async (as = 'linh') => (await call('GET', '/conversations', { as })).conversations,
    thread: async (id, as = 'linh') =>
      (await call('GET', '/conversations/' + id, { as })).conversation,
    post: (body, as = 'linh', expected = 201) =>
      call('POST', '/conversations/messages', { body, as }, expected).then((b) => b.conversation),
    answer: (id, proposalId, decision, expected = 201) =>
      call(
        'POST',
        `/conversations/${id}/proposal-answers`,
        { body: { proposalId, decision } },
        expected,
      ),
    propose: async (id, items = freeItems()) =>
      (
        await call(
          'POST',
          `/admin/conversations/${id}/proposals`,
          { body: { packageId: premium, items }, as: 'thao' },
          201,
        )
      ).conversation.currentProposal.proposalId,
    createBooking: (conversationId, expected = 201) =>
      call(
        'POST',
        '/admin/bookings',
        { body: { conversationId, assignments }, as: 'thao' },
        expected,
      ),
    // Every thread as Admin reads it: a refused request must leave this unchanged.
    async everything() {
      const { conversations } = await call('GET', '/admin/conversations', { as: 'thao' });
      const details = [];
      for (const { conversationId } of conversations) {
        details.push(
          (await call('GET', '/admin/conversations/' + conversationId, { as: 'thao' }))
            .conversation,
        );
      }
      return details;
    },
  };
  return api;
}

const last = (thread) => thread.messages.at(-1);
const harnessCustomer = (id, name) =>
  `data.users.users.push({ id: '${id}', email: '${id}@harness.test', password: 'x', name: '${name}', role: 'customer', createdAt: '2026-10-01T09:00:00+07:00' });`;
// conv-linh-1020 at `Hoàn thành` without running the Nhận ảnh flow: the gallery and staff
// handlers do not exist yet. Only the thread status is set; GS-1020 itself is not changed.
const COMPLETED_1020 = `data.conversations.find((c) => c.conversationId === 'conv-linh-1020').status = 'Hoàn thành';`;

// Setup of the contract's test plan: GS-1024 from conv-linh-1024, so conv-linh-pending is A.
async function withBookedB(api) {
  const { booking } = await api.createBooking('conv-linh-1024');
  assert.equal(booking.code, 'GS-1024');
  const list = await api.list();
  const byId = Object.fromEntries(list.map((c) => [c.conversationId, c]));
  const open = list.filter((c) => !c.bookingCode && c.status !== 'Hoàn thành');
  assert.equal(byId['conv-linh-1024'].bookingCode, 'GS-1024', 'precondition: B is linked');
  assert.deepEqual(
    open.map((c) => c.conversationId),
    ['conv-linh-pending'],
    'precondition: conv-linh-pending is the only open thread',
  );
}

// Also takes conv-linh-pending out of the open state through the endpoints.
async function withoutOpenThread(api) {
  await withBookedB(api);
  const proposalId = await api.propose('conv-linh-pending');
  await api.answer('conv-linh-pending', proposalId, 'accepted');
  await api.createBooking('conv-linh-pending');
  const list = await api.list();
  assert.ok(
    list.every((c) => c.bookingCode || c.status === 'Hoàn thành'),
    'precondition: Linh has no open thread',
  );
}

describe('customer conversations', { concurrency: true }, () => {
  test('a customer message reaches Admin and an Admin reply reaches the customer', async (t) => {
    const api = await startMock(t);
    const sent = await api.post({
      kind: 'text',
      conversationId: 'conv-linh-pending',
      text: '  Em hỏi chỗ gửi xe ạ?  ',
    });
    assert.equal(sent.conversationId, 'conv-linh-pending');
    assert.equal(sent.status, 'Đang tư vấn');
    const mine = last(sent);
    assert.deepEqual(Object.keys(mine), ['messageId', 'senderId', 'sentAt', 'kind', 'text']);
    assert.equal(mine.senderId, 'u-linh');
    assert.equal(mine.text, 'Em hỏi chỗ gửi xe ạ?');

    const seen = await api.call('GET', '/admin/conversations/conv-linh-pending', { as: 'thao' });
    assert.deepEqual(last(seen.conversation), mine);
    await api.call(
      'POST',
      '/admin/conversations/conv-linh-pending/messages',
      { body: { text: 'Studio có chỗ gửi xe máy.' }, as: 'thao' },
      201,
    );
    const reply = last(await api.thread('conv-linh-pending'));
    assert.equal(reply.senderId, 'u-thao');
    assert.equal(reply.text, 'Studio có chỗ gửi xe máy.');
  });

  test('the list holds only her threads, latest message first, as the Admin summaries', async (t) => {
    const api = await startMock(t);
    const list = await api.list();
    assert.deepEqual(
      list.map((c) => c.conversationId),
      ['conv-linh-1024', 'conv-linh-pending', 'conv-linh-1020'],
    );
    const { conversations: all } = await api.call('GET', '/admin/conversations', { as: 'thao' });
    // Admin summaries add the display names of the resources (conversations-admin.md, 2026-12-02).
    const withoutNames = ({ currentProposal, ...rest }) => ({
      ...rest,
      currentProposal: currentProposal && { ...currentProposal, resourceDetails: undefined },
    });
    for (const summary of list) {
      assert.deepEqual(
        withoutNames(summary),
        withoutNames(all.find((c) => c.conversationId === summary.conversationId)),
      );
    }
    await api.post({ kind: 'text', conversationId: 'conv-linh-1020', text: 'Cảm ơn studio.' });
    assert.equal((await api.list())[0].conversationId, 'conv-linh-1020');
  });

  test('auth, role, owner, IDs and query parameters are checked and refusals write nothing', async (t) => {
    const api = await startMock(t, harnessCustomer('u-bao', 'Bảo'));
    const before = await api.everything();
    const refused = [
      ['GET', '/conversations', { as: null }, 401, 'UNAUTHENTICATED'],
      ['GET', '/conversations', { as: 'bad' }, 401, 'UNAUTHENTICATED'],
      ['GET', '/conversations', { as: 'thao' }, 403, 'FORBIDDEN'],
      ['GET', '/conversations?status=x', {}, 400, 'VALIDATION_FAILED'],
      ['GET', '/conversations/conv-first-reply', {}, 403, 'FORBIDDEN'],
      ['GET', '/conversations/conv-khong-co', {}, 404, 'NOT_FOUND'],
      ['GET', '/conversations/' + 'x'.repeat(101), {}, 400, 'VALIDATION_FAILED'],
      ['GET', '/conversations/conv-linh-pending', { as: 'bao' }, 403, 'FORBIDDEN'],
      [
        'POST',
        '/conversations/messages',
        { body: { kind: 'text', text: 'Hi' }, as: null },
        401,
        'UNAUTHENTICATED',
      ],
      [
        'POST',
        '/conversations/messages',
        { body: { kind: 'text', text: 'Hi' }, as: 'thao' },
        403,
        'FORBIDDEN',
      ],
      [
        'POST',
        '/conversations/messages',
        { body: { kind: 'text', conversationId: 'conv-first-reply', text: 'Hi' } },
        403,
        'FORBIDDEN',
      ],
      [
        'POST',
        '/conversations/messages',
        { body: { kind: 'text', conversationId: 'conv-khong-co', text: 'Hi' } },
        404,
        'NOT_FOUND',
      ],
      [
        'POST',
        '/conversations/messages?x=1',
        { body: { kind: 'text', text: 'Hi' } },
        400,
        'VALIDATION_FAILED',
      ],
      ['POST', '/conversations/messages', { raw: '{"kind":' }, 400, 'VALIDATION_FAILED'],
      [
        'POST',
        '/conversations/conv-linh-pending/proposal-answers',
        { body: { proposalId: 'prop-linh-pending', decision: 'accepted' }, as: 'bao' },
        403,
        'FORBIDDEN',
      ],
      [
        'POST',
        '/conversations/conv-linh-pending/proposal-answers',
        { body: { proposalId: 'prop-linh-pending', decision: 'accepted' }, as: 'thao' },
        403,
        'FORBIDDEN',
      ],
      [
        'POST',
        '/conversations/conv-khong-co/proposal-answers',
        { body: { proposalId: 'prop-linh-pending', decision: 'accepted' } },
        404,
        'NOT_FOUND',
      ],
    ];
    for (const [method, path, options, status, code] of refused) {
      const answer = await api.send(method, path, options);
      assert.equal(answer.status, status, `${method} ${path} ${JSON.stringify(answer.body)}`);
      assert.equal(answer.body.error.code, code);
      assert.equal(typeof answer.body.error.message, 'string');
    }
    assert.deepEqual(await api.everything(), before);

    const { body } = await api.send('GET', '/conversations/conv-khong-co');
    assert.deepEqual(body, {
      error: { code: 'NOT_FOUND', message: 'Không tìm thấy hội thoại này.' },
    });
    // A second customer sees only her own thread.
    assert.deepEqual(
      (await api.list('bao')).map((c) => c.conversationId),
      ['conv-first-reply'],
    );
  });

  test('message validation refuses field by field, nested fields too, and adds nothing', async (t) => {
    const api = await startMock(t);
    const before = await api.everything();
    const fieldsOf = async (body) => {
      const answer = await api.send('POST', '/conversations/messages', { body });
      assert.equal(answer.status, 400, JSON.stringify(answer.body));
      assert.equal(answer.body.error.message, 'Dữ liệu chưa hợp lệ.');
      return answer.body.error.details.fields;
    };
    const request = (extra) => ({
      kind: 'bookingRequest',
      text: 'Yêu cầu',
      request: { ...premiumRequest, ...extra },
    });

    assert.deepEqual(await fieldsOf({}), {
      kind: 'Loại tin nhắn không hợp lệ.',
      text: 'Nhập nội dung tin nhắn.',
    });
    assert.deepEqual(await fieldsOf({ kind: 'note', text: '   ' }), {
      kind: 'Loại tin nhắn không hợp lệ.',
      text: 'Nhập nội dung tin nhắn.',
    });
    assert.deepEqual(await fieldsOf({ kind: 'text', text: 'a'.repeat(2001) }), {
      text: 'Tin nhắn tối đa 2000 ký tự.',
    });
    assert.deepEqual(
      await fieldsOf({ kind: 'text', text: 'Hi', status: 'Hoàn thành', customerId: 'u-bao' }),
      { status: 'Trường này không được hỗ trợ.', customerId: 'Trường này không được hỗ trợ.' },
    );
    assert.deepEqual(await fieldsOf({ kind: 'text', text: 'Hi', request: premiumRequest }), {
      request: 'Trường này không được hỗ trợ.',
    });
    assert.deepEqual(await fieldsOf({ kind: 'bookingRequest', text: 'Hi' }), {
      request: 'Nhập thông tin yêu cầu đặt lịch.',
    });
    assert.deepEqual(await fieldsOf(request({ price: 1, package: 'Gói rẻ', status: 'x' })), {
      'request.price': 'Trường này không được hỗ trợ.',
      'request.package': 'Trường này không được hỗ trợ.',
      'request.status': 'Trường này không được hỗ trợ.',
    });
    assert.deepEqual(await fieldsOf(request({ packageId: 'pkg-khong-co' })), {
      'request.packageId': 'Chọn gói chụp có trong danh mục.',
    });
    assert.deepEqual(
      await fieldsOf({
        kind: 'bookingRequest',
        text: 'Hi',
        request: { preferredStart: premiumRequest.preferredStart, extras: [] },
      }),
      { 'request.packageId': 'Chọn gói chụp có trong danh mục.' },
    );
    // Fixed package: no headcount, the shoot type comes from the catalogue.
    assert.deepEqual(await fieldsOf(request({ headcount: 3, shootType: 'Khác' })), {
      'request.headcount': 'Gói cố định không nhận số người.',
      'request.shootType': 'Trường này không được hỗ trợ.',
    });
    // Per-person package: a whole number within headcountLimits (1 to 100).
    for (const headcount of [undefined, 0, 101, 2.5, '30', null]) {
      assert.deepEqual(
        await fieldsOf(request({ packageId: 'pkg-ky-yeu', extras: [], headcount })),
        { 'request.headcount': 'Nhập số người nguyên từ 1 đến 100.' },
        `headcount ${headcount}`,
      );
    }
    // No package: the shoot type is required, a headcount optional within 1 to 100.
    assert.deepEqual(await fieldsOf(request({ packageId: null })), {
      'request.shootType': 'Nhập loại buổi chụp (tối đa 100 ký tự).',
    });
    assert.deepEqual(
      await fieldsOf(request({ packageId: null, shootType: 'x'.repeat(101), headcount: 0 })),
      {
        'request.shootType': 'Nhập loại buổi chụp (tối đa 100 ký tự).',
        'request.headcount': 'Nhập số người nguyên từ 1 đến 100.',
      },
    );
    for (const preferredStart of [
      undefined,
      '2026-10-31 09:00',
      '2026-10-31T09:00:00Z',
      '2026-10-31T09:00:00+08:00',
      '2026-02-30T09:00:00+07:00',
      '2026-10-31T24:00:00+07:00',
    ]) {
      assert.deepEqual(
        await fieldsOf(request({ preferredStart })),
        { 'request.preferredStart': 'Chọn ngày giờ mong muốn.' },
        `preferredStart ${preferredStart}`,
      );
    }
    for (const extras of [undefined, 'Trang điểm', ['Massage'], ['Trang điểm', 'Trang điểm']]) {
      assert.deepEqual(
        await fieldsOf(request({ extras })),
        { 'request.extras': 'Dịch vụ thêm không hợp lệ.' },
        `extras ${JSON.stringify(extras)}`,
      );
    }
    // Body checks come before the thread: an unknown or foreign ID with a bad body is a 400.
    assert.deepEqual(
      await fieldsOf({ kind: 'text', conversationId: 'conv-first-reply', text: '' }),
      { text: 'Nhập nội dung tin nhắn.' },
    );
    assert.deepEqual(await fieldsOf({ kind: 'text', conversationId: 42, text: 'Hi' }), {
      conversationId: 'Mã hội thoại không hợp lệ.',
    });
    assert.deepEqual(await api.everything(), before);
  });

  test('booking requests store catalogue names, keep past times and add no price', async (t) => {
    const api = await startMock(t);
    const kyYeu = await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-pending',
      text: 'Lớp em 30 bạn.',
      request: {
        packageId: 'pkg-ky-yeu',
        preferredStart: '2020-01-04T21:30+07:00',
        extras: ['Thuê áo dài'],
        headcount: 30,
      },
    });
    assert.deepEqual(last(kyYeu).request, {
      packageId: 'pkg-ky-yeu',
      package: 'Gói Kỷ yếu lớp',
      shootType: 'Kỷ yếu lớp',
      preferredStart: '2020-01-04T21:30+07:00',
      extras: ['Thuê áo dài'],
      headcount: 30,
    });
    const fixed = await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-pending',
      text: 'Chụp CV.',
      request: {
        packageId: 'pkg-chan-dung-cv',
        preferredStart: '2026-11-01T06:00:00+07:00',
        extras: [],
      },
    });
    assert.deepEqual(last(fixed).request, {
      packageId: 'pkg-chan-dung-cv',
      package: 'Gói Chân dung CV',
      shootType: 'Chân dung CV',
      preferredStart: '2026-11-01T06:00:00+07:00',
      extras: [],
    });
    const open = await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-pending',
      text: 'Chưa chọn gói.',
      request: {
        packageId: null,
        shootType: '  Gia đình  ',
        preferredStart: '2026-11-02T10:00:00+07:00',
        extras: [],
      },
    });
    assert.deepEqual(last(open).request, {
      packageId: null,
      package: null,
      shootType: 'Gia đình',
      preferredStart: '2026-11-02T10:00:00+07:00',
      extras: [],
    });
    // Writing a request never changes the thread's status or its pending proposal.
    assert.equal(open.status, 'Đang tư vấn');
    assert.equal(open.currentProposal.proposalId, 'prop-linh-pending');
    assert.equal(open.currentProposal.status, 'pending');
  });

  test('routing on the fresh seed: two unbooked threads, the latest is chosen', async (t) => {
    const api = await startMock(t);
    // PO 17's seed exception: conv-linh-1024 (19/10) and conv-linh-pending (18/10) both
    // have no booking; the one with the latest message is the open thread.
    const text = await api.post({ kind: 'text', text: 'Từ trang dịch vụ.' });
    assert.equal(text.conversationId, 'conv-linh-1024');
    const request = await api.post({
      kind: 'bookingRequest',
      text: 'Yêu cầu',
      request: premiumRequest,
    });
    assert.equal(request.conversationId, 'conv-linh-1024');
    // A booking request in a named thread with no booking stays there.
    const named = await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-pending',
      text: 'Yêu cầu',
      request: premiumRequest,
    });
    assert.equal(named.conversationId, 'conv-linh-pending');
  });

  test('routing with an open thread A and a booked thread B', async (t) => {
    const api = await startMock(t);
    await withBookedB(api);
    const b = await api.thread('conv-linh-1024');
    const fromServices = await api.post({ kind: 'text', text: 'Từ trang dịch vụ.' });
    assert.equal(fromServices.conversationId, 'conv-linh-pending');
    const requestServices = await api.post({
      kind: 'bookingRequest',
      text: 'Yêu cầu',
      request: premiumRequest,
    });
    assert.equal(requestServices.conversationId, 'conv-linh-pending');
    const requestFromB = await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-1024',
      text: 'Yêu cầu mới từ B',
      request: premiumRequest,
    });
    assert.equal(requestFromB.conversationId, 'conv-linh-pending');
    assert.equal(last(requestFromB).text, 'Yêu cầu mới từ B');
    assert.deepEqual(await api.thread('conv-linh-1024'), b, 'B unchanged by booking requests');
    // A text in B stays in B, which keeps its status and booking.
    const textInB = await api.post({
      kind: 'text',
      conversationId: 'conv-linh-1024',
      text: 'Em muốn đổi giờ.',
    });
    assert.equal(textInB.conversationId, 'conv-linh-1024');
    assert.equal(textInB.messages.length, b.messages.length + 1);
    assert.equal(textInB.status, 'Đã chốt lịch');
    assert.equal(textInB.bookingCode, 'GS-1024');
    assert.deepEqual(textInB.currentProposal, b.currentProposal);
    const a = await api.thread('conv-linh-pending');
    assert.equal(a.status, 'Đang tư vấn');
    assert.equal(a.currentProposal.status, 'pending');
    assert.equal(a.bookingCode, null);
  });

  test('routing without an open thread opens one new thread for booking requests', async (t) => {
    const api = await startMock(t);
    await withoutOpenThread(api);
    const ids = (await api.list()).map((c) => c.conversationId);
    // A text from the services page goes to the not-Hoàn thành thread with the latest message.
    await api.post({ kind: 'text', conversationId: 'conv-linh-1024', text: 'Mới nhất.' });
    const latest = (await api.list())[0].conversationId;
    assert.equal(latest, 'conv-linh-1024');
    const text = await api.post({ kind: 'text', text: 'Từ trang dịch vụ.' });
    assert.equal(text.conversationId, latest);
    // A booking request from B with no open thread: a new thread, which then is the open one.
    const fromB = await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-1024',
      text: 'Yêu cầu từ B',
      request: premiumRequest,
    });
    assert.ok(!ids.includes(fromB.conversationId));
    assert.equal(fromB.status, 'Chưa trả lời');
    assert.equal(fromB.currentProposal, null);
    assert.equal(fromB.bookingCode, null);
    assert.equal(fromB.customerId, 'u-linh');
    assert.equal(fromB.customerName, 'Nguyễn Thùy Linh');
    assert.equal(fromB.messages.length, 1);
    const again = await api.post({
      kind: 'bookingRequest',
      text: 'Lần hai',
      request: premiumRequest,
    });
    assert.equal(again.conversationId, fromB.conversationId);
    assert.equal((await api.list()).length, ids.length + 1);
    // Admin sees the new thread in the shared list.
    const { conversations } = await api.call('GET', '/admin/conversations', { as: 'thao' });
    assert.ok(conversations.some((c) => c.conversationId === fromB.conversationId));
  });

  test('a customer with no thread at all gets one new thread for any first message', async (t) => {
    const api = await startMock(t, harnessCustomer('u-moi', 'Khách mới'));
    assert.deepEqual(await api.list('moi'), []);
    const first = await api.post({ kind: 'text', text: 'Xin chào.' }, 'moi');
    assert.equal(first.customerId, 'u-moi');
    assert.equal(first.status, 'Chưa trả lời');
    const second = await api.post(
      { kind: 'bookingRequest', text: 'Yêu cầu', request: premiumRequest },
      'moi',
    );
    assert.equal(second.conversationId, first.conversationId);
    assert.equal((await api.list('moi')).length, 1);
    assert.deepEqual(await api.list('linh').then((l) => l.length), 3);
  });

  for (const kind of ['text', 'bookingRequest']) {
    const message = (conversationId) => ({
      kind,
      conversationId,
      text: 'Gửi từ hội thoại đã hoàn thành.',
      ...(kind === 'bookingRequest' ? { request: premiumRequest } : {}),
    });

    test(`a ${kind} from a Hoàn thành thread goes to the open thread (harness status)`, async (t) => {
      const api = await startMock(t, COMPLETED_1020);
      await withBookedB(api);
      const done = await api.thread('conv-linh-1020');
      assert.equal(done.status, 'Hoàn thành', 'precondition: the harness set Hoàn thành');
      const sent = await api.post(message('conv-linh-1020'));
      assert.equal(sent.conversationId, 'conv-linh-pending');
      assert.equal(last(sent).text, 'Gửi từ hội thoại đã hoàn thành.');
      assert.deepEqual(await api.thread('conv-linh-1020'), done);
      const refused = await api.answer('conv-linh-1020', 'prop-linh-1020', 'accepted', 409);
      assert.equal(refused.error.code, 'INVALID_STATUS');
      assert.deepEqual(await api.thread('conv-linh-1020'), done);
    });

    test(`a ${kind} from a Hoàn thành thread with no open thread opens a new one, never B`, async (t) => {
      const api = await startMock(t, COMPLETED_1020);
      await withoutOpenThread(api);
      const before = await api.list();
      const done = await api.thread('conv-linh-1020');
      const b = await api.thread('conv-linh-1024');
      const pending = await api.thread('conv-linh-pending');
      const sent = await api.post(message('conv-linh-1020'));
      assert.ok(!before.some((c) => c.conversationId === sent.conversationId));
      assert.equal(sent.status, 'Chưa trả lời');
      assert.equal(sent.currentProposal, null);
      assert.equal(sent.bookingCode, null);
      assert.equal(sent.messages.length, 1);
      assert.deepEqual(await api.thread('conv-linh-1020'), done);
      assert.deepEqual(await api.thread('conv-linh-1024'), b);
      assert.deepEqual(await api.thread('conv-linh-pending'), pending);
      const second = await api.post(message('conv-linh-1020'));
      assert.equal(second.conversationId, sent.conversationId);
      assert.equal(second.messages.length, 2);
    });
  }

  test('accepting a proposal sent by Admin lets Admin create the booking, once', async (t) => {
    const api = await startMock(t);
    // The seeded pending proposal has no agreement yet.
    const notAgreed = await api.createBooking('conv-linh-pending', 409);
    assert.equal(notAgreed.error.code, 'NOT_AGREED');
    // GS-1024 from the seeded agreement, created once.
    assert.equal((await api.createBooking('conv-linh-1024')).booking.code, 'GS-1024');
    const twice = await api.createBooking('conv-linh-1024', 409);
    assert.equal(twice.error.code, 'INVALID_STATUS');
    const proposalId = await api.propose('conv-linh-pending');
    assert.notEqual(proposalId, 'prop-linh-pending');
    // A chat text saying yes does not accept.
    await api.post({ kind: 'text', conversationId: 'conv-linh-pending', text: 'Em đồng ý ạ.' });
    let thread = await api.thread('conv-linh-pending');
    assert.equal(thread.currentProposal.status, 'pending');
    assert.equal(thread.status, 'Đang tư vấn');
    assert.equal((await api.createBooking('conv-linh-pending', 409)).error.code, 'NOT_AGREED');

    const { conversation } = await api.answer('conv-linh-pending', proposalId, 'accepted');
    assert.equal(conversation.status, 'Đã chốt lịch');
    assert.equal(conversation.currentProposal.status, 'accepted');
    assert.equal(conversation.bookingCode, null);
    assert.deepEqual((({ messageId: _m, sentAt: _s, ...rest }) => rest)(last(conversation)), {
      senderId: 'u-linh',
      kind: 'proposalAnswer',
      text: 'Đã đồng ý lịch đề xuất.',
      proposalId,
      decision: 'accepted',
    });
    const again = await api.answer('conv-linh-pending', proposalId, 'declined', 409);
    assert.equal(again.error.message, 'Bạn đã trả lời đề xuất này.');
    // Later messages do not clear the agreement.
    await api.post({ kind: 'text', conversationId: 'conv-linh-pending', text: 'Cảm ơn.' });
    await api.post({
      kind: 'bookingRequest',
      conversationId: 'conv-linh-pending',
      text: 'Thêm một yêu cầu.',
      request: premiumRequest,
    });
    thread = await api.thread('conv-linh-pending');
    assert.equal(thread.status, 'Đã chốt lịch');
    assert.equal(thread.currentProposal.proposalId, proposalId);
    assert.equal(thread.currentProposal.status, 'accepted');
    assert.equal(thread.bookingCode, null, 'the customer handler creates no booking');

    const { booking } = await api.createBooking('conv-linh-pending');
    assert.equal(booking.conversationId, 'conv-linh-pending');
    assert.equal(booking.code, 'GS-1025');
    assert.equal((await api.thread('conv-linh-pending')).bookingCode, booking.code);
    const booked = await api.answer('conv-linh-pending', proposalId, 'declined', 409);
    assert.equal(booked.error.message, 'Hội thoại này đã có booking, không thể trả lời đề xuất.');
    const { bookings } = await api.call('GET', '/admin/bookings', { as: 'thao' });
    assert.equal(bookings.filter((b) => b.code === 'GS-1024').length, 1);
  });

  test('declining keeps Đang tư vấn; a replaced proposal cannot be answered', async (t) => {
    const api = await startMock(t);
    const { conversation } = await api.answer('conv-linh-pending', 'prop-linh-pending', 'declined');
    assert.equal(conversation.status, 'Đang tư vấn');
    assert.equal(conversation.currentProposal.status, 'declined');
    assert.equal(last(conversation).text, 'Đã từ chối lịch đề xuất.');
    assert.equal((await api.createBooking('conv-linh-pending', 409)).error.code, 'NOT_AGREED');

    const first = await api.propose('conv-linh-pending');
    await api.answer('conv-linh-pending', first, 'accepted');
    // Admin replaces the agreed proposal before any booking (PO 23).
    const second = await api.propose('conv-linh-pending', freeItems('29'));
    let thread = await api.thread('conv-linh-pending');
    assert.equal(thread.status, 'Đang tư vấn');
    assert.equal(thread.currentProposal.proposalId, second);
    assert.equal((await api.createBooking('conv-linh-pending', 409)).error.code, 'NOT_AGREED');

    const before = await api.thread('conv-linh-pending');
    const stale = await api.answer('conv-linh-pending', first, 'accepted', 409);
    assert.equal(stale.error.message, 'Đề xuất này đã được thay bằng đề xuất mới.');
    const unknown = await api.answer('conv-linh-pending', 'prop-khong-co', 'accepted', 404);
    assert.equal(unknown.error.message, 'Không tìm thấy đề xuất này.');
    const otherThread = await api.answer(
      'conv-linh-pending',
      'prop-linh-afternoon',
      'accepted',
      404,
    );
    assert.equal(otherThread.error.message, 'Không tìm thấy đề xuất này.');
    assert.deepEqual(await api.thread('conv-linh-pending'), before);

    await api.answer('conv-linh-pending', second, 'accepted');
    thread = await api.thread('conv-linh-pending');
    assert.equal(thread.status, 'Đã chốt lịch');
    const { booking } = await api.createBooking('conv-linh-pending');
    assert.equal(booking.items[0].start, '2026-10-29T13:00:00+07:00');
  });

  test('proposal answers check the body, then the thread, then the proposal', async (t) => {
    const api = await startMock(t, harnessCustomer('u-bao', 'Bảo'));
    const before = await api.everything();
    const post = (id, body, as = 'linh') =>
      api.send('POST', `/conversations/${id}/proposal-answers`, { body, as });
    const bad = await post('conv-khong-co', { proposalId: '', decision: 'ok', extra: 1 });
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.error.details.fields, {
      proposalId: 'Thiếu mã đề xuất.',
      decision: 'Chọn đồng ý hoặc từ chối.',
      extra: 'Trường này không được hỗ trợ.',
    });
    assert.equal((await post('conv-linh-pending', 'accepted')).status, 400);
    assert.equal((await post('conv-linh-pending', { decision: 'accepted' })).status, 400);
    assert.equal(
      (await post('conv-linh-pending', { proposalId: 'x'.repeat(101), decision: 'accepted' }))
        .status,
      400,
    );
    // Foreign thread: 403 before anything about its proposals.
    const foreign = await post('conv-first-reply', { proposalId: 'p', decision: 'accepted' });
    assert.equal(foreign.status, 403);
    // A Bảo thread with no proposal: 404 for the proposal.
    const none = await post('conv-first-reply', { proposalId: 'p', decision: 'accepted' }, 'bao');
    assert.equal(none.status, 404);
    assert.equal(none.body.error.message, 'Không tìm thấy đề xuất này.');
    // GS-1020's thread has a booking: 409 before the unknown proposal.
    const booked = await post('conv-linh-1020', {
      proposalId: 'prop-khong-co',
      decision: 'accepted',
    });
    assert.equal(booked.status, 409);
    assert.equal(
      booked.body.error.message,
      'Hội thoại này đã có booking, không thể trả lời đề xuất.',
    );
    assert.deepEqual(await api.everything(), before);
  });

  test('mock modes: slow, error with Retry, empty without emptying the data', async (t) => {
    const api = await startMock(t);
    const started = Date.now();
    await api.call('GET', '/conversations?mode=slow');
    assert.ok(Date.now() - started >= 1900, 'slow mode waits about 2 s');

    const body = { kind: 'text', conversationId: 'conv-linh-pending', text: 'Thử lại.' };
    const count = async () => (await api.thread('conv-linh-pending')).messages.length;
    const n = await count();
    const failed = await api.send('POST', '/conversations/messages?mode=error', { body });
    assert.equal(failed.status, 500);
    assert.deepEqual(failed.body, {
      error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' },
    });
    for (const path of ['/conversations', '/conversations/conv-linh-pending']) {
      assert.equal((await api.send('GET', path + '?mode=error')).status, 500);
    }
    const answerError = await api.send(
      'POST',
      '/conversations/conv-linh-pending/proposal-answers?mode=error',
      { body: { proposalId: 'prop-linh-pending', decision: 'accepted' } },
    );
    assert.equal(answerError.status, 500);
    assert.equal(await count(), n, 'error mode writes nothing');
    // Retry in normal mode: exactly one message.
    await api.post(body);
    assert.equal(await count(), n + 1);
    assert.equal((await api.thread('conv-linh-pending')).currentProposal.status, 'pending');

    assert.deepEqual(await api.call('GET', '/conversations?mode=empty'), { conversations: [] });
    const { conversation } = await api.call('GET', '/conversations/conv-linh-pending?mode=empty');
    assert.deepEqual(conversation.messages, []);
    assert.deepEqual(conversation.currentProposal.items, []);
    assert.deepEqual(conversation.currentProposal.extras, []);
    assert.equal(conversation.conversationId, 'conv-linh-pending');
    const written = await api.call(
      'POST',
      '/conversations/messages?mode=empty',
      { body: { ...body, text: 'Chế độ rỗng.' } },
      201,
    );
    assert.deepEqual(written.conversation.messages, []);
    const after = await api.thread('conv-linh-pending');
    assert.equal(after.messages.length, n + 2);
    assert.equal(last(after).text, 'Chế độ rỗng.');
    assert.equal(after.currentProposal.items.length, 2);
  });

  test('a restart resets the seed and the old token still works', async (t) => {
    const first = await startMock(t);
    const token = 'token-u-linh';
    const fresh = (await first.thread('conv-linh-pending')).messages.length;
    await first.post({ kind: 'text', conversationId: 'conv-linh-pending', text: 'Trước khi tắt.' });
    const created = await first.post({
      kind: 'bookingRequest',
      text: 'x',
      request: premiumRequest,
    });
    // The text above made conv-linh-pending the thread with the latest message.
    assert.equal(created.conversationId, 'conv-linh-pending');
    first.server.kill();
    await first.exited;

    // A new process from the same seed. The old token is used as it is, with no sign-in.
    const second = await startMock(t);
    const answer = await second.send('GET', '/conversations/conv-linh-pending', { token });
    assert.equal(answer.status, 200);
    assert.equal(answer.body.conversation.messages.length, fresh);
    const list = await second.send('GET', '/conversations', { token });
    assert.equal(list.body.conversations.length, 3, 'no thread survives the restart');
  });
});
