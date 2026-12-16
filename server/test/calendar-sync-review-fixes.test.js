// Regressions for the second review of #96 (N1, N2, N3a, N4, N6) against docs/api/calendar-sync.md.
// Google is an in-process stand-in that knows Google accounts. What it answers for a calendar
// shared with another account (calendars.get readable, calendarList.get with the shared role) is
// a controlled assumption, not behaviour confirmed with real Google.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { useF7, signedReturn } from './helpers/f7.js';
import { tokenFor } from './helpers/index.js';
import { syncNext } from '../src/services/calendar-worker.js';

const f = useF7();
const connection = '/api/calendar/connection';
const scope = 'https://www.googleapis.com/auth/calendar.app.created';
const API = 'https://www.googleapis.com/calendar/v3';
const call = (method, url = connection, user = 'linh', body, headers) =>
  f.server.request(method, url, { token: tokenFor(user), body, headers });
const status = async (code = 'GS-1024') =>
  (await f.read(`/api/bookings/${code}/calendar-sync`)).body.status;
const at = (day, hour, minute = 0) =>
  `2026-10-${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+07:00`;

function google() {
  // calendar id -> { owner, shared: { account: role }, events: Map }
  const calendars = new Map();
  const log = [];
  const state = { account: 'A', created: 0, revoked: [], fail: [], hold: null, codes: 0 };
  const cfg = {
    clientId: 'calendar-client',
    secret: 'calendar-secret',
    key: randomBytes(32).toString('hex'),
    redirect: 'http://localhost:5173/api/calendar/callback',
  };
  const json = (body, status = 200) => Response.json(body, { status });
  const missing = () =>
    json({ error: { code: 404, errors: [{ domain: 'global', reason: 'notFound' }] } }, 404);
  const who = (opts) => String(opts.headers?.Authorization ?? '').replace('Bearer access-', '');
  // Keeps the answer of the next matching request, after Google applied it, until release().
  state.holdNext = (method, kind) => {
    let release, reached;
    const gate = new Promise((resolve) => (release = resolve));
    const arrived = new Promise((resolve) => (reached = resolve));
    state.hold = { method, kind, gate, reached };
    return { arrived, release };
  };
  const held = async (method, kind, answer) => {
    const h = state.hold;
    if (!h || h.method !== method || h.kind !== kind) return answer();
    state.hold = null;
    h.reached();
    await h.gate;
    return answer();
  };
  cfg.fetch = async (url, opts = {}) => {
    const method = opts.method ?? 'GET';
    if (url === 'https://oauth2.googleapis.com/token') {
      const body = opts.body;
      if (body.get('grant_type') === 'authorization_code') {
        state.codes++;
        const account = state.account;
        return held('POST', 'code', () =>
          json({ access_token: 'access-' + account, refresh_token: 'refresh-' + account, scope }),
        );
      }
      return json({ access_token: 'access-' + body.get('refresh_token').slice(8), scope });
    }
    if (url.startsWith('https://oauth2.googleapis.com/revoke')) {
      state.revoked.push(opts.body.get('token'));
      return new Response(null, { status: 200 });
    }
    const account = who(opts);
    const u = new URL(url);
    // An injected failure matches one resource exactly: a calendar, or its calendar list entry.
    const injected = state.fail.findIndex((x) => x.method === method && x.path.test(u.pathname));
    if (injected >= 0) {
      const [x] = state.fail.splice(injected, 1);
      log.push([method, 'injected', account, x.status]);
      return json(x.body, x.status);
    }
    // calendarList.get: the calendar as the connected account lists it.
    const listed = u.pathname.match(/\/users\/me\/calendarList\/([^/]+)$/);
    if (listed) {
      const id = decodeURIComponent(listed[1]);
      const calendar = calendars.get(id);
      log.push(['GET', 'calendarList', account]);
      const role = calendar?.owner === account ? 'owner' : calendar?.shared[account];
      return role ? json({ id, accessRole: role }) : missing();
    }
    const [calendarId, collection, eventId] = u.pathname
      .replace('/calendar/v3/calendars', '')
      .split('/')
      .filter(Boolean)
      .map(decodeURIComponent);
    log.push([method, collection ?? 'calendar', account, calendarId]);
    if (!calendarId) {
      const id = `cal-${++state.created}-${account}@group.calendar.google.com`;
      calendars.set(id, { owner: account, shared: {}, events: new Map() });
      return json({ id, summary: 'GradStudio', dataOwner: account + '@example.test' });
    }
    const calendar = calendars.get(calendarId);
    const role = !calendar ? null : calendar.owner === account ? 'owner' : calendar.shared[account];
    if (!role) return missing();
    if (!collection) return json({ id: calendarId, dataOwner: calendar.owner + '@example.test' });
    const events = calendar.events;
    const event = eventId && events.get(eventId);
    if (method === 'GET') return event ? json(event) : missing();
    if (role === 'reader')
      return json(
        { error: { code: 403, errors: [{ domain: 'calendar', reason: 'requiredAccessLevel' }] } },
        403,
      );
    if (method === 'POST') {
      const data = JSON.parse(opts.body);
      if (events.has(data.id)) return json({ error: { code: 409 } }, 409);
      events.set(data.id, { ...data, status: 'confirmed', etag: '"1"', writtenBy: account });
      return held('POST', 'events', () => json(events.get(data.id)));
    }
    if (!event) return missing();
    if (method === 'PATCH') {
      events.set(eventId, {
        ...event,
        ...JSON.parse(opts.body),
        etag: `"${Number(event.etag.slice(1, -1)) + 1}"`,
        writtenBy: account,
      });
      return json(events.get(eventId));
    }
    if (method === 'DELETE') {
      if (event.status === 'cancelled') return new Response(null, { status: 410 });
      events.set(eventId, { ...event, status: 'cancelled', writtenBy: account });
      return new Response(null, { status: 204 });
    }
    throw new Error('Unexpected ' + method);
  };
  f.server.app.locals.config.calendar = cfg;
  const live = (owner) =>
    [...calendars.values()]
      .filter((c) => c.owner === owner)
      .flatMap((c) => [...c.events.values()])
      .filter((e) => e.status !== 'cancelled');
  const calendarsOf = (owner) => [...calendars.values()].filter((c) => c.owner === owner).length;
  const writes = (account) =>
    log.filter(([m, c, a]) => a === account && c === 'events' && m !== 'GET');
  // Writes of an account into a calendar it is not the data owner of.
  const foreignWrites = (account) =>
    writes(account).filter(([, , , id]) => calendars.get(id)?.owner !== account).length;
  return { cfg, calendars, log, state, live, calendarsOf, writes, foreignWrites };
}

