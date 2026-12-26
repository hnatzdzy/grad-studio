// docs/api/bookings-admin.md: A1 creates a booking from an agreed conversation (R2), A2/A3 read
// bookings, A4 moves or cancels one (R7) and stores the final link. The rules shared with other
// members are Vy's functions, called here and never rewritten: checkClash (R1), depositFor and
// remainingFor (R3), assertTransition and bookingFacts (R6), createJobsForBooking and assignStaff,
// scheduleReminders.
import { inTransaction } from '../db.js';
import { AppError, notFound, validationFailed } from '../errors.js';
import { gatewayDeadline, paymentExpired } from '../gateway-deadline.js';
import * as repo from '../repositories/bookings-admin.js';
import { checkClash } from './availability.js';
import { withBookableProposal } from './conversation-core.js';
import { COSTUME_EXTRAS } from './costume-extras.js';
import { assignStaff, createJobsForBooking } from './jobs-core.js';
import { depositFor, remainingFor } from './money.js';
import { scheduleReminders } from './reminder-schedule.js';
import { assertTransition, bookingFacts } from './transitions.js';
import { vnIso, vnParts } from '../time.js';

const WAITING = 'Chờ cọc 30%';
const BOOKED = 'Đã đặt lịch';
const COSTUMES = new Set(COSTUME_EXTRAS);
const JOB_LABELS = { makeup: 'trang điểm', shoot: 'chụp ảnh', edit: 'chỉnh ảnh' };

const invalid = (message) => new AppError(409, 'INVALID_STATUS', message);
const internal = () => new Error('The accepted proposal has no valid snapshot to book from');
const missingBooking = () => notFound('Không tìm thấy booking này.');

/**
 * @typedef {object} Ctx
 * @property {import('pg').Pool} db
 * @property {() => Date} now
 * @property {{ id: string, role: string }} [user]
 */

// ---------------------------------------------------------------------------------------------
// The booking object of the contract

const time = (value) => vnIso(value);

// payments.md: an attempt still waiting at its deadline counts as failed, settled at its deadline.
// The business deadline follows the story clock (APP_NOW); a real sandbox attempt also carries
// the gateway's deadline on the actual clock, as payments' own expiry reads it.
function isExpired(p, now, realNow) {
  return p.status === 'Chờ thanh toán' && paymentExpired(p, now, realNow);
}

// PO 35, PO 39: a verified success received after the deadline, kept by Payments on the failed
// attempt. Only these six fields leave the server; the raw gateway record never does.
const LATE_LABEL = 'nhận sau hạn';
const LATE_NOTE =
  'Studio hoàn tiền khoản này cho khách ngoài hệ thống. Khoản này không được tính vào cọc hay phần 70% đã thanh toán.';

function lateReceiptOut(p) {
  const receipt = p.gateway_response?.lateReceipt;
  if (!receipt) return null;
  return {
    amount: Number(receipt.amount),
    provider: receipt.provider ?? p.provider,
    transactionId:
      receipt.transactionId === undefined || receipt.transactionId === null
        ? null
        : String(receipt.transactionId),
    receivedAt: time(receipt.receivedAt),
    label: LATE_LABEL,
    note: LATE_NOTE,
  };
}

function paymentOut(p, now, realNow) {
  const expired = isExpired(p, now, realNow);
  return {
    id: p.id,
    bookingCode: p.booking_code,
    type: p.type,
    amount: p.amount,
    status: expired ? 'Thất bại' : p.status,
    createdAt: time(p.created_at),
    expiresAt: time(p.expires_at),
    settledAt: expired ? time(p.expires_at) : p.settled_at ? time(p.settled_at) : null,
    lateReceipt: lateReceiptOut(p),
  };
}

