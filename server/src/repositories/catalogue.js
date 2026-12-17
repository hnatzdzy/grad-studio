// SQL of docs/api/catalogue.md. Parameterised queries only; the order of every list is the
// `position` the seed gives (services, packages within the order of their service, extras, samples,
// reviews).

/**
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @returns {Promise<Array<{ id: string, name: string, description: string, cover_url: string,
 *   cover_alt: string }>>}
 */
export async function listServices(db) {
  const { rows } = await db.query(
    'SELECT id, name, description, cover_url, cover_alt FROM services ORDER BY position',
  );
  return rows;
}

const PACKAGE_COLUMNS = `p.id, p.service_id, p.name, p.shoot_type, p.pricing, p.price,
  p.headcount_min, p.headcount_max, p.duration_minutes, p.includes_makeup, p.edited_photos, p.cover_url, p.cover_alt`;

/**
 * Every package, in the order of its service, then in seed order.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 */
export async function listPackages(db) {
  const { rows } = await db.query(
    `SELECT ${PACKAGE_COLUMNS}
     FROM packages p JOIN services s ON s.id = p.service_id
     ORDER BY s.position, p.position`,
  );
  return rows;
}

/**
 * One package with the name of its service, or null.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string} packageId
 */
export async function findPackage(db, packageId) {
  const { rows } = await db.query(
    `SELECT ${PACKAGE_COLUMNS}, p.description, p.highlights, s.name AS service_name
     FROM packages p JOIN services s ON s.id = p.service_id
     WHERE p.id = $1`,
    [packageId],
  );
  return rows[0] ?? null;
}

/** @param {import('pg').Pool | import('pg').PoolClient} db */
export async function listExtras(db) {
  const { rows } = await db.query('SELECT name, description FROM extras ORDER BY position');
  return rows;
}

/**
 * The extras shown with a package, in catalogue order.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string} packageId
 */
export async function listPackageExtras(db, packageId) {
  const { rows } = await db.query(
    `SELECT e.name, e.description
     FROM package_extras pe JOIN extras e ON e.name = pe.extra_name
     WHERE pe.package_id = $1
     ORDER BY e.position`,
    [packageId],
  );
  return rows;
}

/**
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string} packageId
 */
export async function listSamples(db, packageId) {
  const { rows } = await db.query(
    'SELECT url, alt FROM package_samples WHERE package_id = $1 ORDER BY position',
    [packageId],
  );
  return rows;
}

/**
 * Every review, or the reviews of one service.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @param {string} [serviceId]
 */
export async function listReviews(db, serviceId) {
  const { rows } =
    serviceId === undefined
      ? await db.query('SELECT id, service_id, author_name, text FROM reviews ORDER BY position')
      : await db.query(
          `SELECT id, service_id, author_name, text FROM reviews
           WHERE service_id = $1 ORDER BY position`,
          [serviceId],
        );
  return rows;
}

/**
 * The opening hours the Superadmin saved (the one settings row), as stored.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 */
export async function openingHours(db) {
  const { rows } = await db.query('SELECT opening_hours FROM settings WHERE id = 1');
  return rows[0]?.opening_hours ?? null;
}