async function consent(user = 'linh') {
  const response = await call('POST', connection, user);
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const params = new URL(response.body.url).searchParams;
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const url = f.server.url + '/api/calendar/callback?code=test&state=' + params.get('state');
  return {
    finish: () => fetch(url, { headers: { cookie }, redirect: 'manual' }),
    confirm: () => call('POST', connection + '/confirm', user, undefined, { cookie }),
  };
}
async function connect(g, account) {
  g.state.account = account;
  const c = await consent();
  assert.equal((await c.finish()).headers.get('location'), '/lich-chup?google-calendar=confirm');
  const done = await c.confirm();
  assert.equal(done.status, 200, JSON.stringify(done.body));
}
// Runs body while a held answer is on its way. Whatever body does, also when an assertion in it
// fails, the answer is released and the request carrying it is awaited to its end, so no request,
// worker run or rejection outlives the test. Failures of body still fail the test.
async function whileHeld(held, pending, body) {
  const timer = new AbortController();
  try {
    await Promise.race([
      held.arrived,
      delay(5000, undefined, { signal: timer.signal }).then(
        () => {
          throw new Error('the held request never reached Google');
        },
        () => {},
      ),
    ]);
    return await body();
  } finally {
    timer.abort();
    held.release();
    // Only lets the request finish here; body asserts on its answer.
    await pending.then(
      (answer) => answer?.body?.cancel?.(),
      () => {},
    );
  }
}
const deposit = async () =>
  assert.equal((await f.confirm(signedReturn((await f.create()).redirectUrl))).status, 200);
