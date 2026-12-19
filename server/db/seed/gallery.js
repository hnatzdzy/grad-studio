// Preview photos of GS-1020 (12, no choice yet), GS-1022 (3, choice saved and edited), as in
// mock/data/previews.json, and of Phúc's completed GS-1019 (4, choice saved, locked and edited),
// which is in this seed only (docs/api/gallery.md, *Examples*). The bytes are the files of
// mock/data/previews/ (their sources are in its README); the seed copies them into UPLOAD_DIR under
// a name it makes up. GS-1019 has no files of its own there: it reuses the bytes of
// ph-GS-1020-005 … 008, stored under its own names, so no file of another booking is overwritten.
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM editing_records');
  await client.query('DELETE FROM selection_photos');
  await client.query('DELETE FROM photo_selections');
  await client.query('DELETE FROM previews');
}

const SOURCE_DIR = fileURLToPath(new URL('../../../mock/data/previews/', import.meta.url));

const at = (day, time) => `2026-10-${day}T${time}:00+07:00`;

export const photoId = (code, number) => `ph-${code}-${String(number).padStart(3, '0')}`;

// [code, number, uploaded at, source file (a photo ID of mock/data/previews/; its own by default)]
// GS-1020: 15:00, 15:01 … 15:11 on 17/10; GS-1022: 16:30, 16:31, 16:32 on 22/10; GS-1019: 14:00 …
// 14:03 on 10/10, after its 09:00–10:00 shoot.
export const PREVIEWS = [
  ...Array.from({ length: 12 }, (_, i) => [
    'GS-1020',
    i + 1,
    at('17', `15:${String(i).padStart(2, '0')}`),
  ]),
  ...Array.from({ length: 3 }, (_, i) => ['GS-1022', i + 1, at('22', `16:${30 + i}`)]),
  ...Array.from({ length: 4 }, (_, i) => [
    'GS-1019',
    i + 1,
    at('10', `14:0${i}`),
    photoId('GS-1020', i + 5),
  ]),
];

// The saved choices, each saved once (version 1) before its remaining payment was created, in the
// saved order, every photo `Đã xong`. GS-1022: 17:30 on 22/10, before pay-9002 at 18:00. GS-1019:
// 10:30 on 11/10, before pay-9007 at 18:00. No editing record: no report time or hand-off is made
// up for these legacy completions (staff-jobs.md).
export const SELECTIONS = [
  ['GS-1022', at('22', '17:30'), [3, 1]],
  ['GS-1019', at('11', '10:30'), [2, 4, 1]],
];

/** @param {import('pg').PoolClient} client @param {{ uploadDir: string | null }} ctx */
export async function insert(client, { uploadDir }) {
  if (uploadDir) await mkdir(uploadDir, { recursive: true });
  for (const [code, number, uploadedAt, sourceId] of PREVIEWS) {
    const id = photoId(code, number);
    const source = join(SOURCE_DIR, `${sourceId ?? id}.jpg`);
    const fileName = `seed-${id}.jpg`;
    const { size } = await stat(source);
    if (uploadDir) await copyFile(source, join(uploadDir, fileName));
    await client.query(
      `INSERT INTO previews (id, booking_code, number, file_name, content_type, size_bytes,
         uploaded_by, uploaded_at)
       VALUES ($1, $2, $3, $4, 'image/jpeg', $5, 'u-tuan', $6)`,
      [id, code, number, fileName, size, uploadedAt],
    );
  }
  for (const [code, savedAt, numbers] of SELECTIONS) {
    await client.query(
      'INSERT INTO photo_selections (booking_code, saved_at, version) VALUES ($1, $2, 1)',
      [code, savedAt],
    );
    for (const [position, number] of numbers.entries()) {
      await client.query(
        `INSERT INTO selection_photos (booking_code, photo_id, position, note, edit_status)
         VALUES ($1, $2, $3, NULL, 'Đã xong')`,
        [code, photoId(code, number), position],
      );
    }
  }
}
