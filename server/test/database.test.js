import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDb, resetDb } from './helpers/index.js';

describe('skeleton: the test database', () => {
  let db;
  before(() => {
    db = createTestDb();
  });
  after(() => db.end());

  test('skeleton: DATABASE_URL reaches PostgreSQL 17 or later', async (t) => {
    const { rows } = await db.query(
      "SELECT current_setting('server_version') AS version, current_setting('server_version_num')::int AS num",
    );
    t.diagnostic(`PostgreSQL ${rows[0].version}`);
    assert.ok(rows[0].num >= 170000, `PostgreSQL ${rows[0].version}`);
  });

  test('skeleton: resetDb leaves an empty schema, and can run twice', async () => {
    await resetDb(db);
    await resetDb(db);
    const { rows } = await db.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name <> 'schema_migrations'",
    );
    assert.deepEqual(rows, []);
  });
});
