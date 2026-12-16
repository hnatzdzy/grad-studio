import http from 'node:http';
import { startCalendar } from './services/calendar-worker.js';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createDb } from './db.js';
import { makeNow } from './clock.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(`The server cannot start: ${err.message}`);
  process.exit(1);
}

const db = createDb(config.databaseUrl);
const server = http.createServer(createApp({ config, db }));

server.on('error', (err) => {
  console.error(`The server cannot listen on port ${config.port}: ${err.message}`);
  process.exit(1);
});

// No host: Node listens on every interface (IPv6 and IPv4 where the machine has both).
server.listen(config.port, () => {
  console.info(`GradStudio server listening on port ${config.port}`);
});

// Stops taking requests, closes idle keep-alive connections (which would keep server.close
// waiting), then the pool.
const stopCalendar = startCalendar(db, config.calendar, makeNow(config.appNow));
function shutdown() {
  stopCalendar();
  server.close(() => db.end().finally(() => process.exit(0)));
  server.closeIdleConnections();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
