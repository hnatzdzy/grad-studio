import { vnIso } from '../time.js';
import { toPayment } from './payments.js';

export async function findBooking(db, code) {
  return (
    await db.query(
      'SELECT b.*, u.name AS customer_name FROM bookings b JOIN users u ON u.id = b.customer_id WHERE b.code = $1',
      [code],
    )
  ).rows[0];
}
export async function ownedBookings(db, customerId) {
  return (
    await db.query(
      'SELECT b.*, u.name AS customer_name FROM bookings b JOIN users u ON u.id = b.customer_id WHERE b.customer_id = $1 ORDER BY substring(b.code FROM 4)::numeric DESC',
      [customerId],
    )
  ).rows;
}
export async function publicBooking(db, b) {
  const resources = (
    await db.query(
      'SELECT DISTINCT r.key, r.name FROM resources r JOIN booking_item_resources ir ON ir.resource = r.key JOIN booking_items i ON i.id = ir.item_id WHERE i.booking_code = $1 ORDER BY r.key',
      [b.code],
    )
  ).rows;
  const jobs = (await db.query('SELECT type, status FROM jobs WHERE booking_code = $1', [b.code]))
    .rows;
  const photoCount = (
    await db.query('SELECT count(*)::int total FROM previews WHERE booking_code = $1', [b.code])
  ).rows[0].total;
  const editing = (
    await db.query(
      "SELECT count(*)::int total, count(*) FILTER (WHERE edit_status = 'Đã xong')::int done FROM selection_photos WHERE booking_code = $1",
      [b.code],
    )
  ).rows[0];
  const items = (
    await db.query(
      'SELECT i.*, ARRAY(SELECT r.resource FROM booking_item_resources r WHERE r.item_id = i.id ORDER BY r.resource) AS resources FROM booking_items i WHERE i.booking_code = $1 ORDER BY i.start_at, i.position',
      [b.code],
    )
  ).rows;
  const assignments = (
    await db.query(
      'SELECT job_type, user_id FROM booking_assignments WHERE booking_code = $1 ORDER BY job_type',
      [b.code],
    )
  ).rows;
  const payments = (
    await db.query(
      'SELECT * FROM payments WHERE booking_code = $1 ORDER BY created_at, substring(id FROM 5)::numeric',
      [b.code],
    )
  ).rows;
  return {
    code: b.code,
    conversationId: b.conversation_id,
    customerId: b.customer_id,
    customerName: b.customer_name,
    createdBy: b.created_by,
    status: b.status,
    shootType: b.shoot_type,
    packageId: b.package_id,
    package: b.package_name,
    editedPhotos: b.edited_photos,
    makeupRequired: b.makeup_required,
    resourceDetails: resources.map((r) => ({ id: r.key, name: r.name })),
    progress: {
      canPayRemaining:
        b.status === 'Đã đặt lịch' &&
        payments.some((p) => p.type === 'deposit' && p.status === 'Đã thanh toán') &&
        !payments.some((p) => p.type === 'remaining' && p.status === 'Đã thanh toán') &&
        jobs.some((j) => j.type === 'shoot' && j.status === 'Hoàn thành') &&
        editing.total > 0,
      shootStatus: jobs.find((j) => j.type === 'shoot')?.status ?? null,
      editStatus: jobs.find((j) => j.type === 'edit')?.status ?? null,
      previewsUploaded: photoCount > 0 ? true : jobs.length ? false : null,
      editing: editing.total ? { done: editing.done, total: editing.total } : null,
    },
    price: b.price,
    deposit: b.deposit,
    remaining: b.remaining,
    ...(b.headcount === null ? {} : { headcount: b.headcount }),
    extras: b.extras,
    items: items.map((i) => ({
      label: i.label,
      resources: i.resources,
      start: vnIso(i.start_at),
      end: vnIso(i.end_at),
    })),
    assignments: Object.fromEntries(assignments.map((a) => [a.job_type, a.user_id])),
    payments: payments.map(toPayment),
    finalFileUrl: b.final_link,
  };
}