const run = (g) => syncNext(f.db, g.cfg, f.server.app.locals.now);
async function drain(g, n = 12) {
  for (let i = 0; i < n; i++) {
    await f.db.query('UPDATE calendar_events SET due_at=now() WHERE due_at>now()');
    if (!(await run(g))) return;
  }
  throw new Error('the worker still had work after ' + n + ' runs');
}
const row = async (code = 'GS-1024') =>
  (
    await f.db.query(
      'SELECT status, revision::int, attempts FROM calendar_events WHERE booking_code=$1',
      [code],
    )
  ).rows[0];
const admin = (method, suffix, body) =>
  call(method, '/api/admin/bookings/GS-1024' + suffix, 'thao', body);
const move = (day) =>
  admin('PATCH', '/schedule', {
    items: [
      { resources: ['staff:mai'], start: at(day, 13), end: at(day, 14) },
      { resources: ['staff:tuan', 'room:phong-b'], start: at(day, 14), end: at(day, 16) },
    ],
  });
const cancel = async () => assert.equal((await admin('POST', '/cancel')).status, 200);
async function syncedOn(g, account) {
  await connect(g, account);
  await deposit();
  await drain(g);
  assert.equal(await status(), 'synced');
}

// ---------------- N1: cancelled bookings are cleaned up in A whatever their date ----------------

test('N1 cancelled while on B, the session passes, back to A: the event in A is deleted', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  await connect(g, 'B');
  await drain(g);
  await cancel();
  await drain(g);
  assert.equal(await status(), 'removed');
  assert.equal(g.live('A').length, 1, 'A is not reachable while B is connected');
  f.instant = '2026-10-25T09:00:00+07:00';
  await call('DELETE');
  const before = await row();
  await connect(g, 'A');
  assert.equal((await row()).revision, before.revision, 'reconnecting bumps no revision');
  await drain(g);
  assert.equal(g.live('A').length, 0, 'the event of the cancelled booking is deleted in A');
  assert.equal(await status(), 'removed');
});

test('N1 cancelled while an answer of A is in flight, then B, then back to A after the session', async () => {
  const g = google();
  await connect(g, 'A');
  await deposit();
  const held = g.state.holdNext('POST', 'events');
  const late = run(g);
  await whileHeld(held, late, async () => {
    await cancel();
    await call('DELETE');
    await connect(g, 'B');
    held.release();
    await late;
  });
  await drain(g);
  assert.equal(g.live('A').length, 1, 'A got the event before its answer was dropped');
  f.instant = '2026-10-25T09:00:00+07:00';
  await call('DELETE');
  await connect(g, 'A');
  await drain(g);
  assert.equal(g.live('A').length, 0);
  assert.equal(await status(), 'removed');
});

test('N1 control: cancelled while disconnected, connecting A again after the session deletes it', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  await cancel();
  f.instant = '2026-10-25T09:00:00+07:00';
  await connect(g, 'A');
  await drain(g);
  assert.equal(g.live('A').length, 0);
  assert.equal(await status(), 'removed');
});

test('N1 control: cancelled while on B, back to A before the session ends deletes it', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  await connect(g, 'B');
  await drain(g);
  await cancel();
  await drain(g);
  await call('DELETE');
  await connect(g, 'A');
  await drain(g);
  assert.equal(g.live('A').length, 0);
});

// ---------------- N2: no past session in a calendar that does not hold it ----------------

test('N2 a past session left pending while disconnected is not written into a new account', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  assert.equal((await move(26)).status, 200);
  f.instant = '2026-10-27T09:00:00+07:00';
  await connect(g, 'B');
  await drain(g);
  assert.equal(g.calendarsOf('B'), 0, 'no calendar is created for a session that is over');
  assert.equal(g.live('B').length, 0);
  assert.equal(await status(), null, 'the API reads null, not synced, removed or pending');
  assert.equal(await run(g), false, 'nothing stays queued');
});

