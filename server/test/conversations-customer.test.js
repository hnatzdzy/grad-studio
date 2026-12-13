import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { proposeTime } from '../src/services/conversation-core.js';
import {
  seededTestDb,
  setBookingState,
  setConversationState,
  startTestServer,
  tokenFor,
} from './helpers/index.js';

// docs/api/conversations-customer.md, the parts that are decided: reading her threads, sending a
// text or a booking request (with the routing of *Which thread a message goes to*), and answering
// the current proposal. PO 36 (a booking request while a proposal is pending or agreed) is decided
// in the contract's *A booking request while a proposal is pending or agreed (PO 36)* and tested in
// R2-PO36-customer-endpoints.test.js; here only the rule that a `text` never accepts nor ends an
// agreement is.

// A fixed "now" for the server, so a new message has a known sentAt (later than every seed message).
const NOW = new Date('2026-10-23T14:00:00+07:00');
const NOW_ISO = '2026-10-23T14:00:00+07:00';
const INVALID = 'Dữ liệu chưa hợp lệ.';
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const BAD_ID = 'Mã hội thoại không hợp lệ.';
const NO_THREAD = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy hội thoại này.' } };
const FORBIDDEN = {
  error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
};
const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };

const SUMMARY_FIELDS = [
  'bookingCode',
  'conversationId',
  'currentProposal',
  'customerId',
  'customerName',
  'status',
];
const DETAIL_FIELDS = [...SUMMARY_FIELDS, 'messages'].sort();
// The snapshot every proposal carries (shared records). Admin's contract may add more fields
// (`resourceDetails`), so these are required, not the exact set.
const PROPOSAL_FIELDS = [
  'editedPhotos',
  'extras',
  'items',
  'makeupRequired',
  'package',
  'packageId',
  'price',
  'proposalId',
];
const keysOf = (o) => Object.keys(o).sort();
const last = (list) => list[list.length - 1];

const PENDING_ITEMS = [
  {
    label: 'Trang điểm',
    resources: ['staff:mai'],
    start: '2026-10-24T13:00:00+07:00',
    end: '2026-10-24T14:00:00+07:00',
  },
  {
    label: 'Chụp ảnh',
    resources: ['staff:tuan', 'room:phong-b'],
    start: '2026-10-24T14:00:00+07:00',
    end: '2026-10-24T16:00:00+07:00',
  },
];

const linh = () => tokenFor('linh');
const text = (t, conversationId) => ({
  kind: 'text',
  text: t,
  ...(conversationId === undefined ? {} : { conversationId }),
});
const premiumRequest = (conversationId, extra = {}) => ({
  kind: 'bookingRequest',
  text: 'Em muốn chụp tốt nghiệp có trang điểm lúc 09:00 ngày 31/10.',
  request: {
    packageId: 'pkg-tot-nghiep-premium',
    preferredStart: '2026-10-31T09:00:00+07:00',
    extras: ['Trang điểm'],
    ...extra,
  },
  ...(conversationId === undefined ? {} : { conversationId }),
});

