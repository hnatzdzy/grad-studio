import {
  cpSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

export function selectTargetExamples(text, target) {
  if (!['pa3', 'pa4'].includes(target)) throw new Error('Unknown contract target');
  let active = null;
  let position = 0;
  let result = '';
  const marker = /<!-- contract:([^: ]+):(start|end) -->/g;
  for (const match of text.matchAll(marker)) {
    if (active === null || active === target) result += text.slice(position, match.index);
    else result += text.slice(position, match.index).replace(/[^\n]/g, '');
    if (!['pa3', 'pa4'].includes(match[1])) throw new Error('Unknown milestone scope');
    if (match[2] === 'start') {
      if (active !== null) throw new Error('Nested milestone scope');
      active = match[1];
    } else {
      if (active !== match[1]) throw new Error('Unbalanced milestone scope');
      active = null;
    }
    position = match.index + match[0].length;
  }
  if (active !== null) throw new Error('Unclosed milestone scope');
  result += text.slice(position);
  if (result.includes('<!-- contract:')) throw new Error('Malformed milestone scope');
  return result;
}

export function createContractView(target) {
  selectTargetExamples('', target);
  const source = join(root, 'docs/api', target === 'pa3' ? 'mock/pa3' : '');
  const files = readdirSync(source)
    .filter((name) => name.endsWith('.md'))
    .sort();
  if (target === 'pa3') {
    const manifest = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
    if (JSON.stringify(Object.keys(manifest.files).sort()) !== JSON.stringify(files))
      throw new Error('Preserved PA3 resource set changed');
    for (const name of files) {
      const hash = createHash('sha256')
        .update(readFileSync(join(source, name)))
        .digest('hex');
      if (hash !== manifest.files[name]) throw new Error(`Preserved PA3 contract changed: ${name}`);
    }
  }
  const parent = resolve(tmpdir());
  const path = mkdtempSync(join(parent, 'gradstudio-contract-view-'));
  const cleanup = () => {
    if (dirname(path) !== parent || !basename(path).startsWith('gradstudio-contract-view-'))
      throw new Error('Refusing cleanup outside the created temporary view');
    rmSync(path, { recursive: true, force: true });
  };
  try {
    mkdirSync(join(path, 'docs/api'), { recursive: true });
    for (const name of files) {
      const text = readFileSync(join(source, name), 'utf8');
      writeFileSync(
        join(path, 'docs/api', name),
        target === 'pa3' ? text : selectTargetExamples(text, target),
      );
    }
    for (const name of ['FRONTEND.md', 'BACKEND.md'])
      copyFileSync(join(root, name), join(path, name));
    cpSync(join(root, 'mock/data'), join(path, 'mock/data'), { recursive: true });
    return { path, files, cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}

export function coverageFailures(reports) {
  if (!reports.length) return ['No contract reports'];
  const endpoints = new Set();
  const covered = new Set();
  const failures = [];
  for (const report of reports) {
    if (!Array.isArray(report.endpoints) || !Array.isArray(report.covered)) {
      failures.push('Missing endpoint coverage report');
      continue;
    }
    for (const endpoint of report.endpoints) endpoints.add(endpoint);
    for (const endpoint of report.covered) covered.add(endpoint);
    if (report.fails) failures.push(`${report.fails} failing example(s)`);
  }
  if (!endpoints.size) failures.push('Empty endpoint table');
  for (const endpoint of endpoints)
    if (!covered.has(endpoint)) failures.push(`No example: ${endpoint}`);
  return failures;
}
