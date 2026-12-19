// PA#5, human gates: no secret in any commit of any branch. Read-only; prints counts, file names
// and commit ids, never a value.
//  - files that should never be committed (.env, marking.env, keys), added in any commit;
//  - added lines that look like a secret (private keys, Google client secrets and API keys,
//    GitHub and OpenAI tokens, database URLs with a password, real-looking values of the
//    secret variables of server/.env.example);
//  - the real values themselves: each env file given on the command line (marking.env and the
//    local server/.env files, never committed) is read, and every value of a key that holds a
//    secret is searched for in every added line.
//
//   node checks/pa5-harness-20261220/secret-scan.mjs <repository root> [env file …]
import console from 'node:console';
import process from 'node:process';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const [root = '.', ...envFiles] = process.argv.slice(2);
const SECRET_KEY = /SECRET|KEY|PASS|TOKEN|TMN_CODE|APP_ID/;
const PLACEHOLDER = /^(replace-with|your-|change-me|xxx|example|placeholder|<)/i;

// Real values, kept in memory only.
const values = new Map(); // value -> key name
for (const file of envFiles.filter((f) => existsSync(f))) {
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m || !SECRET_KEY.test(m[1])) continue;
    const value = m[2].trim().replace(/^["']|["']$/g, '');
    if (value.length >= 8 && !PLACEHOLDER.test(value)) values.set(value, m[1]);
  }
}

const patterns = [
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Google OAuth client secret', /GOCSPX-[0-9A-Za-z_-]{20,}/],
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['GitHub token', /gh[pousr]_[0-9A-Za-z]{30,}/],
  ['OpenAI-style key', /\bsk-[0-9A-Za-z]{32,}/],
  ['database URL with a password', /postgres(?:ql)?:\/\/[^:\s/@]+:([^@\s]+)@([^/\s:]+)/],
  [
    'secret variable with a value',
    /^\s*(?:export\s+)?(JWT_SECRET|VNP_HASH_SECRET|ZALOPAY_KEY_ONE|CALENDAR_CLIENT_SECRET|CALENDAR_TOKEN_KEY|SMTP_PASS)\s*=\s*['"]?([^'"\s#]{12,})/,
  ],
];
const local = /^(localhost|127\.0\.0\.1|\.\.\.|…|host|HOST)$/;

const badNames = execFileSync(
  'git',
  [
    '-C',
    root,
    '-c',
    'core.quotepath=false',
    'log',
    '--all',
    '--diff-filter=A',
    '--name-only',
    '--format=',
  ],
  { encoding: 'utf8', maxBuffer: 1 << 28 },
)
  .split('\n')
  .filter((p) => /(^|\/)(\.env|marking\.env|id_rsa|id_ed25519)$|\.(pem|p12|pfx|key)$/.test(p));

const hits = new Map(); // label -> [commit file]
const valueHits = new Map(); // key name -> count
let commit = '';
let file = '';
let commits = 0;
let lines = 0;
const log = spawn(
  'git',
  [
    '-C',
    root,
    '-c',
    'core.quotepath=false',
    'log',
    '--all',
    '-p',
    '--no-color',
    '--no-ext-diff',
    '--format=commit %H',
  ],
  { stdio: ['ignore', 'pipe', 'inherit'] },
);
const rl = createInterface({ input: log.stdout, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (line.startsWith('commit ')) {
    commit = line.slice(7, 15);
    commits += 1;
    return;
  }
  if (line.startsWith('+++ ')) {
    file = line.slice(6);
    return;
  }
  if (!line.startsWith('+')) return;
  lines += 1;
  const added = line.slice(1);
  for (const [label, re] of patterns) {
    const m = added.match(re);
    if (!m) continue;
    // A local host, or a placeholder such as PASSWORD, `…`, `$VAR` or `<random>`, is not a secret.
    if (
      label === 'database URL with a password' &&
      (local.test(m[2]) || /^(PASSWORD|password|pass|\.\.\.|…|\$|<)/.test(m[1]))
    )
      continue;
    if (label === 'secret variable with a value' && PLACEHOLDER.test(m[2])) continue;
    const list = hits.get(label) || [];
    if (list.length < 20) list.push(`${commit} ${file}`);
    hits.set(label, list);
  }
  for (const [value, key] of values)
    if (added.includes(value)) valueHits.set(key, (valueHits.get(key) || 0) + 1);
});
rl.on('close', () => {
  console.log(
    `commits read (every branch, local and origin): ${commits}; added lines read: ${lines}`,
  );
  console.log(
    `files that must never be committed, ever added: ${badNames.length} ${badNames.join(' ')}`,
  );
  console.log(`secret-looking added lines, by kind:`);
  for (const [label] of patterns) {
    const list = hits.get(label) || [];
    console.log(`  ${label}: ${list.length}`);
    for (const h of list) console.log(`    ${h}`);
  }
  console.log(
    `real values searched for: ${values.size} (from ${envFiles.filter((f) => existsSync(f)).length} env files; values not printed)`,
  );
  console.log(
    `real values found in any added line: ${[...valueHits.values()].reduce((a, b) => a + b, 0)} ${[...valueHits].map(([k, n]) => `${k}×${n}`).join(' ')}`,
  );
  const found = badNames.length + [...hits.values()].flat().length + valueHits.size;
  process.exitCode = found ? 1 : 0;
});
