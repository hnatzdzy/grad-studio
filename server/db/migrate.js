// Upgrade existing data without the destructive demo reseed.
import { loadConfig } from '../src/config.js';
import { createDb, migrate } from '../src/db.js';

const db = createDb(loadConfig().databaseUrl);
try {
  const applied = await migrate(db);
  console.info(
    applied.length ? `Applied migrations: ${applied.join(', ')}` : 'No pending migrations',
  );
} finally {
  await db.end();
}
