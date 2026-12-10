/* global process, console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Fixture of the `prefill-refresh` scenario of checks/customer-po36-ui/customer-po36-ui.browser.mjs
// (brief of 10/12/2026 20:04). It changes the catalogue of the test database while Bảo's request
// form is open, so that the form's own **Tải lại danh sách gói** reloads a changed catalogue.
//
//   node --env-file=server/.env checks/customer-request-prefill/catalogue-refresh.mjs <step>
//
// Steps, in this order, on a fresh seed:
//   add-test-package   a copy of pkg-ky-yeu as pkg-thu-nghiem (Gói thử nghiệm), last position
//   drop-ky-yeu        removes pkg-ky-yeu
//   drop-test-package  removes pkg-thu-nghiem and the extra Trang điểm
// Stored requests and proposals are not touched. The shared seed is not changed; the next
// scenario starts from setup.mjs. It uses the shared test helper, which refuses a database that
// is not a test database, and prints row counts only.
import { createTestDb } from '../../server/test/helpers/db.js';

const step = process.argv[2];
const db = createTestDb();
const counts = {};
try {
  if (step === 'add-test-package') {
    const r = await db.query(
      `INSERT INTO packages
       SELECT (jsonb_populate_record(NULL::packages, to_jsonb(p) || jsonb_build_object(
         'id', 'pkg-thu-nghiem', 'name', 'Gói thử nghiệm',
         'position', (SELECT max(position) + 1 FROM packages)))).*
       FROM packages p WHERE p.id = 'pkg-ky-yeu'`,
    );
    counts.packagesAdded = r.rowCount;
  } else if (step === 'drop-ky-yeu' || step === 'drop-test-package') {
    const id = step === 'drop-ky-yeu' ? 'pkg-ky-yeu' : 'pkg-thu-nghiem';
    const used = await db.query(
      `SELECT (SELECT count(*)::int FROM proposals WHERE package_id = $1)
            + (SELECT count(*)::int FROM bookings WHERE package_id = $1) AS n`,
      [id],
    );
    if (used.rows[0].n) throw new Error(`${id} is used by a proposal or booking`);
    counts.packagesRemoved = (await db.query('DELETE FROM packages WHERE id = $1', [id])).rowCount;
    if (step === 'drop-test-package') {
      const name = 'Trang điểm';
      counts.packageExtrasRemoved = (
        await db.query('DELETE FROM package_extras WHERE extra_name = $1', [name])
      ).rowCount;
      counts.extrasRemoved = (
        await db.query('DELETE FROM extras WHERE name = $1', [name])
      ).rowCount;
    }
  } else {
    throw new Error('step: add-test-package | drop-ky-yeu | drop-test-package');
  }
  console.info(JSON.stringify({ step, ...counts }));
  const required = ['packagesAdded', 'packagesRemoved', 'extrasRemoved'].filter((k) => k in counts);
  if (required.some((k) => counts[k] !== 1)) process.exitCode = 1;
} finally {
  await db.end();
}
