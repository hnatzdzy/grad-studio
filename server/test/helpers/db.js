import { seed } from '../../db/seed/index.js';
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

/**
 * A pool to an erased database holding the seed: the starting state of every test file that reads
 * the story's data. Reseed with `seed(db)` from db/seed/index.js in `beforeEach` when a test
 * changes rows. Preview files are not copied (no UPLOAD_DIR): a test that reads the bytes copies
 * them itself.
 * @returns {Promise<import('pg').Pool>}
 */
export async function seededTestDb() {
  const db = createTestDb();
  await resetDb(db);
  await seed(db);
  return db;
}
