import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { AppError } from '../src/errors.js';
import { makeNow } from '../src/clock.js';
import {
  answerProposal,
  proposeTime,
  setConversationStatus,
} from '../src/services/conversation-core.js';
import { seededTestDb } from './helpers/index.js';

const thao = { id: 'u-thao', role: 'admin' };
const linh = { id: 'u-linh', role: 'customer' };
const hoa = { id: 'u-hoa', role: 'customer' };
const at = (date, time) => `${date}T${time}:00+07:00`;

const PREMIUM_26 = {
  packageId: 'pkg-tot-nghiep-premium',
  items: [
    {
      label: 'Trang điểm',
      resources: ['staff:mai'],
      start: at('2026-10-26', '09:00'),
      end: at('2026-10-26', '10:00'),
    },
    {
      label: 'Chụp ảnh',
      resources: ['staff:tuan', 'room:phong-b'],
      start: at('2026-10-26', '10:00'),
      end: at('2026-10-26', '12:00'),
    },
  ],
};

const isRefusal = (status, code, message) => (err) =>
  err instanceof AppError &&
  err.status === status &&
  err.code === code &&
  (message === undefined || err.message === message);

async function conversation(db, id) {
  const { rows } = await db.query(
    `SELECT c.status, c.current_proposal_id, p.status AS proposal_status, p.price, p.edited_photos,
       p.makeup_required, p.package_name, p.extras, p.headcount
     FROM conversations c LEFT JOIN proposals p ON p.id = c.current_proposal_id WHERE c.id = $1`,
    [id],
  );
  return rows[0];
}

