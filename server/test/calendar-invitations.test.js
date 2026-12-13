import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { migrate } from '../src/db.js';
import { useF7, signedReturn } from './helpers/f7.js';
import { tokenFor } from './helpers/index.js';

const f = useF7();
const admin = '/api/admin/calendar';
const path = '/api/bookings/GS-1024/invitation';
const call = (method, url = admin, user = 'superadmin', body) =>
  f.server.request(method, url, { token: tokenFor(user), body });
const status = async () => (await f.read(path)).body.status;
const authorize = async () => {
  const response = await call('POST', admin + '/connect');
  assert.equal(response.status, 200);
  const params = new URL(response.body.url).searchParams;
  assert.equal(params.get('scope'), 'https://www.googleapis.com/auth/calendar.events.owned');
  assert.equal(params.get('code_challenge_method'), 'S256');
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const url = f.server.url + admin + '/callback?code=test&state=' + params.get('state');
  return (value = cookie, denied = false) =>
    fetch(denied ? url.replace('code=test', 'error=access_denied') : url, {
      headers: { cookie: value },
      redirect: 'manual',
    });
};

function studio() {
  const writes = [];
  let event;
  const cfg = {
    clientId: 'test',
    secret: 'test',
    studio: 'studio@example.test',
    key: randomBytes(32).toString('hex'),
    redirect: 'http://localhost:5173/api/admin/calendar/callback',
    recipient: 'linh@gradstudio.test',
    fetch: async (url, opts) => {
      if (url.includes('oauth2.googleapis.com'))
        return Response.json({ access_token: 'temporary', refresh_token: 'refresh-fixture' });
      if (url.includes('accessRole')) return Response.json({ accessRole: 'owner' });
      if (!opts.method || opts.method === 'GET')
        return event ? Response.json(event) : new Response(null, { status: 404 });
      assert.ok(url.includes('sendUpdates=all'));
      writes.push(opts.method);
      if (opts.method === 'DELETE') {
        event = null;
        return new Response(null, { status: 204 });
      }
      event = { ...event, ...JSON.parse(opts.body), etag: 'v' + writes.length };
      if (writes.length === 1) throw Error('Lost response');
      return Response.json(event);
    },
  };
  f.server.app.locals.config.calendar = cfg;
  return { cfg, writes, current: () => event };
}
test('B5 restricts settings and retries and rejects missing configuration', async () => {
  f.server.app.locals.config.calendar = null;
  assert.equal((await f.server.request('GET', admin)).status, 401);
  for (const role of ['thao', 'linh', 'tuan'])
    for (const [m, p] of [
      ['GET', ''],
      ['POST', '/connect'],
      ['DELETE', ''],
    ])
      assert.equal((await call(m, admin + p, role)).status, 403);
  assert.equal((await call('POST', admin + '/connect')).status, 409);
  assert.equal((await f.read(path, 'customer2')).status, 403);
  assert.equal((await call('POST', path + '/retry', 'customer2')).status, 403);
  assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
});
test('B5 binds one-use consent to the initiating browser, expires and encrypts it', async () => {
  studio();
  const first = await authorize();
  assert.equal((await first('bad=1')).status, 400);
  await f.db.query("UPDATE calendar_grants SET expires_at=now()-interval '1 minute'");
  assert.equal((await first()).status, 400);
  const done = await authorize();
  assert.equal((await done()).status, 303);
  assert.equal((await done()).status, 400);
  assert.equal((await call('GET')).body.connected, true);
  const rows = (await f.db.query('SELECT * FROM calendar_connection')).rows;
  assert.equal(rows.length, 1);
  assert.doesNotMatch(JSON.stringify(rows), /refresh-fixture|temporary/);
  assert.equal((await call('DELETE')).body.connected, false);
});
for (const kind of ['failed', 'late', 'clash'])
  test('B5 no event on ' + kind + ' deposit', async () => {
    studio();
    assert.equal((await (await authorize())()).status, 303);
    const p = await f.create();
    assert.equal(await status(), null);
    if (kind === 'late')
      await f.db.query(
        "UPDATE payments SET gateway_expires_at=now()-interval '1 second' WHERE id=$1",
        [p.payment.id],
      );
    if (kind === 'clash')
      await f.db.query(
        "INSERT INTO busy_blocks(resource,start_at,end_at,note) VALUES('staff:mai','2026-10-24T13:00:00+07:00','2026-10-24T14:00:00+07:00','Busy')",
      );
    const res = await f.confirm(
      signedReturn(
        p.redirectUrl,
        kind === 'failed' ? { vnp_ResponseCode: '24', vnp_TransactionStatus: '02' } : {},
      ),
    );
    assert.equal(res.status, kind === 'failed' ? 402 : 409);
    assert.equal(
      res.body.error.code,
      { failed: 'PAYMENT_FAILED', late: 'INVALID_STATUS', clash: 'SLOT_CLASH' }[kind],
    );
    assert.equal(await status(), null);
  });