test('N2 a skipped past session moved after now is queued and written again', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  assert.equal((await move(26)).status, 200);
  f.instant = '2026-10-27T09:00:00+07:00';
  await connect(g, 'B');
  await drain(g);
  assert.equal(await status(), null);
  assert.equal((await move(30)).status, 200);
  assert.equal(await status(), 'pending', 'the reschedule trigger queues it again');
  await drain(g);
  assert.equal(await status(), 'synced');
  assert.deepEqual(
    g.live('B').map((e) => e.start.dateTime),
    ['2026-10-30T06:00:00.000Z'],
  );
});

test('N2 a skipped past session that is cancelled ends removed without creating a calendar', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  assert.equal((await move(26)).status, 200);
  f.instant = '2026-10-27T09:00:00+07:00';
  await connect(g, 'B');
  await drain(g);
  await cancel();
  await drain(g);
  assert.equal(await status(), 'removed');
  assert.equal(g.calendarsOf('B'), 0);
});

for (const [label, instant, written] of [
  ['ends exactly now', '2026-10-26T16:00:00+07:00', false],
  ['ends one minute after now', '2026-10-26T15:59:00+07:00', true],
  ['first milestone over, last still running', '2026-10-26T14:30:00+07:00', true],
])
  test(`N2 boundary: a session that ${label} in a new account`, async () => {
    const g = google();
    await syncedOn(g, 'A');
    await call('DELETE');
    assert.equal((await move(26)).status, 200);
    f.instant = instant;
    await connect(g, 'B');
    await drain(g);
    assert.equal(g.live('B').length, written ? 1 : 0);
    assert.equal(await status(), written ? 'synced' : null);
  });

for (const [label, instant, written] of [
  ['before the last milestone ends after midnight', '2026-10-27T00:30:00+07:00', true],
  ['once the last milestone ended after midnight', '2026-10-27T01:00:00+07:00', false],
])
  test(`N2 milestones across midnight: ${label}`, async () => {
    const g = google();
    await syncedOn(g, 'A');
    await call('DELETE');
    // Fixture through SQL: the booking trigger reacts to these rows exactly as to the Admin API.
    await f.db.query(
      `UPDATE booking_items SET start_at=$2, end_at=$3 WHERE booking_code='GS-1024' AND position=$1`,
      [0, at(26, 22), at(26, 23)],
    );
    await f.db.query(
      `UPDATE booking_items SET start_at=$2, end_at=$3 WHERE booking_code='GS-1024' AND position=$1`,
      [1, at(26, 23), '2026-10-27T01:00:00+07:00'],
    );
    assert.equal((await row()).status, 'pending');
    f.instant = instant;
    await connect(g, 'B');
    await drain(g);
    assert.equal(g.live('B').length, written ? 1 : 0);
    assert.equal(await status(), written ? 'synced' : null);
  });

test('N2 control: a past session whose event exists in the connected calendar is still corrected', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  assert.equal((await move(26)).status, 200);
  f.instant = '2026-10-27T09:00:00+07:00';
  await connect(g, 'A');
  await drain(g);
  assert.equal(await status(), 'synced');
  assert.deepEqual(
    g.live('A').map((e) => e.start.dateTime),
    ['2026-10-26T06:00:00.000Z'],
  );
  assert.equal(g.calendarsOf('A'), 1);
});

test('N2 a past session whose event is gone from the existing calendar is not inserted again', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  for (const c of g.calendars.values()) c.events.clear();
  assert.equal((await move(26)).status, 200);
  f.instant = '2026-10-27T09:00:00+07:00';
  await connect(g, 'A');
  await drain(g);
  assert.equal(g.live('A').length, 0, 'nothing is inserted for a session that is over');
  assert.equal(await status(), null);
  assert.equal(g.calendarsOf('A'), 1);
});

// ---------------- N3a: looking up the calendar ----------------

