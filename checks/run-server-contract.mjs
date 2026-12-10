import { fork } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { setTimeout, clearTimeout } from 'node:timers';
import process from 'node:process';
import console from 'node:console';
import { createContractView } from './contract-view.mjs';
import { runChecker, runContractFiles } from './contract-execution.mjs';
import { loadConfig } from '../server/src/config.js';
import { createDb } from '../server/src/db.js';
import { seed } from '../server/db/seed/index.js';
import { resetDb } from '../server/test/helpers/db.js';

const root = fileURLToPath(new URL('../', import.meta.url));

async function startHost() {
  const child = fork(join(root, 'checks/contract-host.mjs'), [], {
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
    child.kill('SIGTERM');
    try {
      await exited;
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    const base = await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Express did not start within 30 seconds')),
        30000,
      );
      const failed = (error) => {
        clearTimeout(timer);
        reject(error);
      };
      child.once('error', failed);
      child.once('exit', (code) => failed(new Error(`Express exited before readiness: ${code}`)));
      child.once('message', (message) => {
        clearTimeout(timer);
        resolve(message.base);
      });
    });
    return { base, stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

async function main() {
  let only = null;
  let output = null;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (!['--only', '--output'].includes(flag) || !args[i + 1] || args[i + 1].startsWith('--'))
      throw new Error('Use --only file.md (diagnostic) and/or --output report.json');
    if (flag === '--only') only = args[++i];
    else output = args[++i];
  }
  const view = createContractView('pa4');
  let db;
  try {
    if (only && !view.files.includes(only)) throw new Error(`Unknown contract file: ${only}`);
    const config = loadConfig();
    if (!new URL(config.databaseUrl).pathname.endsWith('_test'))
      throw new Error('Contract execution requires a disposable DATABASE_URL ending in _test');
    db = createDb(config.databaseUrl);
    const result = await runContractFiles({
      files: only ? [only] : view.files,
      partial: only !== null,
      output,
      execute: async (name) => {
        await resetDb(db);
        await seed(db, { uploadDir: config.uploadDir });
        const host = await startHost();
        try {
          console.info(`PA#4 FRESH SEED / FRESH EXPRESS: ${name}`);
          const json = join(view.path, `${name}.json`);
          return await runChecker({
            args: [
              join(root, 'docs/requires/contract-check.mjs'),
              '--repo',
              view.path,
              '--base',
              host.base,
              '--only',
              name,
              '--strict-values',
              '--json',
              json,
            ],
            cwd: root,
            json,
          });
        } finally {
          await host.stop();
        }
      },
    });
    return result.exitCode;
  } finally {
    if (db) await db.end();
    view.cleanup();
  }
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
