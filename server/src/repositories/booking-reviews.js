import { vnIso } from '../time.js';

export async function booking(db, code, { lock = false } = {}) {
  const sql = `SELECT b.code, b.customer_id, b.status, u.name AS author_name, p.service_id
    FROM bookings b JOIN users u ON u.id = b.customer_id
    JOIN packages p ON p.id = b.package_id WHERE b.code = $1`;
  return (await db.query(lock ? sql + ' FOR UPDATE OF b' : sql, [code])).rows[0];
}

export async function find(db, code) {
  return (await db.query('SELECT * FROM booking_reviews WHERE booking_code = $1', [code])).rows[0];
}

export function publicReview(row) {
  return {
    reviewId: row.id,
    serviceId: row.service_id,
    authorName: row.author_name,
    rating: row.rating,
    text: row.text,
    createdAt: vnIso(row.created_at),
  };
}

export const ownerReview = (row) => ({ ...publicReview(row), bookingCode: row.booking_code });

export async function insert(db, row) {
  const result = await db.query(
    `INSERT INTO booking_reviews
      (id, booking_code, customer_id, service_id, author_name, rating, text, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (booking_code) DO NOTHING RETURNING *`,
    [
      row.id,
      row.bookingCode,
      row.customerId,
      row.serviceId,
      row.authorName,
      row.rating,
      row.text,
      row.createdAt,
    ],
  );
  return result.rows[0];
}

export async function serviceExists(db, serviceId) {
  return (await db.query('SELECT 1 FROM services WHERE id = $1', [serviceId])).rowCount > 0;
}

export async function list(db, serviceId) {
  const { rows } =
    serviceId === undefined
      ? await db.query('SELECT * FROM booking_reviews ORDER BY created_at DESC, id ASC')
      : await db.query(
          'SELECT * FROM booking_reviews WHERE service_id = $1 ORDER BY created_at DESC, id ASC',
          [serviceId],
        );
  return rows.map(publicReview);
}
