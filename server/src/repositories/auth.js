// SQL of docs/api/auth.md. Request data is always a parameter.

/** @param {import('pg').Pool | import('pg').PoolClient} db @param {string} email lower case */
export async function findUserByEmail(db, email) {
  const { rows } = await db.query(
    'SELECT id, name, role, status, password_hash FROM users WHERE email = $1',
    [email],
  );
  return rows[0] ?? null;
}

/** @param {import('pg').Pool | import('pg').PoolClient} db @param {string} id */
export async function findUserById(db, id) {
  const { rows } = await db.query('SELECT id, name, role, status FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

/** @param {import('pg').Pool | import('pg').PoolClient} db @param {string} email lower case */
export async function emailTaken(db, email) {
  const { rowCount } = await db.query('SELECT 1 FROM users WHERE email = $1', [email]);
  return rowCount > 0;
}

/**
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {{ name: string, email: string, phone: string, passwordHash: string, createdAt: Date }} user
 * @returns {Promise<{ id: string, name: string, role: string }>}
 */
export async function createCustomer(db, { name, email, phone, passwordHash, createdAt }) {
  const { rows } = await db.query(
    `INSERT INTO users (id, email, password_hash, name, phone, role, created_at)
     VALUES ('u-' || nextval('user_number_seq'), $1, $2, $3, $4, 'customer', $5)
     RETURNING id, name, role`,
    [email, passwordHash, name, phone, createdAt],
  );
  return rows[0];
}

/** @param {import('pg').Pool | import('pg').PoolClient} db @param {string} id @param {Date} at */
export async function recordSignIn(db, id, at) {
  await db.query('UPDATE users SET last_login_at = $2 WHERE id = $1', [id, at]);
}
