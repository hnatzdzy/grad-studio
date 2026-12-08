import { vnIso } from '../time.js';

export const publicAccount = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  createdAt: vnIso(row.created_at),
  status: row.status,
  jobTitle: row.job_title ?? 'Quản lý studio',
  lastLoginAt: row.last_login_at ? vnIso(row.last_login_at) : null,
});
export const publicSettings = (row) => ({
  openingHours: row.opening_hours,
  reminderLeadHours: row.reminder_lead_hours,
  ...(row.reminder_send_window ? { reminderSendWindow: row.reminder_send_window } : {}),
});
export async function accounts(db) {
  return (
    await db.query(
      "SELECT id,name,email,role,created_at,status,job_title,last_login_at FROM users WHERE role = 'admin' ORDER BY created_at,id",
    )
  ).rows.map(publicAccount);
}
export async function lockAccounts(db, ids) {
  return (
    await db.query('SELECT id,role FROM users WHERE id=ANY($1::text[]) ORDER BY id FOR UPDATE', [
      ids,
    ])
  ).rows;
}
export async function changeStatus(db, ids, status) {
  const { rows } = await db.query(
    "UPDATE users SET status=$2 WHERE id=ANY($1::text[]) AND role='admin' RETURNING id,name,email,role,created_at,status,job_title,last_login_at",
    [ids, status],
  );
  return rows.sort((a, b) => a.id.localeCompare(b.id)).map(publicAccount);
}
export async function createAccount(db, { name, email, passwordHash }, now) {
  const { rows } = await db.query(
    "INSERT INTO users (id,name,email,password_hash,role,status,job_title,created_at) VALUES ('u-' || nextval('user_number_seq'),$1,$2,$3,'admin','active','Quản lý studio',$4) RETURNING id,name,email,role,created_at,status,job_title,last_login_at",
    [name, email, passwordHash, now],
  );
  return publicAccount(rows[0]);
}
export async function settings(db) {
  const row = (
    await db.query(
      'SELECT opening_hours,reminder_lead_hours,reminder_send_window FROM settings WHERE id=1',
    )
  ).rows[0];
  if (!row) throw new Error('The system settings have not been seeded');
  return publicSettings(row);
}
export async function saveSettings(db, value, userId, now) {
  const { rows } = await db.query(
    'UPDATE settings SET opening_hours=$1, reminder_lead_hours=$2, reminder_send_window=COALESCE($3::jsonb,reminder_send_window), updated_by=$4, updated_at=$5 WHERE id=1 RETURNING opening_hours,reminder_lead_hours,reminder_send_window',
    [value.openingHours, value.reminderLeadHours, value.reminderSendWindow ?? null, userId, now],
  );
  if (!rows[0]) throw new Error('The system settings have not been seeded');
  return publicSettings(rows[0]);
}
