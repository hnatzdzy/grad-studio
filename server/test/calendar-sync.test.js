import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { useF7, signedReturn } from './helpers/f7.js';
import { tokenFor } from './helpers/index.js';

const f = useF7();
const connection = '/api/calendar/connection';
const path = '/api/bookings/GS-1024/calendar-sync';
const scope = 'https://www.googleapis.com/auth/calendar.app.created';
const call = (method, url = connection, user = 'linh', body) =>
  f.server.request(method, url, { token: tokenFor(user), body });
const status = async (url = path) => (await f.read(url)).body.status;
const at = (day, hour) => `2026-10-${day}T${String(hour).padStart(2, '0')}:00:00+07:00`;

// An in-process stand-in for Google: OAuth token, revoke, calendars and events.
function google() {
  const calendars = new Map();
  const log = [];
  const state = { created: 0, revoked: [], grantScope: scope, refresh: 'refresh-fixture' };
  const cfg = {
    clientId: 'calendar-client',
    secret: 'calendar-secret',
    key: randomBytes(32).toString('hex'),
    redirect: 'http://localhost:5173/api/calendar/callback',
  };
  const json = (body, status = 200) => Response.json(body, { status });
  const missing = () => new Response(null, { status: 404 });
  cfg.fetch = async (url, opts = {}) => {
    const method = opts.method ?? 'GET';
    if (url === 'https://oauth2.googleapis.com/token') {
      const body = opts.body;
      if (body.get('grant_type') === 'authorization_code')
        return json({
          access_token: 'access-fixture',
          refresh_token: state.refresh,
          scope: state.grantScope,
        });
      assert.equal(body.get('refresh_token'), state.refresh);
      return json({ access_token: 'access-fixture', scope });
    }
    if (url.startsWith('https://oauth2.googleapis.com/revoke')) {
      state.revoked.push(opts.body.get('token'));
      return new Response(null, { status: 200 });
    }
    const u = new URL(url);
    assert.equal(u.searchParams.get('sendUpdates'), null, 'never e-mail guests');
    const parts = u.pathname.replace('/calendar/v3/calendars', '').split('/').filter(Boolean);
    const [calendarId, collection, eventId] = parts.map(decodeURIComponent);
    log.push([method, collection ?? 'calendar']);
    if (!calendarId) {
      assert.equal(method, 'POST');
      const id = `cal-${++state.created}@group.calendar.google.com`;
      calendars.set(id, { summary: JSON.parse(opts.body).summary, events: new Map() });
      return json({ id, summary: 'GradStudio' });
    }
    const calendar = calendars.get(calendarId);
    if (!calendar) return missing();
    if (!collection) return json({ id: calendarId });
    const events = calendar.events;
    const event = eventId && events.get(eventId);
    if (method === 'GET') return event ? json(event) : missing();
    if (method === 'POST') {
      const data = JSON.parse(opts.body);
      if (events.has(data.id)) return json({ error: { code: 409 } }, 409);
      const created = { ...data, status: 'confirmed', etag: '"1"' };
      events.set(data.id, created);
      if (state.loseNextResponse) {
        state.loseNextResponse = false;
        throw new Error('Lost response');
      }
      return json(created);
    }
    if (!event) return missing();
    if (opts.headers?.['If-Match']) assert.equal(opts.headers['If-Match'], event.etag);
    if (method === 'PATCH') {
      const updated = {
        ...event,
        ...JSON.parse(opts.body),
        etag: `"${Number(event.etag.slice(1, -1)) + 1}"`,
      };
      events.set(eventId, updated);
      return json(updated);
    }
    if (method === 'DELETE') {
      if (event.status === 'cancelled') return new Response(null, { status: 410 });
      events.set(eventId, { ...event, status: 'cancelled' });
      return new Response(null, { status: 204 });
    }
    throw new Error('Unexpected ' + method);
  };
  f.server.app.locals.config.calendar = cfg;
  const events = () =>
    [...calendars.values()]
      .flatMap((c) => [...c.events.values()])
      .filter((e) => e.status !== 'cancelled');
  const writes = () => log.filter(([m, c]) => c === 'events' && m !== 'GET').map(([m]) => m);
  return { cfg, calendars, log, state, events, writes };
}

async function consent() {
  const response = await call('POST');
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const params = new URL(response.body.url).searchParams;
  const cookie = response.headers.get('set-cookie');
  const url = f.server.url + '/api/calendar/callback?code=test&state=' + params.get('state');
  return {
    params,
    cookie,
    finish: (value = cookie.split(';')[0], denied = false) =>
      fetch(denied ? url.replace('code=test', 'error=access_denied') : url, {
        headers: { cookie: value },
        redirect: 'manual',
      }),
  };
}
async function connect() {
  const response = await (await consent()).finish();
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/lich-chup?google-calendar=connected');
}
const deposit = async () =>
  assert.equal((await f.confirm(signedReturn((await f.create()).redirectUrl))).status, 200);
