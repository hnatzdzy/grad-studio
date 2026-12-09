# BACKEND.md — PA#4

## Contract targets (8 December 2026)

PA#3 uses the preserved complete set in `docs/api/mock/pa3/`, including the mock payment flow and `mode=error` returning 500. Start one fresh mock, then run `node checks/run-mock-contract.mjs --base http://localhost:3001`. Do not restart the mock between its files. Provenance and checksums are in `docs/api/mock/pa3/manifest.json`; snapshot changes require explicit review.

PA#4 uses the current flat `docs/api/*.md`. Milestone scope comments select the appropriate examples; the original course checker is unchanged. The booking mock-error example is PA#3-only, and a normal historical-booking read is the PA#4 200 case. This is Vy's authorized scope clarification, without an Express behavior change. Older dated 8/9 results below describe the earlier contract.

Install the locked server dependencies with `npm ci --ignore-scripts --prefix server`. Set `DATABASE_URL` to a disposable PostgreSQL database whose name ends in `_test`, set a random `JWT_SECRET`, and use `APP_NOW=2026-10-23T14:00` for the seeded story. The runner refuses a non-test database because it resets and seeds before every file. With sandbox configuration already in the environment, run:

```sh
node --env-file-if-exists=server/.env checks/run-server-contract.mjs --output checks/server-contract-results.json
```

The runner starts a fresh Express process per file, runs every resource with strict values, checks aggregate endpoint-table coverage and exits nonzero for failures or absent endpoints. `--only bookings-customer.md` is a partial diagnostic, not a full pass. CI uses no resource filter. Mock gates and backend checks are independent jobs; server test failures do not suppress the separate PA#4 contract step, whose JSON report is uploaded even when examples fail. CI's randomly generated gateway signing key and `CONTRACTCHECK` merchant label exercise local contract responses/refusals only; they do not prove a live sandbox charge.

All four conversation S4 tests remain required. Customer chat API implementation belongs to Hằng; absent endpoints remain failures until that implementation is integrated.

## Integrated F7 and F11 preview (8 December 2026)

`vy/f7-real-payments` now includes main through the merged F11 PR #75. The shared route registry retains authentication, availability, Superadmin accounts/settings, customer bookings, payments and account reminders. The shared header/page gutter changes are included in the same branch. No migration or reseed was needed to restart the existing F7 preview on port 4176; F11 is available there too. The configured APP_NOW remains the rubric's October story time.

Combined verification: format/lint, client build, root tests 224/224 and server tests 204/204 passed; the server suite took about 188 seconds on the local machine while other checks also ran. The unchanged course checker through the approved PA#3 payment overlay answered 162/162 mock examples. Fresh-seed strict Express checks passed admin.md 14/14, payments.md 7/7 and reminders.md 3/3. bookings-customer.md remains 8/9: its retained `GET /api/bookings/GS-1020?mode=error` example expects 500 but Express returns a normal 200. Vy previously chose to keep and report this discrepancy; it is not counted as passing.

Three integrated Chromium groups at 360/768/1280 exercised the F7 headings and both configured payment options, cancelled the choice without creating a payment, and checked F11 account lock confirmation/cancellation and settings. The payment-option and Admin-status mutations were blocked by the temporary smoke harness so it could prove that these cancellation paths sent no request. The existing demo data was preserved.

Human completion of a sandbox QR payment remains unverified. These integration checks did not perform a new gateway charge. The Express catalogue, gallery and other teammates' endpoints are still separate work; their actual errors are not replaced with mock success. The requested PR includes the full F7 implementation and shared frame changes; Hằng is to review and merge only after approval and green CI. The assistant does not merge or enable auto-merge.

## F11 Express implementation (7 December 2026)

Branch `vy/f11-superadmin-api` implements five `docs/api/admin.md` endpoints: GET/POST `/api/admin/accounts`, PATCH `/api/admin/accounts/status` and GET/PUT `/api/admin/settings`. Each route authenticates JWT and requires Superadmin before validating endpoint inputs. Guards are scoped to F11 paths so future Admin booking routes are not intercepted.

Accounts are stored in users with role admin, active status and a bcryptjs hash. Case-insensitive duplicate email races are caught by the existing database unique index and return the contracted email field error. Responses explicitly select public account fields, never a password/hash. Newly created Admins can sign in immediately and still cannot access Superadmin settings.

Settings writes are a single atomic parameterized UPDATE of the existing settings row. Both complete legacy weekday/weekend and seven-day open/closed shapes are accepted. `reminderLeadHours` and `reminderSendWindow` keep their existing names and database columns for R9; omitting a sending window preserves it. Existing reminders are not rewritten. Account creation, status and settings survive rebuilding the HTTP application against the same database. No dependency, migration or seed change was needed.

Bulk status updates accept 1–100 distinct Admin IDs and are atomic: an unknown or non-Admin target rejects the entire request. Repeating the same status is safe. Existing authentication middleware checks database status on every request, so locking an Admin also denies their previously issued tokens. React offers visible-list checkboxes, bulk lock/unlock controls above the list, right-aligned filters and per-row actions on hover or keyboard focus; mobile actions stay visible. Success reloads API data; failure retains selection and displays the API error. Changing the search or filter clears selection. The mock serves the same endpoint.

