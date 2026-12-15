// npm run seed: applies the migrations, then recreates the starting data of the brief's story in
// one transaction. Every file deletes its own rows (in reverse order, so no key points at a deleted
// row) and adds them again (in order), so an empty and a seeded database end in the same state.
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { createDb, migrate } from '../../src/db.js';
import * as users from './users.js';
import * as catalogue from './catalogue.js';
import * as schedule from './schedule.js';
import * as conversations from './conversations.js';
import * as bookings from './bookings.js';
import * as payments from './payments.js';
import * as gallery from './gallery.js';
import * as reminders from './reminders.js';

/** The order in which the files add their rows; they delete them in the reverse order. */
export const SEED_FILES = [
  users,
  catalogue,
  schedule,
  conversations,
  bookings,
  payments,
  gallery,
  reminders,
];

export const DEMO_PASSWORD = 'demo1234';

// The demo password's bcryptjs hash (cost 10, random salt), computed once per process. `npm run
// seed` seeds once, so nothing changes there; a test file reseeds before every test and would
// otherwise spend a full bcrypt hash on each reseed.
let demoPasswordHash = null;

/**
 * @param {import('pg').Pool} db
 * @param {{ uploadDir?: string | null }} [options] where the preview files are copied
 */
export async function seed(db, { uploadDir = null } = {}) {
  await migrate(db);
  // One hash for every seeded account; each sign-in still checks it with bcryptjs.
  demoPasswordHash ??= bcrypt.hash(DEMO_PASSWORD, 10);
  const passwordHash = await demoPasswordHash;
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    for (const file of [...SEED_FILES].reverse()) await file.remove(client);
    for (const file of SEED_FILES) await file.insert(client, { passwordHash, uploadDir });
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Run as a command (npm run seed), not when a test imports this file.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadConfig } = await import('../../src/config.js');
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(`The seed cannot run: ${err.message}`);
    process.exit(1);
  }
  const db = createDb(config.databaseUrl);
  try {
    await seed(db, { uploadDir: config.uploadDir });
    console.info('Seed done: GS-1024 and the demo accounts are in place.');
  } catch (err) {
    console.error(`The seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
