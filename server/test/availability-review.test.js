import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

describe('availability regressions from the review of PR 73', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db });
  });
  beforeEach(() => seed(db));
  after(async () => {
    await server?.close();
    await db?.end();
  });

  const check = (start, end) =>
    server.request('POST', '/api/availability/check', {
      token: tokenFor('thao'),
      body: { items: [{ resources: ['staff:mai'], start, end }] },
    });

  test('a closed Saturday uses the exact contract message and offers no suggestion', async () => {
    const day = { open: '07:30', close: '20:00', closed: false };
    const weekly = Object.fromEntries(
      ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((name) => [
        name,
        { ...day, closed: name === 'saturday' },
      ]),
    );
    await db.query('UPDATE settings SET opening_hours = $1 WHERE id = 1', [JSON.stringify(weekly)]);
    const res = await check('2026-10-24T13:00:00+07:00', '2026-10-24T14:00:00+07:00');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      available: false,
      clashes: [],
      outsideHours: [
        {
          itemIndex: 0,
          open: '07:30',
          close: '20:00',
          message: 'Studio đóng cửa ngày 24/10/2026. Vui lòng chọn ngày khác.',
        },
      ],
      suggestion: null,
    });
    const monday = await check('2026-10-26T13:00:00+07:00', '2026-10-26T14:00:00+07:00');
    assert.equal(monday.status, 200);
    assert.deepEqual(monday.body, {
      available: true,
      clashes: [],
      outsideHours: [],
      suggestion: null,
    });
  });

  for (const field of ['start', 'end']) {
    test(`an impossible calendar date or a rolled-over clock is a field error on ${field}`, async () => {
      for (const invalid of [
        '2026-02-30T13:00:00+07:00',
        '2026-02-29T13:00:00+07:00',
        '2026-04-31T13:00:00+07:00',
        '2026-10-24T24:00:00+07:00',
        '2026-10-24T13:60:00+07:00',
        '2026-10-24T13:00:60+07:00',
      ]) {
        const start = field === 'start' ? invalid : '2026-01-01T13:00:00+07:00';
        const end = field === 'end' ? invalid : '2026-12-31T14:00:00+07:00';
        const res = await check(start, end);
        assert.equal(res.status, 400, invalid);
        assert.deepEqual(
          res.body,
          {
            error: {
              code: 'VALIDATION_FAILED',
              message: 'Dữ liệu chưa hợp lệ.',
              details: { fields: { [`items[0].${field}`]: 'Giờ không đúng định dạng.' } },
            },
          },
          invalid,
        );
      }
    });
  }

  test('real leap days, minute-only timestamps and nonzero seconds remain accepted', async () => {
    for (const [start, end] of [
      ['2024-02-29T13:00:00+07:00', '2024-02-29T14:00:00+07:00'],
      ['2026-10-24T13:00+07:00', '2026-10-24T14:00+07:00'],
      ['2026-10-24T13:00:15+07:00', '2026-10-24T14:00:25+07:00'],
    ]) {
      const res = await check(start, end);
      assert.equal(res.status, 200, start);
      assert.deepEqual(res.body, {
        available: true,
        clashes: [],
        outsideHours: [],
        suggestion: null,
      });
    }
  });
});
