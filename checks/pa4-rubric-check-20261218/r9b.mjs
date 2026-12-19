// R9 case B continued from case A's state, in the two ways a marker may run A: with its
// `npm run reminders` commands (Mailpit gets the GS-1023 mail) or with the HTTP pairs only.
import console from 'node:console';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { freshDb, seed, start, stop, login, req, dbUrl } from './lib.mjs';

const { fetch } = globalThis;
const mail = async () =>
  (await (await fetch('http://gs-c1-mail:8025/api/v1/messages')).json()).total;
const run = (db, now) => {
  const r = spawnSync('npm', ['run', 'reminders'], {
    cwd: '/app/server',
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: dbUrl(db), APP_NOW: now },
  });
  return (r.stdout.trim().split('\n').pop() || '') + (r.status ? ` exit ${r.status}` : '');
};
const move = (t, items) =>
  req('PATCH', '/api/admin/bookings/GS-1023/schedule', { token: t, body: { items } });
const slot = (day, mk, s1, s2) => [
  {
    resources: ['staff:mai'],
    start: `2026-10-${day}T${mk}:00+07:00`,
    end: `2026-10-${day}T${s1}:00+07:00`,
  },
  {
    resources: ['staff:tuan', 'room:phong-b'],
    start: `2026-10-${day}T${s1}:00+07:00`,
    end: `2026-10-${day}T${s2}:00+07:00`,
  },
];
const brief = (r) =>
  JSON.parse(r.text)
    .reminders.map((x) => `${x.id} ${x.bookingCode} ${x.sendAt} ${x.emailStatus}`)
    .join(' | ');

for (const withCommands of [true, false]) {
  const db = `c1_r9b_${withCommands ? 'cmd' : 'http'}`;
  await freshDb(db);
  seed(db);
  await start(db);
  const thao = await login('thao@gradstudio.test');
  const an = await login('an@gradstudio.test');
  console.info(`\n=== A ${withCommands ? 'with' : 'without'} its commands`);
  console.info('A move 25/10', (await move(thao, slot('25', '13', '14', '16'))).status);
  console.info('A move 26/10', (await move(thao, slot('26', '10', '11', '13'))).status);
  if (withCommands) {
    const m0 = await mail();
    for (const now of [
      '2026-10-24T13:00',
      '2026-10-25T09:59',
      '2026-10-25T10:00',
      '2026-10-25T10:00',
    ])
      console.info(`  reminders ${now}: ${run(db, now)}`);
    console.info('  new mails', (await mail()) - m0);
  }
  console.info('A end   :', brief(await req('GET', '/api/reminders', { token: an })));
  const m1 = await mail();
  const b = await move(thao, slot('27', '13', '14', '16'));
  console.info('B move 27/10', b.status, JSON.parse(b.text).booking?.status);
  console.info('B before:', brief(await req('GET', '/api/reminders', { token: an })));
  const c = await req('POST', '/api/admin/bookings/GS-1023/cancel', { token: thao });
  console.info('B cancel', c.status, JSON.parse(c.text).booking?.status);
  console.info('B after :', brief(await req('GET', '/api/reminders', { token: an })));
  console.info(
    `  reminders 2026-10-26T13:00: ${run(db, '2026-10-26T13:00')}; new mails ${(await mail()) - m1}`,
  );
  await stop();
}