Verification before integration: full server tests 149/149, strict F11 contract 14/14, mock contract 160/160 and root tests 224/224 passed, as did format/lint and client build. With Vy's approval, the new GET-with-body test uses node:http to send its actual request and retains the expected 400; the shared helper is unchanged. Six initial Chromium groups exercised account creation/settings at 360/768/1280. Six further groups verified bulk and row actions at those widths, real pointer hover and keyboard focus, failed PATCH selection retention, browser-injected loading/error/empty responses with retry, basic accessibility-tree landmarks/heading, and no horizontal overflow. This is not a complete accessibility or W3C audit. The isolated F11 demo at localhost:4177 has separate data from F7. F11 was merged in PR #75; combined F7/F11 verification is recorded above.

> To be completed in sprint 3 (by 15/12), after the PA#4 assignment gives the exact sections.

## Team

| Name | Student ID |
| --- | --- |
| Nguyễn Nhật Vy (lead) | 23120192 |
| Trần Kim Yến | 23120193 |
| Nguyễn Thị Trúc Hằng | 23120201 |

Who owns which feature and rule: `docs/team/KE-HOACH.md` §10.1.

## How to run

Needs Node 22.9 or later and PostgreSQL 17. Everything below is run in `server/`.

**1. PostgreSQL 17.** With Docker (no password; the container listens on your machine only):

```sh
docker run -d --name gradstudio-pg -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=gradstudio -p 5432:5432 postgres:17
docker exec gradstudio-pg createdb -U postgres gradstudio_test
```

Without Docker, install PostgreSQL 17 and run `createdb gradstudio` and `createdb gradstudio_test`. Keep two databases: **`npm test` erases the database in `DATABASE_URL`**, so run the tests against `gradstudio_test`, never against the one you demo with. It refuses a database that has tables, whose name does not end in `_test` and that the tests never used (the demo database after `npm run seed`); an empty database is accepted, whatever its name.

**2. Install and configure.**

```sh
npm ci --ignore-scripts
cp .env.example .env
```

Edit `.env`: `JWT_SECRET` has no default and the server does not start without it; `DATABASE_URL` is `postgres://postgres@localhost:5432/gradstudio`. `.env` is never committed. A variable already set in your shell wins over `.env`, which is how the tests use the other database:

```sh
DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_test npm test          # bash
$env:DATABASE_URL = 'postgres://postgres@localhost:5432/gradstudio_test'; npm test   # PowerShell
```

**3. Run.**

| Command | What it does |
| --- | --- |
| `npm start` | Starts the API on `PORT`, reading `.env` when there is one |
| `npm test` | Runs `test/*.test.js` one file at a time, against an empty database in `DATABASE_URL` |
| `npm run seed` | Recreates GS-1024 and the demo accounts (written in V2; until then it says so and stops) |

For the reminder e-mails, Mailpit catches the mail on `SMTP_PORT` and shows it on <http://localhost:8025>: `docker run -d --name gradstudio-mail -p 1025:1025 -p 8025:8025 axllent/mailpit`.

**Variables** (all read in `src/config.js`, all in `.env.example`):

| Variable | Needed | Meaning |
| --- | --- | --- |
| `PORT` | no | Port of the API, 3001 by default |
| `DATABASE_URL` | yes | PostgreSQL 17 connection string, the only way the server reaches the database |
| `JWT_SECRET` | yes | Signs the sign-in tokens; the server stops with a message when it is missing |
| `CORS_ORIGIN` | no | The one origin allowed to call the API from a browser; empty means none (the Vite proxy needs none) |
| `UPLOAD_DIR` | for uploads | Folder where preview photos are stored, outside `src/`, never committed |
| `SMTP_HOST` | for e-mail | SMTP server of the reminder e-mails |
| `SMTP_PORT` | for e-mail | Its port (Mailpit: 1025) |
| `SMTP_USER` | no | SMTP user, empty for Mailpit |
| `SMTP_PASS` | no | SMTP password, empty for Mailpit |
| `MAIL_FROM` | for e-mail | The sender address of the reminders |
| `APP_NOW` | no | "Now" for every comparison with a date, Vietnam time, e.g. `2026-10-23T14:00`; the real time when empty |
| `VNP_TMN_CODE` | for payments | Terminal code of the payment gateway sandbox, from its registration e-mail (read in the F7 branch) |
| `VNP_HASH_SECRET` | for payments | Key that signs and checks the gateway's results (read in the F7 branch); never in a commit or a chat |
| `VNP_URL` | for payments | Address of the gateway's payment page in its sandbox (read in the F7 branch) |
| `VNP_RETURN_URL` | for payments | Where the browser comes back after paying: the client's `/ket-qua-thanh-toan` page (read in the F7 branch) |

## Demo accounts

`npm run seed` creates them. The password of every account is `demo1234`, stored only as a `bcryptjs` hash. The *Name* is what the contract examples write in `{{token:<name>}}` (`FRONTEND.md` §3).

