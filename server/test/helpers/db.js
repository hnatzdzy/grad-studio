import { createDb, migrate } from '../../src/db.js';

/**
 * The pool to the database in DATABASE_URL, which the tests may erase.
 * @returns {import('pg').Pool}
 */
export function createTestDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set: the tests need an empty PostgreSQL database');
  return createDb(url);
}

/**
 * Erases everything in the database in DATABASE_URL, then applies the migrations: an empty
 * database with the current schema. Call it in `before` of a test file that writes data; the V2
 * seed functions build on it.
 * @param {import('pg').Pool} db
 */
export async function resetDb(db) {
  await db.query('DROP SCHEMA public CASCADE');
  await db.query('CREATE SCHEMA public');
  await migrate(db);
}
