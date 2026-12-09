/* global process, console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Prepares the database for `checks/f9-payment-ui.browser.mjs --mode express`: the shared seed,
// then GS-1020 made ready for the 70% with the existing test helpers (a saved choice of three
// photos with one note, booking `Đã đặt lịch`), as server/test/R6-remaining-payment.test.js
// does. The production seed and helpers are not changed.
//
//   node --env-file=server/.env checks/f9-payment-ui.express-setup.mjs <abs upload dir> [paid-link]
//
// `paid-link` (for `--mode acceptance --phase paid-link`) goes one step further with the same
// test helper, setBookingState: a paid remaining payment row and an example final link
// (https://example.com/anh-cuoi/GS-1020). That is SQL/helper setup, not a gateway payment and not
// the staff/Admin final-link endpoint.
//
// `paid-edited` (for `--phase final-link`): the same paid remaining row from setBookingState and
// the edit job set to `Hoàn thành` with one SQL update, but no final link: the harness then stores
// it through the real PUT /api/admin/bookings/GS-1020/final-link.
//
// It erases the database in DATABASE_URL, and refuses one that the test guard of
// server/test/helpers/db.js refuses (a database with tables whose name does not end in _test).
// Run it only while nothing else uses that database.
import { isAbsolute } from 'node:path';
import { seed } from '../server/db/seed/index.js';
import { createTestDb, resetDb } from '../server/test/helpers/db.js';
import { setBookingState } from '../server/test/helpers/states.js';
import { photoIdOf, saveSelectionRows } from '../server/test/fixtures/staff-gallery.js';

const uploadDir = process.argv[2];
if (!uploadDir || !isAbsolute(uploadDir)) throw new Error('Pass the absolute UPLOAD_DIR');
const stage = process.argv[3] ?? 'unpaid';
if (!['unpaid', 'paid-link', 'paid-edited'].includes(stage))
  throw new Error('The stage is unpaid, paid-link or paid-edited');

const db = createTestDb();
try {
  await resetDb(db);
  await seed(db, { uploadDir });
  const choice = [1, 2, 3].map((n) => photoIdOf('GS-1020', n));
  await saveSelectionRows(db, 'GS-1020', choice, {
    notes: { [choice[0]]: 'Làm sáng da giúp em' },
  });
  await setBookingState(
    db,
    'GS-1020',
    stage === 'unpaid'
      ? 'Đã đặt lịch'
      : { status: 'Đã đặt lịch', remainingPaid: true, finalLink: stage === 'paid-link' },
  );
  if (stage === 'paid-edited') {
    const done = await db.query(
      "UPDATE jobs SET status = 'Hoàn thành' WHERE booking_code = 'GS-1020' AND type = 'edit'",
    );
    if (done.rowCount !== 1) throw new Error('GS-1020 has no edit job to complete');
  }
  const { rows } = await db.query(
    `SELECT b.status, (SELECT count(*)::int FROM previews p WHERE p.booking_code = b.code) AS previews,
       (SELECT count(*)::int FROM payments p WHERE p.booking_code = b.code AND p.type = 'remaining') AS remaining,
       b.final_link,
       (SELECT j.status FROM jobs j WHERE j.booking_code = b.code AND j.type = 'edit') AS edit
     FROM bookings b WHERE b.code = 'GS-1020'`,
  );
  console.info(`GS-1020 ready (${stage}):`, JSON.stringify(rows[0]));
} finally {
  await db.end();
}
