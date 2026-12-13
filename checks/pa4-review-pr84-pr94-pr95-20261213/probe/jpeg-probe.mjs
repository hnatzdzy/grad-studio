/* global Buffer, console, fetch, process */
// Read-only JPEG preview probe on an extracted tree; prints statuses, headers, sizes, hashes only.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [root, sha, outFile] = process.argv.slice(2);
const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
const { seededTestDb, startTestServer, tokenFor } = await imp('server/test/helpers/index.js');
const { seed } = await imp('server/db/seed/index.js');
const hash = (b) => createHash('sha256').update(b).digest('hex');
const db = await seededTestDb();
await seed(db, { uploadDir: process.env.UPLOAD_DIR });
const server = await startTestServer({ db });
const sample = fs.readFileSync(path.join(root, 'mock/data/previews/ph-GS-1020-001.jpg'));
const out = {
  sha,
  request: 'GET /api/previews/ph-GS-1020-001',
  sample: { bytes: sample.length, sha256: hash(sample) },
  results: [],
};
for (const who of ['linh', 'tuan', undefined, 'customer2', 'thao']) {
  const r = await fetch(server.url + '/api/previews/ph-GS-1020-001', {
    headers: who ? { Authorization: 'Bearer ' + tokenFor(who) } : {},
  });
  const b = Buffer.from(await r.arrayBuffer());
  const json = /json/.test(r.headers.get('content-type') || '');
  out.results.push({
    caller: who ?? '(none)',
    status: r.status,
    contentType: r.headers.get('content-type'),
    contentLength: r.headers.get('content-length'),
    bytes: b.length,
    sha256: json ? undefined : hash(b),
    identicalToSample: json ? undefined : b.equals(sample),
    markers: json ? undefined : [b.subarray(0, 2).toString('hex'), b.subarray(-2).toString('hex')],
    error: json ? JSON.parse(b.toString()).error.code : undefined,
  });
}
await seed(db);
await server.close();
await db.end();
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n');
console.info(JSON.stringify(out.results));