describe('customer conversations', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => NOW });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  beforeEach(() => seed(db));

  const call = (method, path, options = {}) =>
    server.request(method, path, { token: linh(), ...options });
  const send = (body, options = {}) =>
    call('POST', '/api/conversations/messages', { body, ...options });
  const answer = (conversationId, body, options = {}) =>
    call('POST', `/api/conversations/${encodeURIComponent(conversationId)}/proposal-answers`, {
      body,
      ...options,
    });
  const detail = async (id, token = linh()) => {
    const res = await server.request('GET', `/api/conversations/${encodeURIComponent(id)}`, {
      token,
    });
    assert.equal(res.status, 200, res.text);
    return res.body.conversation;
  };

  // Everything a failed request must leave as it was.
  const snapshot = async () => ({
    messages: (await db.query('SELECT id, conversation_id FROM messages ORDER BY seq')).rows,
    conversations: (
      await db.query('SELECT id, status, current_proposal_id FROM conversations ORDER BY id')
    ).rows,
    proposals: (await db.query('SELECT id, status FROM proposals ORDER BY id')).rows,
  });
  const fieldsOf = (res) => res.body?.error?.details?.fields ?? {};
  const assertInvalid = (res, fields) => {
    assert.equal(res.status, 400, res.text);
    assert.equal(res.body.error.code, 'VALIDATION_FAILED');
    assert.equal(res.body.error.message, INVALID);
    for (const [field, message] of Object.entries(fields)) {
      assert.equal(fieldsOf(res)[field], message, `${field} in ${res.text}`);
    }
  };

  // Brings GS-1020 and its thread to the end of the story, as Nhận ảnh would.
  const finish1020 = async () => {
    await setBookingState(db, 'GS-1020', 'Hoàn thành');
    await setConversationState(db, 'conv-linh-1020', 'Hoàn thành');
  };

  describe('GET /api/conversations and /api/conversations/{conversationId}', () => {
    test('F3 Linh lists her three threads only, latest message first, as summaries', async () => {
      const res = await call('GET', '/api/conversations');
      assert.equal(res.status, 200, res.text);
      assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
      assert.deepEqual(keysOf(res.body), ['conversations']);
      const list = res.body.conversations;
      assert.deepEqual(
        list.map((c) => c.conversationId),
        ['conv-linh-1024', 'conv-linh-pending', 'conv-linh-1020'],
      );
      for (const c of list) {
        assert.deepEqual(keysOf(c), SUMMARY_FIELDS, c.conversationId);
        assert.equal(c.customerId, 'u-linh');
        assert.equal(c.customerName, 'Nguyễn Thùy Linh');
      }
      const [booked, pending, old] = list;
      assert.equal(booked.status, 'Đã chốt lịch');
      assert.equal(booked.bookingCode, 'GS-1024');
      assert.equal(booked.currentProposal.proposalId, 'prop-linh-afternoon');
      assert.equal(booked.currentProposal.status, 'accepted');
      assert.equal(pending.status, 'Đang tư vấn');
      assert.equal(pending.bookingCode, null);
      assert.equal(pending.currentProposal.proposalId, 'prop-linh-pending');
      assert.equal(pending.currentProposal.status, 'pending');
      assert.equal(old.status, 'Đã chốt lịch');
      assert.equal(old.bookingCode, 'GS-1020');
      assert.equal(old.currentProposal.status, 'accepted');
    });

    test('F3 another customer sees only her own thread, without a proposal', async () => {
      const res = await call('GET', '/api/conversations', { token: tokenFor('customer2') });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body, {
        conversations: [
          {
            conversationId: 'conv-customer2-question',
            customerId: 'u-customer2',
            customerName: 'Khách demo 2',
            status: 'Đang tư vấn',
            currentProposal: null,
            bookingCode: null,
          },
        ],
      });
    });

    test('F3 the list follows the latest message', async () => {
      const sent = await send(text('Studio gửi giúp em hóa đơn ạ.', 'conv-linh-1020'));
      assert.equal(sent.status, 201, sent.text);
      const res = await call('GET', '/api/conversations');
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(
        res.body.conversations.map((c) => c.conversationId),
        ['conv-linh-1020', 'conv-linh-1024', 'conv-linh-pending'],
      );
    });

    test('F3 the detail has the summary and every message oldest first, with its kind fields', async () => {
      const res = await call('GET', '/api/conversations/conv-linh-pending');
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(keysOf(res.body), ['conversation']);
      const c = res.body.conversation;
      assert.deepEqual(keysOf(c), DETAIL_FIELDS);
      assert.equal(c.conversationId, 'conv-linh-pending');
      assert.equal(c.status, 'Đang tư vấn');
      assert.equal(c.bookingCode, null);
      for (const field of [...PROPOSAL_FIELDS, 'status']) {
        assert.ok(field in c.currentProposal, `currentProposal.${field}`);
      }
      assert.equal(c.currentProposal.status, 'pending');
      assert.equal(c.currentProposal.price, 1800000);
      assert.equal(c.currentProposal.editedPhotos, 30);
      assert.deepEqual(c.currentProposal.items, PENDING_ITEMS);

      assert.equal(c.messages.length, 2);
      const [request, proposal] = c.messages;
      assert.deepEqual(request, {
        messageId: 'msg-linh-pending-1',
        senderId: 'u-linh',
        sentAt: '2026-10-18T09:00:00+07:00',
        kind: 'bookingRequest',
        text: 'Em muốn chụp tốt nghiệp có trang điểm lúc 09:00 ngày 24/10.',
        request: {
          packageId: 'pkg-tot-nghiep-premium',
          package: 'Gói Tốt nghiệp Premium',
          shootType: 'Tốt nghiệp cá nhân',
          preferredStart: '2026-10-24T09:00:00+07:00',
          extras: ['Trang điểm'],
        },
      });
      for (const field of [...PROPOSAL_FIELDS, 'messageId', 'senderId', 'sentAt', 'kind', 'text']) {
        assert.ok(field in proposal, `proposal message ${field}`);
      }
      assert.equal(proposal.messageId, 'msg-linh-pending-2');
      assert.equal(proposal.senderId, 'u-thao');
      assert.equal(proposal.kind, 'proposal');
      assert.equal(proposal.proposalId, 'prop-linh-pending');
      // A proposal message carries the same snapshot as currentProposal.
      for (const field of PROPOSAL_FIELDS) {
        assert.deepEqual(proposal[field], c.currentProposal[field], field);
      }
    });

    test('F3 no token or a bad token is 401, another role is 403, for the list and a detail', async () => {
      const ok = await call('GET', '/api/conversations/conv-linh-pending');
      assert.equal(ok.status, 200, ok.text);
      for (const path of ['/api/conversations', '/api/conversations/conv-linh-pending']) {
        for (const headers of [
          {},
          { Authorization: 'Bearer not-a-token' },
          { Authorization: `Bearer ${tokenFor('linh', { expiresIn: -60 })}` },
        ]) {
          const res = await server.request('GET', path, { headers });
          assert.equal(res.status, 401, `${path} ${JSON.stringify(headers)}: ${res.text}`);
          assert.deepEqual(res.body, UNAUTHENTICATED);
        }
        for (const name of ['thao', 'mai', 'superadmin']) {
          const res = await call('GET', path, { token: tokenFor(name) });
          assert.equal(res.status, 403, `${path} as ${name}: ${res.text}`);
          assert.deepEqual(res.body, FORBIDDEN);
        }
      }
    });

    test('F3 a detail: 404 for no thread, 403 for another customer, 400 for an invalid ID, in that order', async () => {
      const ok = await call('GET', '/api/conversations/conv-linh-pending');
      assert.equal(ok.status, 200, ok.text);

      const missing = await call('GET', '/api/conversations/conv-khong-co');
      assert.equal(missing.status, 404, missing.text);
      assert.deepEqual(missing.body, NO_THREAD);

      const foreign = await call('GET', '/api/conversations/conv-first-reply');
      assert.equal(foreign.status, 403, foreign.text);
      assert.deepEqual(foreign.body, FORBIDDEN);
      const own = await call('GET', '/api/conversations/conv-customer2-question', {
        token: tokenFor('customer2'),
      });
      assert.equal(own.status, 200, own.text);
      const linhsAsOther = await call('GET', '/api/conversations/conv-linh-pending', {
        token: tokenFor('customer2'),
      });
      assert.equal(linhsAsOther.status, 403, linhsAsOther.text);

      // A valid ID is looked up exactly as sent: not trimmed.
      const spaced = await call('GET', '/api/conversations/%20conv-linh-pending');
      assert.equal(spaced.status, 404, spaced.text);
      assert.deepEqual(spaced.body, NO_THREAD);

      for (const path of [
        `/api/conversations/conv-${'x'.repeat(96)}`, // 101 characters, no such thread: 400 first
        '/api/conversations/%20%20',
        '/api/conversations/%E0%A4%A',
      ]) {
        const res = await call('GET', path);
        assertInvalid(res, { conversationId: BAD_ID });
      }
    });

    test('F3 a query parameter other than mode is refused; mode changes nothing on the server', async () => {
      const plain = await call('GET', '/api/conversations');
      assert.equal(plain.status, 200, plain.text);
      const mode = await call('GET', '/api/conversations?mode=empty');
      assert.equal(mode.status, 200, mode.text);
      assert.deepEqual(mode.body, plain.body);
      for (const path of [
        '/api/conversations?status=Hoàn%20thành',
        '/api/conversations/conv-linh-pending?page=2',
      ]) {
        const res = await call('GET', path);
        assert.equal(res.status, 400, `${path}: ${res.text}`);
        assert.equal(res.body.error.code, 'VALIDATION_FAILED');
      }
    });
  });

  describe('POST /api/conversations/messages', () => {
    test('F3 a text in a thread of hers is added last, stored, and read back', async () => {
      const before = await detail('conv-linh-pending');
      const res = await send(
        text('  Em muốn hỏi studio có chỗ gửi xe không ạ?  ', 'conv-linh-pending'),
      );
      assert.equal(res.status, 201, res.text);
      assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
      const c = res.body.conversation;
      assert.deepEqual(keysOf(c), DETAIL_FIELDS);
      assert.equal(c.conversationId, 'conv-linh-pending');
      assert.equal(c.messages.length, before.messages.length + 1);
      assert.deepEqual(c.messages.slice(0, -1), before.messages);
      const added = last(c.messages);
      assert.deepEqual(keysOf(added), ['kind', 'messageId', 'senderId', 'sentAt', 'text']);
      assert.equal(added.kind, 'text');
      assert.equal(added.senderId, 'u-linh');
      assert.equal(added.sentAt, NOW_ISO);
      assert.equal(added.text, 'Em muốn hỏi studio có chỗ gửi xe không ạ?');
      assert.match(added.messageId, /^msg-[a-z0-9-]+$/);
      // Status, proposal and booking are unchanged.
      assert.equal(c.status, before.status);
      assert.deepEqual(c.currentProposal, before.currentProposal);
      assert.equal(c.bookingCode, null);

      const row = (
        await db.query(
          'SELECT conversation_id, sender_id, kind, text, request FROM messages WHERE id = $1',
          [added.messageId],
        )
      ).rows[0];
      assert.deepEqual(row, {
        conversation_id: 'conv-linh-pending',
        sender_id: 'u-linh',
        kind: 'text',
        text: 'Em muốn hỏi studio có chỗ gửi xe không ạ?',
        request: null,
      });
      assert.deepEqual(await detail('conv-linh-pending'), c);
    });

    test('F3 a booking request: the server adds the package name and shoot type, and stores it', async () => {
      const res = await send(premiumRequest('conv-linh-pending'));
      assert.equal(res.status, 201, res.text);
      const added = last(res.body.conversation.messages);
      assert.deepEqual(keysOf(added), [
        'kind',
        'messageId',
        'request',
        'senderId',
        'sentAt',
        'text',
      ]);
      assert.equal(added.kind, 'bookingRequest');
      assert.equal(added.senderId, 'u-linh');
      assert.equal(added.sentAt, NOW_ISO);
      assert.deepEqual(added.request, {
        packageId: 'pkg-tot-nghiep-premium',
        package: 'Gói Tốt nghiệp Premium',
        shootType: 'Tốt nghiệp cá nhân',
        preferredStart: '2026-10-31T09:00:00+07:00',
        extras: ['Trang điểm'],
      });
      const row = (
        await db.query('SELECT conversation_id, kind, request FROM messages WHERE id = $1', [
          added.messageId,
        ])
      ).rows[0];
      assert.equal(row.conversation_id, 'conv-linh-pending');
      assert.equal(row.kind, 'bookingRequest');
      assert.deepEqual(row.request, added.request);
      assert.deepEqual(last((await detail('conv-linh-pending')).messages), added);
    });

    test('F3 a per-person request keeps its head count; one without a package keeps her shoot type', async () => {
      const perPerson = await send({
        kind: 'bookingRequest',
        conversationId: 'conv-linh-pending',
        text: 'Lớp em 40 bạn muốn chụp kỷ yếu.',
        request: {
          packageId: 'pkg-ky-yeu',
          preferredStart: '2026-11-07T08:00:00+07:00',
          extras: ['Thuê áo dài'],
          headcount: 40,
        },
      });
      assert.equal(perPerson.status, 201, perPerson.text);
      assert.deepEqual(last(perPerson.body.conversation.messages).request, {
        packageId: 'pkg-ky-yeu',
        package: 'Gói Kỷ yếu lớp',
        shootType: 'Kỷ yếu lớp',
        preferredStart: '2026-11-07T08:00:00+07:00',
        extras: ['Thuê áo dài'],
        headcount: 40,
      });

      const noPackage = await send({
        kind: 'bookingRequest',
        conversationId: 'conv-linh-pending',
        text: 'Lớp em muốn chụp kỷ yếu khoảng 40 bạn, sáng 07/11 ạ.',
        request: {
          packageId: null,
          shootType: 'Kỷ yếu lớp',
          preferredStart: '2026-11-07T08:00:00+07:00',
          extras: [],
          headcount: 40,
        },
      });
      assert.equal(noPackage.status, 201, noPackage.text);
      assert.deepEqual(last(noPackage.body.conversation.messages).request, {
        packageId: null,
        package: null,
        shootType: 'Kỷ yếu lớp',
        preferredStart: '2026-11-07T08:00:00+07:00',
        extras: [],
        headcount: 40,
      });

      const noCount = await send({
        kind: 'bookingRequest',
        text: 'Em muốn chụp chân dung, chưa chọn gói.',
        request: {
          packageId: null,
          shootType: 'Chân dung',
          preferredStart: '2026-11-08T09:00:00+07:00',
          extras: [],
        },
      });
      assert.equal(noCount.status, 201, noCount.text);
      assert.deepEqual(last(noCount.body.conversation.messages).request, {
        packageId: null,
        package: null,
        shootType: 'Chân dung',
        preferredStart: '2026-11-08T09:00:00+07:00',
        extras: [],
      });
    });

    test('F3 a past or today preferred time is accepted: it is a wish, not a schedule', async () => {
      for (const preferredStart of ['2026-10-01T07:00:00+07:00', '2026-10-23T14:00:00+07:00']) {
        const res = await send({
          kind: 'bookingRequest',
          conversationId: 'conv-linh-pending',
          text: 'Em hỏi thử giờ này.',
          request: { packageId: 'pkg-chan-dung-cv', preferredStart, extras: [] },
        });
        assert.equal(res.status, 201, `${preferredStart}: ${res.text}`);
      }
    });

    describe('which thread a message goes to', () => {
      test('F3 with an open thread: the services page, a booked thread and a finished thread', async () => {
        await finish1020();
        const cases = [
          ['text, services page', text('Studio mở cửa mấy giờ ạ?'), 'conv-linh-pending'],
          ['booking request, services page', premiumRequest(), 'conv-linh-pending'],
          [
            'text in the booked thread stays there',
            text('Em muốn hỏi studio có chỗ gửi xe không ạ?', 'conv-linh-1024'),
            'conv-linh-1024',
          ],
          [
            'booking request from the booked thread',
            premiumRequest('conv-linh-1024'),
            'conv-linh-pending',
          ],
          [
            'booking request in the open thread',
            premiumRequest('conv-linh-pending'),
            'conv-linh-pending',
          ],
          [
            'text from the finished thread',
            text('Em muốn chụp thêm ạ.', 'conv-linh-1020'),
            'conv-linh-pending',
          ],
          [
            'booking request from the finished thread',
            premiumRequest('conv-linh-1020'),
            'conv-linh-pending',
          ],
        ];
        const finished = await detail('conv-linh-1020');
        const booked = await detail('conv-linh-1024');
        for (const [name, body, expected] of cases) {
          const before = await detail(expected);
          const res = await send(body);
          assert.equal(res.status, 201, `${name}: ${res.text}`);
          const c = res.body.conversation;
          assert.equal(c.conversationId, expected, name);
          assert.equal(c.messages.length, before.messages.length + 1, name);
          assert.equal(last(c.messages).kind, body.kind, name);
          assert.equal(last(c.messages).text, body.text, name);
          assert.equal(c.bookingCode, before.bookingCode, name);
          // A text never moves the receiving thread's status or proposal. What a booking request
          // does to a pending or accepted proposal is PO 36, asserted in
          // R2-PO36-customer-endpoints.test.js, not here.
          if (body.kind === 'text') {
            assert.equal(c.status, before.status, name);
            assert.deepEqual(c.currentProposal, before.currentProposal, name);
          }
        }
        // The finished thread is read only; the booked one got only its own text.
        assert.deepEqual(await detail('conv-linh-1020'), finished);
        const bookedAfter = await detail('conv-linh-1024');
        assert.equal(bookedAfter.messages.length, booked.messages.length + 1);
        assert.equal(last(bookedAfter.messages).kind, 'text');
        const count = await db.query(
          "SELECT count(*)::int AS n FROM conversations WHERE customer_id = 'u-linh'",
        );
        assert.equal(count.rows[0].n, 3, 'no new thread while she has an open one');
      });

      test('F3 without an open thread: a text from the services page joins the latest unfinished thread', async () => {
        await finish1020();
        await setConversationState(db, 'conv-linh-pending', 'Hoàn thành');
        const res = await send(text('Studio cho em hỏi lịch ạ.'));
        assert.equal(res.status, 201, res.text);
        // conv-linh-1024 (19/10) has a later message than conv-linh-1020 (finished anyway).
        assert.equal(res.body.conversation.conversationId, 'conv-linh-1024');
      });

      test('F3 without an open thread: a booking request opens a new thread, then it is the open one', async () => {
        await finish1020();
        await setConversationState(db, 'conv-linh-pending', 'Hoàn thành');
        const res = await send(premiumRequest());
        assert.equal(res.status, 201, res.text);
        const c = res.body.conversation;
        assert.ok(
          !['conv-linh-1024', 'conv-linh-pending', 'conv-linh-1020'].includes(c.conversationId),
          c.conversationId,
        );
        assert.match(c.conversationId, /^conv-[a-z0-9-]+$/);
        assert.equal(c.customerId, 'u-linh');
        assert.equal(c.customerName, 'Nguyễn Thùy Linh');
        assert.equal(c.status, 'Chưa trả lời');
        assert.equal(c.currentProposal, null);
        assert.equal(c.bookingCode, null);
        assert.equal(c.messages.length, 1);
        assert.equal(c.messages[0].kind, 'bookingRequest');

        const row = (
          await db.query(
            'SELECT customer_id, status, current_proposal_id FROM conversations WHERE id = $1',
            [c.conversationId],
          )
        ).rows[0];
        assert.deepEqual(row, {
          customer_id: 'u-linh',
          status: 'Chưa trả lời',
          current_proposal_id: null,
        });
        assert.deepEqual(await detail(c.conversationId), c);

        // From the booked thread, a booking request now goes to that new open thread.
        const next = await send(premiumRequest('conv-linh-1024'));
        assert.equal(next.status, 201, next.text);
        assert.equal(next.body.conversation.conversationId, c.conversationId);
        assert.equal(next.body.conversation.messages.length, 2);
      });

      test('F3 without an open thread: a message from a finished thread opens a new thread, never a booked one', async () => {
        await finish1020();
        await setConversationState(db, 'conv-linh-pending', 'Hoàn thành');
        const booked = await detail('conv-linh-1024');
        const first = await send(text('Em muốn chụp thêm ạ.', 'conv-linh-1020'));
        assert.equal(first.status, 201, first.text);
        const id = first.body.conversation.conversationId;
        assert.ok(!['conv-linh-1024', 'conv-linh-pending', 'conv-linh-1020'].includes(id), id);
        assert.equal(first.body.conversation.status, 'Chưa trả lời');
        assert.deepEqual(await detail('conv-linh-1024'), booked);

        const second = await send(text('Em gửi thêm ảnh mẫu ạ.', 'conv-linh-1020'));
        assert.equal(second.status, 201, second.text);
        assert.equal(second.body.conversation.conversationId, id);
        assert.equal(second.body.conversation.messages.length, 2);
      });

      test('F3 a customer with no unfinished thread gets a new thread for a text', async () => {
        await setConversationState(db, 'conv-customer2-question', 'Hoàn thành');
        const res = await send(text('Em muốn hỏi giá chụp chân dung ạ.'), {
          token: tokenFor('customer2'),
        });
        assert.equal(res.status, 201, res.text);
        const c = res.body.conversation;
        assert.notEqual(c.conversationId, 'conv-customer2-question');
        assert.equal(c.customerId, 'u-customer2');
        assert.equal(c.status, 'Chưa trả lời');
        assert.equal(c.messages.length, 1);
      });
    });

    describe('refusals change nothing', () => {
      test('F3 401 and 403 before anything else', async () => {
        const ok = await send(text('Em chào studio.', 'conv-linh-pending'));
        assert.equal(ok.status, 201, ok.text);
        const state = await snapshot();
        for (const headers of [{}, { Authorization: 'Bearer not-a-token' }]) {
          const res = await server.request('POST', '/api/conversations/messages', {
            headers,
            body: text('Em chào studio.'),
          });
          assert.equal(res.status, 401, res.text);
          assert.deepEqual(res.body, UNAUTHENTICATED);
        }
        const admin = await send(text('Em chào studio.'), { token: tokenFor('thao') });
        assert.equal(admin.status, 403, admin.text);
        assert.deepEqual(admin.body, FORBIDDEN);
        assert.deepEqual(await snapshot(), state);
      });

      test('F3 each wrong field gets its message, together, and nothing is added', async () => {
        const ok = await send(premiumRequest('conv-linh-pending'));
        assert.equal(ok.status, 201, ok.text);
        const state = await snapshot();
        const long = (n) => 'a'.repeat(n);
        const cases = [
          [{ text: 'x' }, { kind: 'Loại tin nhắn không hợp lệ.' }],
          [{ kind: 'proposal', text: 'x' }, { kind: 'Loại tin nhắn không hợp lệ.' }],
          [{ kind: 'text' }, { text: 'Nhập nội dung tin nhắn.' }],
          [{ kind: 'text', text: '   ' }, { text: 'Nhập nội dung tin nhắn.' }],
          [{ kind: 'text', text: long(2001) }, { text: 'Tin nhắn tối đa 2000 ký tự.' }],
          [{ kind: 'text', text: 'x', conversationId: null }, { conversationId: BAD_ID }],
          [{ kind: 'text', text: 'x', conversationId: 42 }, { conversationId: BAD_ID }],
          [{ kind: 'text', text: 'x', conversationId: '   ' }, { conversationId: BAD_ID }],
          [
            { kind: 'text', text: 'x', conversationId: `c${long(100)}` },
            { conversationId: BAD_ID },
          ],
          [{ kind: 'text', text: 'x', price: 1 }, { price: UNSUPPORTED }],
          [{ kind: 'text', text: 'x', customerId: 'u-an' }, { customerId: UNSUPPORTED }],
          [{ kind: 'text', text: 'x', status: 'Hoàn thành' }, { status: UNSUPPORTED }],
          [{ kind: 'bookingRequest', text: 'x' }, { request: 'Nhập thông tin yêu cầu đặt lịch.' }],
          [
            { kind: 'bookingRequest', text: 'x', request: [] },
            { request: 'Nhập thông tin yêu cầu đặt lịch.' },
          ],
          // Two wrong fields answer together.
          [
            { kind: 'text', text: '', conversationId: '' },
            { text: 'Nhập nội dung tin nhắn.', conversationId: BAD_ID },
          ],
        ];
        for (const [body, fields] of cases) {
          assertInvalid(await send(body), fields);
        }
        // A request object with a text message is refused on that field.
        const withText = await send({ ...text('x'), request: premiumRequest().request });
        assert.equal(withText.status, 400, withText.text);
        assert.ok('request' in fieldsOf(withText), withText.text);
        assert.deepEqual(await snapshot(), state);
      });

      test('F3 each wrong field of a booking request gets its message, and nothing is added', async () => {
        const ok = await send(premiumRequest('conv-linh-pending'));
        assert.equal(ok.status, 201, ok.text);
        const state = await snapshot();
        const req = (request) => ({ kind: 'bookingRequest', text: 'Em muốn đặt lịch.', request });
        const premium = {
          packageId: 'pkg-tot-nghiep-premium',
          preferredStart: '2026-10-31T09:00:00+07:00',
          extras: [],
        };
        const ky = {
          packageId: 'pkg-ky-yeu',
          preferredStart: '2026-11-07T08:00:00+07:00',
          extras: [],
        };
        const none = {
          packageId: null,
          shootType: 'Kỷ yếu lớp',
          preferredStart: '2026-11-07T08:00:00+07:00',
          extras: [],
        };
        const omit = (o, key) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));
        const PACKAGE = 'Chọn gói chụp có trong danh mục.';
        const SHOOT = 'Nhập loại buổi chụp (tối đa 100 ký tự).';
        const START = 'Chọn ngày giờ mong muốn.';
        const EXTRAS = 'Dịch vụ thêm không hợp lệ.';
        const COUNT = 'Nhập số người nguyên từ 1 đến 100.';
        const cases = [
          [omit(premium, 'packageId'), { 'request.packageId': PACKAGE }],
          [{ ...premium, packageId: 'pkg-khong-co' }, { 'request.packageId': PACKAGE }],
          [omit(none, 'shootType'), { 'request.shootType': SHOOT }],
          [{ ...none, shootType: '  ' }, { 'request.shootType': SHOOT }],
          [{ ...none, shootType: 'a'.repeat(101) }, { 'request.shootType': SHOOT }],
          [{ ...premium, shootType: 'Tốt nghiệp' }, { 'request.shootType': UNSUPPORTED }],
          [omit(premium, 'preferredStart'), { 'request.preferredStart': START }],
          [{ ...premium, preferredStart: '2026-10-31 09:00' }, { 'request.preferredStart': START }],
          [
            { ...premium, preferredStart: '2026-10-31T09:00:00Z' },
            { 'request.preferredStart': START },
          ],
          [
            { ...premium, preferredStart: '2026-10-31T09:00:00' },
            { 'request.preferredStart': START },
          ],
          [omit(premium, 'extras'), { 'request.extras': EXTRAS }],
          [{ ...premium, extras: 'Trang điểm' }, { 'request.extras': EXTRAS }],
          [{ ...premium, extras: ['Chụp flycam'] }, { 'request.extras': EXTRAS }],
          [{ ...premium, extras: ['Trang điểm', 'Trang điểm'] }, { 'request.extras': EXTRAS }],
          [ky, { 'request.headcount': COUNT }],
          [{ ...ky, headcount: 0 }, { 'request.headcount': COUNT }],
          [{ ...ky, headcount: 101 }, { 'request.headcount': COUNT }],
          [{ ...ky, headcount: 2.5 }, { 'request.headcount': COUNT }],
          [{ ...ky, headcount: '40' }, { 'request.headcount': COUNT }],
          [{ ...none, headcount: 0 }, { 'request.headcount': COUNT }],
          [
            { ...premium, headcount: 3 },
            { 'request.headcount': 'Gói cố định không nhận số người.' },
          ],
          [{ ...premium, package: 'Gói rẻ' }, { 'request.package': UNSUPPORTED }],
          [{ ...premium, price: 1 }, { 'request.price': UNSUPPORTED }],
          // The contract's example: three fields refused together.
          [
            { ...premium, preferredStart: '2026-10-31 09:00', headcount: 3, price: 1 },
            {
              'request.preferredStart': START,
              'request.headcount': 'Gói cố định không nhận số người.',
              'request.price': UNSUPPORTED,
            },
          ],
        ];
        for (const [request, fields] of cases) {
          assertInvalid(await send(req(request)), fields);
        }
        assert.deepEqual(await snapshot(), state);
        // Extras are checked against the shared list, not the package's own list.
        const shared = await send(req({ ...premium, extras: ['Thuê áo dài'] }));
        assert.equal(shared.status, 201, shared.text);
        const afterShared = await snapshot();
        assert.equal(afterShared.messages.length, state.messages.length + 1);
      });

      test('F3 broken JSON is 400 and adds nothing', async () => {
        // The same request with a valid body is accepted, so the 400 is not the app's default.
        const ok = await send(text('Em chào studio.', 'conv-linh-pending'));
        assert.equal(ok.status, 201, ok.text);
        const state = await snapshot();
        const res = await server.request('POST', '/api/conversations/messages', {
          token: linh(),
          rawBody: '{ "kind": "text", ',
          headers: { 'Content-Type': 'application/json' },
        });
        assert.equal(res.status, 400, res.text);
        assert.deepEqual(res.body.error.code, 'VALIDATION_FAILED');
        assert.equal(res.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
        assert.deepEqual(await snapshot(), state);
      });

      test('F3 400 before 404 before 403 for the thread in the body, and nothing is added', async () => {
        const ok = await send(text('Em chào studio.', 'conv-linh-pending'));
        assert.equal(ok.status, 201, ok.text);
        const state = await snapshot();

        const invalidAndMissing = await send({
          kind: 'text',
          text: '',
          conversationId: 'conv-khong-co',
        });
        assertInvalid(invalidAndMissing, { text: 'Nhập nội dung tin nhắn.' });
        const invalidAndForeign = await send({
          kind: 'text',
          text: '',
          conversationId: 'conv-first-reply',
        });
        assertInvalid(invalidAndForeign, { text: 'Nhập nội dung tin nhắn.' });

        const missing = await send(text('Em chào studio.', 'conv-khong-co'));
        assert.equal(missing.status, 404, missing.text);
        assert.deepEqual(missing.body, NO_THREAD);
        // Looked up exactly as sent, not trimmed.
        const spaced = await send(text('Em chào studio.', ' conv-linh-pending'));
        assert.equal(spaced.status, 404, spaced.text);

        for (const conversationId of ['conv-first-reply', 'conv-customer2-question']) {
          const res = await send(text('Em chào studio.', conversationId));
          assert.equal(res.status, 403, `${conversationId}: ${res.text}`);
          assert.deepEqual(res.body, FORBIDDEN);
          const req = await send(premiumRequest(conversationId));
          assert.equal(req.status, 403, `${conversationId}: ${req.text}`);
        }
        const unknownQuery = await call('POST', '/api/conversations/messages?draft=1', {
          body: text('Em chào studio.', 'conv-linh-pending'),
        });
        assert.equal(unknownQuery.status, 400, unknownQuery.text);
        assert.deepEqual(await snapshot(), state);
      });
    });

    describe('a text changes no agreement (PO 36)', () => {
      test('F3 "em đồng ý" does not accept a pending proposal', async () => {
        const res = await send(text('Dạ em đồng ý ạ.', 'conv-linh-pending'));
        assert.equal(res.status, 201, res.text);
        const c = res.body.conversation;
        assert.equal(c.status, 'Đang tư vấn');
        assert.equal(c.currentProposal.proposalId, 'prop-linh-pending');
        assert.equal(c.currentProposal.status, 'pending');
        const row = (
          await db.query('SELECT status FROM proposals WHERE id = $1', ['prop-linh-pending'])
        ).rows[0];
        assert.equal(row.status, 'pending');
      });

      test('F3 asking for another time in a text does not end an accepted proposal', async () => {
        const accepted = await answer('conv-linh-pending', {
          proposalId: 'prop-linh-pending',
          decision: 'accepted',
        });
        assert.equal(accepted.status, 201, accepted.text);
        const res = await send(text('Em muốn đổi sang 09:00 được không ạ?', 'conv-linh-pending'));
        assert.equal(res.status, 201, res.text);
        const c = res.body.conversation;
        assert.equal(c.conversationId, 'conv-linh-pending');
        assert.equal(c.status, 'Đã chốt lịch');
        assert.equal(c.currentProposal.status, 'accepted');
        const rows = (
          await db.query(
            `SELECT c.status, p.status AS proposal FROM conversations c
             JOIN proposals p ON p.id = c.current_proposal_id WHERE c.id = $1`,
            ['conv-linh-pending'],
          )
        ).rows[0];
        assert.deepEqual(rows, { status: 'Đã chốt lịch', proposal: 'accepted' });
      });
    });
  });

  describe('POST /api/conversations/{conversationId}/proposal-answers', () => {
    const answersFor = async (proposalId) =>
      (
        await db.query(
          "SELECT id, decision FROM messages WHERE kind = 'proposalAnswer' AND proposal_id = $1",
          [proposalId],
        )
      ).rows;

    test('F6 accepting the pending proposal: Đã chốt lịch, accepted, a proposalAnswer message, stored', async () => {
      const before = await detail('conv-linh-pending');
      const res = await answer('conv-linh-pending', {
        proposalId: 'prop-linh-pending',
        decision: 'accepted',
      });
      assert.equal(res.status, 201, res.text);
      const c = res.body.conversation;
      assert.deepEqual(keysOf(c), DETAIL_FIELDS);
      assert.equal(c.conversationId, 'conv-linh-pending');
      assert.equal(c.status, 'Đã chốt lịch');
      assert.equal(c.bookingCode, null);
      assert.equal(c.currentProposal.proposalId, 'prop-linh-pending');
      assert.equal(c.currentProposal.status, 'accepted');
      assert.deepEqual(c.messages.slice(0, -1), before.messages);
      const added = last(c.messages);
      assert.deepEqual(keysOf(added), [
        'decision',
        'kind',
        'messageId',
        'proposalId',
        'senderId',
        'sentAt',
        'text',
      ]);
      assert.equal(added.kind, 'proposalAnswer');
      assert.equal(added.senderId, 'u-linh');
      assert.equal(added.sentAt, NOW_ISO);
      assert.equal(added.text, 'Đã đồng ý lịch đề xuất.');
      assert.equal(added.proposalId, 'prop-linh-pending');
      assert.equal(added.decision, 'accepted');

      const row = (
        await db.query(
          `SELECT c.status, p.status AS proposal, p.answered_at IS NOT NULL AS answered
           FROM conversations c JOIN proposals p ON p.id = c.current_proposal_id WHERE c.id = $1`,
          ['conv-linh-pending'],
        )
      ).rows[0];
      assert.deepEqual(row, { status: 'Đã chốt lịch', proposal: 'accepted', answered: true });
      assert.deepEqual(await answersFor('prop-linh-pending'), [
        { id: added.messageId, decision: 'accepted' },
      ]);
      assert.deepEqual(await detail('conv-linh-pending'), c);
    });

    test('F6 declining keeps Đang tư vấn; answering again is 409 and adds no second answer', async () => {
      const res = await answer('conv-linh-pending', {
        proposalId: 'prop-linh-pending',
        decision: 'declined',
      });
      assert.equal(res.status, 201, res.text);
      const c = res.body.conversation;
      assert.equal(c.status, 'Đang tư vấn');
      assert.equal(c.currentProposal.status, 'declined');
      assert.equal(last(c.messages).text, 'Đã từ chối lịch đề xuất.');
      assert.equal(last(c.messages).decision, 'declined');
      const state = await snapshot();

      for (const decision of ['accepted', 'declined']) {
        const again = await answer('conv-linh-pending', {
          proposalId: 'prop-linh-pending',
          decision,
        });
        assert.equal(again.status, 409, again.text);
        assert.deepEqual(again.body, {
          error: { code: 'INVALID_STATUS', message: 'Bạn đã trả lời đề xuất này.' },
        });
      }
      assert.deepEqual(await snapshot(), state);
      assert.equal((await answersFor('prop-linh-pending')).length, 1);
    });

    test('F6 two answers sent at the same time: one succeeds, one is 409, one answer is stored', async () => {
      const [a, b] = await Promise.all([
        answer('conv-linh-pending', { proposalId: 'prop-linh-pending', decision: 'accepted' }),
        answer('conv-linh-pending', { proposalId: 'prop-linh-pending', decision: 'declined' }),
      ]);
      assert.deepEqual([a.status, b.status].sort(), [201, 409], `${a.text} ${b.text}`);
      const stored = await answersFor('prop-linh-pending');
      assert.equal(stored.length, 1);
      const winner = a.status === 201 ? a : b;
      assert.equal(stored[0].decision, last(winner.body.conversation.messages).decision);
    });

    test('F6 a replaced proposal is 409; the new one can be answered', async () => {
      // A new proposal through the shared core function, as Admin's endpoint will send it.
      const { proposalId } = await proposeTime(
        { db, now: () => NOW, user: { id: 'u-thao', role: 'admin' } },
        'conv-linh-pending',
        {
          packageId: 'pkg-tot-nghiep-premium',
          items: PENDING_ITEMS.map((it) => ({
            ...it,
            start: it.start.replace('2026-10-24', '2026-10-28'),
            end: it.end.replace('2026-10-24', '2026-10-28'),
          })),
        },
      );
      const state = await snapshot();
      const stale = await answer('conv-linh-pending', {
        proposalId: 'prop-linh-pending',
        decision: 'accepted',
      });
      assert.equal(stale.status, 409, stale.text);
      assert.deepEqual(stale.body, {
        error: { code: 'INVALID_STATUS', message: 'Đề xuất này đã được thay bằng đề xuất mới.' },
      });
      assert.deepEqual(await snapshot(), state);

      const fresh = await answer('conv-linh-pending', { proposalId, decision: 'accepted' });
      assert.equal(fresh.status, 201, fresh.text);
      assert.equal(fresh.body.conversation.currentProposal.proposalId, proposalId);
      assert.equal(fresh.body.conversation.status, 'Đã chốt lịch');
    });

    test('F6 a booked or finished thread cannot answer a proposal any more', async () => {
      const ok = await answer('conv-linh-pending', {
        proposalId: 'prop-linh-pending',
        decision: 'accepted',
      });
      assert.equal(ok.status, 201, ok.text);
      await finish1020();
      const state = await snapshot();
      for (const [id, proposalId] of [
        ['conv-linh-1024', 'prop-linh-afternoon'],
        ['conv-linh-1020', 'prop-linh-1020'],
      ]) {
        const res = await answer(id, { proposalId, decision: 'declined' });
        assert.equal(res.status, 409, `${id}: ${res.text}`);
        assert.deepEqual(res.body, {
          error: {
            code: 'INVALID_STATUS',
            message: 'Hội thoại này đã có booking, không thể trả lời đề xuất.',
          },
        });
      }
      assert.deepEqual(await snapshot(), state);
    });

    test('F6 a proposal not in the thread is 404; no thread 404; another customer 403', async () => {
      // The owner can answer her proposal: the refusals below are not the app's default answers.
      const ok = await answer('conv-linh-pending', {
        proposalId: 'prop-linh-pending',
        decision: 'accepted',
      });
      assert.equal(ok.status, 201, ok.text);
      const state = await snapshot();
      for (const proposalId of ['prop-khong-co', 'prop-linh-afternoon']) {
        const res = await answer('conv-linh-pending', { proposalId, decision: 'accepted' });
        assert.equal(res.status, 404, `${proposalId}: ${res.text}`);
        assert.deepEqual(res.body, {
          error: { code: 'NOT_FOUND', message: 'Không tìm thấy đề xuất này.' },
        });
      }
      const missing = await answer('conv-khong-co', {
        proposalId: 'prop-linh-pending',
        decision: 'accepted',
      });
      assert.equal(missing.status, 404, missing.text);
      assert.deepEqual(missing.body, NO_THREAD);
      const foreign = await answer(
        'conv-linh-pending',
        { proposalId: 'prop-linh-pending', decision: 'accepted' },
        { token: tokenFor('customer2') },
      );
      assert.equal(foreign.status, 403, foreign.text);
      assert.deepEqual(foreign.body, FORBIDDEN);
      assert.deepEqual(await snapshot(), state);
    });

    test('F6 401, 403 and every 400 of the body and the path, before the thread is looked up', async () => {
      const state = await snapshot();
      const good = { proposalId: 'prop-linh-pending', decision: 'accepted' };
      const noToken = await server.request(
        'POST',
        '/api/conversations/conv-linh-pending/proposal-answers',
        {
          body: good,
        },
      );
      assert.equal(noToken.status, 401, noToken.text);
      assert.deepEqual(noToken.body, UNAUTHENTICATED);
      const admin = await answer('conv-linh-pending', good, { token: tokenFor('thao') });
      assert.equal(admin.status, 403, admin.text);
      assert.deepEqual(admin.body, FORBIDDEN);

      const cases = [
        [{ decision: 'accepted' }, { proposalId: 'Thiếu mã đề xuất.' }],
        [{ proposalId: '', decision: 'accepted' }, { proposalId: 'Thiếu mã đề xuất.' }],
        [
          { proposalId: 'p'.repeat(101), decision: 'accepted' },
          { proposalId: 'Thiếu mã đề xuất.' },
        ],
        [
          { proposalId: 'prop-linh-pending', decision: 'ok' },
          { decision: 'Chọn đồng ý hoặc từ chối.' },
        ],
        [{ proposalId: 'prop-linh-pending' }, { decision: 'Chọn đồng ý hoặc từ chối.' }],
        [{ ...good, note: 'x' }, { note: UNSUPPORTED }],
      ];
      for (const [body, fields] of cases) {
        assertInvalid(await answer('conv-linh-pending', body), fields);
      }
      // An invalid body on a thread that does not exist or is another's: 400 first.
      assertInvalid(await answer('conv-khong-co', { ...good, decision: 'ok' }), {
        decision: 'Chọn đồng ý hoặc từ chối.',
      });
      assertInvalid(await answer('conv-first-reply', { ...good, decision: 'ok' }), {
        decision: 'Chọn đồng ý hoặc từ chối.',
      });
      // An invalid path ID.
      const longId = await call(
        'POST',
        `/api/conversations/conv-${'x'.repeat(96)}/proposal-answers`,
        { body: good },
      );
      assertInvalid(longId, { conversationId: BAD_ID });
      const broken = await server.request(
        'POST',
        '/api/conversations/conv-linh-pending/proposal-answers',
        {
          token: linh(),
          rawBody: '{"proposalId":',
          headers: { 'Content-Type': 'application/json' },
        },
      );
      assert.equal(broken.status, 400, broken.text);
      assert.equal(broken.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
      assert.deepEqual(await snapshot(), state);

      const ok = await answer('conv-linh-pending', good);
      assert.equal(ok.status, 201, ok.text);
    });
  });
});