| Name | Role | E-mail | Password | Who, and what the seed gives them |
| --- | --- | --- | --- | --- |
| linh | customer | `linh@gradstudio.test` | `demo1234` | Linh of the brief: GS-1024 (`Chờ cọc 30%`), GS-1020 (`Đã đặt lịch`), the conversation `conv-linh-pending` with a proposal she has not answered |
| customer2 | customer | `customer2@gradstudio.test` | `demo1234` | Another customer, with the conversation `conv-customer2-question` of their own and no booking |
| thao | admin | `thao@gradstudio.test` | `demo1234` | Thảo, the Admin who proposes times and creates bookings |
| mai | staff | `mai@gradstudio.test` | `demo1234` | Mai, make-up (`staff:mai`), busy 08:00–12:00 on 24/10/2026 |
| tuan | staff | `tuan@gradstudio.test` | `demo1234` | Tuấn, shoot and edit (`staff:tuan`) |
| staff3 | staff | `staff3@gradstudio.test` | `demo1234` | A staff member with no job and no assignment on GS-1024, and not schedulable |
| superadmin | superadmin | `superadmin@gradstudio.test` | `demo1234` | Settings and Admin accounts; never handles bookings |

The seed also has the locked Admin `khoi@gradstudio.test` and the customers An, Bảo, Hoa and Phúc of the other conversations (`an@`, `bao@`, `hoa@`, `phuc@gradstudio.test`), same password.

## Data model

PostgreSQL 17. The schema is `server/db/migrations/000-…sql` to `007-…sql`, applied in file-name order by `migrate()` (`src/db.js`) and recorded in `schema_migrations`; `npm run seed` applies them first. Times are `timestamptz`, shown with `+07:00`; money is `integer` đồng; ranges are half-open `[start, end)`.

| Table | Main fields | Links | Serves |
| --- | --- | --- | --- |
| `users` | `id` (`u-linh`), `email` (unique, lower case), `password_hash`, `name`, `phone`, `role`, `status`, `job_title`, `last_login_at` | — | `auth.md`, `admin.md` |
| `services` | `id` (`svc-…`), `name`, `description`, `cover_url`, `cover_alt` | — | `catalogue.md` |
| `packages` | `id` (`pkg-…`), `name`, `shoot_type`, `pricing` (`fixed` or `perPerson`), `price`, `headcount_min/max`, `duration_minutes`, `edited_photos`, `includes_makeup` | `service_id` → services | `catalogue.md`; snapshotted by proposals and bookings |
| `extras`, `package_extras`, `package_samples`, `reviews` | extra `name`; a package's extras and sample photos in order; reviews by service | → packages, services | `catalogue.md` |
| `resources` | `key` (`staff:mai`, `room:phong-b`), `name`, `jobs` | `user_id` → users (staff only) | `availability.md` |
| `busy_blocks` | `resource`, `start_at`, `end_at`, `note` | → resources | `availability.md` (R1) |
| `settings` | one row: `opening_hours` (the shape of `admin.md`), `reminder_lead_hours` (24), `reminder_send_window` | — | `admin.md`, `availability.md`, `reminders.md` |
| `conversations` | `id` (`conv-…`), `status` (`Chưa trả lời` … `Hoàn thành`), `current_proposal_id` | `customer_id` → users, `current_proposal_id` → proposals | `conversations-customer.md`, `conversations-admin.md` |
| `proposals` | `id` (`prop-…`), `status` (`pending`, `accepted`, `declined`), snapshot of package, `price`, `edited_photos`, `extras`, `headcount`, `makeup_required`, `items` (milestones, JSON) | → conversations, packages, users | the same, and booking creation (R2) |
| `messages` | `id` (`msg-…`), `kind` (`text`, `bookingRequest`, `proposal`, `proposalAnswer`), `text`, `request`, `decision`, `sent_at` | → conversations, users, proposals | the same; `notifications-admin.md` |
| `bookings` | `code` (`GS-1024`), `status`, snapshot of package, `price`, `deposit`, `remaining` (`deposit + remaining = price`), `edited_photos`, `extras`, `final_link` | `conversation_id` (unique) → conversations, `proposal_id` → proposals, `customer_id`, `created_by` → users | `bookings-admin.md`, `bookings-customer.md` |
| `booking_items`, `booking_item_resources` | the milestones of a booking (`label`, `start_at`, `end_at`) and the people and room of each | → bookings, resources | the clash check (only bookings in `Đã đặt lịch` count), staff jobs, reminders |
| `booking_assignments` | the staff chosen at creation: `job_type` → `user_id` | → bookings, users | `bookings-admin.md` |
| `jobs` | `id` (`job-GS-1024-shoot`), `type`, `status` (`Chưa bắt đầu`, `Đang làm`, `Hoàn thành`) | → bookings, users | `staff-jobs.md` |
| `payments` | `id` (`pay-1`), `type` (`deposit`, `remaining`), `amount`, `status` (`Chờ thanh toán`, `Đã thanh toán`, `Thất bại`), `expires_at`, `settled_at`, `gateway_ref` (unique), `gateway_response` | → bookings | `payments.md` (R3, R4, R8), `gallery.md` |
| `previews` | `id` (`ph-GS-1020-001`), `file_name` (made up by the server, in `UPLOAD_DIR`), `content_type`, `size_bytes` | → bookings, users | `gallery.md`, `staff-jobs.md` (S5) |
| `photo_selections`, `selection_photos` | the saved choice of a booking, its photos in order with `note` and `edit_status` | → bookings, previews | `gallery.md` (R5), `staff-jobs.md` |
| `editing_records` | the editor's `due_date`, report and hand-off link | → bookings, users | `staff-jobs.md` |
| `reminders` | `id` (`rem-…`), `milestone`, `milestone_at`, `send_at`, `channels`, `email_status`, `replaced_at` | → bookings | `reminders.md` (R4, R9) |

