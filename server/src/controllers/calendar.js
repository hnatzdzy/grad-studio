import { checkFields, ctxOf, readFields } from './f7-input.js';
import { exportCalendar } from '../services/calendar.js';
export async function download(req, res) {
  const fields = readFields(req);
  if (!/^GS-[0-9]{4,}$/.test(req.params.code)) fields.code = 'Mã booking không đúng định dạng.';
  checkFields(fields);
  const body = await exportCalendar(ctxOf(req), req.params.code);
  res
    .set({
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${req.params.code}.ics"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    .send(body);
}