function shape(rows, now) {
  const realNow = new Date();
  if (rows.bookings.length === 0) return [];
  const names = new Map(rows.names.map((r) => [r.key, r.name]));
  const by = (list, code) => list.filter((r) => r.booking_code === code);
  return rows.bookings.map((b) => {
    const items = by(rows.items, b.code).map((i) => ({
      label: i.label,
      resources: i.resources,
      start: time(i.start_at),
      end: time(i.end_at),
    }));
    const jobs = by(rows.jobs, b.code);
    const handoff = rows.handoffs.find((h) => h.booking_code === b.code);
    const edited = rows.editing.find((e) => e.booking_code === b.code);
    const keys = [...new Set(items.flatMap((i) => i.resources))];
    const booking = {
      code: b.code,
      conversationId: b.conversation_id,
      customerId: b.customer_id,
      customerName: b.customer_name,
      createdBy: b.created_by,
      status: b.status,
      shootType: b.shoot_type,
      package: b.package_name,
      packageId: b.package_id,
      price: b.price,
      editedPhotos: b.edited_photos,
      makeupRequired: b.makeup_required,
      deposit: b.deposit,
      remaining: b.remaining,
      ...(b.headcount === null ? {} : { headcount: b.headcount }),
      extras: b.extras,
      assignments: Object.fromEntries(
        Object.keys(JOB_LABELS)
          .map((type) => [type, by(rows.assignments, b.code).find((a) => a.job_type === type)])
          .filter(([, a]) => a)
          .map(([type, a]) => [type, a.user_id]),
      ),
      items,
      resourceDetails: keys.map((id) => ({ id, name: names.get(id) ?? null })),
      progress: {
        shootStatus: jobs.find((j) => j.type === 'shoot')?.status ?? null,
        editStatus: jobs.find((j) => j.type === 'edit')?.status ?? null,
        previewsUploaded: rows.previews.some((p) => p.booking_code === b.code) ? true : null,
        // The saved selection and how many of its photos the editor marked done; null without one.
        editing: edited ? { done: edited.done, total: edited.total } : null,
      },
      payments: by(rows.payments, b.code).map((p) => paymentOut(p, now, realNow)),
      finalFileUrl: b.final_link,
    };
    if (handoff) {
      booking.editingHandoff = {
        url: handoff.handoff_url,
        at: time(handoff.handoff_at),
        by: handoff.handoff_by,
      };
    }
    return booking;
  });
}

// Every table of one answer from the same committed version: a payment confirmed between two
// SELECTs must not show a paid deposit on a booking still read as waiting (PO 38).
function snapshot(db, code) {
  return inTransaction(db, async (q) => {
    await q.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    return repo.bookingRows(q, code);
  });
}

/** GET /api/admin/bookings: each element equals its detail, late receipt included. */
export async function list(ctx) {
  return shape(await snapshot(ctx.db, null), ctx.now());
}

/** GET /api/admin/bookings/{code}, and the answer of every write on one booking */
export async function detail(ctx, code) {
  const [booking] = shape(await snapshot(ctx.db, code), ctx.now());
  if (!booking) throw missingBooking();
  return booking;
}

// ---------------------------------------------------------------------------------------------
// Shared checks of creation and rescheduling

// Opening hours first, then busy people and rooms: both answered by Vy's checkClash.
async function assertSchedulable(q, items, excludeBookingId) {
  const answer = await checkClash({ db: q }, { items, excludeBookingId });
  if (answer.outsideHours.length > 0) throw invalid(answer.outsideHours[0].message);
  if (answer.clashes.length > 0) {
    const { resource, busyFrom, busyTo, message } = answer.clashes[0];
    throw new AppError(409, 'SLOT_CLASH', message, { resource, busyFrom, busyTo });
  }
}

// ---------------------------------------------------------------------------------------------
// POST /api/admin/bookings (R2)

// The staff of each job: the account exists (404 otherwise), can do that job, and for make-up and
// shoot is one of the people of the agreed milestones (400 at assignments.<job> otherwise).
async function checkAssignments(q, assignments, proposal) {
  const needsMakeup = proposal?.makeup_required !== false;
  const fields = {};
  if (needsMakeup && assignments.makeup === undefined) {
    fields['assignments.makeup'] = 'Chọn người trang điểm.';
  }
  if (!needsMakeup && assignments.makeup !== undefined) {
    fields['assignments.makeup'] = 'Booking này không có trang điểm.';
  }
  if (Object.keys(fields).length > 0) throw validationFailed(fields);

  const types = needsMakeup ? ['makeup', 'shoot', 'edit'] : ['shoot', 'edit'];
  const staff = await repo.staffByIds(
    q,
    types.map((t) => assignments[t]),
  );
  if (types.some((t) => !staff.has(assignments[t]))) {
    throw notFound('Không tìm thấy tài khoản nhân viên này.');
  }
  const scheduled = new Set((proposal?.items ?? []).flatMap((i) => i.resources));
  for (const type of types) {
    const person = staff.get(assignments[type]);
    const canDo = person.role === 'staff' && person.resource && person.jobs.includes(type);
    const onSchedule =
      proposal?.status !== 'accepted' || type === 'edit' || scheduled.has(person.resource);
    if (!canDo || !onSchedule) {
      fields[`assignments.${type}`] =
        `Chọn đúng người ${JOB_LABELS[type]} cho việc và lịch đã thỏa thuận.`;
    }
  }
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
}