New ids come from sequences: `GS-1025`, `pay-1`, `rem-3`, `conv-1`, `prop-1`, `msg-1`, `u-1` are the first ones the API gives on a fresh seed.

## Structure

## Database and seed

## Sign-in, JWT and roles

- `POST /api/auth/login` (`server/src/services/auth.js`) checks the password with `bcryptjs` against the hash in `users.password_hash`. A wrong password, an unknown e-mail and a locked account get the same `401` with the same message, and an unknown e-mail is compared against a dummy hash so it takes as long. A successful sign-in records `users.last_login_at`.
- The token is a JWT signed with `JWT_SECRET` (HS256), holding only the account id (`sub`) and its `role`, and it **expires after 12 hours**. `requireAuth` (`server/src/middleware/auth.js`) accepts only HS256 tokens with an expiry, and reads the account on every request: the token of a locked or deleted account gets `401` on every protected route; the role always comes from the token, never from the body, the query or another header. `requireRole(...roles)` answers `403` to any other role.
- `POST /api/auth/register` only creates a `customer`; any other field, `role` included, is refused.
- **Where the front end keeps the token, and why:** in `localStorage` under `gradstudio.token`, with a copy in memory for the tab when storage is blocked (`client/src/api/tokenStore.js`); every call sends it as `Authorization: Bearer <token>`. It survives a page reload, which the screens need (each one loads its data from the API after a reload), and because it is sent in a header rather than a cookie, another site cannot make the browser send it (no CSRF). The cost is that a script injected into the page could read it: the app renders no HTML from the API, and the token expires after 12 hours. Signing out forgets it.

## Rules R1–R9: where each is enforced and tested

| Rule | Enforced in | Failure-case test |
| --- | --- | --- |
| R1 — Clash check by person and room | `checkClash` in `server/src/services/availability.js`: busy blocks and the milestones of bookings in `Đã đặt lịch` only, half-open ranges, items of one request against each other, opening hours, a free time offered. Endpoint `POST /api/availability/check` (`server/src/controllers/availability.js`); booking creation, rescheduling and the deposit re-check call the same function | `server/test/R1-clash.test.js`, and `server/test/availability.test.js` for the function |
| R2 — A booking only after the customer agreed | `create` in `server/src/services/bookings-admin.js`, endpoint `POST /api/admin/bookings`: in one transaction it locks the conversation row (`lockConversation` in `server/src/repositories/bookings-admin.js`), refuses a conversation that already has a booking (`409 INVALID_STATUS`), and creates only when the conversation is `Đã chốt lịch` and its **current** proposal is `accepted` (`409 NOT_AGREED` for a pending, declined, replaced or absent proposal). It copies package, price, photo limit, extras and milestones from that proposal, never from the body, rechecks them with `checkClash`, computes the amounts with `depositFor`/`remainingFor`, and stores the staff with `createJobsForBooking` | `server/test/R2-agreement.test.js`: `R2 refuses creation when the proposal is pending / declined / absent and creates only from current agreement`, `R2 two concurrent creates yield one booking and one duplicate refusal`, `R2 cancellation preserves the conversation link and prevents another creation`, `R2 an older acceptance cannot authorize a replacement proposal`, `R2 a conversation that already has a booking is refused with the contract message` |
| R7 — Rescheduling and cancelling | `reschedule` and `cancel` in `server/src/services/bookings-admin.js`, endpoints `PATCH /api/admin/bookings/{code}/schedule` and `POST /api/admin/bookings/{code}/cancel`. Both lock the booking and check its step with `bookingFacts`/`assertTransition`, then `assertNoLivePayment` refuses while a deposit or remaining attempt that can still settle is live, naming its local expiry (PO 20, 21). A `Chờ thanh toán` attempt with a real gateway deadline locks only while `gateway_expires_at` is still ahead on the actual clock, not on `APP_NOW`; once it has passed, `isExpired` lets the change through and `expirePayments` in `server/src/repositories/bookings-admin.js` stores the attempt as `Thất bại`. A move keeps milestones, people, rooms and lengths (`checkSameShape`), refuses a shoot job `Đang làm` or `Hoàn thành`, and rechecks the new times with `checkClash` excluding the booking itself (`assertSchedulable`): out of hours gives `409 INVALID_STATUS`, a clash `409 SLOT_CLASH` with who is busy and when, and nothing changes. A paid waiting booking is confirmed at the new time (`assignStaff`, `scheduleReminders`); a booked one gets its reminder recomputed. A cancel sets `Đã hủy`, which frees people and room because only `Đã đặt lịch` holds a slot, and drops the unsent reminder; jobs, payments and the conversation link stay | `server/test/R7-change-cancel.test.js`: `R7 a clash at the proposed time names Mai and the busy interval and preserves the booking`, `R7 moving into another appointment succeeds while it awaits deposit and clashes once booked`, `R7 cancelling releases both staff and the room and keeps jobs, payment and conversation`, `R7 a paid deposit confirms the new slot once and moves the unsent reminder`, `R7 moving a booked appointment keeps its sent reminder and uses the current lead hours`, `R7 reschedule / cancel locks a live deposit / remaining until its local expiry`, `R7 outside-hours moves identify the interval and hours and allow an in-hours past date`, `R7 a shoot marked Đang làm / Hoàn thành prevents rescheduling`, `R7 a booking marked Đã hủy / Hoàn thành refuses a move and a cancellation`, `R7 reschedule / cancel ignores an abandoned attempt when the deposit is already paid`; `server/test/R7-gateway-expiry.test.js`: `R7 reschedule is allowed once a real gateway deadline has passed`, `R7 cancel is allowed once a real gateway deadline has passed`, `R7 reschedule stays locked while the real gateway deadline is ahead`, `R7 cancel stays locked while the real gateway deadline is ahead` |
| R9 — Reminder e-mails | `sendReminders` in `server/src/services/reminder-mail.js` via `npm run reminders`. Sends due current reminders through SMTP, persists success or failure, retries failures and excludes cancelled bookings | `server/test/R9-reminder-mail.test.js` |

