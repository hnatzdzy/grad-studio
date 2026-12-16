// Option 2 for the contract:pa3 examples, applied to a working tree only to produce a diff:
// drop the PA#3-only blocks from docs/api/*.md (they stay verbatim in docs/api/mock/pa3/), point
// to that copy, remove the now pointless milestone markers, and add a ## Changes line per file.
import { readFileSync, writeFileSync } from 'node:fs';

const day = '2026-12-16';
const edit = (file, fn) => writeFileSync(file, fn(readFileSync(file, 'utf8')));
const cut = (text, from, to, replacement) => {
  const a = text.indexOf(from);
  const b = text.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`not found: ${from.slice(0, 40)}`);
  return text.slice(0, a) + replacement + text.slice(b + to.length);
};
const change = (text, line) => text.replace(/\n*$/, `\n- ${day}: ${line}\n`);

edit('docs/api/bookings-customer.md', (t) => {
  t = cut(
    t,
    'PA#3 only: the simulated error mode remains a 500.',
    '<!-- contract:pa3:end -->\n',
    "The PA#3 mock's error mode (`?mode=error` on the GS-1020 read, answered `500`) is kept, unchanged, in the preserved PA#3 contract [mock/pa3/bookings-customer.md](mock/pa3/bookings-customer.md), which the mock is checked against.\n",
  );
  t = t.replace('<!-- contract:pa4:start -->\n', '').replace('<!-- contract:pa4:end -->\n', '');
  return change(
    t,
    'Moved the PA#3-only mock error-mode example (`?mode=error` → 500) out of this file; it stays verbatim in `mock/pa3/bookings-customer.md`. The course checker reads every example here and has no milestone markers, so this file now holds only what Express answers. No endpoint, status or field changed.',
  );
});

edit('docs/api/catalogue.md', (t) => {
  t = cut(
    t,
    'An empty catalogue. `?mode=empty` exists on the mock only',
    '<!-- contract:pa3:end -->\n',
    'An empty catalogue exists only on the PA#3 mock (`?mode=empty`, README, *Mock modes*); the real server ignores the parameter. Its example is kept, unchanged, in [mock/pa3/catalogue.md](mock/pa3/catalogue.md).\n',
  );
  t = cut(
    t,
    'In mock `empty` mode the lists inside the package are empty.',
    '<!-- contract:pa3:end -->\n',
    'In mock `empty` mode the lists inside the package are empty; the real server ignores `?mode=empty`. That example is kept, unchanged, in [mock/pa3/catalogue.md](mock/pa3/catalogue.md).\n',
  );
  return change(
    t,
    'Moved the two PA#3-only `?mode=empty` examples out of this file; they stay verbatim in `mock/pa3/catalogue.md`. No endpoint, status or field changed.',
  );
});

edit('docs/api/staff-jobs.md', (t) => {
  t = cut(
    t,
    'PA#3 only: on the PA#3 mock the earlier files have saved three GS-1020 photos',
    '<!-- contract:pa3:end -->\n',
    'The PA#3 mock sequence on GS-1020 (its simulated payment result `POST /api/payments/{id}/result`, then the editing and report examples) is kept, unchanged, in [mock/pa3/staff-jobs.md](mock/pa3/staff-jobs.md). Express has no simulated payment result: a payment is confirmed only by a signed gateway result ([payments.md](payments.md)), which a static example cannot sign. The PA#4 sequence below checks the same editing and report rules on GS-1022, which the seed already has paid.\n',
  );
  return change(
    t,
    'Moved the six-request PA#3 mock sequence on GS-1020 (`POST /api/payments`, `POST /api/payments/pay-3/result`, editing and report) out of this file; it stays verbatim in `mock/pa3/staff-jobs.md`. No endpoint, status or field changed.',
  );
});

edit('docs/api/README.md', (t) => {
  const before = t;
  t = t.replace(
    /Explicit `<!-- contract:pa3:start -->` .*?The ordinary PA#4 booking read returns 200; the PA#3 error-mode example remains 500\./,
    'Every example in these files is one Express answers, so the course checker can run them as they are. Examples that only the PA#3 mock can answer (its `?mode=` examples and its simulated payment result) are kept only in the preserved PA#3 set below. The runner still accepts the PA#3/PA#4 milestone markers described in checks/contract-view.mjs; no file uses them now.',
  );
  if (t === before) throw new Error('README sentence not found');
  return change(
    t,
    'The resource files hold only examples Express answers; the nine PA#3-only examples (one in `bookings-customer.md`, two in `catalogue.md`, six in `staff-jobs.md`) are kept only in `mock/pa3/`, because the course checker reads every example of `docs/api/*.md` and has no milestone markers (V6 run, `checks/pa4-v6-20261215/`).',
  );
});