test('N3a a quota 403 while looking up the stored calendar gives error and no second calendar', async () => {
  const g = google();
  await syncedOn(g, 'A');
  assert.equal((await move(26)).status, 200);
  for (const path of [/\/calendars\/cal-1-A[^/]*$/, /\/calendarList\/cal-1-A[^/]*$/])
    g.state.fail.push({
      method: 'GET',
      path,
      status: 403,
      body: { error: { code: 403, errors: [{ domain: 'usageLimits', reason: 'quotaExceeded' }] } },
    });
  await drain(g);
  assert.equal(g.calendarsOf('A'), 1, 'no second GradStudio calendar');
  assert.equal(g.live('A').length, 1);
  assert.equal(await status(), 'error');
});

test('N3a a permission 403 while looking up the stored calendar gives error and no second calendar', async () => {
  const g = google();
  await syncedOn(g, 'A');
  assert.equal((await move(26)).status, 200);
  for (const path of [/\/calendars\/cal-1-A[^/]*$/, /\/calendarList\/cal-1-A[^/]*$/])
    g.state.fail.push({
      method: 'GET',
      path,
      status: 403,
      body: { error: { code: 403, errors: [{ domain: 'global', reason: 'forbidden' }] } },
    });
  await drain(g);
  assert.equal(g.calendarsOf('A'), 1);
  assert.equal(await status(), 'error');
});

test('N3a control: a pure rate limit while looking up retries later and creates nothing', async () => {
  const g = google();
  await syncedOn(g, 'A');
  assert.equal((await move(26)).status, 200);
  for (const path of [/\/calendars\/cal-1-A[^/]*$/, /\/calendarList\/cal-1-A[^/]*$/])
    g.state.fail.push({
      method: 'GET',
      path,
      status: 403,
      body: { error: { code: 403, errors: [{ reason: 'rateLimitExceeded' }] } },
    });
  await f.db.query('UPDATE calendar_events SET due_at=now()');
  await run(g);
  const r = await row();
  assert.equal(r.status, 'pending');
  assert.equal(r.attempts, 1);
  assert.equal(g.calendarsOf('A'), 1);
  g.state.fail.length = 0;
  await drain(g);
  assert.equal(await status(), 'synced');
  assert.equal(g.calendarsOf('A'), 1);
  assert.equal(g.live('A')[0].start.dateTime, '2026-10-26T06:00:00.000Z');
});

// ASSUMPTION: a calendar shared with B is readable by B (calendars.get 200) and listed for B with
// the shared role. Real Google has not been checked.
for (const role of ['reader', 'writer'])
  test(`N3a A's calendar shared with B as ${role} is never written by B; B gets its own`, async () => {
    const g = google();
    await syncedOn(g, 'A');
    const [idA] = g.calendars.keys();
    g.calendars.get(idA).shared.B = role;
    await call('DELETE');
    await connect(g, 'B');
    await drain(g);
    assert.equal((await move(26)).status, 200);
    await drain(g);
    assert.equal(g.foreignWrites('B'), 0, "B never writes into A's calendar");
    assert.equal(g.writes('B').length, 2, 'B inserts and patches in its own calendar');
    assert.equal(g.calendarsOf('B'), 1);
    assert.equal(g.live('A')[0].writtenBy, 'A', "A's event is untouched");
    assert.equal(g.live('A')[0].start.dateTime, '2026-10-24T06:00:00.000Z');
    assert.equal(await status(), 'synced');
  });

test('N3a an event with the booking id but without its marker is never changed', async () => {
  const g = google();
  await syncedOn(g, 'A');
  const [calendar] = g.calendars.values();
  const [[id, event]] = calendar.events;
  calendar.events.set(id, { ...event, extendedProperties: { private: { other: 'x' } } });
  assert.equal((await move(26)).status, 200);
  await drain(g);
  assert.equal(calendar.events.get(id).start.dateTime, '2026-10-24T06:00:00.000Z');
  assert.equal(calendar.events.get(id).extendedProperties.private.other, 'x');
  assert.equal(await status(), 'error');
});

