// Static count: in the PA#4 view of docs/api at a git ref, how many answer examples carry literal
// values that only --strict-values turns into failures. Approximate (see the README), read-only.
//   node count-strict-values.mjs <git-ref> <repo-root>
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import console from 'node:console';
import { selectTargetExamples } from '../../contract-view.mjs';

const [ref, repo] = process.argv.slice(2);
const git = (...a) =>
  execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 26 });
const files = git('ls-tree', '--name-only', `${ref}:docs/api`)
  .split('\n')
  .filter((f) => f.endsWith('.md'));
const ANY = '\u0000any';
const loose = (src) => {
  // Replace … / ... outside strings, as the checker does, closely enough for counting.
  let s = '';
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '"') {
      let j = i + 1;
      for (; j < src.length && src[j] !== '"'; j++) if (src[j] === '\\') j++;
      s += src.slice(i, j + 1);
      i = j;
    } else if (src[i] === '…' || src.startsWith('...', i)) {
      const prev = s.trimEnd().slice(-1);
      s +=
        prev === '{' || (prev === ',' && /^[\s]*[}]/.test(src.slice(i + (src[i] === '…' ? 1 : 3))))
          ? '"\\u0000open":0'
          : `"${'\\u0000any'}"`;
      i += src[i] === '…' ? 0 : 2;
    } else s += src[i];
  }
  return JSON.parse(s);
};
const leaves = (v, at, out) => {
  if (v === ANY) return;
  if (Array.isArray(v)) return v.forEach((x, i) => leaves(x, `${at}[${i}]`, out));
  if (v && typeof v === 'object')
    return Object.entries(v).forEach(
      ([k, x]) => k !== '\u0000open' && leaves(x, `${at}.${k}`, out),
    );
  out.push(at);
};
let examples = 0,
  withValues = 0,
  total = 0,
  errorCodes = 0,
  parseErrors = 0,
  bodyless = 0;
for (const f of files) {
  const text = selectTargetExamples(git('show', `${ref}:docs/api/${f}`), 'pa4');
  const blocks = [...text.matchAll(/^```http\s*\n([\s\S]*?)^```\s*$/gm)].map((m) => m[1]);
  for (const b of blocks) {
    if (!/^HTTP\/\d/.test(b.trim())) continue;
    examples++;
    const parts = b.split(/\r?\n\s*\r?\n/);
    const body = parts.slice(1).join('\n\n').trim();
    if (!body) {
      bodyless++;
      continue;
    }
    let v;
    try {
      v = loose(body);
    } catch {
      parseErrors++;
      continue;
    }
    const out = [];
    leaves(v, '$', out);
    if (out.length) withValues++;
    total += out.length;
    if (out.includes('$.error.code')) errorCodes++;
  }
}
console.info(
  JSON.stringify({
    ref,
    answerExamples: examples,
    bodyless,
    withLiteralValues: withValues,
    literalValueLeaves: total,
    errorCodeLiterals: errorCodes,
    unparsed: parseErrors,
  }),
);
