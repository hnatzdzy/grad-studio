// Accounts. The seven demo accounts of FRONTEND.md §3 (password demo1234, stored as a bcryptjs
// hash), the locked Admin Khôi and the customers of the other conversations, from mock/data.

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM users');
}

const at = (day, time) => `2026-10-${day}T${time}:00+07:00`;

// [id, email, name, role, created at, extra columns]
const ACCOUNTS = [
  ['u-linh', 'linh@gradstudio.test', 'Nguyễn Thùy Linh', 'customer', at('01', '09:00')],
  ['u-customer2', 'customer2@gradstudio.test', 'Khách demo 2', 'customer', at('01', '09:20')],
  [
    'u-thao',
    'thao@gradstudio.test',
    'Thảo',
    'admin',
    at('01', '09:05'),
    { jobTitle: 'Quản lý studio' },
  ],
  ['u-mai', 'mai@gradstudio.test', 'Mai', 'staff', at('01', '09:10')],
  ['u-tuan', 'tuan@gradstudio.test', 'Tuấn', 'staff', at('01', '09:15')],
  ['u-staff3', 'staff3@gradstudio.test', 'Nhân viên demo 3', 'staff', at('01', '09:25')],
  [
    'u-superadmin',
    'superadmin@gradstudio.test',
    'Quản trị hệ thống',
    'superadmin',
    at('01', '09:00'),
  ],
  [
    'u-khoi',
    'khoi@gradstudio.test',
    'Khôi',
    'admin',
    at('02', '09:05'),
    { status: 'locked', jobTitle: 'Quản lý studio' },
  ],
  // The customers of the other seeded conversations (mock/data/conversations.json).
  ['u-an', 'an@gradstudio.test', 'An', 'customer', at('02', '10:00')],
  ['u-bao', 'bao@gradstudio.test', 'Bảo', 'customer', at('02', '10:05')],
  ['u-hoa', 'hoa@gradstudio.test', 'Hoa', 'customer', at('02', '10:10')],
  ['u-phuc', 'phuc@gradstudio.test', 'Phúc', 'customer', at('02', '10:15')],
];

/** @param {import('pg').PoolClient} client @param {{ passwordHash: string }} ctx */
export async function insert(client, { passwordHash }) {
  for (const [id, email, name, role, createdAt, extra = {}] of ACCOUNTS) {
    await client.query(
      `INSERT INTO users (id, email, password_hash, name, role, status, job_title, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        email,
        passwordHash,
        name,
        role,
        extra.status ?? 'active',
        extra.jobTitle ?? null,
        createdAt,
      ],
    );
  }
  await client.query("SELECT setval('user_number_seq', 1, false)");
}