test('B5 real booking transitions, Google failure, retry, uncertain insert, reschedule and cancellation', async () => {
  const { cfg, writes, current } = studio();
  assert.equal((await (await authorize())()).status, 303);
  const parameters = signedReturn((await f.create()).redirectUrl);
  assert.equal((await f.confirm(parameters)).status, 200);
  assert.equal((await f.confirm(parameters)).status, 409);
  assert.equal(await status(), 'pending');
  const { deliverNext } = await import('../src/services/calendar-worker.js');
  const run = () => deliverNext(f.db, cfg);
  const mock = cfg.fetch;
  await f.db.query('UPDATE calendar_outbox SET attempts=4');
  cfg.fetch = async () => new Response(null, { status: 503 });
  await run();
  assert.equal(await status(), 'error');
  cfg.fetch = mock;
  assert.equal((await call('POST', path + '/retry', 'linh')).status, 202);
  await Promise.all([run(), run()]);
  assert.deepEqual(writes, ['POST']);
  assert.deepEqual(current().attendees, [{ email: 'linh@gradstudio.test' }]);
  assert.match(current().description, /13:00.*14:00/);
  const id = current().id;
  await f.db.query('UPDATE calendar_outbox SET due_at=now()');
  await run();
  assert.equal(await status(), 'sent');
  assert.deepEqual(writes, ['POST']);
  const base = '/api/admin/bookings/GS-1024';
  const at = (h) => '2026-10-26T' + h + ':00:00+07:00';
  const moved = await call('PATCH', base + '/schedule', 'thao', {
    items: [
      { resources: ['staff:mai'], start: at(13), end: at(14) },
      { resources: ['staff:tuan', 'room:phong-b'], start: at(14), end: at(16) },
    ],
  });
  assert.equal(moved.status, 200);
  await run();
  assert.equal(current().id, id);
  assert.equal(Date.parse(current().start.dateTime), Date.parse(at(13)));
  assert.equal((await call('POST', base + '/cancel', 'thao')).status, 200);
  await run();
  assert.equal(await status(), 'cancelled');
  assert.deepEqual(writes, ['POST', 'PATCH', 'DELETE']);
});