**R1.** Make-up with Mai at 09:00 on 24/10/2026 clashes; the answer names Mai and 08:00–12:00 and offers make-up 13:00, shoot 14:00:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T09:00:00+07:00", "end": "2026-10-24T10:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T10:00:00+07:00", "end": "2026-10-24T12:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": false,
  "clashes": [ { "itemIndex": 0, "resource": "staff:mai", "busyFrom": "2026-10-24T08:00:00+07:00", "busyTo": "2026-10-24T12:00:00+07:00", "otherItemIndex": null, "message": "Mai bận 08:00–12:00 ngày 24/10/2026." } ],
  "outsideHours": [],
  "suggestion": { "items": [
      { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
      { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" } ],
    "note": "…" } }
```

**R2.** Linh has not answered the proposal of `conv-linh-pending`, so no booking is created and no booking code is used:

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "conversationId": "conv-linh-pending", "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" } }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "NOT_AGREED", "message": "Khách chưa đồng ý giờ đề xuất." } }
```

**R7.** Moving GS-1023 to make-up 08:00 on 24/10/2026 clashes with Mai's busy block; the answer names Mai and the interval, and GS-1023 keeps its time on 23/10:

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T08:00:00+07:00", "end": "2026-10-24T09:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T09:00:00+07:00", "end": "2026-10-24T11:00:00+07:00" }
] }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "SLOT_CLASH", "message": "Mai bận 08:00–12:00 ngày 24/10/2026.",
  "details": { "resource": "staff:mai", "busyFrom": "2026-10-24T08:00:00+07:00", "busyTo": "2026-10-24T12:00:00+07:00" } } }
```

Make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free, since GS-1024 is still in `Chờ cọc 30%` on a fresh seed:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": true, "clashes": [], "outsideHours": [], "suggestion": null }
```

GS-1022 is in `Đã đặt lịch` (shoot 14:00–16:00 on 22/10/2026 in Phòng B), so its room is busy; GS-1023 in `Chờ cọc 30%` on 23/10 holds nothing:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [ { "resources": ["room:phong-b"], "start": "2026-10-22T15:00:00+07:00", "end": "2026-10-22T15:30:00+07:00" } ] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": false,
  "clashes": [ { "itemIndex": 0, "resource": "room:phong-b", "busyFrom": "2026-10-22T14:00:00+07:00", "busyTo": "2026-10-22T16:00:00+07:00", "otherItemIndex": null, "message": "Phòng B bận 14:00–16:00 ngày 22/10/2026." } ],
  "outsideHours": [], "suggestion": { "items": […], "note": "…" } }
```

<a id="r9"></a>

**R9.** Create the due reminder through the API by following the **Flow** paragraph in [F7 — Customer bookings, payments and account reminders](#f7--customer-bookings-payments-and-account-reminders): Linh deposits for GS-1024 through VNPay sandbox with the NCB test card.

In server/, run the command after the deposit succeeds. With APP_NOW=2026-10-23T14:00, GS-1024's reminder due at 13:00 on 23/10/2026 is overdue and is sent immediately on the first run (PO 30).

```sh
npm run reminders
```

```json
{"sent":1,"failed":0}
```

Mailpit at http://localhost:8025, or GET /api/v1/messages on its HTTP port, receives one new message to linh@gradstudio.test with subject Nhắc lịch booking GS-1024. Existing messages may already be present. The received body is:

```text
Booking GS-1024
Trang điểm 13:00–14:00 ngày 24/10/2026.
Chụp ảnh 14:00–16:00 ngày 24/10/2026 tại Phòng B.
```

The same reminder now shows its sent status in Linh's account:

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "…", "bookingCode": "GS-1020", "milestone": "Trang điểm 08:30 ngày 17/10/2026", "sendAt": "2026-10-16T08:30:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" },
  { "id": "…", "bookingCode": "GS-1024", "milestone": "Trang điểm 13:00 ngày 24/10/2026", "sendAt": "2026-10-23T13:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" }
] }
```

