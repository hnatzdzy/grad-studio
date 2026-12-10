import http from 'node:http';
import process from 'node:process';
import { createApp } from '../server/src/app.js';
import { createDb } from '../server/src/db.js';
import { loadConfig } from '../server/src/config.js';

const config = loadConfig();
const db = createDb(config.databaseUrl);
const server = http.createServer(createApp({ db, config }));
server.listen(0, '127.0.0.1', () => {
  process.send({ base: `http://127.0.0.1:${server.address().port}` });
});
process.on('SIGTERM', () => {
  server.closeAllConnections();
  server.close(() => db.end().finally(() => process.exit(0)));
});