describe('conversation core', () => {
  let db;
  const ctx = (user) => ({ db, now: makeNow('2026-10-23T14:00'), user });
  before(async () => {
    db = await seededTestDb();
  });
  beforeEach(() => seed(db));
  after(() => db.end());

  test('conversation core: a new proposal replaces the pending one, which can no longer be answered', async () => {
    const created = await proposeTime(ctx(thao), 'conv-linh-pending', PREMIUM_26);
    assert.match(created.proposalId, /^prop-\d+$/);
    const c = await conversation(db, 'conv-linh-pending');
    assert.equal(c.current_proposal_id, created.proposalId);
    assert.equal(c.status, 'Đang tư vấn');
    assert.equal(c.proposal_status, 'pending');

    await assert.rejects(
      answerProposal(ctx(linh), 'conv-linh-pending', 'prop-linh-pending', 'accepted'),
      isRefusal(409, 'INVALID_STATUS', 'Đề xuất này đã được thay bằng đề xuất mới.'),
    );
    const answered = await answerProposal(
      ctx(linh),
      'conv-linh-pending',
      created.proposalId,
      'accepted',
    );
    assert.equal(answered.status, 'Đã chốt lịch');
    assert.equal((await conversation(db, 'conv-linh-pending')).proposal_status, 'accepted');

    const messages = await db.query(
      "SELECT kind, proposal_id, decision, text FROM messages WHERE conversation_id = 'conv-linh-pending' ORDER BY seq",
    );
    assert.deepEqual(
      messages.rows.map((m) => m.kind),
      ['bookingRequest', 'proposal', 'proposal', 'proposalAnswer'],
      'the chat keeps the earlier proposal',
    );
    assert.equal(messages.rows.at(-1).text, 'Đã đồng ý lịch đề xuất.');
  });

  test('conversation core: a proposal after agreement but before a booking reopens the conversation (PO 23)', async () => {
    const created = await proposeTime(ctx(thao), 'conv-offer-accepted', PREMIUM_26);
    const c = await conversation(db, 'conv-offer-accepted');
    assert.equal(c.status, 'Đang tư vấn');
    assert.equal(c.current_proposal_id, created.proposalId);
    assert.equal(c.proposal_status, 'pending');
    await assert.rejects(
      answerProposal(ctx(hoa), 'conv-offer-accepted', 'prop-offer-accepted', 'accepted'),
      isRefusal(409, 'INVALID_STATUS'),
    );
  });

  test('conversation core: declining keeps the conversation in Đang tư vấn (PO 13)', async () => {
    const answered = await answerProposal(
      ctx(linh),
      'conv-linh-pending',
      'prop-linh-pending',
      'declined',
    );
    assert.equal(answered.status, 'Đang tư vấn');
    assert.equal((await conversation(db, 'conv-linh-pending')).proposal_status, 'declined');
    const last = await db.query(
      "SELECT text FROM messages WHERE conversation_id = 'conv-linh-pending' ORDER BY seq DESC LIMIT 1",
    );
    assert.equal(last.rows[0].text, 'Đã từ chối lịch đề xuất.');
    await assert.rejects(
      answerProposal(ctx(linh), 'conv-linh-pending', 'prop-linh-pending', 'accepted'),
      isRefusal(409, 'INVALID_STATUS', 'Bạn đã trả lời đề xuất này.'),
      'an answered proposal cannot be answered again',
    );
  });

  test('conversation core: the price, the photo count and make-up are snapshotted from the catalogue', async () => {
    await proposeTime(ctx(thao), 'conv-linh-pending', { ...PREMIUM_26, price: 1 });
    const c = await conversation(db, 'conv-linh-pending');
    assert.deepEqual(
      [c.package_name, c.price, c.edited_photos, c.makeup_required],
      ['Gói Tốt nghiệp Premium', 1800000, 30, true],
    );
    assert.deepEqual(c.extras, ['Trang điểm'], 'the extras of the request');

    await proposeTime(ctx(thao), 'conv-linh-pending', {
      packageId: 'pkg-ky-yeu',
      headcount: 30,
      items: [PREMIUM_26.items[1]],
    });
    const perPerson = await conversation(db, 'conv-linh-pending');
    assert.deepEqual(
      [perPerson.price, perPerson.headcount, perPerson.edited_photos],
      [10500000, 30, 60],
    );
  });

  test('conversation core: a head count is required for a per-person package and refused for a fixed one', async () => {
    await assert.rejects(
      proposeTime(ctx(thao), 'conv-linh-pending', {
        packageId: 'pkg-ky-yeu',
        items: PREMIUM_26.items,
      }),
      (err) => isRefusal(400, 'VALIDATION_FAILED')(err) && Boolean(err.details.fields.headcount),
    );
    await assert.rejects(
      proposeTime(ctx(thao), 'conv-linh-pending', { ...PREMIUM_26, headcount: 2 }),
      (err) => isRefusal(400, 'VALIDATION_FAILED')(err) && Boolean(err.details.fields.headcount),
    );
  });

  test('conversation core: no proposal on a conversation that has a booking, an unknown one or an unknown package', async () => {
    await assert.rejects(
      proposeTime(ctx(thao), 'conv-linh-1024', PREMIUM_26),
      isRefusal(409, 'INVALID_STATUS'),
    );
    await assert.rejects(
      proposeTime(ctx(thao), 'conv-nope', PREMIUM_26),
      isRefusal(404, 'NOT_FOUND'),
    );
    await assert.rejects(
      proposeTime(ctx(thao), 'conv-linh-pending', { ...PREMIUM_26, packageId: 'pkg-nope' }),
      isRefusal(404, 'NOT_FOUND'),
    );
  });

  test('conversation core: answering is refused with the errors of conversations-customer.md', async () => {
    await assert.rejects(
      answerProposal(ctx(linh), 'conv-nope', 'prop-linh-pending', 'accepted'),
      isRefusal(404, 'NOT_FOUND', 'Không tìm thấy hội thoại này.'),
    );
    await assert.rejects(
      answerProposal(ctx(hoa), 'conv-linh-pending', 'prop-linh-pending', 'accepted'),
      isRefusal(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.'),
      'the thread is another customer’s',
    );
    await assert.rejects(
      answerProposal(ctx(linh), 'conv-linh-1024', 'prop-linh-afternoon', 'accepted'),
      isRefusal(409, 'INVALID_STATUS', 'Hội thoại này đã có booking, không thể trả lời đề xuất.'),
    );
    await assert.rejects(
      answerProposal(ctx(linh), 'conv-linh-pending', 'prop-offer-accepted', 'accepted'),
      isRefusal(404, 'NOT_FOUND', 'Không tìm thấy đề xuất này.'),
      'a proposal of another thread',
    );
    assert.equal((await conversation(db, 'conv-linh-pending')).proposal_status, 'pending');
  });

  test('conversation core: setConversationStatus allows the first reply and the end, nothing else', async () => {
    await setConversationStatus(ctx(thao), 'conv-first-reply', 'Đang tư vấn');
    assert.equal((await conversation(db, 'conv-first-reply')).status, 'Đang tư vấn');
    await setConversationStatus(ctx(thao), 'conv-linh-1024', 'Hoàn thành');
    assert.equal((await conversation(db, 'conv-linh-1024')).status, 'Hoàn thành');

    await assert.rejects(
      setConversationStatus(ctx(thao), 'conv-linh-pending', 'Đã chốt lịch'),
      isRefusal(409, 'INVALID_STATUS'),
      'agreement only comes from the customer',
    );
    await assert.rejects(
      setConversationStatus(ctx(thao), 'conv-linh-1024', 'Chưa trả lời'),
      isRefusal(409, 'INVALID_STATUS'),
    );
    await assert.rejects(
      setConversationStatus(ctx(thao), 'conv-nope', 'Đang tư vấn'),
      isRefusal(404, 'NOT_FOUND'),
    );
  });
});