Run npm run reminders again in server/. It prints {"sent":0,"failed":0}; Mailpit receives no new messages.

## Security flaws S1–S5: how each is closed

| Flaw | Fix | Test |
| --- | --- | --- |
| S1 — A query built from strings | Every query in `server/src/` and `server/db/` takes request data as `$n` parameters (`server/src/repositories/`); no SQL is a template string with request data or joined with `+`. Sign-in fields, and the `resources`, `start` and `end` of the clash check, are checked against their form first, so injection strings and `{"$ne": null}` are refused by validation; a query parameter other than `mode` is refused on the availability endpoints | `server/test/S1-injection.test.js` (sign-in and the clash check so far; each search, filter and sort parameter adds its cases there) |
| S2 — A secret in the code | `server/src/config.js` is the only module that reads `process.env`; without `JWT_SECRET` the server prints a message and exits with 1; no fallback value. `.env` and `marking.env` are in `.gitignore`; `.env.example` has placeholders only. Tests sign with `JWT_SECRET` from the environment or a random key made for the run; CI makes one per run | `server/test/S2-secret.test.js`, `server/test/config.test.js` |
| S3 — `cors()` open to every origin | No CORS by default (the Vite proxy needs none). `server/src/middleware/cors.js` answers with `Access-Control-Allow-Origin` only for the one origin in `CORS_ORIGIN`, by name; never `*`, never an echo. No `cors` package | `server/test/S3-cors.test.js` |

**S1.** Injection in the sign-in fields fails like a wrong password, never `500`:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "linh@gradstudio.test", "password": "' OR '1'='1" }
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Email hoặc mật khẩu không đúng." } }
```

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "linh@gradstudio.test", "password": { "$ne": null } }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "password": "Nhập mật khẩu." } } } }
```

**S2.** No secret in any commit, and no start without `JWT_SECRET` (output as of 2026-12-05):

```sh
git log --all -p | grep -nE "^\+.*(JWT_SECRET=|postgres://[^ ]*:[^@ ]+@)"
# only the CI line that makes a random key, and the placeholders of server/.env.example
git log --all --name-only --format= | grep -E "(^|/)\.env$|marking\.env"
# nothing
cd server && env -u JWT_SECRET DATABASE_URL=postgres://localhost/x node src/index.js; echo "exit $?"
# The server cannot start: Missing environment variable JWT_SECRET. Copy server/.env.example to server/.env and fill it in.
# exit 1
```

**S3.** A request from another origin gets no CORS header:

```http
GET /api/auth/me HTTP/1.1
Origin: http://attacker.example
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "user": { "id": "u-linh", "name": "Nguyễn Thùy Linh", "role": "customer" } }
```

The answer has no `Access-Control-Allow-Origin` header, so a page on `attacker.example` cannot read it.

## F7 — Customer bookings, payments and account reminders

Status on 2026-12-06: implementation and live sandbox checks exist, but this branch is **not ready for a PR**. The retained mock-mode booking example and the PA#3 cross-file mock contract sequence remain unmet. Full gallery integration is also pending. Evidence and limitations: [checks/f7-real-payments/README.md](checks/f7-real-payments/README.md).

| Rule | Enforced in | HTTP failure-case test |
| --- | --- | --- |
| R3 — Server decides money | `server/src/services/payments.js` uses the agreed booking price with `depositFor`/`remainingFor`; request amounts/prices are refused | `server/test/R3-money.test.js` |
| R4 — Deposit reserves only after re-check | `services/payments.js`, `repositories/payments.js`: one transaction locks booking/payment and resource rows, records received money even on a clash, and calls `checkClash`, `assignStaff`, `scheduleReminders` | `server/test/R4-deposit.test.js` |
| R8 — Verified real gateway | `services/gateway.js` verifies sorted encoded HMAC-SHA512 fields, merchant/reference/amount; `services/payments.js` applies once. Unsigned PA#3 outcomes are not accepted by Express | `server/test/R8-gateway.test.js` |
| S4 — F7 ownership only | Role middleware and booking-owner checks before returning or changing data; lists filter by caller | `server/test/f7-api.test.js`; whole-server S4 remains a later task |

