import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import { createContractView } from './contract-view.mjs';

try {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--strict-values') continue;
    if (!['--base', '--json'].includes(args[i]) || !args[i + 1] || args[i + 1].startsWith('--'))
      throw new Error(
        'Use --base URL, --json FILE, or --strict-values; resource filtering is not allowed.',
      );
    i++;
  }
  if (!args.includes('--base')) throw new Error('Pass --base for one freshly started PA3 mock');
  const root = fileURLToPath(new URL('../', import.meta.url));
  const view = createContractView('pa3');
  try {
    console.info('PA#3: complete preserved contract set; one continuous mock sequence.');
    const result = spawnSync(
      process.execPath,
      [join(root, 'docs/requires/contract-check.mjs'), '--repo', view.path, ...args],
      { cwd: root, stdio: 'inherit' },
    );
    if (result.error) throw result.error;
    if (result.signal) throw new Error('Course checker terminated: ' + result.signal);
    process.exitCode = result.status ?? 1;
  } finally {
    view.cleanup();
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
