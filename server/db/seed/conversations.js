// Conversations, proposals and messages of mock/data/conversations.json (copied to
// data/conversations.json), plus one conversation of customer2. Among them: conv-linh-1024
// (agreed, booked as GS-1024), conv-offer-accepted (agreed, no booking yet), conv-linh-pending
// (a proposal Linh has not answered), conv-reschedule-offer (declined), conv-first-reply (unanswered).
import { readFile } from 'node:fs/promises';
import { insertMany } from './bulk.js';

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM messages');
  await client.query('DELETE FROM proposals');
  await client.query('DELETE FROM conversations');
  await client.query('ALTER TABLE messages ALTER COLUMN seq RESTART WITH 1');
}

const MOCK = JSON.parse(
  await readFile(new URL('./data/conversations.json', import.meta.url), 'utf8'),
);

// customer2 has a conversation of their own, already answered, with no proposal yet.
const CUSTOMER2 = {
  conversationId: 'conv-customer2-question',
  customerId: 'u-customer2',
  status: 'Đang tư vấn',
  messages: [
    {
      messageId: 'msg-customer2-question-1',
      senderId: 'u-customer2',
      sentAt: '2026-10-20T10:00:00+07:00',
      kind: 'text',
      text: 'Studio có chụp chân dung CV vào cuối tuần không ạ?',
    },
    {
      messageId: 'msg-customer2-question-2',
      senderId: 'u-thao',
      sentAt: '2026-10-20T10:05:00+07:00',
      kind: 'text',
      text: 'Dạ có ạ, studio mở cửa cả thứ Bảy và Chủ nhật. Bạn muốn chụp ngày nào ạ?',
    },
  ],
};

// Phúc's earlier CV shoot, booked, paid, delivered and reviewed: GS-1019, the one completed booking
// of the seed, so the public reviews of G1 are not empty on a fresh seed.
const PHUC_1019 = {
  conversationId: 'conv-phuc-1019',
  customerId: 'u-phuc',
  status: 'Hoàn thành',
  messages: [
    {
      messageId: 'msg-phuc-1019-1',
      senderId: 'u-phuc',
      sentAt: '2026-10-08T10:00:00+07:00',
      kind: 'bookingRequest',
      text: 'Mình muốn chụp ảnh CV sáng thứ Bảy 10/10, có trang điểm.',
      request: {
        shootType: 'Chân dung CV',
        preferredStart: '2026-10-10T09:00:00+07:00',
        extras: ['Trang điểm'],
        package: 'Chân dung CV',
        packageId: 'pkg-chan-dung-cv',
      },
    },
    {
      messageId: 'msg-phuc-1019-2',
      senderId: 'u-thao',
      sentAt: '2026-10-08T10:05:00+07:00',
      kind: 'proposal',
      text: 'Studio đề xuất trang điểm 08:30 và chụp ảnh CV lúc 09:00 ngày 10/10.',
      proposalId: 'prop-phuc-1019',
      package: 'Chân dung CV',
      packageId: 'pkg-chan-dung-cv',
      price: 690000,
      editedPhotos: 10,
      extras: ['Trang điểm'],
      items: [
        {
          label: 'Trang điểm',
          resources: ['staff:mai'],
          start: '2026-10-10T08:30:00+07:00',
          end: '2026-10-10T09:00:00+07:00',
        },
        {
          label: 'Chụp ảnh',
          resources: ['staff:tuan', 'room:phong-b'],
          start: '2026-10-10T09:00:00+07:00',
          end: '2026-10-10T10:00:00+07:00',
        },
      ],
      makeupRequired: true,
    },
    {
      messageId: 'msg-phuc-1019-3',
      senderId: 'u-phuc',
      sentAt: '2026-10-08T10:06:00+07:00',
      kind: 'proposalAnswer',
      text: 'Dạ mình đồng ý lịch chụp lúc 09:00.',
      proposalId: 'prop-phuc-1019',
      decision: 'accepted',
    },
  ],
};

export const CONVERSATIONS = [...MOCK, CUSTOMER2, PHUC_1019];

/** @param {import('pg').PoolClient} client */
export async function insert(client) {
  const conversations = [];
  const proposalRows = [];
  const messageRows = [];
  for (const c of CONVERSATIONS) {
    const proposals = c.messages.filter((m) => m.kind === 'proposal');
    const current = proposals.at(-1)?.proposalId ?? null;
    conversations.push([c.conversationId, c.customerId, c.status, c.messages[0].sentAt, current]);
    for (const p of proposals) {
      const answer = c.messages.find(
        (m) => m.kind === 'proposalAnswer' && m.proposalId === p.proposalId,
      );
      proposalRows.push([
        p.proposalId,
        c.conversationId,
        answer?.decision ?? 'pending',
        p.packageId,
        p.package,
        p.price,
        p.editedPhotos,
        p.extras ?? [],
        p.headcount ?? null,
        p.makeupRequired,
        JSON.stringify(p.items),
        p.senderId,
        p.sentAt,
        answer?.sentAt ?? null,
      ]);
    }
    for (const m of c.messages) {
      messageRows.push([
        m.messageId,
        c.conversationId,
        m.senderId,
        m.sentAt,
        m.kind,
        m.text,
        m.request ? JSON.stringify(m.request) : null,
        m.proposalId ?? null,
        m.decision ?? null,
      ]);
    }
  }
  await insertMany(
    client,
    'conversations',
    ['id', 'customer_id', 'status', 'created_at', 'current_proposal_id'],
    conversations,
  );
  await insertMany(
    client,
    'proposals',
    [
      'id',
      'conversation_id',
      'status',
      'package_id',
      'package_name',
      'price',
      'edited_photos',
      'extras',
      'headcount',
      'makeup_required',
      'items',
      'created_by',
      'created_at',
      'answered_at',
    ],
    proposalRows,
  );
  await insertMany(
    client,
    'messages',
    [
      'id',
      'conversation_id',
      'sender_id',
      'sent_at',
      'kind',
      'text',
      'request',
      'proposal_id',
      'decision',
    ],
    messageRows,
  );
  for (const seq of ['conversation_number_seq', 'proposal_number_seq', 'message_number_seq']) {
    await client.query('SELECT setval($1, 1, false)', [seq]);
  }
}
