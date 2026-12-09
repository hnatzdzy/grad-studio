import {
  cpSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';

// PA#3 has one stateful mock sequence. PA#4 signatures are checked on Express,
// separately from this runner; never enable the unsigned result route there.
const root = fileURLToPath(new URL('..', import.meta.url));
const prefix = 'gradstudio-mock-contract-';
const signedRow =
  '| POST | `/api/payments/vnpay/confirm` | customer | [payments.md](payments.md) |';
const mockRow = '| POST | `/api/payments/{id}/result` | customer | [payments.md](payments.md) |';
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

function cleanView(tempRoot, view) {
  // Delete only the directory made by this run, directly inside the resolved temp root.
  const targetPath = realpathSync(view);
  const child = relative(tempRoot, targetPath);
  if (
    isAbsolute(child) ||
    child.includes(sep) ||
    !child.startsWith(prefix) ||
    dirname(targetPath) !== tempRoot
  )
    throw new Error('Refusing cleanup outside the task temporary directory.');
  rmSync(targetPath, { recursive: true });
}

function main() {
  const args = process.argv.slice(2);
  const forwarded = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--strict-values') forwarded.push(arg);
    else if (arg === '--base' || arg === '--json') {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing value for ${arg}`);
      const value = args[++i];
      forwarded.push(arg, arg === '--json' ? resolve(value) : value);
    } else
      throw new Error(
        `Unsupported option ${arg}; use --base URL, --json FILE, or --strict-values. Resource filtering is not allowed.`,
      );
  }
  if (!forwarded.includes('--base'))
    throw new Error('Pass --base for a freshly started PA#3 mock.');

  const tempRoot = realpathSync(tmpdir());
  const view = mkdtempSync(join(tempRoot, prefix));
  try {
    const source = join(root, 'docs/api');
    const target = join(view, 'docs/api');
    mkdirSync(target, { recursive: true });
    const files = readdirSync(source, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => entry.name)
      .sort();
    for (const name of files) copyFileSync(join(source, name), join(target, name));
    const readme = readFileSync(join(source, 'README.md'), 'utf8');
    if (readme.split(signedRow).length !== 2 || readme.includes(mockRow))
      throw new Error('Payment endpoint table changed; review the explicit mock substitution.');
    writeFileSync(
      join(target, 'README.md'),
      readme
        .replace(signedRow, mockRow)
        .replace(
          '| PUT | `/api/admin/notifications/{id}/read` | admin | [notifications-admin.md](notifications-admin.md) |\n',
          '',
        ),
    );
    copyFileSync(join(source, 'mock/payments.md'), join(target, 'payments.md'));
    copyFileSync(
      join(source, 'mock/notifications-admin.md'),
      join(target, 'notifications-admin.md'),
    );
    const unchanged = files.filter(
      (name) => !['notifications-admin.md', 'payments.md', 'README.md'].includes(name),
    );
    for (const name of unchanged) {
      if (hash(readFileSync(join(source, name))) !== hash(readFileSync(join(target, name))))
        throw new Error(`Shared contract changed in the mock view: ${name}`);
    }
    if (readdirSync(target).length !== files.length)
      throw new Error('Mock view omitted or added a resource.');
    for (const name of ['FRONTEND.md', 'BACKEND.md'])
      copyFileSync(join(root, name), join(view, name));
    cpSync(join(root, 'mock/data'), join(view, 'mock/data'), {
      recursive: true,
    });
    console.info(
      `PA#3: ${files.length} resource files, ${unchanged.length} copied byte-for-byte; payments and notifications taken from docs/api/mock and only its endpoint-table row changed. No resource filtering.`,
    );
    const result = spawnSync(
      process.execPath,
      [join(root, 'docs/requires/contract-check.mjs'), '--repo', view, ...forwarded],
      { cwd: root, stdio: 'inherit' },
    );
    if (result.error) throw result.error;
    if (result.signal) throw new Error(`Course checker stopped by ${result.signal}`);
    return result.status ?? 1;
  } finally {
    cleanView(tempRoot, view);
  }
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