**Gateway.** VNPay sandbox 2.1.0. Official [integration reference](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) and [published sandbox test card](https://sandbox.vnpayment.vn/apis/docs/gioi-thieu/): NCB, `9704198526191432198`, `NGUYEN VAN A`, issue `07/15`, OTP `123456`. These are public test data, not real card details. `VNP_TMN_CODE`/`VNP_HASH_SECRET` are private merchant credentials; configure them in `.env` and the hand-in `marking.env`, never git/chat. `VNP_URL` defaults to the sandbox payment URL; `VNP_RETURN_URL` defaults to `http://localhost:4173/ket-qua-thanh-toan`. `config.js` reads all four variables. There is no fallback credential and no new package.

**Flow.** Start the server and the client preview with the normal `/api` proxy. Sign in as Linh, create a payment, follow `redirectUrl`, select NCB and use the public test card. The browser return page forwards the untouched VNPay query to `POST /api/payments/vnpay/confirm`, then reads the identified payment again. Replay errors contain the owned payment ID, so a network retry can recover by reading, without applying another payment.

**VNPay limitation: no IPN.** This implementation has no server-to-server VNPay IPN endpoint or independent VNPay status-query job. Confirmation depends on the signed return query reaching the customer's authenticated browser and then the confirmation endpoint. If the customer closes the tab after the gateway collects money, loses the return query, or never completes authenticated confirmation, the application may not learn that the gateway collected the money. A later expiry check can mark the attempt `Thất bại` without crediting the booking. That application status does not prove that no money was collected. If a valid result is eventually verified after the deadline, PO 35's late-receipt reconciliation applies; it does not credit the booking automatically. The sandbox browser-return path is supported, but successful human QR payment remains unverified.

**Payment review follow-ups (8 December).** Hằng's [PR #76 review](https://github.com/NhatVy177/grad-studio/pull/76#issuecomment-7510286781) identified mixed expiry clocks and per-read legacy recovery. PR #80 replaces implicit database CURRENT_TIMESTAMP with an explicit actual clock alongside APP_NOW and reuses captured verified receipt clocks during settlement. From `server/`, stop the application and run `npm run migrate` with its existing environment before restarting it. This applies migration `010-backfill-gateway-deadlines.sql` without reseeding or deleting bookings. Migration 009 remains reserved for PO36. Only pending linked attempts are backfilled; processed rows and reconciliation payloads remain unchanged. Rerunning the command has no pending work. Reads recognize legacy VNPay deadlines without rewriting metadata. The original PA3 mock-error example remains intact; the separate PA4 ordinary-booking example now passes 9/9 on the scoped check. Missing teammate APIs still remain failures in the complete PA4 gate.

**ZaloPay sandbox.** Apply the migrations, set the merchant App ID as `ZALOPAY_APP_ID` and the merchant Key1 as `ZALOPAY_KEY_ONE` in `server/.env` or the private marking attachment, and set `ZALOPAY_RETURN_URL` to `/ket-qua-thanh-toan` on the client preview origin. The customer chooses ZaloPay or VNPay before creating an attempt. ZaloPay opens the sandbox wallet QR checkout. On return, or when the customer presses **Kiểm tra thanh toán** on an existing attempt, Express queries the sandbox over HTTPS and checks the confirmed amount before applying it. A reachable webhook is unnecessary for those two paths. A merchant sandbox account and the sandbox app are required to demonstrate a QR payment. [Create order](https://docs.zalopay.vn/docs/specs/order-create/) and [integration guide](https://docs.zalopay.vn/docs/developer-tools/integration-guide/).

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, "redirectUrl": "…" }
```

Open the returned signed URL in the browser. After the real sandbox return, `GET /api/payments/pay-1` shows `Đã thanh toán`, and the booking is `Đã đặt lịch` only when the fresh resource check is free. The deposited money is retained if that check clashes. The earliest GS-1024 reminder is 13:00 on 23/10/2026; it is listed in the account. Yến owns sending the email.

```http
POST /api/payments/vnpay/confirm HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "parameters": "vnp_TxnRef=forged&vnp_Amount=1&vnp_ResponseCode=00" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "parameters": "Không xác minh được kết quả thanh toán." } } } }
```

For an eligible remaining payment the same flow uses `type: remaining`, amount 1.260.000đ, and does not complete the booking: Nhận ảnh remains F9. The actual sandbox check here prepared the completed shoot and saved selection with the existing test helper; it did not exercise Hằng's gallery/staff endpoints. The normal operator flow through those endpoints still needs checking once implemented.

**Clocks and expiry (updated 07/12).** APP_NOW controls the booking story dates. New real payment createdAt/expiresAt use the actual provider order clock: the persisted expiry is exactly the expiry sent to that provider. `VNP_PAYMENT_TTL_SECONDS` and `ZALOPAY_PAYMENT_TTL_SECONDS` are independent (both default to 900); ZaloPay accepts 300–2592000 seconds. The repository adds no shared 15-minute limit. For example, configure VNPay at 1200 and ZaloPay at 1800 to use separate 20- and 30-minute windows. Reopening an attempt never extends its original deadline. Existing linked pending attempts recover their actual gateway deadline; terminal outcomes and seed attempts without a real gateway link are preserved. Do not use the frozen October story clock as the actual payment gateway timestamp.

**PO 35 reconciliation.** Both providers verify the signature/query and exact amount before recording anything. A verified success received at/past the deadline leaves the attempt failed and stores `payments.gateway_response.lateReceipt`: provider, integer đồng amount, transactionId, receivedAt and label `nhận sau hạn`. It does not credit the booking, assign staff, create reminders or lock photos, even if a newer attempt already paid. Repeated confirmations do not overwrite the saved receipt. F10's owner can expose this internal receipt to Admin for reconciliation; the studio refunds outside the application. This change does not add an Admin endpoint or alter that member's files.

**PO 34 F7 eligibility.** Customer booking reads calculate `progress.canPayRemaining` from the paid deposit, completed shoot, nonempty saved selection, booking status and lack of a paid remaining payment. The payment endpoint repeats the checks inside its transaction. The F7 client respects false even if an older gallery response still says true, and can use the current F7 decision independently when the gallery endpoint is unavailable. Staff rollback/editing guards and gallery selection locking remain with Hằng.

Provider references: [VNPay expiry parameter](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html), [ZaloPay order lifetime](https://docs.zalopay.vn/docs/specs/order-create/). Defaults are our explicit configuration; they are not a claim that every transaction on either provider must last 15 minutes. Real QR scanning/settlement remains unverified while the team waits for sandbox support.

**Concurrency.** Payment confirmation locks booking then payment, then resource keys in stable order before its fresh check. Other reservation writers need the same resource-lock discipline inside their transaction; concurrent rescheduling is not claimed tested before Yến's endpoints exist. A paid remaining payment is the gallery contract's lock on the saved selection.

**Earlier F7 checks (05/12).** In `server/`, `npm test` runs all tests offline with a separate database; the earlier full run was 166/166, 78.1 s on Windows Node 24.12.0 and PostgreSQL 17.12. Root mock/log tests were 224/224. Native Windows Node 24 sometimes aborted after the payment contract checker printed 5/5; unchanged checker in a Linux Node 22 container exited 0 with payments 5/5 and reminders 3/3. Customer booking examples were 8/9 because Vy chose to retain the `mode=error` example. Whole mock examples were 129/151 after that contract transition.

**Provider policy verification (07/12).** Full Express suite: 193/193, 134.4 s on the isolated test database; root mock/log tests: 224/224. The new provider-policy file passes 11/11, including independent 1200/1800-second lifetimes, continued payment after minute 15, exact stored gateway deadlines, foreign-owner and forged-result refusals, late deposits after a newer attempt paid, late remaining payments and cancelled bookings without booking/photo side effects, replay idempotency and live F7 eligibility after shoot rollback. Strict Express payment contract: 7/7; customer booking contract: 8/9 with only the deliberately retained mode=error example unmet. Approved PA#3 mock overlay: 160/160 on Docker Node 22. Six Chromium groups at 360/768/1280 verify F7 false overrides stale gallery true, while F7 true can open the correct 1.260.000đ remaining-payment picker when gallery is unavailable; no payment was submitted by those browser checks. Check and client build passed. These are automated/controlled checks, not evidence of successful human sandbox QR scanning.

**Final receipt-time verification (07/12).** An additional regression delays database processing past the deadline after a valid return was already verified. Receipt clocks are captured immediately after verification, before reference lookup/transaction waits; the later processing clock cannot reclassify the result as late. This test failed before the fix (409 instead of 200). The final full Express suite passed 194/194 in 131.9 seconds; the existing tests and seed were not edited.

### Reminders

Run the following command in server/ after a deposit or reschedule has created reminders, and whenever due reminders should be delivered.

```sh
npm run reminders
```

The command uses APP_NOW when set and otherwise the real clock. It sends all pending or failed reminders whose send_at has arrived, including overdue reminders, for bookings in Đã đặt lịch at their current earliest milestone. It preserves the scheduler’s stored lead-hour and sending-window calculation. A successful delivery records Đã gửi and sent_at on the same account-channel row. SMTP rejection records Gửi lỗi and the next command retries it. Sent, replaced and cancelled reminders are excluded. Concurrent command runs lock the booking and reminder rows.

Set SMTP_HOST, SMTP_PORT and MAIL_FROM. Set SMTP_USER and SMTP_PASS only when authentication is required. Empty SMTP_USER omits authentication. Port 465 uses implicit TLS; other ports allow ordinary SMTP and opportunistic STARTTLS. Inside the grading Docker network, set SMTP_HOST to the Mailpit hostname. Local Mailpit uses localhost:1025 and shows received messages at http://localhost:8025. The command runs once and exits, so invoke it again when reminders become due.

The original seed already marks its two historical reminders sent and leaves GS-1024 awaiting its deposit. Running the command immediately after seeding sends zero messages. Follow the [R9 check](#r9) to create the due reminder through the booking flow.

SMTP acceptance and the PostgreSQL commit are separate operations. A process or database failure after SMTP acceptance but before the status commit can leave a delivery eligible for retry.

## Not done

Cancelling through the API waits for the cancel endpoint of `yen/bookings-admin`; `sendReminders` already skips bookings not in `Đã đặt lịch` (tested by `R9 sends no mail for a cancelled booking with a due reminder`).
