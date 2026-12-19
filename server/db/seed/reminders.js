// Reminders of the bookings that are booked or completed, all already sent, so that npm run reminders on
// 23/10 (APP_NOW) sends nothing for a shoot that is over. GS-1020's went out on 16/10 at 08:30,
// 24 hours before its 08:30 make-up. GS-1022 was booked on 22/10 at 08:01, after its nominal time
// (21/10 13:00), so its reminder was due at once and went out at the next run, 08:05 (PO 30); the
// mock leaves it unsent at 21/10 13:00 instead. GS-1019 (completed) was booked on 8/10 at 10:12, and
// its reminder went out on 9/10 at 08:30, 24 hours before its 08:30 make-up. GS-1024 has none: it is
// in 'Chờ cọc 30%'.

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM reminders');
}

const REMINDERS = [
  {
    id: 'rem-1',
    code: 'GS-1022',
    milestone: 'Trang điểm 13:00 ngày 22/10/2026',
    milestoneAt: '2026-10-22T13:00:00+07:00',
    sendAt: '2026-10-22T08:05:00+07:00',
    emailStatus: 'Đã gửi',
    sentAt: '2026-10-22T08:05:00+07:00',
    createdAt: '2026-10-22T08:01:00+07:00',
  },
  {
    id: 'rem-2',
    code: 'GS-1020',
    milestone: 'Trang điểm 08:30 ngày 17/10/2026',
    milestoneAt: '2026-10-17T08:30:00+07:00',
    sendAt: '2026-10-16T08:30:00+07:00',
    emailStatus: 'Đã gửi',
    sentAt: '2026-10-16T08:30:00+07:00',
    createdAt: '2026-10-15T09:01:00+07:00',
  },
  {
    id: 'rem-9019',
    code: 'GS-1019',
    milestone: 'Trang điểm 08:30 ngày 10/10/2026',
    milestoneAt: '2026-10-10T08:30:00+07:00',
    sendAt: '2026-10-09T08:30:00+07:00',
    emailStatus: 'Đã gửi',
    sentAt: '2026-10-09T08:30:00+07:00',
    createdAt: '2026-10-08T10:12:00+07:00',
  },
];

/** @param {import('pg').PoolClient} client */
export async function insert(client) {
  for (const r of REMINDERS) {
    await client.query(
      `INSERT INTO reminders (id, booking_code, milestone, milestone_at, send_at, email_status,
         sent_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [r.id, r.code, r.milestone, r.milestoneAt, r.sendAt, r.emailStatus, r.sentAt, r.createdAt],
    );
  }
  await client.query("SELECT setval('reminder_number_seq', 3, false)");
}
