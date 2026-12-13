/* global process, console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Fixture of the `catalogue-32` scenario of customer-final-verification.browser.mjs (brief
// docs/brief/entries/pa4/2026-12-10T23-09-hang-customer-final-verification-gaps.md). It changes
// the catalogue of the test database while Bảo's request form stays open, so that the form's own
// **Tải lại danh sách gói** reloads a changed catalogue.
//
//   node --env-file=server/.env checks/customer-final-verification/catalogue-fixture.mjs <step> <capture.json>
//
// Steps, in this order, on a fresh seed (checks/customer-po36-ui/setup.mjs):
//   add-test-packages  two copies of pkg-ky-yeu, pkg-thu-nghiem-mot (Gói thử nghiệm một) and
//                      pkg-thu-nghiem-hai (Gói thử nghiệm hai), at the last positions
//   drop-first         writes the rows of the extra Trang điểm (extras and package_extras) to
//                      <capture.json>, then removes pkg-thu-nghiem-mot and that extra
//   restore-extra      inserts exactly the rows of <capture.json> again (same name, description,
//                      positions, packages) and removes pkg-thu-nghiem-hai
// Stored requests, messages and proposals are not touched. The packages removed are the copies,
// so every package an original package_extras row of Trang điểm points to still exists when it
// is restored. The shared seed is not changed; the next scenario starts from setup.mjs. It opens
// DATABASE_URL through the shared test helper, refuses a database whose name does not end in
// _test, runs each step in one transaction and prints row counts only.
import { readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { createTestDb } from '../../server/test/helpers/db.js';

const [step, capture] = process.argv.slice(2);
if (!capture || !isAbsolute(capture)) throw new Error('Pass the step and an absolute capture file');
const EXTRA = 'Trang điểm';
const pool = createTestDb();
const db = await pool.connect();
const counts = {};

async function copyKyYeu(id, name) {
  const r = await db.query(
    `INSERT INTO packages
     SELECT (jsonb_populate_record(NULL::packages, to_jsonb(p) || jsonb_build_object(
       'id', $1::text, 'name', $2::text,
       'position', (SELECT max(position) + 1 FROM packages)))).*
     FROM packages p WHERE p.id = 'pkg-ky-yeu'`,
    [id, name],
  );
  return r.rowCount;
}

async function dropPackage(id) {
  const used = await db.query(
    `SELECT (SELECT count(*)::int FROM proposals WHERE package_id = $1)
          + (SELECT count(*)::int FROM bookings WHERE package_id = $1) AS n`,
    [id],
  );
  if (used.rows[0].n) throw new Error(`${id} is used by a proposal or booking`);
  return (await db.query('DELETE FROM packages WHERE id = $1', [id])).rowCount;
}

try {
  const name = (await db.query('SELECT current_database() AS n')).rows[0].n;
  if (!name.endsWith('_test')) throw new Error(`${name} is not a test database`);
  await db.query('BEGIN');
  if (step === 'add-test-packages') {
    counts.packagesAdded =
      (await copyKyYeu('pkg-thu-nghiem-mot', 'Gói thử nghiệm một')) +
      (await copyKyYeu('pkg-thu-nghiem-hai', 'Gói thử nghiệm hai'));
  } else if (step === 'drop-first') {
    const extras = (await db.query('SELECT * FROM extras WHERE name = $1', [EXTRA])).rows;
    const links = (
      await db.query(
        'SELECT * FROM package_extras WHERE extra_name = $1 ORDER BY package_id, position',
        [EXTRA],
      )
    ).rows;
    if (extras.length !== 1) throw new Error(`${EXTRA} is not in the catalogue`);
    writeFileSync(capture, `${JSON.stringify({ extras, packageExtras: links }, null, 2)}\n`);
    counts.packagesRemoved = await dropPackage('pkg-thu-nghiem-mot');
    counts.packageExtrasRemoved = (
      await db.query('DELETE FROM package_extras WHERE extra_name = $1', [EXTRA])
    ).rowCount;
    counts.extrasRemoved = (await db.query('DELETE FROM extras WHERE name = $1', [EXTRA])).rowCount;
    counts.packageExtrasCaptured = links.length;
  } else if (step === 'restore-extra') {
    const saved = JSON.parse(readFileSync(capture, 'utf8'));
    counts.extrasRestored = 0;
    for (const row of saved.extras)
      counts.extrasRestored += (
        await db.query(
          `INSERT INTO extras SELECT (jsonb_populate_record(NULL::extras, $1::jsonb)).*`,
          [JSON.stringify(row)],
        )
      ).rowCount;
    counts.packageExtrasRestored = 0;
    for (const row of saved.packageExtras)
      counts.packageExtrasRestored += (
        await db.query(
          `INSERT INTO package_extras SELECT (jsonb_populate_record(NULL::package_extras, $1::jsonb)).*`,
          [JSON.stringify(row)],
        )
      ).rowCount;
    counts.packageExtrasCaptured = saved.packageExtras.length;
    counts.packagesRemoved = await dropPackage('pkg-thu-nghiem-hai');
  } else {
    throw new Error('step: add-test-packages | drop-first | restore-extra');
  }
  await db.query('COMMIT');
  console.info(JSON.stringify({ step, ...counts }));
  const ok =
    (step !== 'add-test-packages' || counts.packagesAdded === 2) &&
    (step !== 'drop-first' || (counts.packagesRemoved === 1 && counts.extrasRemoved === 1)) &&
    (step !== 'restore-extra' ||
      (counts.extrasRestored === 1 &&
        counts.packageExtrasRestored === counts.packageExtrasCaptured &&
        counts.packagesRemoved === 1));
  if (!ok) process.exitCode = 1;
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  db.release();
  await pool.end();
}