async function worker(g) {
  const { syncNext } = await import('../src/services/calendar-worker.js');
  return async () => {
    await f.db.query('UPDATE calendar_events SET due_at=now() WHERE due_at>now()');
    return syncNext(f.db, g.cfg);
  };
}
async function synced() {
  const g = google();
  await connect();
  await deposit();
  const run = await worker(g);
  await run();
  assert.equal(await status(), 'synced');
  return { ...g, run };
}
const admin = (method, suffix, body) =>
  call(method, '/api/admin/bookings/GS-1024' + suffix, 'thao', body);
const move = (day) =>
  admin('PATCH', '/schedule', {
    items: [
      { resources: ['staff:mai'], start: at(day, 13), end: at(day, 14) },
      { resources: ['staff:tuan', 'room:phong-b'], start: at(day, 14), end: at(day, 16) },
    ],
  });

test('Calendar sync is customer-only, validated and inert without configuration', async () => {
  f.server.app.locals.config.calendar = null;
  assert.equal((await f.server.request('GET', connection)).status, 401);
  assert.deepEqual((await call('GET')).body, {
    configured: false,
    connected: false,
    reconnectRequired: false,
  });
  for (const user of ['thao', 'tuan', 'superadmin'])
    for (const method of ['GET', 'POST', 'DELETE'])
      assert.equal((await call(method, connection, user)).status, 403);
  assert.equal((await call('POST')).status, 409);
  assert.equal((await call('POST')).body.error.code, 'INVALID_STATUS');
  assert.deepEqual((await call('DELETE')).body, { connected: false, revoke: 'none' });
  assert.equal(await status(), null);
  assert.equal((await f.read(path, 'customer2')).status, 403);
  assert.equal((await f.read('/api/bookings/GS-9999/calendar-sync')).status, 404);
  assert.equal((await f.read('/api/bookings/GS-1/calendar-sync')).status, 400);
  assert.equal((await f.read(path + '?x=1')).status, 400);
  assert.equal((await call('POST', path + '/retry', 'linh', { x: 1 })).status, 400);
  assert.equal((await call('POST', path + '/retry')).status, 409);
  assert.equal((await call('POST', path + '/retry', 'customer2')).status, 403);
  assert.equal((await call('GET', '/api/admin/calendar', 'superadmin')).status, 404);
  assert.equal((await call('GET', '/api/bookings/GS-1024/invitation')).status, 404);
});

test('Consent asks only for app-created calendars, binds one browser and encrypts the token', async () => {
  google();
  const first = await consent();
  assert.equal(first.params.get('scope'), scope);
  assert.equal(first.params.get('access_type'), 'offline');
  assert.equal(first.params.get('code_challenge_method'), 'S256');
  assert.match(first.cookie, /HttpOnly/i);
  assert.match(first.cookie, /Path=\/api\/calendar\/callback/i);
  assert.equal((await first.finish('calendarGrant=other')).status, 400);
  await f.db.query("UPDATE calendar_consents SET expires_at=now()-interval '1 minute'");
  assert.equal((await first.finish()).status, 400);
  const second = await consent();
  const done = await second.finish();
  assert.equal(done.status, 303);
  assert.match(done.headers.get('set-cookie'), /calendarGrant=;/);
  assert.equal((await second.finish()).status, 400, 'a state is single-use');
  assert.equal((await call('GET')).body.connected, true);
  const rows = JSON.stringify((await f.db.query('SELECT * FROM calendar_links')).rows);
  assert.doesNotMatch(rows, /refresh-fixture|access-fixture/);
  assert.equal((await f.db.query('SELECT 1 FROM calendar_consents')).rowCount, 0);
});

test('Denied consent or a missing calendar scope stores nothing and returns to the bookings page', async () => {
  const g = google();
  const denied = await (await consent()).finish(undefined, true);
  assert.equal(denied.status, 303);
  assert.equal(denied.headers.get('location'), '/lich-chup?google-calendar=denied');
  g.state.grantScope = 'openid email';
  const narrow = await (await consent()).finish();
  assert.equal(narrow.headers.get('location'), '/lich-chup?google-calendar=denied');
  assert.deepEqual(g.state.revoked, ['refresh-fixture'], 'an unusable grant is revoked at once');
  assert.equal((await call('GET')).body.connected, false);
  assert.equal((await f.db.query('SELECT 1 FROM calendar_links')).rowCount, 0);
});

