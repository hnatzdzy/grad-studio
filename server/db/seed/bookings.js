// Bookings GS-1020 to GS-1023 of mock/data/bookings.json and GS-1024 of the brief, each built from
// the accepted proposal of its conversation, with its milestones, chosen staff and jobs.
//   GS-1024  Linh, Premium 1.800.000đ, deposit 540.000đ, remaining 1.260.000đ, Chờ cọc 30%:
//            make-up 13:00–14:00 Mai, shoot 14:00–16:00 Tuấn in Phòng B, 24/10/2026.
//   GS-1020  Linh, CV shoot 17/10/2026, Đã đặt lịch: shoot done, photos not chosen yet.
//   GS-1021  An, Chờ cọc 30%, a deposit payment still running (pay-9004).
//   GS-1022  An, Đã đặt lịch, everything paid and edited, waiting for the final link.
//   GS-1023  An, Chờ cọc 30%, deposit paid (pay-9003).
//   GS-1019  Phúc, CV shoot 10/10/2026, Hoàn thành: paid, delivered and reviewed (the seed's one
//            booking review, so the public reviews of G1 are not empty).
// The amounts are written here as data; the server computes them with depositFor/remainingFor.
import { CONVERSATIONS } from './conversations.js';
import { insertMany } from './bulk.js';

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM jobs');
  await client.query('DELETE FROM booking_assignments');
  await client.query('DELETE FROM booking_item_resources');
  await client.query('DELETE FROM booking_items');
  await client.query('DELETE FROM bookings');
  await client.query('ALTER TABLE booking_items ALTER COLUMN id RESTART WITH 1');
}

const PACKAGE = {
  'pkg-tot-nghiep-premium': { shootType: 'Tốt nghiệp cá nhân', deposit: 540000 },
  'pkg-chan-dung-cv': { shootType: 'Chân dung CV', deposit: 207000 },
};

const ASSIGNMENTS = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };

// [code, conversation, status, booked at, job statuses]
export const BOOKINGS = [
  [
    'GS-1020',
    'conv-linh-1020',
    'Đã đặt lịch',
    '2026-10-15T09:01:00+07:00',
    { makeup: 'Hoàn thành', shoot: 'Hoàn thành', edit: 'Chưa bắt đầu' },
  ],
  ['GS-1021', 'conv-studio-1021', 'Chờ cọc 30%', null, null],
  [
    'GS-1022',
    'conv-studio-1022',
    'Đã đặt lịch',
    '2026-10-22T08:01:00+07:00',
    { makeup: 'Hoàn thành', shoot: 'Hoàn thành', edit: 'Hoàn thành' },
  ],
  ['GS-1023', 'conv-studio-1023', 'Chờ cọc 30%', null, null],
  ['GS-1024', 'conv-linh-1024', 'Chờ cọc 30%', null, null],
  [
    'GS-1019',
    'conv-phuc-1019',
    'Hoàn thành',
    '2026-10-08T10:12:00+07:00',
    { makeup: 'Hoàn thành', shoot: 'Hoàn thành', edit: 'Hoàn thành' },
  ],
];

// A completed booking: when Phúc pressed Nhận ảnh, the link he received, and his review.
const COMPLETED = {
  'GS-1019': {
    completedAt: '2026-10-13T09:00:00+07:00',
    finalLink: 'https://files.example.org/GS-1019',
    review: {
      id: 'rvw-seed-gs-1019',
      serviceId: 'svc-chan-dung',
      authorName: 'Phúc',
      rating: 5,
      text: 'Ảnh CV đẹp, trang điểm nhẹ nhàng và giao ảnh đúng hẹn.',
      createdAt: '2026-10-13T09:10:00+07:00',
    },
  },
};

const plusMinutes = (iso, minutes) => new Date(Date.parse(iso) + minutes * 60000).toISOString();

/** @param {import('pg').PoolClient} client */
export async function insert(client) {
  const bookings = [];
  const items = [];
  const assignments = [];
  const jobs = [];
  for (const [code, conversationId, status, bookedAt, jobStatuses] of BOOKINGS) {
    const c = CONVERSATIONS.find((x) => x.conversationId === conversationId);
    const answer = c.messages.find((m) => m.kind === 'proposalAnswer' && m.decision === 'accepted');
    const p = c.messages.find((m) => m.kind === 'proposal' && m.proposalId === answer.proposalId);
    const { shootType, deposit } = PACKAGE[p.packageId];
    bookings.push([
      code,
      conversationId,
      p.proposalId,
      c.customerId,
      'u-thao',
      p.packageId,
      p.package,
      shootType,
      p.price,
      deposit,
      p.price - deposit,
      p.editedPhotos,
      p.extras ?? [],
      p.headcount ?? null,
      p.makeupRequired,
      status,
      plusMinutes(answer.sentAt, 3),
      bookedAt,
      COMPLETED[code]?.completedAt ?? null,
      COMPLETED[code]?.finalLink ?? null,
    ]);
    for (const [position, item] of p.items.entries()) items.push([code, position, item]);
    for (const [type, userId] of Object.entries(ASSIGNMENTS)) {
      assignments.push([code, type, userId]);
      if (jobStatuses) {
        jobs.push([
          `job-${code}-${type}`,
          code,
          type,
          userId,
          jobStatuses[type],
          bookedAt,
          bookedAt,
        ]);
      }
    }
  }
  await insertMany(
    client,
    'bookings',
    [
      'code',
      'conversation_id',
      'proposal_id',
      'customer_id',
      'created_by',
      'package_id',
      'package_name',
      'shoot_type',
      'price',
      'deposit',
      'remaining',
      'edited_photos',
      'extras',
      'headcount',
      'makeup_required',
      'status',
      'created_at',
      'booked_at',
      'completed_at',
      'final_link',
    ],
    bookings,
  );
  // The ids of the items, in the order they were inserted, link each item to its resources.
  const itemIds = await insertMany(
    client,
    'booking_items',
    ['booking_code', 'position', 'label', 'start_at', 'end_at'],
    items.map(([code, position, item]) => [code, position, item.label, item.start, item.end]),
    'id',
  );
  await insertMany(
    client,
    'booking_item_resources',
    ['item_id', 'resource'],
    items.flatMap(([, , item], k) => item.resources.map((resource) => [itemIds[k], resource])),
  );
  await insertMany(
    client,
    'booking_assignments',
    ['booking_code', 'job_type', 'user_id'],
    assignments,
  );
  await insertMany(
    client,
    'jobs',
    ['id', 'booking_code', 'type', 'user_id', 'status', 'created_at', 'updated_at'],
    jobs,
  );
  await insertMany(
    client,
    'booking_reviews',
    [
      'id',
      'booking_code',
      'customer_id',
      'service_id',
      'author_name',
      'rating',
      'text',
      'created_at',
    ],
    Object.entries(COMPLETED).map(([code, { review: r }]) => {
      const conversationId = BOOKINGS.find(([c]) => c === code)[1];
      const c = CONVERSATIONS.find((x) => x.conversationId === conversationId);
      return [r.id, code, c.customerId, r.serviceId, r.authorName, r.rating, r.text, r.createdAt];
    }),
  );
  await client.query("SELECT setval('booking_number_seq', 1025, false)");
}
