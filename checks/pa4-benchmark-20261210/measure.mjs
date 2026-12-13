// Run inside the resource-limited Linux container after installing the locked dependencies.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout, clearTimeout } from 'node:timers';
import process from 'node:process';
import console from 'node:console';

const output = resolve(process.env.BENCHMARK_OUTPUT);
await mkdir(output, { recursive: true });
const systemFile = (path) => readFile(path, 'utf8').then((s) => s.trim());
const environment = {
  node: process.version,
  platform: process.platform,
  cpuMax: await systemFile('/sys/fs/cgroup/cpu.max'),
  memoryMax: await systemFile('/sys/fs/cgroup/memory.max'),
  swapMax: await systemFile('/sys/fs/cgroup/memory.swap.max'),
  pidsMax: await systemFile('/sys/fs/cgroup/pids.max'),
};
process.env.JWT_SECRET = randomBytes(32).toString('hex');
const results = [];
for (const suite of ['server', 'root']) {
  const log = createWriteStream(resolve(output, suite + '.tap'));
  const startedAt = new Date().toISOString();
  const cpuBefore = await systemFile('/sys/fs/cgroup/cpu.stat');
  const memoryBefore = await systemFile('/sys/fs/cgroup/memory.events');
  const start = performance.now();
  const child = spawn('npm', ['test'], {
    cwd: suite === 'server' ? '/work/server' : '/work',
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  let timedOut = false;
  let force;
  const deadline = setTimeout(() => {
    timedOut = true;
    process.kill(-child.pid, 'SIGTERM');
    force = setTimeout(() => {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        /* Already stopped. */
      }
    }, 5000);
  }, 300000);
  const [exitCode, signal] = await once(child, 'close');
  clearTimeout(deadline);
  clearTimeout(force);
  log.end();
  await once(log, 'finish');
  const text = await readFile(resolve(output, suite + '.tap'), 'utf8');
  const counts = {};
  for (const name of ['tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo']) {
    const value = [...text.matchAll(new RegExp('^# ' + name + ' (\\d+)$', 'gm'))].at(-1);
    counts[name] = value ? Number(value[1]) : null;
  }
  const result = {
    suite,
    command: 'npm test',
    startedAt,
    wallSeconds: (performance.now() - start) / 1000,
    exitCode,
    signal,
    timedOut,
    counts,
    cpuBefore,
    cpuAfter: await systemFile('/sys/fs/cgroup/cpu.stat'),
    memoryBefore,
    memoryAfter: await systemFile('/sys/fs/cgroup/memory.events'),
    memoryPeakBytesSinceContainerStart: Number(await systemFile('/sys/fs/cgroup/memory.peak')),
  };
  results.push(result);
  await writeFile(
    resolve(output, 'results.json'),
    JSON.stringify({ environment, results }, null, 2) + '\n',
  );
  console.log(JSON.stringify(result));
}
process.exitCode = results.some((r) => r.exitCode !== 0 || r.timedOut) ? 1 : 0;