for (const kind of ['failed', 'late', 'clash'])
  test('No calendar work on a ' + kind + ' deposit', async () => {
    google();
    await connect();
    const p = await f.create();
    if (kind === 'late')
      await f.db.query(
        "UPDATE payments SET gateway_expires_at=now()-interval '1 second' WHERE id=$1",
        [p.payment.id],
      );
    if (kind === 'clash')
      await f.db.query(
        "INSERT INTO busy_blocks(resource,start_at,end_at,note) VALUES('staff:mai',$1,$2,'Busy')",
        [at(24, 13), at(24, 14)],
      );
    const res = await f.confirm(
      signedReturn(
        p.redirectUrl,
        kind === 'failed' ? { vnp_ResponseCode: '24', vnp_TransactionStatus: '02' } : {},
      ),
    );
    assert.equal(res.status, kind === 'failed' ? 402 : 409);
    assert.equal(await status(), null);
  });

test('A deposit adds one event to a new GradStudio calendar without calling Google in the payment', async () => {
  const g = google();
  await connect();
  const before = g.log.length;
  const parameters = signedReturn((await f.create()).redirectUrl);
  const original = g.cfg.fetch;
  g.cfg.fetch = async () => {
    throw new Error('Google is down');
  };
  assert.equal((await f.confirm(parameters)).status, 200, 'Google never decides a payment');
  assert.equal((await f.read('/api/bookings/GS-1024')).body.booking.status, 'Đã đặt lịch');
  assert.equal(await status(), 'pending');
  assert.equal(g.log.length, before);
  g.cfg.fetch = original;
  const run = await worker(g);
  await Promise.all([run(), run()]);
  assert.equal(g.state.created, 1);
  assert.equal([...g.calendars.values()][0].summary, 'GradStudio');
  assert.deepEqual(g.writes(), ['POST']);
  const [event] = g.events();
  assert.equal(event.summary, 'GradStudio: Tốt nghiệp cá nhân (GS-1024)');
  assert.match(event.description, /Trang điểm: 13:00–14:00/);
  assert.equal(event.start.dateTime, '2026-10-24T06:00:00.000Z');
  assert.equal(event.end.dateTime, '2026-10-24T09:00:00.000Z');
  assert.equal(event.attendees, undefined);
  assert.equal(await status(), 'synced');
});

test('A reschedule patches the same event and a cancellation deletes it', async () => {
  const g = await synced();
  const [{ id }] = g.events();
  assert.equal((await move(26)).status, 200);
  assert.equal(await status(), 'pending');
  await g.run();
  assert.equal(g.events()[0].id, id);
  assert.equal(g.events()[0].start.dateTime, '2026-10-26T06:00:00.000Z');
  assert.equal((await admin('POST', '/cancel')).status, 200);
  await g.run();
  assert.equal(await status(), 'removed');
  assert.deepEqual(g.writes(), ['POST', 'PATCH', 'DELETE']);
  assert.equal(g.events().length, 0);
  assert.equal(g.state.created, 1);
});

test('Event text keeps the outer bounds of overlapping and multi-day milestones', async () => {
  const g = await synced();
  await f.db.query(
    "UPDATE booking_items SET end_at='2026-10-24T17:00+07' WHERE booking_code='GS-1024' AND position=0",
  );
  await g.run();
  assert.match(g.events()[0].description, /Trang điểm: 13:00–17:00/);
  assert.equal(g.events()[0].end.dateTime, '2026-10-24T10:00:00.000Z');
  await f.db.query(
    "UPDATE booking_items SET start_at=start_at+interval '2 days',end_at=end_at+interval '2 days' WHERE booking_code='GS-1024' AND position=1",
  );
  await g.run();
  assert.match(
    g.events()[0].description,
    /24\/10\/2026.*13:00.*17:00\n.*26\/10\/2026.*14:00.*16:00/,
  );
});

test('A lost insert response is recognised by the event marker, never inserted twice', async () => {
  const g = google();
  await connect();
  await deposit();
  const run = await worker(g);
  g.state.loseNextResponse = true;
  await run();
  assert.equal(await status(), 'pending');
  await run();
  assert.equal(await status(), 'synced');
  assert.deepEqual(g.writes(), ['POST']);
  assert.equal(g.events().length, 1);
});