test('N3a control: A, then B, then A again reuses the right calendar in each account', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await call('DELETE');
  await connect(g, 'B');
  await drain(g);
  await call('DELETE');
  await connect(g, 'A');
  assert.equal((await move(26)).status, 200);
  await drain(g);
  assert.equal(g.calendarsOf('A'), 1);
  assert.equal(g.calendarsOf('B'), 1);
  assert.equal(g.live('A')[0].start.dateTime, '2026-10-26T06:00:00.000Z');
  assert.equal(g.live('B')[0].start.dateTime, '2026-10-24T06:00:00.000Z');
});

// ---------------- N4: deleting never creates a calendar ----------------

test('N4 connecting B with only a cancelled booking creates no calendar', async () => {
  const g = google();
  await syncedOn(g, 'A');
  await cancel();
  await drain(g);
  await call('DELETE');
  await connect(g, 'B');
  await drain(g);
  assert.equal(g.calendarsOf('B'), 0);
  assert.equal(
    g.log.filter(([m, c, a]) => m === 'POST' && c === 'calendar' && a === 'B').length,
    0,
  );
  assert.equal(await status(), 'removed');
});

// ---------------- N6: expired consents are erased by the next worker run ----------------

const consents = async () =>
  (
    await f.db.query(
      "SELECT expires_at<clock_timestamp() AS expired, ciphertext IS NOT NULL AND ciphertext<>'claimed' AS token FROM calendar_consents ORDER BY expires_at",
    )
  ).rows;

test('N6 an expired consent with its token is erased by the next worker run, with no job and no revoke', async () => {
  const g = google();
  const c = await consent();
  await c.finish();
  await f.db.query("UPDATE calendar_consents SET expires_at=clock_timestamp()-interval '1 second'");
  const calls = g.log.length;
  assert.equal(await run(g), false, 'no job to sync');
  assert.deepEqual(await consents(), []);
  assert.equal(g.log.length, calls, 'no Google call');
  assert.deepEqual(g.state.revoked, []);
  assert.equal((await c.confirm()).status, 400);
});

test('N6 another customer starting a consent does not keep an expired one alive', async () => {
  const g = google();
  const c = await consent();
  await c.finish();
  await f.db.query("UPDATE calendar_consents SET expires_at=clock_timestamp()-interval '1 second'");
  g.state.account = 'C';
  await consent('customer2');
  await run(g);
  const rows = await consents();
  assert.equal(rows.length, 1, "only customer2's live consent stays");
  assert.equal(rows[0].expired, false);
});

test('N6 a consent still inside its ten minutes is kept, with its token', async () => {
  const g = google();
  const c = await consent();
  await c.finish();
  await f.db.query(
    "UPDATE calendar_consents SET expires_at=clock_timestamp()+interval '5 seconds'",
  );
  await run(g);
  assert.deepEqual(await consents(), [{ expired: false, token: true }]);
  assert.equal((await c.confirm()).status, 200);
});

test('N6 a callback held across the expiry leaves nothing behind once the worker ran', async () => {
  const g = google();
  const c = await consent();
  const held = g.state.holdNext('POST', 'code');
  const callback = c.finish();
  await whileHeld(held, callback, async () => {
    await f.db.query(
      "UPDATE calendar_consents SET expires_at=clock_timestamp()-interval '1 second'",
    );
    await run(g);
    assert.deepEqual(
      await consents(),
      [],
      'the expired consent is erased while the code is exchanged',
    );
    held.release();
    const answer = await callback;
    assert.equal(answer.headers.get('location'), '/lich-chup?google-calendar=failed');
  });
  assert.deepEqual(await consents(), []);
  assert.deepEqual(g.state.revoked, []);
});

test('N6 control: confirm and a worker run at the same time on a live consent', async () => {
  const g = google();
  const c = await consent();
  await c.finish();
  const [confirmed] = await Promise.all([c.confirm(), run(g)]);
  assert.equal(confirmed.status, 200);
  assert.equal((await call('GET')).body.connected, true);
});