// PO 32: a booking without make-up has no person in its milestones who only does make-up.
async function checkMakeupSchedule(q, items, makeupRequired) {
  if (makeupRequired) return;
  const jobs = await repo.resourceJobs(
    q,
    items.flatMap((i) => i.resources),
  );
  const makeupOnly = [...jobs.values()].some((j) => j.includes('makeup') && !j.includes('shoot'));
  if (makeupOnly) {
    throw validationFailed({
      items: 'Booking này không có trang điểm, không thêm nhân sự trang điểm.',
    });
  }
}

/**
 * Creates a booking in `Chờ cọc 30%` from the current accepted proposal of a conversation. The
 * conversation stays locked from the first read to the insert, so two concurrent requests give one
 * booking and one 409, and a refused request never takes a booking number.
 * @param {Ctx} ctx
 * @param {{ conversationId: string, assignments: { makeup?: string, shoot: string, edit: string } }} body
 */
export async function create(ctx, { conversationId, assignments }) {
  let code;
  try {
    code = await withBookableProposal(
      ctx,
      conversationId,
      async (lockedCtx, { conversation, proposal }) => {
        const q = lockedCtx.db;
        if (proposal?.status === 'accepted' && typeof proposal.makeup_required !== 'boolean') {
          throw internal();
        }
        await checkAssignments(q, assignments, proposal);

        if (!Number.isSafeInteger(proposal.edited_photos) || proposal.edited_photos <= 0) {
          throw internal();
        }
        const items = proposal.items.map(({ label, resources, start, end }) => ({
          label,
          resources,
          start,
          end,
        }));
        await checkMakeupSchedule(q, items, proposal.makeup_required);
        await assertSchedulable(q, items);

        const shootType = await repo.shootTypeOf(q, proposal.package_id);
        if (!shootType) throw internal();
        const latestExtras = await repo.latestRequestExtras(q, conversationId);
        const extras =
          latestExtras === null
            ? proposal.extras
            : [
                ...proposal.extras.filter((name) => !COSTUMES.has(name)),
                ...latestExtras.filter((name) => COSTUMES.has(name)),
              ];
        const deposit = depositFor(proposal.price);
        const newCode = await repo.nextBookingCode(q);
        await repo.insertBooking(q, {
          code: newCode,
          conversationId,
          proposalId: proposal.id,
          customerId: conversation.customer_id,
          createdBy: lockedCtx.user.id,
          packageId: proposal.package_id,
          packageName: proposal.package_name,
          shootType,
          price: proposal.price,
          deposit,
          remaining: remainingFor(proposal.price, deposit),
          editedPhotos: proposal.edited_photos,
          extras,
          headcount: proposal.headcount,
          makeupRequired: proposal.makeup_required,
          items,
          createdAt: lockedCtx.now(),
        });
        // Stores the chosen staff; the jobs are created when the booking becomes Đã đặt lịch.
        await createJobsForBooking({ db: q }, { code: newCode }, assignments);
        return newCode;
      },
    );
  } catch (err) {
    // The unique conversation link is the last guard against a duplicate.
    if (err.code === '23505' && err.constraint === 'bookings_conversation_id_key') {
      throw invalid('Hội thoại này đã có booking.');
    }
    throw err;
  }
  return detail(ctx, code);
}

// ---------------------------------------------------------------------------------------------
// The payment lock of schedule and cancel (PO 20, 21)

// An attempt can still settle only while its part is unpaid and the booking is at that step; an
// abandoned attempt that can never settle does not lock the booking (Changes, 2026-11-27).
function canSettle(facts, payment) {
  return payment.type === 'deposit'
    ? facts.status === WAITING && !facts.depositPaid
    : facts.status === BOOKED && !facts.remainingPaid;
}

async function assertNoLivePayment(q, facts, now, action) {
  // Both callers already hold the booking lock. Use the same post-lock actual time for the
  // persisted expiry and the decision, independently of APP_NOW and PostgreSQL transaction time.
  const realNow = new Date();
  await repo.expirePayments(q, facts.code, now, realNow);
  const live = (await repo.paymentsOf(q, [facts.code])).filter(
    (p) => p.status === 'Chờ thanh toán' && !isExpired(p, now, realNow) && canSettle(facts, p),
  );
  if (live.length === 0) return;
  const until = new Date(
    Math.max(...live.map((p) => (gatewayDeadline(p) ?? p.expires_at).getTime())),
  );
  const { time: clock, date } = vnParts(until);
  throw invalid(`Khách đang thanh toán. Bạn có thể ${action} sau ${clock} ngày ${date}.`);
}

