import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const MIGRATIONS_DIR = fileURLToPath(new URL('../db/migrations/', import.meta.url));

/**
 * The connection pool to PostgreSQL. It connects when the first query runs.
 * @param {string} connectionString the DATABASE_URL
 * @returns {import('pg').Pool}
 */
export function createDb(connectionString) {
  const pool = new pg.Pool({ connectionString });
  // An error on an idle connection (the database restarted) must not stop the server.
  pool.on('error', (err) => console.error('PostgreSQL connection error:', err.message));
  // Nor may one on a connection in use: without a listener it ends the process. The query that uses
  // the connection next rejects, and its caller reports that.
  pool.on('connect', (client) => client.on('error', () => {}));
  return pool;
}

/**
 * Runs `work` in one transaction. Given the pool, it opens the transaction, commits when `work`
 * returns and rolls back when it throws. Given the client of a transaction the caller already
 * opened, it runs `work` inside that transaction, so shared functions can be combined in one.
 * When the connection is lost, PostgreSQL has already rolled back: the first error is thrown and the
 * client is closed instead of going back to the pool.
 * @template T
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {(client: import('pg').PoolClient) => Promise<T>} work
 * @returns {Promise<T>}
 */
export async function inTransaction(db, work) {
  if (!(db instanceof pg.Pool)) return work(db);
  const client = await db.connect();
  let broken = false;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => (broken = true));
    throw err;
  } finally {
    client.release(broken);
  }
}

/**
 * Applies every `db/migrations/NNN-<name>.sql` that has not run yet, in file-name order, each in
 * its own transaction. Number ranges: Vy 000–099, Hằng 100–199, Yến 200–299 (KE-HOACH §10.4).
 * @param {import('pg').Pool} db
 * @param {string} [dir]
 * @returns {Promise<string[]>} the names of the files applied now
 */
export async function migrate(db, dir = MIGRATIONS_DIR) {
  await db.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
  );
  const done = new Set(
    (await db.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name),
  );
  const files = (await readdir(dir)).filter((name) => name.endsWith('.sql')).sort();

  const applied = [];
  for (const name of files) {
    if (done.has(name)) continue;
    const sql = await readFile(join(dir, name), 'utf8');
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
      await client.query('COMMIT');
      applied.push(name);
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`Migration ${name} failed: ${err.message}`, { cause: err });
    } finally {
      client.release();
    }
  }
  return applied;
}
