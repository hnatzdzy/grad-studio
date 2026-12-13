/* global process, console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Fixture of the `prefill-gone` scenario of checks/customer-po36-ui/customer-po36-ui.browser.mjs
// (O1, brief of 10/12/2026 18:45). After Bảo has sent, through the real form, a request with
// `Gói Kỷ yếu lớp` and `Thuê áo dài`, this takes that package and that extra out of the
// catalogue of the test database, as a studio would after the request. The stored request is
// not touched. Nothing else changes; the next scenario starts from setup.mjs (a fresh seed).
//
//   node --env-file=server/.env checks/customer-request-prefill/catalogue-gone.mjs
//
// It uses the database of DATABASE_URL through the shared test helper, which refuses a
// database that is not a test database. It prints row counts only.
import { createTestDb } from '../../server/test/helpers/db.js';

const PACKAGE = 'pkg-ky-yeu';
const EXTRA = 'Thuê áo dài';

const db = createTestDb();
try {
  const used = await db.query(
    `SELECT (SELECT count(*)::int FROM proposals WHERE package_id = $1) AS proposals,
            (SELECT count(*)::int FROM bookings WHERE package_id = $1) AS bookings`,
    [PACKAGE],
  );
  if (used.rows[0].proposals || used.rows[0].bookings)
    throw new Error(`${PACKAGE} is used by a proposal or booking; run setup.mjs first`);
  const links = await db.query('DELETE FROM package_extras WHERE extra_name = $1', [EXTRA]);
  const extras = await db.query('DELETE FROM extras WHERE name = $1', [EXTRA]);
  const packages = await db.query('DELETE FROM packages WHERE id = $1', [PACKAGE]);
  const result = {
    packageExtrasRemoved: links.rowCount,
    extrasRemoved: extras.rowCount,
    packagesRemoved: packages.rowCount,
  };
  console.info(JSON.stringify(result));
  if (result.extrasRemoved !== 1 || result.packagesRemoved !== 1) process.exitCode = 1;
} finally {
  await db.end();
}