test('Connecting later syncs future confirmed bookings only', async () => {
  const g = google();
  await deposit();
  assert.equal(await status(), null);
  await connect();
  assert.equal(await status(), 'pending');
  assert.equal(await status('/api/bookings/GS-1020/calendar-sync'), null, 'GS-1020 is over');
  const run = await worker(g);
  await run();
  await run();
  assert.equal(await status(), 'synced');
  assert.equal(g.events().length, 1);
});

test('Disconnecting revokes the token, keeps calendar and events, and pauses later changes', async () => {
  const g = await synced();
  f.server.app.locals.config.googleLoginClientId = 'login-client';
  const off = await call('DELETE');
  assert.deepEqual(off.body, { connected: false, revoke: 'done' });
  assert.deepEqual(g.state.revoked, ['refresh-fixture']);
  const link = (await f.db.query('SELECT ciphertext FROM calendar_links')).rows[0];
  assert.equal(link.ciphertext, null);
  assert.equal(g.events().length, 1, 'events stay in Google');
  assert.equal(g.log.filter(([m]) => m === 'DELETE').length, 0);
  assert.equal((await move(26)).status, 200);
  assert.equal(await status(), 'paused');
  const calls = g.log.length;
  await g.run();
  assert.equal(g.log.length, calls, 'no Google call while disconnected');
  assert.equal((await call('POST', path + '/retry')).status, 409);
  const login = await f.server.request('GET', '/api/auth/google');
  assert.equal(login.body.enabled, true, 'Google sign-in does not depend on the calendar grant');
  assert.equal(login.body.clientId, 'login-client');
});

test('A failed revoke still erases the token locally', async () => {
  const g = await synced();
  const original = g.cfg.fetch;
  g.cfg.fetch = async (url, opts) => {
    if (url.startsWith('https://oauth2.googleapis.com/revoke')) throw new Error('offline');
    return original(url, opts);
  };
  assert.deepEqual((await call('DELETE')).body, { connected: false, revoke: 'failed' });
  assert.equal(
    (await f.db.query('SELECT ciphertext FROM calendar_links')).rows[0].ciphertext,
    null,
  );
});

test('Reconnecting reuses the calendar and creates no duplicate event', async () => {
  const g = await synced();
  await call('DELETE');
  assert.equal((await move(26)).status, 200);
  await connect();
  await g.run();
  await g.run();
  assert.equal(await status(), 'synced');
  assert.equal(g.state.created, 1);
  assert.deepEqual(g.writes(), ['POST', 'PATCH']);
  assert.equal(g.events().length, 1);
  assert.equal(g.events()[0].start.dateTime, '2026-10-26T06:00:00.000Z');
});

test('A calendar deleted in Google is created again with the current bookings', async () => {
  const g = await synced();
  g.calendars.clear();
  assert.equal((await move(26)).status, 200);
  await g.run();
  assert.equal(await status(), 'synced');
  assert.equal(g.state.created, 2);
  assert.equal(g.events().length, 1);
  assert.equal(g.events()[0].start.dateTime, '2026-10-26T06:00:00.000Z');
});

test('An event deleted by the customer comes back on the next change', async () => {
  const g = await synced();
  const calendar = [...g.calendars.values()][0];
  const [[id, event]] = calendar.events;
  calendar.events.set(id, { ...event, status: 'cancelled' });
  assert.equal((await move(26)).status, 200);
  await g.run();
  assert.equal(g.events().length, 1);
  assert.equal(g.events()[0].status, 'confirmed');
});

test('A revoked grant asks to reconnect without spending attempts, and a stale answer keeps a newer grant', async () => {
  const g = google();
  await connect();
  await deposit();
  const run = await worker(g);
  const original = g.cfg.fetch;
  g.cfg.fetch = async (url, opts) => {
    if (url === 'https://oauth2.googleapis.com/token')
      return Response.json({ error: 'invalid_grant' }, { status: 400 });
    return original(url, opts);
  };
  await run();
  assert.deepEqual((await call('GET')).body, {
    configured: true,
    connected: false,
    reconnectRequired: true,
  });
  assert.equal(await status(), 'paused');
  assert.equal((await f.db.query('SELECT attempts FROM calendar_events')).rows[0].attempts, 0);
  g.cfg.fetch = original;
  await connect();
  await run();
  assert.equal(await status(), 'synced');

  assert.equal((await move(26)).status, 200);
  g.cfg.fetch = async (url, opts) => {
    if (
      url === 'https://oauth2.googleapis.com/token' &&
      opts.body.get('grant_type') === 'refresh_token'
    ) {
      g.cfg.fetch = original;
      await connect();
      return Response.json({ error: 'invalid_grant' }, { status: 400 });
    }
    return original(url, opts);
  };
  await run();
  assert.equal((await call('GET')).body.connected, true);
  assert.equal(await status(), 'pending');
});