test('B5 rollback removes the task and disconnect blocks an outstanding consent', async () => {
  studio();
  assert.equal((await (await authorize())()).status, 303);
  const client = await f.db.connect();
  try {
    await client.query('BEGIN');
    await client.query("UPDATE bookings SET status='Đã đặt lịch' WHERE code='GS-1024'");
    assert.equal((await client.query('SELECT 1 FROM calendar_outbox')).rowCount, 1);
    assert.equal(await status(), null);
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
  assert.equal(await status(), null);
  const pending = await authorize();
  assert.equal((await call('DELETE')).status, 200);
  assert.equal((await pending()).status, 400);
});
test('B5 unapproved addresses and expired access are safe, cancelled work supersedes a stale job', async () => {
  const { cfg, writes } = studio();
  assert.equal((await (await authorize())()).status, 303);
  assert.equal((await f.confirm(signedReturn((await f.create()).redirectUrl))).status, 200);
  const { deliverNext } = await import('../src/services/calendar-worker.js');
  const run = () => deliverNext(f.db, cfg);
  const mock = cfg.fetch;
  const approved = cfg.recipient;
  cfg.recipient = 'different@example.test';
  let calls = 0;
  cfg.fetch = async () => {
    calls++;
    return Response.json({}, { status: 401 });
  };
  await run();
  assert.equal(calls, 0);
  assert.equal(await status(), 'paused');
  assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
  cfg.recipient = approved;
  assert.equal(await status(), 'pending');
  await run();
  assert.equal(calls, 1);
  assert.equal(await status(), 'pending');
  await f.db.query('UPDATE calendar_outbox SET due_at=now()');
  let cancelled = false;
  cfg.fetch = async (url, opts) => {
    if (!cancelled && url.includes('/events/')) {
      const response = await call('POST', '/api/admin/bookings/GS-1024/cancel', 'thao');
      cancelled = response.status === 200;
    }
    return mock(url, opts);
  };
  await run();
  assert.equal(cancelled, true);
  assert.equal(await status(), 'pending');
  await run();
  assert.equal(await status(), 'cancelled');
  assert.deepEqual(writes, []);
});

async function confirmed() {
  const env = studio();
  assert.equal((await (await authorize())()).status, 303);
  assert.equal((await f.confirm(signedReturn((await f.create()).redirectUrl))).status, 200);
  const { deliverNext } = await import('../src/services/calendar-worker.js');
  return { ...env, run: () => deliverNext(f.db, env.cfg) };
}

test('Invitation text keeps the outer bounds of overlapping and multi-day milestones', async () => {
  const { current, run } = await confirmed();
  await f.db.query(
    "UPDATE booking_items SET end_at='2026-10-24T17:00+07' WHERE booking_code='GS-1024' AND position=0",
  );
  await run();
  assert.doesNotMatch(current().summary + current().description, /[·•|]/);
  assert.match(current().description, /Trang điểm: 13:00–17:00/);
  assert.equal(current().start.dateTime, '2026-10-24T06:00:00.000Z');
  assert.equal(current().end.dateTime, '2026-10-24T10:00:00.000Z');
  await f.db.query(
    "UPDATE booking_items SET start_at=start_at+interval '2 days',end_at=end_at+interval '2 days' WHERE booking_code='GS-1024' AND position=1",
  );
  await run();
  assert.match(current().description, /24\/10\/2026.*13:00.*17:00\n.*26\/10\/2026.*14:00.*16:00/);
  assert.equal(current().end.dateTime, '2026-10-26T09:00:00.000Z');
});

test('Missing approval pauses jobs before any Google call and does not allow a customer retry', async () => {
  const { cfg, run } = await confirmed();
  cfg.recipient = '';
  let calls = 0;
  cfg.fetch = async () => {
    calls++;
    throw Error('offline');
  };
  await run();
  assert.equal(calls, 0);
  assert.equal((await call('GET')).body.recipientConfigured, false);
  assert.equal(await status(), 'paused');
  assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
  assert.equal((await f.db.query('SELECT attempts FROM calendar_outbox')).rows[0].attempts, 0);
});

test('Revocation blocks refresh until reauthorization and reconciles a lost response without another POST', async () => {
  const { cfg, writes, run } = await confirmed();
  await run();
  await f.db.query('UPDATE calendar_outbox SET due_at=now()');
  const original = cfg.fetch;
  let calls = 0;
  cfg.fetch = async () => {
    calls++;
    return Response.json({ error: 'invalid_grant' }, { status: 400 });
  };
  await run();
  await run();
  assert.equal(calls, 1);
  const state = (await call('GET')).body;
  assert.equal(state.reconnectRequired, true);
  assert.equal(state.connected, false);
  assert.equal(await status(), 'paused');
  assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
  cfg.fetch = original;
  assert.equal((await (await authorize())()).status, 303);
  assert.equal((await call('GET')).body.connected, true);
  await Promise.all([run(), run()]);
  assert.equal(await status(), 'sent');
  assert.deepEqual(writes, ['POST']);
});

test('An old refresh response cannot revoke a newer authorization', async () => {
  const { cfg, run } = await confirmed();
  const original = cfg.fetch;
  cfg.fetch = async () => {
    cfg.fetch = original;
    await (
      await authorize()
    )();
    return Response.json({ error: 'invalid_grant' }, { status: 400 });
  };
  await run();
  assert.equal((await call('GET')).body.connected, true);
  assert.equal(await status(), 'pending');
  assert.equal((await f.db.query('SELECT attempts FROM calendar_outbox')).rows[0].attempts, 0);
});

test('Changing studio cannot transfer jobs to a new calendar', async () => {
  const { cfg, run, writes } = await confirmed();
  cfg.studio = 'other@example.test';
  assert.equal((await (await authorize())()).status, 303);
  await run();
  assert.deepEqual(writes, []);
  assert.equal((await call('GET')).body.needsAttention, true);
  assert.equal(await status(), 'paused');
  assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
});
for (const code of [404, 410, 'cancelled'])
  test('External event removal needs studio intervention: ' + code, async () => {
    const { cfg, writes, run } = await confirmed();
    await run();
    await f.db.query('UPDATE calendar_outbox SET due_at=now()');
    await run();
    assert.equal(await status(), 'sent');
    await f.db.query(
      "UPDATE booking_items SET end_at=end_at+interval '1 minute' WHERE booking_code='GS-1024'",
    );
    const original = cfg.fetch;
    cfg.fetch = (url, opts) =>
      url.includes('/events/') && !opts.method
        ? code === 'cancelled'
          ? Response.json({ status: code })
          : new Response(null, { status: code })
        : original(url, opts);
    await run();
    assert.equal(await status(), 'attention');
    assert.equal((await call('GET')).body.needsAttention, true);
    assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
    assert.deepEqual(writes, ['POST']);
  });

test('OAuth denial consumes the matching grant and clears its cookie, not the current connection', async () => {
  studio();
  const send = await authorize();
  const denied = await send(undefined, true);
  assert.equal(denied.status, 400);
  assert.match(denied.headers.get('set-cookie') ?? '', /studioGrant=;/);
  assert.equal((await send()).status, 400);
});

// Only the disposable test pool is used here. Restore the historical columns
// before changing the schedule so the real trigger produces the legacy row.
async function legacyJob(version) {
  const env = await confirmed();
  await env.run();
  await f.db.query('UPDATE calendar_outbox SET due_at=now()');
  await env.run();
  assert.equal(await status(), 'sent');
  await f.db.query('ALTER TABLE calendar_outbox DROP COLUMN IF EXISTS legacy_unverified');
  await f.db.query("DELETE FROM schema_migrations WHERE name = '016-calendar-history.sql'");
  if (version === 14) {
    await f.db.query('ALTER TABLE calendar_connection DROP COLUMN reconnect_required');
    await f.db.query(
      'ALTER TABLE calendar_outbox DROP COLUMN remote_seen, DROP COLUMN needs_attention',
    );
    await f.db.query("DELETE FROM schema_migrations WHERE name = '015-calendar-recovery.sql'");
  }
  await f.db.query(
    "UPDATE booking_items SET end_at=end_at+interval '1 minute' WHERE booking_code='GS-1024' AND position=1",
  );
  if (version === 15) {
    // A 014 pending row already upgraded by 015 before this release.
    await f.db.query('UPDATE calendar_outbox SET remote_seen=false');
  }
  const snapshot = async () =>
    (
      await f.db.query(
        'SELECT booking_code,studio,recipient,status,revision,attempts,due_at FROM calendar_outbox',
      )
    ).rows;
  const before = await snapshot();
  assert.equal(before[0].status, 'pending');
  assert.equal(Number(before[0].revision), 2);
  await migrate(f.db);
  assert.deepEqual(await migrate(f.db), []);
  assert.deepEqual(await snapshot(), before);
  assert.equal(
    (await f.db.query('SELECT remote_seen FROM calendar_outbox')).rows[0].remote_seen,
    false,
  );
  return env;
}

for (const version of [14, 15]) {
  test('Upgrade from 0' + version + ' never recreates a missing rescheduled event', async () => {
    const { cfg, current, run, writes } = await legacyJob(version);
    const original = cfg.fetch;
    const reads = [];
    cfg.fetch = async (url, opts) => {
      if (url.includes('/events/') && !opts.method) {
        reads.push(url);
        return new Response(null, { status: 404 });
      }
      return original(url, opts);
    };
    await run();
    await run();
    assert.deepEqual(
      reads.map((url) => url.split('/').at(-1)),
      [current().id],
    );
    assert.deepEqual(writes, ['POST']);
    assert.equal(await status(), 'attention');
    assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
  });
}

test('An existing 014 event is patched in place after upgrade', async () => {
  const { current, run, writes } = await legacyJob(14);
  const id = current().id;
  await run();
  assert.equal(await status(), 'sent');
  assert.equal(current().id, id);
  assert.equal(current().end.dateTime, '2026-10-24T09:01:00.000Z');
  assert.deepEqual(writes, ['POST', 'PATCH']);
  assert.equal(
    (await f.db.query('SELECT remote_seen FROM calendar_outbox')).rows[0].remote_seen,
    true,
  );
});

test('A first delivery after a fresh schedule change still creates one event', async () => {
  const { run, writes } = await confirmed();
  await f.db.query(
    "UPDATE booking_items SET end_at=end_at+interval '1 minute' WHERE booking_code='GS-1024' AND position=1",
  );
  await run();
  await f.db.query('UPDATE calendar_outbox SET due_at=now()');
  await run();
  assert.deepEqual(writes, ['POST']);
  assert.equal(await status(), 'sent');
});

function forbidCalendar(cfg, reasons) {
  const original = cfg.fetch;
  cfg.fetch = (url, opts) => {
    if (!url.includes('/events')) return original(url, opts);
    if (!reasons) return new Response('not JSON', { status: 403 });
    return Response.json(
      { error: { errors: reasons.map((reason) => ({ reason })) } },
      { status: 403 },
    );
  };
  return original;
}

for (const reason of ['rateLimitExceeded', 'userRateLimitExceeded']) {
  test('Calendar 403 ' + reason + ' backs off, stops and recovers on owner retry', async () => {
    const { run, cfg, writes } = await confirmed();
    const original = forbidCalendar(cfg, [reason]);
    for (let i = 0; i < 5; i++) {
      await f.db.query('UPDATE calendar_outbox SET due_at=now()');
      const {
        rows: [{ start }],
      } = await f.db.query('SELECT clock_timestamp() AS start');
      await run();
      const {
        rows: [row],
      } = await f.db.query(
        'SELECT attempts,due_at,clock_timestamp() AS finish FROM calendar_outbox',
      );
      assert.equal(row.attempts, i + 1);
      assert.equal(await status(), i === 4 ? 'error' : 'pending');
      if (i < 4) {
        const delay = 15000 * 2 ** i;
        assert.ok(row.due_at - start >= delay && row.due_at - row.finish <= delay);
      }
    }
    cfg.fetch = original;
    await f.db.query('UPDATE calendar_outbox SET due_at=now()');
    await run();
    assert.deepEqual(writes, []);
    assert.equal((await call('POST', path + '/retry', 'linh')).status, 202);
    await run();
    await f.db.query('UPDATE calendar_outbox SET due_at=now()');
    await run();
    assert.deepEqual(writes, ['POST']);
    assert.equal(await status(), 'sent');
  });
}

for (const reasons of [['forbidden'], ['unknown'], [], null, ['rateLimitExceeded', 'forbidden']]) {
  test('Non-retryable Calendar 403 requires attention: ' + JSON.stringify(reasons), async () => {
    const { run, cfg, writes } = await confirmed();
    forbidCalendar(cfg, reasons);
    await run();
    assert.equal(await status(), 'attention');
    assert.equal((await call('GET')).body.needsAttention, true);
    assert.equal((await call('POST', path + '/retry', 'linh')).status, 409);
    assert.deepEqual(writes, []);
  });
}
