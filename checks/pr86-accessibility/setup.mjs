/* global process, console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Prepares the database for checks/pr86-accessibility/admin-po36-a11y.browser.mjs: an erased
// database with the shared seed, nothing else. The harness then reaches every state through the
// real endpoints (Hoa's customer request, Thảo's A1 form, Hoa's answer, Thảo's booking).
//
//   node --env-file=server/.env checks/pr86-accessibility/setup.mjs <abs upload dir>
//
// It erases the database in DATABASE_URL and refuses one the test guard of
// server/test/helpers/db.js refuses (a database with tables whose name does not end in _test).
// Run it only while nothing else uses that database and Express is stopped.
import { isAbsolute } from 'node:path';
import { seed } from '../../server/db/seed/index.js';
import { createTestDb, resetDb } from '../../server/test/helpers/db.js';

const uploadDir = process.argv[2];
if (!uploadDir || !isAbsolute(uploadDir)) throw new Error('Pass the absolute UPLOAD_DIR');

const db = createTestDb();
try {
  const others = await db.query(
    `SELECT count(*)::int AS n FROM pg_stat_activity
     WHERE datname = current_database() AND pid <> pg_backend_pid()`,
  );
  if (others.rows[0].n > 0) {
    throw new Error(`${others.rows[0].n} other session(s) use the database; stop them first`);
  }
  await resetDb(db);
  await seed(db, { uploadDir });
  const { rows } = await db.query(
    `SELECT c.status, p.status AS proposal,
       (SELECT b.code FROM bookings b WHERE b.conversation_id = c.id) AS booking
     FROM conversations c LEFT JOIN proposals p ON p.id = c.current_proposal_id
     WHERE c.id = 'conv-offer-accepted'`,
  );
  console.info('conv-offer-accepted after the seed:', JSON.stringify(rows[0] ?? null));
} finally {
  await db.end();
}
