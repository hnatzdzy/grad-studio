// SQL of docs/api/availability.md. The clash check itself is the shared checkClash
// (services/availability.js).

/**
 * The people and rooms that can be scheduled, in the order of the seed.
 * @param {import('pg').Pool | import('pg').PoolClient} db
 * @returns {Promise<Array<{ key: string, name: string, user_id: string | null, jobs: string[] }>>}
 */
export async function listResources(db) {
  const { rows } = await db.query(
    'SELECT key, name, user_id, jobs FROM resources ORDER BY position',
  );
  return rows;
}
