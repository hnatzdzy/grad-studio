// Team-owned PA4 compatibility adapter, not a replacement published by the course.
// The upstream README permits a bodyless example for a non-JSON response. Strict
// mode currently turns that response's bytes into an unexpected-body failure.
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import console from 'node:console';

const upstreamHash = 'e50c242f1f99c6547d46adc4eee08f39c27d26f7bf3244a5cdfa032a2b441a34';
const upstream = fileURLToPath(new URL('../docs/requires/contract-check.mjs', import.meta.url));
const mediaType = (value = '') => value.split(';', 1)[0].trim().toLowerCase();

// Return false for JSON or an undeclared type: preserve the original comparison.
// These signature checks complement, not replace, the API's byte-equality tests.
export function validateBinaryAnswer(answer, actual, problems) {
  const type = mediaType(answer.headers['content-type']);
  if (!type || type.endsWith('/json') || type.endsWith('+json')) return false;
  if (mediaType(actual.type) !== type)
    problems.push(
      `content-type: the example shows ${type}, the answer is ${actual.type || '(missing)'}`,
    );
  const bytes = Buffer.from(actual.bytes);
  if (
    type === 'image/jpeg' &&
    (bytes.length < 4 || !bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])))
  )
    problems.push('the declared JPEG answer has no JPEG signature');
  if (
    type === 'image/png' &&
    !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    problems.push('the declared PNG answer has no PNG signature');
  return true;
}

export function adaptChecker(input) {
  const source = input.replace(/\r\n/g, '\n');
  if (createHash('sha256').update(source).digest('hex') !== upstreamHash)
    throw new Error('Unsupported course checker: review the PA4 compatibility adapter before use');
  let result = source;
  const replaceOnce = (before, after) => {
    if (result.split(before).length !== 2)
      throw new Error('Course checker compatibility anchor changed');
    result = result.replace(before, after);
  };
  replaceOnce(
    '#!/usr/bin/env node\n',
    `#!/usr/bin/env node\nimport { validateBinaryAnswer } from ${JSON.stringify(import.meta.url)};\n`,
  );
  replaceOnce(
    'const text = await r.text();',
    'const bytes = new Uint8Array(await r.arrayBuffer());\n    const text = new TextDecoder().decode(bytes);',
  );
  replaceOnce(
    "return { status: r.status, type: r.headers.get('content-type') || '', text, ms:",
    "return { status: r.status, type: r.headers.get('content-type') || '', text, bytes, ms:",
  );
  replaceOnce(
    '} else if (got.text.trim()) notes.push(',
    '} else if (!validateBinaryAnswer(ans, got, problems) && got.text.trim()) notes.push(',
  );
  return result;
}

async function main() {
  // Validate before creating a file; never mutate the course file on disk.
  const source = adaptChecker(readFileSync(upstream, 'utf8'));
  const tempRoot = tmpdir();
  const dir = mkdtempSync(join(tempRoot, 'gradstudio-checker-compat-'));
  if (dirname(resolve(dir)) !== resolve(tempRoot)) throw new Error('Unsafe checker cleanup path');
  try {
    const checker = join(dir, 'contract-check.mjs');
    writeFileSync(checker, source);
    const child = spawn(process.execPath, [checker, ...process.argv.slice(2)], {
      stdio: 'inherit',
    });
    const [exit, signal] = await once(child, 'exit');
    return signal || exit === null ? 1 : exit;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
