/* global Buffer, console, fetch, process */
// Read-only review probe for PR #95 at af941c69. Runs the PR's own Express app (test helper) on the
// dedicated test database, seeded fresh. Prints statuses, headers, sizes and hashes; never tokens.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2]; // extracted PR tree
const outDir = process.argv[3];
const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
const { seededTestDb, startTestServer, tokenFor, setBookingState } = await imp(
  'server/test/helpers/index.js',
);
const { seed } = await imp('server/db/seed/index.js');

const now = () => new Date('2026-10-23T14:00:00+07:00'); // same export clock as the PR evidence
const db = await seededTestDb();
const server = await startTestServer({ db, now });
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const out = {
  sha: 'af941c69e8152016dc17c4eebdc07bc4edb9085f',
  now: now().toISOString(),
  results: [],
};

async function raw(urlPath, token) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const r = await fetch(server.url + urlPath, { headers });
  const buf = Buffer.from(await r.arrayBuffer());
  return { r, buf };
}
const pick = (r) =>
  Object.fromEntries(
    [
      'content-type',
      'content-disposition',
      'cache-control',
      'x-content-type-options',
      'content-length',
    ].map((h) => [h, r.headers.get(h)]),
  );
async function record(label, urlPath, who) {
  const token = who ? tokenFor(who) : undefined;
  const { r, buf } = await raw(urlPath, token);
  const isJson = /json/.test(r.headers.get('content-type') || '');
  const entry = {
    label,
    request: `GET ${urlPath}`,
    caller: who ?? '(none)',
    status: r.status,
    headers: pick(r),
    bytes: buf.length,
    sha256: isJson ? undefined : sha(buf),
    error: isJson ? JSON.parse(buf.toString('utf8')).error : undefined,
  };
  out.results.push(entry);
  return { entry, buf };
}

await seed(db);
// 1. Owner download and byte comparison with the committed evidence file.
const ok = await record('owner GS-1020', '/api/bookings/GS-1020/calendar', 'linh');
fs.writeFileSync(path.join(outDir, 'GS-1020-probe.ics'), ok.buf);
const evidence = fs.readFileSync(
  path.join(root, 'checks/booking-calendar-export-20261212/green/GS-1020-360.ics'),
);
const text = ok.buf.toString('utf8');
out.icsChecks = {
  identicalToEvidence: Buffer.compare(ok.buf, evidence) === 0,
  evidenceSha256: sha(evidence),
  validUtf8: Buffer.from(text, 'utf8').equals(ok.buf),
  endsWithCrlf: text.endsWith('\r\n'),
  bareLf: /[^\r]\n/.test(text),
  maxLineOctets: Math.max(...text.split('\r\n').map((l) => Buffer.byteLength(l, 'utf8'))),
  lines: text.split('\r\n').length - 1,
};
// 2. Access matrix, status matrix and input validation.
for (const who of [undefined, 'customer2', 'thao', 'mai', 'tuan', 'superadmin'])
  await record('access GS-1020', '/api/bookings/GS-1020/calendar', who);
await record('pending deposit GS-1024', '/api/bookings/GS-1024/calendar', 'linh');
await record('unknown code', '/api/bookings/GS-99999/calendar', 'linh');
await record('malformed code', '/api/bookings/bad/calendar', 'linh');
await record('unknown query', '/api/bookings/GS-1020/calendar?x=1', 'linh');
for (const status of ['Đã hủy', 'Hoàn thành']) {
  await seed(db);
  await setBookingState(db, 'GS-1020', status, { now });
  await record(`status ${status} GS-1020`, '/api/bookings/GS-1020/calendar', 'linh');
}
// 3. JPEG preview on the same SHA. The seed copies preview files only when given uploadDir.
await seed(db, { uploadDir: process.env.UPLOAD_DIR });
for (const who of ['linh', undefined, 'customer2', 'thao']) {
  const { entry, buf } = await record('jpeg preview', '/api/previews/ph-GS-1020-001', who);
  if (entry.status === 200) {
    const src = (await db.query("SELECT * FROM previews WHERE id = 'ph-GS-1020-001'")).rows[0];
    entry.jpegMarkers = [buf.subarray(0, 2).toString('hex'), buf.subarray(-2).toString('hex')];
    const seedDir = path.join(root, 'server/db/seed');
    const sample = fs
      .readdirSync(seedDir, { recursive: true })
      .map((f) => path.join(seedDir, String(f)))
      .filter(
        (f) =>
          /\.jpe?g$/i.test(f) &&
          fs.statSync(f).size === buf.length &&
          sha(fs.readFileSync(f)) === sha(buf),
      );
    entry.matchesSeedSample = sample.map((f) => path.relative(root, f).replaceAll('\\', '/'));
    entry.previewRowKeys = src ? Object.keys(src) : null;
  }
}
// 4. SQL fixtures (NOT produced through the Admin API): milestone shapes the proposal contract
// allows (1–10 chronological labelled milestones) but the export assumes away.
await seed(db);
const shoot = (
  await db.query(
    "SELECT id, start_at, end_at FROM booking_items WHERE booking_code='GS-1020' ORDER BY position DESC LIMIT 1",
  )
).rows[0];
const extra = await db.query(
  `INSERT INTO booking_items (booking_code, position, label, start_at, end_at)
   VALUES ('GS-1020', 2, 'Chụp ngoại cảnh', $1::timestamptz, $1::timestamptz + interval '1 hour') RETURNING id`,
  [shoot.end_at],
);
await db
  .query(
    'INSERT INTO booking_item_resources (item_id, resource) SELECT $1, resource FROM booking_item_resources WHERE item_id = $2',
    [extra.rows[0].id, shoot.id],
  )
  .catch((e) => (out.fixtureNote = 'resource copy failed: ' + e.message));
out.labels = (
  await db.query(
    "SELECT position, label FROM booking_items WHERE booking_code='GS-1020' ORDER BY position",
  )
).rows;
await record(
  'SQL fixture: makeup booking with 3 labelled milestones',
  '/api/bookings/GS-1020/calendar',
  'linh',
);
await seed(db);
await db.query(
  "UPDATE booking_items SET label = 'Trang điểm và làm tóc' WHERE booking_code='GS-1020' AND position = 0",
);
const relabel = await record(
  'SQL fixture: stored label differs',
  '/api/bookings/GS-1020/calendar',
  'linh',
);
out.relabelSummaries = relabel.buf
  .toString('utf8')
  .replace(/\r\n /g, '')
  .split('\r\n')
  .filter((l) => l.startsWith('SUMMARY:'));
out.bookingCustomerLabels = (await raw('/api/bookings/GS-1020', tokenFor('linh'))).buf
  .toString('utf8')
  .match(/"label":"[^"]*"/g);

await seed(db);
await server.close();
await db.end();
fs.writeFileSync(path.join(outDir, 'pr95-http-probe.json'), JSON.stringify(out, null, 2) + '\n');
console.info(JSON.stringify(out, null, 1));
