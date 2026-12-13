import { inTransaction } from '../db.js';
import { AppError, notFound, validationFailed } from '../errors.js';
import { proposeTime, setConversationStatus, withConversationLock } from './conversation-core.js';
import { checkClash } from './availability.js';
import * as repo from '../repositories/conversations-admin.js';

const invalid = (message) => new AppError(409, 'INVALID_STATUS', message);
export async function read(db, id, withMessages = true) {
  const row = (await repo.summaries(db, id))[0];
  if (!row) throw notFound('Không tìm thấy hội thoại này.');
  const resources = await repo.resourceRows(db);
  const offers = new Map(
    (await repo.proposals(db, id)).map((p) => [p.id, repo.proposalView(p, resources)]),
  );
  const summary = {
    conversationId: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    status: row.status,
    bookingCode: row.booking_code,
    currentProposal: offers.get(row.current_proposal_id) ?? null,
  };
  return withMessages
    ? {
        ...summary,
        messages: (await repo.messages(db, id)).map((m) => repo.messageView(m, offers)),
      }
    : summary;
}
export async function list(db) {
  return inTransaction(db, async (q) => {
    await q.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const rows = await repo.summaries(q);
    const result = [];
    for (const row of rows) result.push(await read(q, row.id, false));
    return result;
  });
}
export async function detail(db, id) {
  return inTransaction(db, async (q) => {
    // The summary, proposal map and history must describe the same committed version.
    await q.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    return read(q, id);
  });
}
export async function reply(ctx, id, text) {
  return withConversationLock(ctx, id, async (locked) => {
    const db = locked.db;
    const previous = await read(db, id);
    if (previous.status === 'Hoàn thành') throw invalid('Hội thoại đã hoàn thành.');
    await repo.appendReply(db, id, locked.user.id, locked.now(), text.trim());
    if (previous.status === 'Chưa trả lời') await setConversationStatus(locked, id, 'Đang tư vấn');
    return read(db, id);
  });
}
export async function propose(ctx, id, body) {
  return withConversationLock(ctx, id, async (locked) => {
    const db = locked.db;
    const previous = await read(db, id);
    const pkg = await repo.packageRow(db, body.packageId);
    if (!pkg) throw notFound('Không tìm thấy gói chụp này.');
    if (pkg.pricing === 'fixed' && Object.hasOwn(body, 'headcount'))
      throw validationFailed({ headcount: 'Gói cố định không nhận số người.' });
    if (previous.bookingCode || previous.status === 'Hoàn thành')
      throw invalid('Không thể đề xuất giờ trong hội thoại này.');
    const request = previous.messages.findLast((m) => m.kind === 'bookingRequest')?.request;
    const selected = request?.extras?.includes('Trang điểm');
    if (
      !Number.isSafeInteger(pkg.edited_photos) ||
      pkg.edited_photos <= 0 ||
      !Number.isSafeInteger(pkg.price) ||
      pkg.price <= 0 ||
      (!selected && typeof pkg.includes_makeup !== 'boolean')
    )
      throw new Error('Invalid catalogue snapshot');
    const makeup = pkg.includes_makeup || selected;
    const resources = await repo.resourceRows(db);
    const assigned = body.items
      .flatMap((i) => i.resources)
      .map((key) => resources.find((r) => r.key === key));
    if (makeup && !assigned.some((r) => r?.jobs.includes('makeup')))
      throw validationFailed({ items: 'Thêm mốc trang điểm và nhân sự phù hợp.' });
    if (!makeup && assigned.some((r) => r?.jobs.includes('makeup') && !r.jobs.includes('shoot')))
      throw validationFailed({
        items: 'Booking này không có trang điểm, không thêm nhân sự trang điểm.',
      });
    const check = await checkClash({ db }, { items: body.items });
    if (check.outsideHours.length) throw invalid(check.outsideHours[0].message);
    if (check.clashes.length) {
      const { resource, busyFrom, busyTo, message } = check.clashes[0];
      throw new AppError(409, 'SLOT_CLASH', message, { resource, busyFrom, busyTo });
    }
    await proposeTime(locked, id, {
      ...body,
      items: body.items.map((i) => ({ ...i, label: i.label.trim() })),
    });
    return read(db, id);
  });
}
