import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// notifications-admin.md: GET /api/admin/notifications, computed from the data in memory.

const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const ISO_VN = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/;
// Dates such as 24/10/2026 keep their slashes; a slash between words is a separator.
const SEPARATORS = /[·•|]|\D\/|\/\D/;

async function startMock(t) {
  const server = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
      stdio: ['ignore', 'pipe', 'inherit'],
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
  const base = /http:\/\/localhost:\d+/.exec(first[0].toString())[0] + '/api';
  server.stdout.resume();

  // The mock's token is `token-<user id>`; `null` sends no token at all.
  async function call(method, path, body, user = 'thao') {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(user ? { Authorization: 'Bearer token-u-' + user } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json() };
  }
  return { call };
}

const list = async (call, query = '') => {
  const { status, json } = await call('GET', '/admin/notifications' + query);
  assert.equal(status, 200, JSON.stringify(json));
  return json.notifications;
};

function checkShape(notifications) {
  const kinds = [
    'conversationUnanswered',
    'proposalAccepted',
    'proposalDeclined',
    'depositPaid',
    'depositPaidSlotTaken',
    'remainingPaid',
    'paymentFailed',
    'previewsUploaded',
  ];
  for (const n of notifications) {
    assert.deepEqual(Object.keys(n), [
      'id',
      'kind',
      'message',
      'at',
      'bookingCode',
      'conversationId',
    ]);
    assert.ok(kinds.includes(n.kind), n.kind);
    assert.match(n.at, ISO_VN);
    assert.doesNotMatch(n.message, SEPARATORS, n.message);
    assert.ok(n.bookingCode === null || /^GS-\d{4,}$/.test(n.bookingCode));
    assert.ok(n.conversationId === null || typeof n.conversationId === 'string');
  }
  for (let i = 1; i < notifications.length; i++) {
    const [a, b] = [notifications[i - 1], notifications[i]];
    const order = Date.parse(a.at) - Date.parse(b.at);
    assert.ok(order > 0 || (order === 0 && a.id < b.id), `${a.id} before ${b.id}`);
  }
}

test('a fresh mock: seeded conversations, payments and previews, newest first', async (t) => {
  const { call } = await startMock(t);
  const notifications = await list(call);
  checkShape(notifications);
  const byId = Object.fromEntries(notifications.map((n) => [n.id, n]));

  // GS-1023 is still waiting with a paid deposit: the slot was taken.
  assert.deepEqual(notifications[0], {
    id: 'ntf-pay-9003',
    kind: 'depositPaidSlotTaken',
    message:
      'An đã thanh toán cọc 540.000đ cho booking GS-1023 nhưng lịch đã có người đặt, cần đổi sang giờ trống.',
    at: '2026-10-23T08:01:00+07:00',
    bookingCode: 'GS-1023',
    conversationId: null,
  });
  assert.deepEqual(byId['ntf-conv-first-reply'], {
    id: 'ntf-conv-first-reply',
    kind: 'conversationUnanswered',
    message: 'Bảo đã nhắn tin và đang chờ studio trả lời.',
    at: '2026-10-19T09:00:00+07:00',
    bookingCode: null,
    conversationId: 'conv-first-reply',
  });
  assert.equal(byId['ntf-msg-reschedule-offer-3'].kind, 'proposalDeclined');
  assert.equal(
    byId['ntf-msg-reschedule-offer-3'].message,
    'Phúc đã từ chối giờ đề xuất ngày 26/10/2026.',
  );
  assert.deepEqual(byId['ntf-previews-GS-1020'], {
    id: 'ntf-previews-GS-1020',
    kind: 'previewsUploaded',
    message: 'Tuấn đã đăng 12 ảnh xem trước cho booking GS-1020.',
    at: '2026-10-17T15:11:00+07:00',
    bookingCode: 'GS-1020',
    conversationId: null,
  });
  // pay-9004 is still within its 15 minutes, so it gives nothing yet.
  assert.equal(byId['ntf-pay-9004'], undefined);
  // Nothing is stored: the same request gives the same list.
  assert.deepEqual(await list(call), notifications);
});

