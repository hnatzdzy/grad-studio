// People and rooms, their busy blocks, and the settings (mock/data/busy.json, settings.json).

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM busy_blocks');
  await client.query('DELETE FROM resources');
  await client.query('DELETE FROM settings');
  await client.query('ALTER TABLE busy_blocks ALTER COLUMN id RESTART WITH 1');
}

// Exactly the list of GET /api/availability/resources: staff3 is not schedulable.
const RESOURCES = [
  ['staff:mai', 'Mai', 'u-mai', ['makeup']],
  ['staff:tuan', 'Tuấn', 'u-tuan', ['shoot', 'edit']],
  ['room:phong-b', 'Phòng B', null, []],
];

const on24 = (time) => `2026-10-24T${time}:00+07:00`;

// Mai is busy 08:00–12:00 (the brief). Tuấn and Phòng B are busy 11:00–14:00, so that they are
// free exactly when docs/api/availability.md says ("free 09:00–11:00 and 14:00–…") and the free
// time the clash check offers for Linh's 08:00 request is make-up 13:00, shoot 14:00.
const BUSY = [
  ['staff:mai', on24('08:00'), on24('12:00'), 'Lịch trang điểm ngoài studio'],
  ['staff:tuan', on24('11:00'), on24('14:00'), 'Lịch chụp ngoài studio'],
  ['room:phong-b', on24('11:00'), on24('14:00'), 'Bảo trì đèn'],
];

const OPENING_HOURS = {
  weekday: { open: '08:00', close: '20:00' },
  weekend: { open: '07:30', close: '20:00' },
};

/** @param {import('pg').PoolClient} client */
export async function insert(client) {
  for (const [i, [key, name, userId, jobs]] of RESOURCES.entries()) {
    await client.query(
      'INSERT INTO resources (key, name, user_id, jobs, position) VALUES ($1, $2, $3, $4, $5)',
      [key, name, userId, jobs, i],
    );
  }
  for (const [resource, start, end, note] of BUSY) {
    await client.query(
      'INSERT INTO busy_blocks (resource, start_at, end_at, note) VALUES ($1, $2, $3, $4)',
      [resource, start, end, note],
    );
  }
  await client.query(
    `INSERT INTO settings (id, opening_hours, reminder_lead_hours, reminder_send_window, updated_at)
     VALUES (1, $1, 24, NULL, '2026-10-01T09:00:00+07:00')`,
    [JSON.stringify(OPENING_HOURS)],
  );
}