test('An unreadable stored token asks the customer to reconnect', async () => {
  const g = await synced();
  g.cfg.key = randomBytes(32).toString('hex');
  assert.equal((await move(26)).status, 200);
  await g.run();
  assert.equal((await call('GET')).body.reconnectRequired, true);
  assert.equal(await status(), 'paused');
});

test('Transient failures back off, stop at the fifth attempt and the owner can retry', async () => {
  const g = google();
  await connect();
  await deposit();
  const run = await worker(g);
  const original = g.cfg.fetch;
  g.cfg.fetch = async (url, opts) =>
    url.includes('/calendar/v3/') ? new Response(null, { status: 503 }) : original(url, opts);
  const due = [];
  for (let i = 0; i < 5; i++) {
    await run();
    const { rows } = await f.db.query(
      'SELECT round(extract(epoch FROM due_at-now()))::int AS wait FROM calendar_events',
    );
    due.push(rows[0].wait);
  }
  assert.equal(await status(), 'error');
  assert.deepEqual(due.slice(0, 4), [15, 30, 60, 120]);
  g.cfg.fetch = original;
  assert.equal((await call('POST', path + '/retry', 'customer2')).status, 403);
  const retry = await call('POST', path + '/retry');
  assert.equal(retry.status, 202);
  assert.deepEqual(retry.body, { status: 'pending' });
  await run();
  assert.equal(await status(), 'synced');
});

for (const [reasons, expected] of [
  [['rateLimitExceeded'], 'pending'],
  [['userRateLimitExceeded', 'rateLimitExceeded'], 'pending'],
  [['forbidden'], 'error'],
  [[], 'error'],
])
  test('Calendar 403 ' + JSON.stringify(reasons) + ' gives ' + expected, async () => {
    const g = google();
    await connect();
    await deposit();
    const run = await worker(g);
    const original = g.cfg.fetch;
    g.cfg.fetch = async (url, opts) =>
      url.includes('/calendar/v3/')
        ? Response.json(
            { error: { errors: reasons.map((reason) => ({ reason })) } },
            { status: 403 },
          )
        : original(url, opts);
    await run();
    assert.equal(await status(), expected);
  });

test('A booking change committed during a write keeps the newer revision pending', async () => {
  const g = google();
  await connect();
  await deposit();
  const run = await worker(g);
  const original = g.cfg.fetch;
  let moved = false;
  g.cfg.fetch = async (url, opts) => {
    if (!moved && opts?.method === 'POST' && url.includes('/events')) {
      moved = (await move(26)).status === 200;
    }
    return original(url, opts);
  };
  await run();
  assert.equal(moved, true);
  assert.equal(await status(), 'pending');
  g.cfg.fetch = original;
  await run();
  assert.equal(await status(), 'synced');
  assert.equal(g.events()[0].start.dateTime, '2026-10-26T06:00:00.000Z');
  assert.equal(g.events().length, 1);
});

test('A rolled back confirmation leaves no calendar work', async () => {
  google();
  await connect();
  const client = await f.db.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      "UPDATE bookings SET status='Đã đặt lịch', booked_at=now() WHERE code='GS-1024'",
    );
    assert.equal((await client.query('SELECT 1 FROM calendar_events')).rowCount, 1);
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
  assert.equal(await status(), null);
});

test('Calendar settings need all four values and the customer callback', async () => {
  const { loadConfig } = await import('../src/config.js');
  const { ready } = await import('../src/services/calendar-google.js');
  const env = {
    DATABASE_URL: 'postgres://x/y_test',
    JWT_SECRET: 'x',
    CALENDAR_CLIENT_ID: 'calendar-client',
    CALENDAR_CLIENT_SECRET: 'secret',
    CALENDAR_TOKEN_KEY: 'a'.repeat(64),
    CALENDAR_REDIRECT_URI: 'http://localhost:5173/api/calendar/callback',
  };
  const { calendar } = loadConfig(env);
  assert.deepEqual(Object.keys(calendar).sort(), ['clientId', 'key', 'redirect', 'secret']);
  assert.equal(ready(calendar), true);
  for (const redirect of [
    'http://localhost:5173/api/admin/calendar/callback',
    'http://example.test/api/calendar/callback',
    'http://localhost:5173/api/calendar/callback?x=1',
  ])
    assert.equal(ready({ ...calendar, redirect }), false);
  assert.equal(ready({ ...calendar, key: 'short' }), false);
  assert.equal(ready({ ...calendar, secret: '' }), false);
});