test('the 200 example of the contract, after the steps the files before it take', async (t) => {
  const { call } = await startMock(t);
  // conversations-admin.md: the first reply takes conv-first-reply out of `Chưa trả lời`.
  let r = await call('POST', '/admin/conversations/conv-first-reply/messages', {
    text: 'Studio sẽ kiểm tra lịch cho bạn.',
  });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  // bookings-admin.md: GS-1024 is created and GS-1023 ends cancelled (the move before it
  // changes nothing here).
  r = await call('POST', '/admin/bookings', { conversationId: 'conv-linh-1024', assignments });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  r = await call('POST', '/admin/bookings/GS-1023/cancel');
  assert.equal(r.status, 200, JSON.stringify(r.json));
  // conversations-customer.md: Linh declines the pending offer.
  r = await call(
    'POST',
    '/conversations/conv-linh-pending/proposal-answers',
    { proposalId: 'prop-linh-pending', decision: 'declined' },
    'linh',
  );
  assert.equal(r.status, 201, JSON.stringify(r.json));

  const notifications = await list(call);
  checkShape(notifications);
  const [declined, ...rest] = notifications;
  assert.match(declined.id, /^ntf-msg-/);
  assert.equal(declined.kind, 'proposalDeclined');
  assert.equal(declined.message, 'Nguyễn Thùy Linh đã từ chối giờ đề xuất ngày 24/10/2026.');
  assert.equal(declined.bookingCode, null);
  assert.equal(declined.conversationId, 'conv-linh-pending');
  assert.deepEqual(rest.slice(0, 5), [
    {
      id: 'ntf-pay-9003',
      kind: 'depositPaid',
      message: 'An đã thanh toán cọc 540.000đ cho booking GS-1023.',
      at: '2026-10-23T08:01:00+07:00',
      bookingCode: 'GS-1023',
      conversationId: null,
    },
    {
      id: 'ntf-pay-9002',
      kind: 'remainingPaid',
      message: 'An đã thanh toán phần còn lại 1.260.000đ cho booking GS-1022.',
      at: '2026-10-22T18:01:00+07:00',
      bookingCode: 'GS-1022',
      conversationId: null,
    },
    {
      id: 'ntf-previews-GS-1022',
      kind: 'previewsUploaded',
      message: 'Tuấn đã đăng 3 ảnh xem trước cho booking GS-1022.',
      at: '2026-10-22T16:32:00+07:00',
      bookingCode: 'GS-1022',
      conversationId: null,
    },
    {
      id: 'ntf-pay-9001',
      kind: 'depositPaid',
      message: 'An đã thanh toán cọc 540.000đ cho booking GS-1022.',
      at: '2026-10-22T08:01:00+07:00',
      bookingCode: 'GS-1022',
      conversationId: null,
    },
    {
      id: 'ntf-msg-linh-1024-3',
      kind: 'proposalAccepted',
      message: 'Nguyễn Thùy Linh đã đồng ý giờ đề xuất ngày 24/10/2026.',
      at: '2026-10-19T09:02:00+07:00',
      bookingCode: 'GS-1024',
      conversationId: 'conv-linh-1024',
    },
  ]);
  assert.ok(!notifications.some((n) => n.kind === 'conversationUnanswered'));
});

test('a failed deposit, then a paid one, change the list on the next request', async (t) => {
  const { call } = await startMock(t);
  let r = await call('POST', '/admin/bookings', { conversationId: 'conv-linh-1024', assignments });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  r = await call('POST', '/payments', { bookingCode: 'GS-1024', type: 'deposit' }, 'linh');
  assert.equal(r.status, 201, JSON.stringify(r.json));
  const failedId = r.json.payment.id;
  assert.ok(!(await list(call)).some((n) => n.id === 'ntf-' + failedId), 'pending gives nothing');
  r = await call('POST', `/payments/${failedId}/result`, { outcome: 'failure' }, 'linh');
  assert.equal(r.status, 402, JSON.stringify(r.json));
  r = await call('POST', '/payments', { bookingCode: 'GS-1024', type: 'deposit' }, 'linh');
  const paidId = r.json.payment.id;
  r = await call('POST', `/payments/${paidId}/result`, { outcome: 'success' }, 'linh');
  assert.equal(r.status, 200, JSON.stringify(r.json));

  const notifications = await list(call);
  checkShape(notifications);
  const byId = Object.fromEntries(notifications.map((n) => [n.id, n]));
  assert.equal(byId['ntf-' + failedId].kind, 'paymentFailed');
  assert.equal(
    byId['ntf-' + failedId].message,
    'Thanh toán cọc 540.000đ cho booking GS-1024 không thành công.',
  );
  assert.equal(byId['ntf-' + paidId].kind, 'depositPaid');
  assert.equal(
    byId['ntf-' + paidId].message,
    'Nguyễn Thùy Linh đã thanh toán cọc 540.000đ cho booking GS-1024.',
  );
});

test('403 for the other roles, 401 without a valid token', async (t) => {
  const { call } = await startMock(t);
  const forbidden = {
    error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
  };
  for (const user of ['linh', 'tuan', 'superadmin']) {
    const r = await call('GET', '/admin/notifications', undefined, user);
    assert.equal(r.status, 403, user);
    assert.deepEqual(r.json, forbidden);
  }
  const unauthenticated = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };
  for (const user of [null, 'nobody']) {
    const r = await call('GET', '/admin/notifications', undefined, user);
    assert.equal(r.status, 401, String(user));
    assert.deepEqual(r.json, unauthenticated);
  }
});

test('mode empty answers an empty list, mode error answers 500', async (t) => {
  const { call } = await startMock(t);
  assert.deepEqual(await list(call, '?mode=empty'), []);
  const r = await call('GET', '/admin/notifications?mode=error');
  assert.equal(r.status, 500);
  assert.deepEqual(r.json, {
    error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' },
  });
});
