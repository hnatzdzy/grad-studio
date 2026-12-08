# server/

The PA#4 Express back end. It serves the contract of `docs/api/` on the port in `PORT` (3001 by default); the front end in `client/` calls relative `/api` paths and runs on it unchanged. How to run it, and every variable: [`BACKEND.md`](../BACKEND.md#how-to-run).

```
src/
  index.js          reads the config, opens the pool, listens on PORT (every interface)
  app.js            createApp({ db, now, config, logger, mount }): the Express app, not listening
  config.js         the only module that reads process.env; stops when JWT_SECRET is missing
  clock.js          "now": the real time, or APP_NOW
  errors.js         AppError and the helpers for the common errors (the one error shape)
  db.js             the pg pool, and migrate() for db/migrations/*.sql
  middleware/
    error.js        the 404 and the one error handler; no stack trace in any answer
    validate.js     validateBody(schema): 400 VALIDATION_FAILED, unknown fields refused
    auth.js         requireAuth (JWT, role from the token), requireRole(...roles)
  routes/
    index.js        registerRoutes(app): one line per resource (see below)
    <resource>.js   one router per resource of docs/api/
  controllers/<resource>.js    parse the request, call a service, shape the response
  services/<resource>.js       the business rules R1–R9
  repositories/<resource>.js   SQL only, parameterised, never built from strings
  services/                    shared functions, owned by Vy (table below)
db/
  migrations/       NNN-<name>.sql, applied in file-name order
  seed/             index.js and one file per resource (written in V2)
test/
  *.test.js         node:test, named by the rule (R3-money.test.js) or the resource
  helpers/          startTestServer, resetDb, tokenFor, setBookingState, setConversationState
.env.example        every variable the server reads, with a placeholder
```

## Who edits what (`docs/team/KE-HOACH.md` §10.4)

- Each resource has one set of files, `routes/`, `controllers/`, `services/` and `repositories/<resource>.js`, named like its file in `docs/api/`. Only the owner of the resource (§10.1) edits them.
- `routes/index.js` is shared: add **one line** for your resource, for example `app.use('/api/catalogue', catalogueRouter);`.
- Migrations: Vy 000–099, Hằng 100–199, Yến 200–299. A column you need later goes in a migration of your range.
- The shared functions and the helpers in `test/helpers/` are Vy's. Call them; never write your own copy of a clash check, a money calculation or a status check. If one must change, stop and tell Vy.

| Shared function | File | Rule |
| --- | --- | --- |
| `checkClash(ctx, { items, excludeBookingId })` | `services/availability.js` | R1 |
| `depositFor(price)`, `remainingFor(price, deposit)` | `services/money.js` | R3 |
| `assertTransition(facts, action)`, `bookingFacts(ctx, code)` | `services/transitions.js` | R6 |
| `proposeTime`, `answerProposal`, `setConversationStatus` | `services/conversation-core.js` | R2 |
| `scheduleReminders(ctx, booking)` | `services/reminder-schedule.js` | R4, R9 |
| `createJobsForBooking`, `assignStaff` | `services/jobs-core.js` | R4 |
| `inTransaction(db, work)` | `db.js` | — |
| `vnParts`, `vnIso`, `vnTime` (times in `+07:00`) | `time.js` | — |

`ctx` is `{ db, now, user }`: `db` is `req.app.locals.db` or the client of a transaction you opened with `inTransaction` (so several shared functions run in one transaction), `now` is `req.app.locals.now`, `user` is `req.user`. Each function's doc comment says which of them it reads, what it returns and which `AppError` it throws; `server/test/<function>.test.js` shows it on the seed.

## The seed

`npm run seed` (`db/seed/index.js`) applies the migrations, then each file of `db/seed/` deletes its rows and adds them again, all in one transaction. What is in it, account by account: [`BACKEND.md` Demo accounts](../BACKEND.md#demo-accounts). The bookings: GS-1024 `Chờ cọc 30%` (Linh, the story), GS-1020 `Đã đặt lịch` with shoot done and 12 previews (Linh), GS-1021 `Chờ cọc 30%` with a deposit still running, GS-1022 `Đã đặt lịch` paid and edited, GS-1023 `Chờ cọc 30%` with its deposit paid (An). The conversations: `conv-offer-accepted` agreed with no booking, `conv-linh-pending` not answered, `conv-reschedule-offer` declined, `conv-first-reply` unanswered.

## Writing a test

F7 is implemented in the `bookings-customer`, `payments` and `reminders` resources. The browser return is confirmed through `/api/payments/vnpay/confirm`; the PA#3 `/result` outcome simulation exists only on the mock. See BACKEND.md's F7 section for gateway configuration, the two clock domains, locking and current integration limitations. Payment-page reads do not depend on the gallery endpoint; booking-detail reads in the existing client still do.

For example (this route does not exist yet, so this test would be red, as a first test should be):

```js
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, tokenFor } from './helpers/index.js';

let server;
before(async () => (server = await startTestServer()));
after(() => server.close());

test('R3 deposit amount comes from the package', async () => {
  const res = await server.request('GET', '/api/bookings', { token: tokenFor('linh') });
  assert.equal(res.status, 200);
});
```

`startTestServer()` opens the app in the same process on a random port; open it once per file. `tokenFor(name)` signs a token for a demo account of `FRONTEND.md` §3 with the `JWT_SECRET` of the environment, so a test does not wait for sign-in. `resetDb(db)` erases the database in `DATABASE_URL` (an empty schema, as a new database), and refuses one with tables that is not a test database (`canEraseDatabase`); `seededTestDb()` does that, then the seed applies the migrations and loads its data, and returns the pool (end it in `after`). A test that changes rows reseeds in `beforeEach` with `seed(db)` from `db/seed/index.js`. `setBookingState(db, code, state, { now })` (dated at `APP_NOW`, else 2026-10-23T14:00) and `setConversationState(db, id, state)` put a booking or a conversation in the state a test needs, for example `setBookingState(db, 'GS-1024', { status: 'Đã đặt lịch', shootDone: true, photosChosen: true })`. `npm test` runs one file at a time because the files share that database.