async function lockedFacts(q, code) {
  const row = await repo.lockBooking(q, code);
  if (!row) throw missingBooking();
  return bookingFacts({ db: q }, code);
}

// ---------------------------------------------------------------------------------------------
// PATCH /api/admin/bookings/{code}/schedule (R7)

// Only the times change: the same number of milestones, the same people and rooms, the same
// lengths.
function checkSameShape(current, items) {
  if (items.length !== current.length) {
    throw validationFailed({ items: 'Giữ nguyên số mốc lịch.' });
  }
  const fields = {};
  items.forEach((item, n) => {
    const before = current[n];
    const same =
      item.resources.length === before.resources.length &&
      item.resources.every((r) => before.resources.includes(r));
    if (!same) fields[`items[${n}].resources`] = 'Giữ nguyên người và phòng đã chọn.';
    const length = Date.parse(item.end) - Date.parse(item.start);
    if (length !== before.end_at.getTime() - before.start_at.getTime()) {
      fields[`items[${n}].end`] = 'Giữ nguyên thời lượng.';
    }
  });
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
}

/**
 * Moves a booking to new times. A waiting booking with a paid deposit is confirmed at the new
 * time; a booked one keeps its jobs and gets its reminder recomputed.
 * @param {Ctx} ctx
 * @param {string} code
 * @param {Array<{ resources: string[], start: string, end: string }>} items
 */
export async function reschedule(ctx, code, items) {
  await inTransaction(ctx.db, async (q) => {
    const facts = await lockedFacts(q, code);
    const current = await repo.itemsOf(q, [code]);
    checkSameShape(current, items);

    assertTransition(facts, 'reschedule');
    const shoot = await repo.jobStatus(q, code, 'shoot');
    if (shoot === 'Đang làm' || shoot === 'Hoàn thành') {
      throw invalid('Không thể đổi giờ khi việc chụp đã bắt đầu hoặc đã xong.');
    }
    const now = ctx.now();
    await assertNoLivePayment(q, facts, now, 'đổi giờ');

    // Labels stay those of the agreed milestones.
    const moved = items.map((item, n) => ({ ...item, label: current[n].label }));
    // The clash check only reads. Holding the people and the room first makes a deposit or another
    // reschedule for the same slot wait, then see this booking's new times once it commits. Same lock
    // order as the deposit: the booking, then the resources by key.
    await repo.lockResources(
      q,
      moved.flatMap((item) => item.resources),
    );
    await assertSchedulable(q, moved, code);
    await repo.updateItemTimes(q, code, items);

    const shared = { db: q, now: () => now };
    if (facts.status === WAITING && facts.depositPaid) {
      // R4 at the new time: the deposit is already paid, so the slot is held now.
      await repo.confirmBooking(q, code, now);
      await assignStaff(shared, { code });
      await scheduleReminders(shared, { code });
    } else if (facts.status === BOOKED) {
      await scheduleReminders(shared, { code });
    }
  });
  return detail(ctx, code);
}

// ---------------------------------------------------------------------------------------------
// POST /api/admin/bookings/{code}/cancel (R7)

/**
 * Cancels a booking: the people and room are free again (only Đã đặt lịch holds a slot), unsent
 * reminders are dropped, jobs, payments and the conversation link stay.
 * @param {Ctx} ctx
 * @param {string} code
 */
export async function cancel(ctx, code) {
  await inTransaction(ctx.db, async (q) => {
    const facts = await lockedFacts(q, code);
    assertTransition(facts, 'cancel');
    const now = ctx.now();
    await assertNoLivePayment(q, facts, now, 'hủy booking');
    await repo.cancelBooking(q, code, now);
    await scheduleReminders({ db: q, now: () => now }, { code });
  });
  return detail(ctx, code);
}

// ---------------------------------------------------------------------------------------------
// PUT /api/admin/bookings/{code}/final-link (PO 29)

/**
 * Stores or replaces the final link once the booking is booked, fully paid and edited.
 * @param {Ctx} ctx
 * @param {string} code
 * @param {string} url
 */
export async function saveFinalLink(ctx, code, url) {
  await inTransaction(ctx.db, async (q) => {
    const facts = await lockedFacts(q, code);
    const edit = await repo.jobStatus(q, code, 'edit');
    if (
      facts.status !== BOOKED ||
      !facts.depositPaid ||
      !facts.remainingPaid ||
      edit !== 'Hoàn thành'
    ) {
      throw invalid('Chỉ gắn link khi khách đã trả đủ và việc chỉnh ảnh đã hoàn thành.');
    }
    await repo.setFinalLink(q, code, url);
  });
  return detail(ctx, code);
}
