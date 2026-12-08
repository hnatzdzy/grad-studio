import { pathToFileURL } from 'node:url';
import nodemailer from 'nodemailer';
import { loadConfig } from '../config.js';
import { makeNow } from '../clock.js';
import { createDb, inTransaction } from '../db.js';
import { vnParts } from '../time.js';

export function createMailer(config) {
  if (!config.smtp.host || !config.smtp.port || !config.mailFrom) {
    throw new Error('SMTP_HOST, SMTP_PORT and MAIL_FROM are required');
  }
  const transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  return {
    send: ({ to, subject, text }) =>
      transport.sendMail({ from: config.mailFrom, to, subject, text }),
  };
}

export async function sendReminders({ db, now, config, mailer = createMailer(config) }) {
  const at = now();
  const result = { sent: 0, failed: 0 };
  await inTransaction(db, async (q) => {
    // Serialize deliveries and hold the booking lock used by the shared scheduler.
    const { rows } = await q.query(
      `SELECT r.id, r.booking_code, u.email
         FROM reminders r JOIN bookings b ON b.code = r.booking_code
         JOIN users u ON u.id = b.customer_id
        WHERE r.send_at <= $1 AND r.replaced_at IS NULL
          AND r.email_status IN ('Chưa gửi', 'Gửi lỗi')
          AND b.status = 'Đã đặt lịch' AND 'email' = ANY(r.channels)
          AND r.milestone_at = (SELECT min(i.start_at) FROM booking_items i WHERE i.booking_code = b.code)
        ORDER BY r.send_at, r.id FOR UPDATE OF b, r`,
      [at],
    );
    for (const row of rows) {
      const items = (
        await q.query(
          `SELECT i.label, i.start_at, i.end_at,
          ARRAY(SELECT res.name FROM booking_item_resources ir
                JOIN resources res ON res.key = ir.resource
                WHERE ir.item_id = i.id AND res.key LIKE 'room:%'
                ORDER BY res.position) AS places
         FROM booking_items i WHERE i.booking_code = $1 ORDER BY i.start_at, i.position`,
          [row.booking_code],
        )
      ).rows;
      const lines = items.map((item) => {
        const start = vnParts(item.start_at);
        const end = vnParts(item.end_at);
        const place = item.places.length ? ' tại ' + item.places.join(', ') : '';
        return `${item.label} ${start.time}–${end.time} ngày ${start.date}${place}.`;
      });
      try {
        await mailer.send({
          to: row.email,
          subject: 'Nhắc lịch booking ' + row.booking_code,
          text: ['Booking ' + row.booking_code, ...lines].join('\n'),
        });
      } catch (error) {
        console.error(
          row.booking_code,
          error.code ?? error.responseCode,
          error.message || error.errors?.map((e) => e.message).join('; '),
        );
        await q.query(
          "UPDATE reminders SET email_status = 'Gửi lỗi', sent_at = NULL WHERE id = $1",
          [row.id],
        );
        result.failed++;
        continue;
      }
      await q.query("UPDATE reminders SET email_status = 'Đã gửi', sent_at = $2 WHERE id = $1", [
        row.id,
        at,
      ]);
      result.sent++;
    }
  });
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let db;
  try {
    const config = loadConfig();
    db = createDb(config.databaseUrl);
    const result = await sendReminders({ db, config, now: makeNow(config.appNow) });
    console.info(JSON.stringify(result));
    if (result.failed) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db?.end();
  }
}
