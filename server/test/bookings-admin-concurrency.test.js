// A3 reads one booking from one snapshot (bookings-admin.md, PO 38): while a GET of the Admin detail
// is between its SELECTs, a verified deposit confirms GS-1024. The in-flight answer must equal the
// read before the deposit, never "Chờ cọc 30%" with a paid deposit, which A3 would show as a deposit
// kept after a clash. The deposit is confirmed through the real F7 VNPay flow.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';

let db;
let requests;
let server;
let pauseNextPaymentsRead = false;
const reached = Promise.withResolvers();
const resume = Promise.withResolvers();
const path = '/api/admin/bookings/GS-1024';

before(async () => {
  db = await seededTestDb();
  requests = new pg.Pool({ ...db.options, max: 4 });
  requests.on('connect', (client) => {
    const query = client.query.bind(client);
    // Hold only the first armed payments SELECT of the Admin read before it reaches PostgreSQL,
    // so it runs after the deposit has committed. Every other query runs normally.
    client.query = (...args) => {
      if (
        pauseNextPaymentsRead &&
        typeof args[0] === 'string' &&
        args[0].startsWith('SELECT * FROM payments WHERE booking_code = ANY') &&
        args[1]?.[0]?.includes('GS-1024')
      ) {
        pauseNextPaymentsRead = false;
        return (async () => {
          reached.resolve();
          await resume.promise;
          return query(...args);
        })();
      }
      return query(...args);
    };
  });
  server = await startTestServer({
    db: requests,
    env: gatewayEnv,
    now: () => new Date('2026-10-23T14:00:00+07:00'),
  });
});
after(async () => {
  resume.resolve();
  await server?.close();
  await requests?.end();
  await db?.end();
});

test(
  'F10 a deposit confirmed during an Admin detail read leaves that read in one snapshot',
  { timeout: 15000 },
  async () => {
    const admin = tokenFor('thao');
    const created = await server.request('POST', '/api/payments', {
      token: tokenFor('linh'),
      body: { bookingCode: 'GS-1024', type: 'deposit' },
    });
    assert.equal(created.status, 201, created.text);
    const initial = await server.request('GET', path, { token: admin });
    assert.equal(initial.status, 200, initial.text);
    assert.equal(initial.body.booking.status, 'Chờ cọc 30%');

    pauseNextPaymentsRead = true;
    const reading = server.request('GET', path, { token: admin });
    let confirmed;
    try {
      await Promise.race([
        reached.promise,
        reading.then(() => {
          throw new Error('GET finished before reaching the payments SELECT checkpoint');
        }),
      ]);
      confirmed = await server.request('POST', '/api/payments/vnpay/confirm', {
        token: tokenFor('linh'),
        body: { parameters: signedReturn(created.body.redirectUrl) },
      });
      assert.equal(confirmed.status, 200, confirmed.text);
    } finally {
      resume.resolve();
    }
    const during = await reading;
    assert.equal(during.status, 200, during.text);
    assert.deepEqual(
      during.body,
      initial.body,
      'the in-flight read keeps its pre-deposit snapshot',
    );

    const reloaded = await server.request('GET', path, { token: admin });
    assert.equal(reloaded.status, 200, reloaded.text);
    assert.equal(reloaded.body.booking.status, 'Đã đặt lịch');
    const deposit = reloaded.body.booking.payments.find((p) => p.id === created.body.payment.id);
    assert.equal(deposit.status, 'Đã thanh toán');
  },
);
