// Preview photos of GS-1020 (12, no choice yet) and GS-1022 (3, choice saved and edited), as in
// mock/data/previews.json. The bytes are the files of mock/data/previews/ (their sources are in its
// README); the seed copies them into UPLOAD_DIR under a name it makes up.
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

// GS-1020: 15:00, 15:01 … 15:11 on 17/10; GS-1022: 16:30, 16:31, 16:32 on 22/10.
export const PREVIEWS = [
  ...Array.from({ length: 12 }, (_, i) => [
    'GS-1020',
    i + 1,
    at('17', `15:${String(i).padStart(2, '0')}`),
  ]),
  ...Array.from({ length: 3 }, (_, i) => ['GS-1022', i + 1, at('22', `16:${30 + i}`)]),
];

export const photoId = (code, number) => `ph-${code}-${String(number).padStart(3, '0')}`;

/** @param {import('pg').PoolClient} client @param {{ uploadDir: string | null }} ctx */
export async function insert(client, { uploadDir }) {
  if (uploadDir) await mkdir(uploadDir, { recursive: true });
  for (const [code, number, uploadedAt] of PREVIEWS) {
    const id = photoId(code, number);
    const source = join(SOURCE_DIR, `${id}.jpg`);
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
  await client.query(
    "INSERT INTO photo_selections (booking_code, saved_at, version) VALUES ('GS-1022', $1, 1)",
    [at('22', '17:30')],
  );
  for (const [position, number] of [3, 1].entries()) {
    await client.query(
      `INSERT INTO selection_photos (booking_code, photo_id, position, note, edit_status)
       VALUES ('GS-1022', $1, $2, NULL, 'Đã xong')`,
      [photoId('GS-1022', number), position],
    );
  }
}
