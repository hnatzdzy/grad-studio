/* global console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Evidence for the legacy-extras finding of Vy's review on #77 (owner: Yến). A probe, not a test:
// it prints what POST /api/admin/bookings stores today and exits 0 either way, so it never stands
// in for Yến's regressions or makes a suite red.
//
//   node --env-file=server/.env checks/po36-legacy-extras-probe.mjs
//
// Each case agrees a proposal through the production endpoints (Linh's request, Thảo's proposal,
// Linh's acceptance). Then a booking request is appended with one SQL insert, as a request stored
// before PO 36 existed would be, so it never went through invalidateProposalForRequest. Then Thảo
// creates the booking through POST /api/admin/bookings. Uses the test database guard; it erases
// the database in DATABASE_URL, so run it only while nothing else uses that database.
import { seed } from '../server/db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from '../server/test/helpers/index.js';
import { COSTUME_EXTRAS } from '../server/src/services/costume-extras.js';

const ID = 'conv-linh-pending';
const NOW = new Date('2026-10-23T14:00:00+07:00');
const AT = '2026-10-24T09:00:00+07:00';
const SHOOT = {
  label: 'Chụp ảnh',
  resources: ['staff:tuan', 'room:phong-b'],
  start: '2026-10-24T14:00:00+07:00',
  end: '2026-10-24T16:00:00+07:00',
};
const MAKEUP = {
  label: 'Trang điểm',
  resources: ['staff:mai'],
  start: '2026-10-24T13:00:00+07:00',
  end: '2026-10-24T14:00:00+07:00',
};
const CASES = [
  {
    name: 'legacy request removes Trang điểm and swaps the costume (Premium, make-up agreed)',
    agreed: {
      packageId: 'pkg-tot-nghiep-premium',
      preferredStart: AT,
      extras: ['Trang điểm', 'Thuê áo cử nhân'],
    },
    items: [MAKEUP, SHOOT],
    assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    legacy: { packageId: 'pkg-tot-nghiep-premium', preferredStart: AT, extras: ['Thuê áo dài'] },
  },
  {
    name: 'legacy request adds Trang điểm (CV, shoot only agreed)',
    agreed: { packageId: 'pkg-chan-dung-cv', preferredStart: AT, extras: [] },
    items: [SHOOT],
    assignments: { shoot: 'u-tuan', edit: 'u-tuan' },
    legacy: {
      packageId: 'pkg-chan-dung-cv',
      preferredStart: AT,
      extras: ['Trang điểm', 'Thuê áo cử nhân'],
    },
  },
];

const db = await seededTestDb();
const server = await startTestServer({ db, now: () => NOW });
const call = (method, path, name, body) =>
  server.request(method, path, { token: tokenFor(name), body });
const expect = (res, status, what) => {
  if (res.status !== status) throw new Error(`${what}: ${res.status} ${res.text}`);
  return res.body;
};
try {
  for (const c of CASES) {
    await seed(db);
    expect(
      await call('POST', '/api/conversations/messages', 'linh', {
        kind: 'bookingRequest',
        text: 'Yêu cầu trước khi chốt.',
        request: c.agreed,
        conversationId: ID,
      }),
      201,
      'request',
    );
    const proposal = expect(
      await call('POST', `/api/admin/conversations/${ID}/proposals`, 'thao', {
        packageId: c.agreed.packageId,
        items: c.items,
      }),
      201,
      'proposal',
    ).conversation.currentProposal;
    expect(
      await call('POST', `/api/conversations/${ID}/proposal-answers`, 'linh', {
        proposalId: proposal.proposalId,
        decision: 'accepted',
      }),
      201,
      'answer',
    );
    // Probe setup: a stored request that bypassed PO 36 (legacy data), one SQL insert.
    await db.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, request)
       VALUES ('msg-' || nextval('message_number_seq'), $1, 'u-linh', $2, 'bookingRequest', $3, $4)`,
      [ID, NOW, 'Yêu cầu cũ (dữ liệu trước PO36).', JSON.stringify(c.legacy)],
    );
    const res = await call('POST', '/api/admin/bookings', 'thao', {
      conversationId: ID,
      assignments: c.assignments,
    });
    const booking = res.body?.booking;
    const nonCostume = (list) => list.filter((n) => !COSTUME_EXTRAS.includes(n)).sort();
    console.info(
      JSON.stringify(
        {
          case: c.name,
          status: res.status,
          proposal: { extras: proposal.extras, makeupRequired: proposal.makeupRequired },
          legacyRequestExtras: c.legacy.extras,
          booking: booking && {
            extras: booking.extras,
            makeupRequired: booking.makeupRequired,
            items: booking.items.map((i) => i.label),
          },
          nonCostumeExtrasKept:
            booking &&
            JSON.stringify(nonCostume(booking.extras)) ===
              JSON.stringify(nonCostume(proposal.extras)),
        },
        null,
        2,
      ),
    );
  }
} finally {
  await server.close();
  await db.end();
}
