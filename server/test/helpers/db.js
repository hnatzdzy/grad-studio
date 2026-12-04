import { seed } from '../../db/seed/index.js';
import { createDb } from '../../src/db.js';

/**
 * The pool to the database in DATABASE_URL, which the tests may erase.
 * @returns {import('pg').Pool}
 */
export function createTestDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set: the tests need an empty PostgreSQL database');
  return createDb(url);
}

// A schema outside `public` that says "the tests have used this database". DROP SCHEMA public does
// not remove it.
const MARKER_SCHEMA = 'gradstudio_test_marker';

/**
 * Whether `npm test` may erase a database: when it is empty (a new database, as the markers give
 * it, whatever its name), when its name ends in `_test`, or when the tests marked it before. A
 * database with tables that is none of these, such as the demo database, is refused.
 * @param {{ name: string, tableCount: number, marked: boolean }} database
 * @returns {boolean}
 */
export function canEraseDatabase({ name, tableCount, marked }) {
  return tableCount === 0 || name.endsWith('_test') || marked;
}

/**
 * Erases everything in the database in DATABASE_URL: an empty schema, as a new database is when
 * the markers run `npm run seed`. The seed applies the migrations itself; use `seededTestDb()` for
 * a database with the schema and the seed. Refuses a database that canEraseDatabase does not
 * allow, and marks the one it erases.
 * @param {import('pg').Pool} db
 */
export async function resetDb(db) {
  const { rows } = await db.query(
    `SELECT current_database() AS name,
       (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS table_count,
       EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = $1) AS marked`,
    [MARKER_SCHEMA],
  );
  const { name, table_count: tableCount, marked } = rows[0];
  if (!canEraseDatabase({ name, tableCount, marked })) {
    throw new Error(
      `npm test refuses to erase the database "${name}": it has tables, its name does not end in ` +
        '_test and the tests never used it. Point DATABASE_URL at a test database (BACKEND.md).',
    );
  }
  await db.query('DROP SCHEMA public CASCADE');
  await db.query('CREATE SCHEMA public');
  await db.query('CREATE SCHEMA IF NOT EXISTS gradstudio_test_marker');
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
