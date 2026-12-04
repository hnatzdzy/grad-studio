import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canEraseDatabase, createTestDb, resetDb } from './helpers/index.js';

// npm test erases the database in DATABASE_URL. It must refuse a database that holds data and was
// never used for the tests (the demo database), and still accept the empty database the markers
// give it, whatever its name (rubric step 4).
describe('test database guard', () => {
  test('test database guard: an empty database, a *_test one or one the tests marked may be erased', () => {
    assert.equal(canEraseDatabase({ name: 'whatever', tableCount: 0, marked: false }), true);
    assert.equal(
      canEraseDatabase({ name: 'gradstudio_test', tableCount: 24, marked: false }),
      true,
    );
    assert.equal(canEraseDatabase({ name: 'gradstudio', tableCount: 25, marked: true }), true);
  });

  test('test database guard: a database with tables, not *_test and never marked is refused', () => {
    assert.equal(canEraseDatabase({ name: 'gradstudio', tableCount: 25, marked: false }), false);
  });

  describe('on the database of this run', () => {
    let db;
    before(() => {
      db = createTestDb();
    });
    after(() => db.end());

    test('test database guard: resetDb marks the database it erased as a test database', async () => {
      await resetDb(db);
      const { rowCount } = await db.query(
        "SELECT 1 FROM information_schema.schemata WHERE schema_name = 'gradstudio_test_marker'",
      );
      assert.equal(rowCount, 1);
    });
  });
});
