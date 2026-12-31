# BACKEND.md — PA#4

The ten sections follow the PA#4 rubric (*What BACKEND.md must contain*), in its order. Dated notes and earlier results are kept, unchanged, in [History](#history) at the end; the sections above describe `main`.

## 1. Team

| Name | Student ID |
| --- | --- |
| Nguyễn Nhật Vy (lead) | 23120192 |
| Trần Kim Yến | 23120193 |
| Nguyễn Thị Trúc Hằng | 23120201 |

Who owns which feature and rule: `docs/team/KE-HOACH.md` §10.1.

## 2. How to run

Needs Node 22.9 or later, PostgreSQL 17 and, for the reminder e-mails, Mailpit. **Each step says where to run it**: the repository root or `server/`. Use three databases: `gradstudio` for the demo (`npm run seed`, `npm start`, `npm run reminders`; kept), `gradstudio_test` for `npm test` (erased) and `gradstudio_check_test` for the contract runner (reset before every file).

**1. PostgreSQL 17** (any folder). With Docker, no password, listening on this machine only. The second line waits until PostgreSQL accepts TCP connections, which happens only after the image's first-start setup has finished:

```sh
docker run -d --name gradstudio-pg -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=gradstudio -p 127.0.0.1:55437:5432 postgres:17
docker exec gradstudio-pg sh -c 'until pg_isready -h 127.0.0.1 -U postgres -q; do sleep 1; done'
docker exec gradstudio-pg createdb -U postgres gradstudio_test
docker exec gradstudio-pg createdb -U postgres gradstudio_check_test
```

Without Docker, install PostgreSQL 17 and run `createdb gradstudio`, `createdb gradstudio_test` and `createdb gradstudio_check_test`. **`npm test` erases the database in `DATABASE_URL`**, so never point it at the demo database. It refuses a database that has tables, whose name does not end in `_test` and that the tests never used (the demo database after `npm run seed`); an empty database is accepted, whatever its name. The examples in this file use `127.0.0.1:55437`; any local port works if every URL agrees. On Windows a port can be reserved by Hyper-V (`netsh int ipv4 show excludedportrange protocol=tcp`): `docker run` then fails with `bind: An attempt was made to access a socket in a way forbidden by its access permissions`, and another port must be used, as happened on 15 December 2026 with 55437 on one of our machines.

**2. Install and configure** (in `server/`):

```sh
cd server
npm ci --ignore-scripts
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit `.env`: replace the placeholder of `JWT_SECRET` with the random value printed by the last line (`src/config.js` only refuses a missing or empty value, so the placeholder would start the server without being a secret); set `DATABASE_URL=postgres://postgres@127.0.0.1:55437/gradstudio`; set `UPLOAD_DIR` to an absolute folder outside the repository (see the table below). `.env` is never committed.

**3. Tests** (in `server/`), against `gradstudio_test`. A variable already set in the shell wins over `.env`. In bash the assignment below holds for this one command only:

```sh
DATABASE_URL=postgres://postgres@127.0.0.1:55437/gradstudio_test npm test
```

In PowerShell, `$env:DATABASE_URL = …` stays set for every later command in the same window, and `npm run seed`, `npm start` and `npm run reminders` would then use the test database. Run the tests in a window of their own, or restore the variable afterwards:

```powershell
$old = $env:DATABASE_URL
try { $env:DATABASE_URL = 'postgres://postgres@127.0.0.1:55437/gradstudio_test'; npm test }
finally { if ($null -eq $old) { Remove-Item Env:DATABASE_URL } else { $env:DATABASE_URL = $old } }
```

**4. Demo** (in `server/`, in a shell where `DATABASE_URL` is not set, so `.env` decides): `npm run seed`, then `npm start`. `npm run reminders` uses the same `.env`, so it works on the database Express serves.

**Commands** (all in `server/`):

| Command | What it does | Data |
| --- | --- | --- |
| `npm start` | Starts the API on `PORT`, reading `.env` when there is one | kept |
| `npm test` | Runs `test/*.test.js` one file at a time; the tests drop the schema of `DATABASE_URL`, migrate and seed it as they need (`server/test/helpers/db.js`) | **erased** (test database only) |
| `npm run seed` | Applies the pending migrations, then deletes and recreates the story data (GS-1024 and the demo accounts) in one transaction, and copies the seed previews into `UPLOAD_DIR` | **erased and recreated** |
| `npm run migrate` | Applies only the pending files of `db/migrations/`, in name order, and prints them, or `No pending migrations` | kept |
| `npm run reminders` | Sends the due reminder e-mails once and exits (see [Reminders](#reminders)) | kept |

**Seed or migrate.** For a new or demo database that may be reset, `npm run seed` is enough. For a database whose bookings must be kept, stop the server, run `npm run migrate` with the same environment, then start it again; never seed it. Both use `migrate()` in `server/src/db.js`, which records each file in `schema_migrations`, so a second run applies nothing.

For the reminder e-mails, Mailpit catches the mail on `SMTP_PORT` and shows it on <http://localhost:8025>: `docker run -d --name gradstudio-mail -p 1025:1025 -p 8025:8025 axllent/mailpit`.

For the client, use a second terminal **from the repository root**: `npm ci --ignore-scripts --prefix client`, `npm run build --prefix client`, then `npm run preview --prefix client -- --host 127.0.0.1`. The default preview is 4173 and proxies `/api` to 3001. For Vite development use `npm run dev --prefix client`; set both gateway return URLs to `http://localhost:5173/ket-qua-thanh-toan` for that session. A custom API port also requires matching proxy configuration. Stop the mock before starting Express on the same port. These client commands were checked against `client/package.json` and `client/vite.config.js`; no fresh browser/build acceptance was run for this documentation change.

**Variables** (all read in `src/config.js`, all in `.env.example`):

| Variable | Needed | Meaning |
| --- | --- | --- |
| `PORT` | no | Port of the API, 3001 by default |
| `DATABASE_URL` | yes | PostgreSQL 17 connection string, the only way the server reaches the database |
| `JWT_SECRET` | yes | Signs the sign-in tokens; the server stops with a message when it is missing |
| `CORS_ORIGIN` | no | The one origin allowed to call the API from a browser; empty means none (the Vite proxy needs none) |
| `UPLOAD_DIR` | for previews | Folder of the preview photos. `npm run seed` copies the seed previews there, `GET /api/previews/{photoId}` reads from it and the staff upload writes to it; without it the seed skips the copy and both endpoints answer `500`. Use an **absolute path outside the repository** (not under `server/src/`); a relative value such as `uploads` in `.env.example` is resolved from the folder the command runs in, so seed and server can disagree. The folder is never committed |
| `SMTP_HOST` | for e-mail | SMTP server of the reminder e-mails |
| `SMTP_PORT` | for e-mail | Its port (Mailpit: 1025) |
| `SMTP_USER` | no | SMTP user, empty for Mailpit |
| `SMTP_PASS` | no | SMTP password, empty for Mailpit |
| `MAIL_FROM` | for e-mail | The sender address of the reminders |
| `APP_NOW` | no | The business "now" of the story, Vietnam time, e.g. `2026-10-23T14:00` (`server/src/clock.js`); the real time when empty. It decides story dates: due reminders, the business deadline of a payment, the times written by the app. It is **not** every clock: a real gateway deadline is compared with the actual time (see [Clocks](#clocks-of-the-gallery-and-staff-jobs)) |
| `VNP_TMN_CODE` | for payments | Terminal code of the payment gateway sandbox, from its registration e-mail |
| `VNP_HASH_SECRET` | for payments | Key that signs and checks the gateway's results; never in a commit or a chat |
| `VNP_URL` | for payments | Address of the gateway's payment page in its sandbox; the sandbox URL by default |
| `VNP_RETURN_URL` | for payments | Where the browser comes back after paying: the client's `/ket-qua-thanh-toan` page |
| `VNP_PAYMENT_TTL_SECONDS` | no | VNPay lifetime, integer seconds from 1 to 2147483647, default 900; sent as `vnp_ExpireDate` |
| `ZALOPAY_PAYMENT_TTL_SECONDS` | no | Independent ZaloPay lifetime, integer seconds from 300 to 2592000, default 900; sent as `expire_duration_seconds` |
| `ZALOPAY_APP_ID` | for ZaloPay | Positive merchant App ID; leave empty to leave this provider unavailable |
| `ZALOPAY_KEY_ONE` | for ZaloPay | Merchant Key1 for create/query MACs; Key2 is not used by this query-based integration. Never commit either secret |
| `ZALOPAY_RETURN_URL` | for ZaloPay | Absolute client `/ket-qua-thanh-toan` URL, default `http://localhost:4173/ket-qua-thanh-toan` |
| `GOOGLE_LOGIN_CLIENT_ID` | no | Public Web Client ID for customer Google sign-in (`google-login.md`); empty hides the Google button |
| `CALENDAR_CLIENT_ID` | for Calendar | Web client in a separate Google Cloud project from sign-in. See [Calendar setup](docs/team/google-calendar-sync.md). |
| `CALENDAR_CLIENT_SECRET` | for Calendar | OAuth client secret, server only |
| `CALENDAR_REDIRECT_URI` | for Calendar | Registered callback, e.g. `http://localhost:5173/api/calendar/callback` |
| `CALENDAR_TOKEN_KEY` | for Calendar | Stable encryption key of 64 hexadecimal characters. Changing this key or the client ID requires reconnection. |

**Contract check** (from the **repository root**, not `server/`: the runner is `checks/run-server-contract.mjs`). Install the locked server dependencies with `npm ci --ignore-scripts --prefix server`. Set `DATABASE_URL` to a disposable PostgreSQL database whose name ends in `_test` (`gradstudio_check_test` above), set a random `JWT_SECRET`, and use `APP_NOW=2026-10-23T14:00` for the seeded story. The runner refuses a non-test database because it resets and seeds before every file. With sandbox configuration already in the environment, run:

```sh
node --env-file-if-exists=server/.env checks/run-server-contract.mjs --output checks/server-contract-results.json
```

The runner starts a fresh Express process per file, runs every resource with strict values, checks aggregate endpoint-table coverage and exits nonzero for failures or absent endpoints. `--only bookings-customer.md` is a partial diagnostic, not a full pass. CI uses no resource filter. Mock gates and backend checks are independent jobs; server test failures do not suppress the separate PA#4 contract step, whose JSON report is uploaded even when examples fail. CI's randomly generated gateway signing key and `CONTRACTCHECK` merchant label exercise local contract responses/refusals only; they do not prove a live sandbox charge. Run from `server/`, the same command fails with `Cannot find module '…/server/checks/run-server-contract.mjs'`. Run from the root on 15 December 2026 against `gradstudio_check_test`: 206/207 examples, the one failure `gallery.md:443` as in CI; on Windows the checker process of `README.md`, `catalogue.md` and `google-login.md` aborted after answering all their examples (`Assertion failed: !(handle->flags & UV_HANDLE_CLOSING), file src\win\async.c`), so the runner counted 14/18 files there against 17/18 on Linux in CI.

## 3. Demo accounts

`npm run seed` creates them. The password of every account is `demo1234`, stored only as a `bcryptjs` hash. The *Name* is what the contract examples write in `{{token:<name>}}` (`FRONTEND.md` §3).

| Name | Role | E-mail | Password | Who, and what the seed gives them |
| --- | --- | --- | --- | --- |
| linh | customer | `linh@gradstudio.test` | `demo1234` | Linh of the brief: GS-1024 (`Chờ cọc 30%`), GS-1020 (`Đã đặt lịch`), the conversation `conv-linh-pending` with a proposal she has not answered |
| customer2 | customer | `customer2@gradstudio.test` | `demo1234` | Another customer, with the conversation `conv-customer2-question` of their own and no booking |
| an | customer | `an@gradstudio.test` | `demo1234` | An, owner of GS-1021 (`Chờ cọc 30%`, deposit attempt `pay-9004` still running), GS-1022 (`Đã đặt lịch`, all paid and edited, waiting for the final link) and GS-1023 (`Chờ cọc 30%`, deposit `pay-9003` paid, waiting for a new time: PO 38); used by R7, R9 and the booking review examples |
| thao | admin | `thao@gradstudio.test` | `demo1234` | Thảo, the Admin who proposes times and creates bookings |
| mai | staff | `mai@gradstudio.test` | `demo1234` | Mai, make-up (`staff:mai`), busy 08:00–12:00 on 24/10/2026 |
| tuan | staff | `tuan@gradstudio.test` | `demo1234` | Tuấn, shoot and edit (`staff:tuan`) |
| staff3 | staff | `staff3@gradstudio.test` | `demo1234` | A staff member with no job and no assignment on GS-1024, and not schedulable |
| superadmin | superadmin | `superadmin@gradstudio.test` | `demo1234` | Settings and Admin accounts; never handles bookings |

The seed also has the locked Admin `khoi@gradstudio.test` and the customers An, Bảo, Hoa and Phúc of the other conversations (`an@`, `bao@`, `hoa@`, `phuc@gradstudio.test`), same password.

## 4. Data model

PostgreSQL 17. The schema is `server/db/migrations/000-…sql` to `020-…sql` and `100-editing-report-version.sql`, 22 files, applied in file-name order by `migrate()` (`src/db.js`) and recorded in `schema_migrations`; `npm run seed` and `npm run migrate` apply the pending ones first. The files after 007 change the tables below: 008 adds `payments.provider` and `gateway_expires_at`; 009 adds the proposal status `invalidated` with `invalidated_at` and `invalidation_reason` (PO 36); 010 backfills the gateway deadline of pending VNPay attempts once; 011 adds `admin_notification_reads`; 012 adds `booking_reviews`; 013 adds `customer_notification_reads`. Migrations 014–016 set up the former studio invitations. Migration 017 adds `users.google_subject` and `google_login_challenges`. Migration 018 retires the old triggers, keeps the studio tables as history and starts customer sync. Migration 019 records known calendars and adds consent confirmation. Migration 020 allows past sessions to be marked `skipped`. Migration 100 adds `editing_records.report_version`. Times are `timestamptz`, shown with `+07:00`; money is `integer` đồng; ranges are half-open `[start, end)`.

| Table | Main fields | Links | Serves |
| --- | --- | --- | --- |
| `users` | `id` (`u-linh`), `email` (unique, lower case), `password_hash`, `name`, `phone`, `role`, `status`, `job_title`, `last_login_at`, `google_subject` (unique, customers only) | — | `auth.md`, `admin.md`, `google-login.md` |
| `google_login_challenges` | `nonce`, `expires_at`: single-use nonces of a Google sign-in | — | `google-login.md` |
| `calendar_links`, `calendar_consents` | Customer calendar IDs, credential generation, encrypted tokens and expiring consent state | `user_id` → users | [Calendar sync](docs/api/calendar-sync.md) |
| `calendar_events` | One desired event per booking with revision, status, attempts and due time | `booking_code` → bookings, `user_id` → users | Calendar worker |
| `services` | `id` (`svc-…`), `name`, `description`, `cover_url`, `cover_alt` | — | `catalogue.md` |
| `packages` | `id` (`pkg-…`), `name`, `shoot_type`, `pricing` (`fixed` or `perPerson`), `price`, `headcount_min/max`, `duration_minutes`, `edited_photos`, `includes_makeup` | `service_id` → services | `catalogue.md`; snapshotted by proposals and bookings |
| `extras`, `package_extras`, `package_samples`, `reviews` | extra `name`; a package's extras and sample photos in order; reviews by service | → packages, services | `catalogue.md` |
| `resources` | `key` (`staff:mai`, `room:phong-b`), `name`, `jobs` | `user_id` → users (staff only) | `availability.md` |
| `busy_blocks` | `resource`, `start_at`, `end_at`, `note` | → resources | `availability.md` (R1) |
| `settings` | one row: `opening_hours` (the shape of `admin.md`), `reminder_lead_hours` (24), `reminder_send_window` | — | `admin.md`, `availability.md`, `reminders.md` |
| `conversations` | `id` (`conv-…`), `status` (`Chưa trả lời` … `Hoàn thành`), `current_proposal_id` | `customer_id` → users, `current_proposal_id` → proposals | `conversations-customer.md`, `conversations-admin.md` |
| `proposals` | `id` (`prop-…`), `status` (`pending`, `accepted`, `declined`, `invalidated`), `invalidated_at`, `invalidation_reason`, snapshot of package, `price`, `edited_photos`, `extras`, `headcount`, `makeup_required`, `items` (milestones, JSON) | → conversations, packages, users | the same, and booking creation (R2) |
| `messages` | `id` (`msg-…`), `kind` (`text`, `bookingRequest`, `proposal`, `proposalAnswer`), `text`, `request`, `decision`, `sent_at` | → conversations, users, proposals | the same; `notifications-admin.md` |
| `bookings` | `code` (`GS-1024`), `status`, snapshot of package, `price`, `deposit`, `remaining` (`deposit + remaining = price`), `edited_photos`, `extras`, `final_link` | `conversation_id` (unique) → conversations, `proposal_id` → proposals, `customer_id`, `created_by` → users | `bookings-admin.md`, `bookings-customer.md` |
| `booking_items`, `booking_item_resources` | the milestones of a booking (`label`, `start_at`, `end_at`) and the people and room of each | → bookings, resources | the clash check (only bookings in `Đã đặt lịch` count), staff jobs, reminders |
| `booking_assignments` | the staff chosen at creation: `job_type` → `user_id` | → bookings, users | `bookings-admin.md` |
| `jobs` | `id` (`job-GS-1024-shoot`), `type`, `status` (`Chưa bắt đầu`, `Đang làm`, `Hoàn thành`) | → bookings, users | `staff-jobs.md` |
| `payments` | `id` (`pay-1`), `type` (`deposit`, `remaining`), `amount`, `status` (`Chờ thanh toán`, `Đã thanh toán`, `Thất bại`), `expires_at` (business deadline), `settled_at`, `gateway_ref` (unique), `gateway_response`, `provider` (`vnpay`, `zalopay`), `gateway_expires_at` (the deadline sent to the gateway) | → bookings | `payments.md` (R3, R4, R8), `gallery.md` |
| `previews` | `id` (`ph-GS-1020-001`), `file_name` (made up by the server, in `UPLOAD_DIR`), `content_type`, `size_bytes` | → bookings, users | `gallery.md`, `staff-jobs.md` (S5) |
| `photo_selections`, `selection_photos` | the saved choice of a booking, its photos in order with `note` and `edit_status` | → bookings, previews | `gallery.md` (R5), `staff-jobs.md` |
| `editing_records` | the editor's `due_date`, report (`reported_at`, `reported_by`, `report_version`) and hand-off link (`handoff_url`, `handoff_at`, `handoff_by`) | → bookings, users | `staff-jobs.md` |
| `admin_notification_reads` | which Admin has read which notification | → users | `notifications-admin.md` |
| `booking_reviews` | `id`, `rating` (1–5), `text`, `author_name`, `created_at`; one per booking | `booking_code` (unique) → bookings, `customer_id` → users, `service_id` → services | `reviews.md` |
| `customer_notification_reads` | which reminder a customer has read, `read_at` | `customer_id` → users, `reminder_id` → reminders | `notifications-customer.md` |
| `reminders` | `id` (`rem-…`), `milestone`, `milestone_at`, `send_at`, `channels`, `email_status`, `replaced_at` | → bookings | `reminders.md` (R4, R9) |

New ids come from sequences: `GS-1025`, `pay-1`, `rem-3`, `conv-1`, `prop-1`, `msg-1`, `u-1` are the first ones the API gives on a fresh seed.

### Structure

`server/src/routes/index.js` mounts one router per resource of `docs/api/`. Each request goes route → controller (body and parameter checks) → service (rules and transactions) → repository (parameterised SQL). Shared rules live in services of their own: `conversation-core.js` (proposals, PO 36), `transitions.js` (which step may follow), `jobs-core.js`, `money.js`, `availability.js`.

### Database and seed

See *How to run* for `npm run seed` (destructive) and `npm run migrate` (keeps data). The seed files in `server/db/seed/` each delete their own rows and add them again in one transaction, so a seeded and an empty database end with the same story data: accounts, catalogue, schedule, conversations, bookings, payments, previews and reminders, and through `ON DELETE CASCADE` the reviews and notification reads that hang on them. The seed does not empty `google_login_challenges`, the short-lived nonces of a Google sign-in started with `GOOGLE_LOGIN_CLIENT_ID` set; with Google sign-in off (the default in `.env.example`) the table stays empty. The preview images are copied into `UPLOAD_DIR` under names the seed makes up.

**Release scope.** At `0f00df61`, `main` had 16 migration files. [PR #96](https://github.com/hnatzdzy/grad-studio/pull/96) added six (014–016 and 018–020), bringing the total to 22 at `e2b99929`. Migration 010 is applied once through `schema_migrations`, never by an ordinary payment read. It backfills pending attempts from an existing persisted deadline or a trusted stored VNPay URL, keeps terminal payments and reconciliation JSON unchanged, and does not turn a processed attempt pending. Migration 009 preserves invalidated proposal history/reason; 011 stores first-read timestamps per Admin. Source: `server/db/migrations/`, `server/src/db.js` and `server/test/R8-clock-backfill.test.js`.

<a id="rules-and-checks"></a>

## 5. Rules and checks

Each check runs on its own, on a fresh seed: stop the server, `npm run seed`, start it, then send the requests below in order. `{{token:<name>}}` is the token of that demo account from `POST /api/auth/login`. A step only the payment gateway can produce (a signed result) is shown by its refusals, as the rubric allows; the offline tests sign with a key made for the run.

| Rule | Owner | Enforced in | Test that proves it | Requests |
| --- | --- | --- | --- | --- |
| R1 — Clash check by person and room | Vy | `checkClash` in `server/src/services/availability.js`; `POST /api/availability/check`; booking creation, rescheduling and the deposit re-check call the same function | `server/test/R1-clash.test.js` | [R1](#r1) |
| R2 — A booking only after the customer agrees | Yến | `create` in `server/src/services/bookings-admin.js` calls `withBookableProposal` in `server/src/services/conversation-core.js`. It locks the conversation and requires an accepted current proposal on a thread in `Đã chốt lịch` with no booking. | `server/test/R2-agreement.test.js` — `R2 refuses creation when the proposal is pending and creates only from current agreement` | [R2](#r2) |
| R3 — The server decides the money | Vy | `server/src/services/money.js` (`depositFor`, `remainingFor`), used by `services/payments.js` and `services/bookings-admin.js`; the amount is never read from a request | `server/test/R3-money.test.js` | [R3](#r3) |
| R4 — The deposit holds the slot, and only then | Vy | `services/payments.js`, `repositories/payments.js`: one transaction locks booking, payment and resource keys, calls `checkClash`, then `assignStaff` and `scheduleReminders` | `server/test/R4-deposit.test.js` | [R4](#r4) |
| R5 — Photo choice | Hằng | `saveSelection` in `server/src/services/gallery.js`, endpoint `PUT /api/bookings/{code}/selection` (customer role in `routes/gallery.js`): the owner in `ownedState`, the booking row locked, only `Đã đặt lịch`, refused once the 70% is paid, each ID a preview of that booking (`parseSelection`), at most the booking's own `editedPhotos` snapshot (`photoLimitOf` in `services/gallery-state.js`), never the catalogue | `server/test/R5-photo-choice.test.js`, `server/test/integration-selection-payment-final-link.test.js` | [R5](#r5) |
| R6 — Steps in order | Hằng | `assertTransition` in `server/src/services/transitions.js` (Vy) decides `pay-remaining` for `services/payments.js` and `receive` for `receive` in `server/src/services/gallery.js` (`POST /api/bookings/{code}/receive`), which sets the booking and its conversation `Hoàn thành` in one transaction; `rulesOf` and `setStatus` in `server/src/services/staff-jobs.js` hold the staff steps; `saveFinalLink` in `services/bookings-admin.js` (Yến) refuses a link before the 70% and the finished edit | `server/test/R6-steps.test.js`, `server/test/R6-remaining-payment.test.js`, `server/test/R6-PO37-remaining-checkout.test.js`, `server/test/integration-selection-payment-final-link.test.js` | [R6](#r6) |
| R7 — Changes and cancellations | Yến | `reschedule` and `cancel` in `server/src/services/bookings-admin.js`. A move calls `checkClash` in `server/src/services/availability.js` excluding the booking itself. Only `Đã đặt lịch` holds people and rooms. | `server/test/R7-change-cancel.test.js` — `R7 a clash at the proposed time names Mai and the busy interval and preserves the booking` and `R7 cancelling releases both staff and the room and keeps jobs, payment and conversation` | [R7](#r7) |
| R8 — A real payment gateway | Vy | `services/gateway.js` (VNPay HMAC-SHA512 over the sorted fields, merchant, reference, amount), `services/zalopay.js` (query over HTTPS, MAC, amount); `services/payments.js` applies a result once | `server/test/R8-gateway.test.js`, `server/test/R8-zalopay.test.js` | [R8](#r8) |
| R9 — Reminder e-mails | Yến | `scheduleReminders` in `server/src/services/reminder-schedule.js` sets the due time. `sendReminders` in `server/src/services/reminder-mail.js` updates the same row that `server/src/services/reminders.js` lists for the customer. | `server/test/R9-reminder-mail.test.js` — `R9 running reminders twice delivers only one copy`, `R9 Admin HTTP cancellation sends zero mail at the cancelled deadline while another booking still delivers` and `R9 Admin HTTP reschedule replaces the old reminder and sends the new makeup time exactly once` | [R9](#r9) |
| S1 — A query built from strings | Vy | Every query in `server/src/repositories/` takes request data as `$n` parameters; request values are checked against their form first | `server/test/S1-injection.test.js`, `server/test/S1-url-decoding.test.js` | [S1](#s1) |
| S2 — A secret in the code | Vy | `server/src/config.js` is the only module that reads `process.env`; no fallback value; `.env` and `marking.env` in `.gitignore` | `server/test/S2-secret.test.js`, `server/test/config.test.js` | [S2](#s2) |
| S3 — `cors()` open to every origin | Vy | `server/src/middleware/cors.js`: an `Access-Control-Allow-Origin` header only for the one origin in `CORS_ORIGIN`; no `cors` package | `server/test/S3-cors.test.js` | [S3](#s3) |
| S4 — No ownership check | Vy | `requireAuth` and `requireRole` in `server/src/middleware/auth.js` before every handler; ownership in each service before reading or writing | `server/test/S4-ownership.test.js`, `server/test/S4-rubric-gaps.test.js`, `server/test/f7-api.test.js`, `server/test/admin.test.js` | [S4](#s4) |
| S5 — An upload with no limits | Hằng | `previewUpload` in `server/src/middleware/upload.js` (Multer in memory, one file of at most 2 097 152 bytes, the type from the first bytes only); `checkUpload` and `addPreview` in `server/src/services/staff-jobs.js` (the shoot job's assignee, the booking's step, a name the server makes up, in `UPLOAD_DIR`); `readPreview` in `server/src/services/gallery.js` and `preview` in `server/src/controllers/gallery.js` (the stored image type, `nosniff`) | `server/test/S5-upload.test.js` | [S5](#s5) |

<a id="r1"></a>

### R1

Checked on a fresh seed on 15 December 2026 (`main` `0f00df61`, `APP_NOW=2026-10-23T14:00`).

Make-up with Mai at 09:00 on 24/10/2026 clashes: the answer names Mai and 08:00–12:00 and offers make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B. The 10:00–12:00 shoot also meets the seed's 11:00–14:00 block of Tuấn and Phòng B, so those two clashes are listed too.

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
  "clashes": [
    { "itemIndex": 0, "resource": "staff:mai", "busyFrom": "2026-10-24T08:00:00+07:00", "busyTo": "2026-10-24T12:00:00+07:00", "otherItemIndex": null, "message": "Mai bận 08:00–12:00 ngày 24/10/2026." },
    { "itemIndex": 1, "resource": "staff:tuan", "busyFrom": "2026-10-24T11:00:00+07:00", "busyTo": "2026-10-24T14:00:00+07:00", "otherItemIndex": null, "message": "Tuấn bận 11:00–14:00 ngày 24/10/2026." },
    { "itemIndex": 1, "resource": "room:phong-b", "busyFrom": "2026-10-24T11:00:00+07:00", "busyTo": "2026-10-24T14:00:00+07:00", "otherItemIndex": null, "message": "Phòng B bận 11:00–14:00 ngày 24/10/2026." } ],
  "outsideHours": [],
  "suggestion": { "items": [
      { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
      { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" } ],
    "note": "Mai bận đến 12:00. Giờ trống cho cả ba: trang điểm 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B." } }
```

Make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free: GS-1024 is still `Chờ cọc 30%` on a fresh seed, so it holds nothing.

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

GS-1022 is `Đã đặt lịch` (shoot 14:00–16:00 on 22/10/2026 in Phòng B), so it blocks the room:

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
  "outsideHours": [],
  "suggestion": { "items": [ { "resources": ["room:phong-b"], "start": "2026-10-22T16:00:00+07:00", "end": "2026-10-22T16:30:00+07:00" } ],
    "note": "Phòng B bận đến 16:00. Giờ trống: Phòng B 16:00–16:30 ngày 22/10/2026." } }
```

Tests: `R1 make-up with Mai at 09:00 on 24/10/2026 clashes, names Mai and 08:00–12:00, and offers a free time`, `R1 make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free`, `R1 12:00–13:00 does not clash with Mai’s 08:00–12:00 (half-open ranges)`, `R1 a booking in Đã đặt lịch blocks its people and room; one in Chờ cọc 30% does not`.

<a id="r2"></a>

### R2

Thảo tries to book Linh’s pending offer. The refusal leaves the conversation unlinked and the offer pending.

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

```http
GET /api/admin/conversations/conv-linh-pending HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "prop-linh-pending", "status": "pending", … }, … } }
```

Linh accepts that exact offer. The conversation now records her agreement.

```http
POST /api/conversations/conv-linh-pending/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-linh-pending", "decision": "accepted" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đã chốt lịch", "bookingCode": null,
  "currentProposal": { "proposalId": "prop-linh-pending", "status": "accepted", … }, … } }
```

Thảo repeats the original request. Check the link in both directions. The new booking still awaits its deposit.

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "conversationId": "conv-linh-pending", "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" } }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "booking": { "code": "GS-1025", "conversationId": "conv-linh-pending", "customerId": "u-linh", "status": "Chờ cọc 30%",
  "deposit": 540000, … } }
```

```http
GET /api/admin/conversations/conv-linh-pending HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đã chốt lịch", "bookingCode": "GS-1025",
  "currentProposal": { "proposalId": "prop-linh-pending", "status": "accepted", … }, … } }
```

<a id="r3"></a>

### R3

Checked on a fresh seed on 15 December 2026. The booking carries the amounts the server computed from the package:

```http
GET /api/bookings/GS-1024 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1024", "status": "Chờ cọc 30%", "package": "Gói Tốt nghiệp Premium", "price": 1800000, "deposit": 540000, "remaining": 1260000, … } }
```

An amount sent by the client is refused, and nothing is created:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit", "amount": 1000 }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "amount": "Trường này không được hỗ trợ." } } } }
```

Without it, the attempt is 540.000đ, and the signed gateway URL carries `vnp_Amount=54000000` (hundredths of a đồng, as VNPay expects):

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null },
  "redirectUrl": "…" }
```

Tests: `R3 deposit uses the agreed price and signs the gateway amount in hundredths`, `R3 refuses client amounts, prices, roles and malformed creation fields`, `R3 remaining uses the snapshot, not a changed catalogue price`.

<a id="r4"></a>

### R4

Checked on a fresh seed on 15 December 2026. Creating a payment attempt holds nothing. First create it:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", … }, "redirectUrl": "…" }
```

The agreed slot is still free and the booking still waits:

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

```http
GET /api/payments/pay-1 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", … }, "booking": { "code": "GS-1024", "status": "Chờ cọc 30%" }, "provider": "vnpay", "redirectUrl": "…" }
```

`GET /api/reminders` as Linh still lists only GS-1020's sent reminder: no GS-1024 reminder before the deposit.

The successful deposit itself needs a result signed by the gateway, so it is shown on the sandbox (section 8, *Flow*): the booking becomes `Đã đặt lịch`, the three jobs are created and the reminder for 13:00 on 23/10/2026 appears. Offline, the tests sign results with a key made for the run: `R4 creating an attempt holds nothing; verified deposit creates jobs and earliest reminder once`, `R4 clash after starting payment retains the paid deposit without booking, jobs or reminder`, `R4 gateway failure leaves booking unreserved and allows a retry`, `R4 half-open resource ranges and changed opening hours do not block a paid free slot`, `R4 concurrent deposits on different overlapping bookings reserve only one slot`.

<a id="r5"></a>

### R5

Checked on a fresh seed on 15 December 2026 (branch `hang/pa4-backend-h1` at `32288b7a`, `APP_NOW=2026-10-23T14:00`), the requests in this order. **Scope:** on a fresh seed GS-1024 waits for its deposit, so it has no preview to choose from. The seed's GS-1020 (Linh, `Đã đặt lịch`, 12 previews, no choice yet) is used instead; its snapshot is `Chân dung CV` with a limit of **10**. GS-1022 (An) has its 70% paid. The Premium limit of 30 on GS-1024 needs a sandbox deposit and Tuấn's uploads first, and was not run by hand; the test `R5 Premium GS-1024: 30 saved, 31 refused; a catalogue change does not move it` covers it, with a test helper that puts GS-1024 in `Đã đặt lịch`.

Ten photos, the limit, are saved in Linh's order:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001", "ph-GS-1020-002", "ph-GS-1020-003", "ph-GS-1020-004", "ph-GS-1020-005", "ph-GS-1020-006", "ph-GS-1020-007", "ph-GS-1020-008", "ph-GS-1020-009", "ph-GS-1020-010"] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "bookingStatus": "Đã đặt lịch", "photoLimit": 10,
  "selection": { "photoIds": ["ph-GS-1020-001", …], "savedAt": "2026-10-23T14:00:00+07:00", "locked": false }, … } }
```

Eleven are refused, with the limit and the count:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001", "ph-GS-1020-002", "ph-GS-1020-003", "ph-GS-1020-004", "ph-GS-1020-005", "ph-GS-1020-006", "ph-GS-1020-007", "ph-GS-1020-008", "ph-GS-1020-009", "ph-GS-1020-010", "ph-GS-1020-011"] }
```

```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{ "error": { "code": "PHOTO_LIMIT_EXCEEDED", "message": "Gói này cho chọn tối đa 10 ảnh, bạn đang chọn 11 ảnh.", "details": { "limit": 10, "chosen": 11 } } }
```

`GET /api/bookings/GS-1020/gallery` as Linh still answers the ten photos `ph-GS-1020-001` … `ph-GS-1020-010` with the same `savedAt`. A photo of another booking is refused by its place in the list:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001", "ph-GS-1022-001"] }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photoIds[1]": "Ảnh này không thuộc booking của bạn." } } } }
```

Then, in the same order:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001"] }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Tuấn (staff), the same request:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001"] }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Linh, on GS-1024 (waiting for its deposit):

```http
PUT /api/bookings/GS-1024/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001"] }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch." } }
```

An, on GS-1022 (70% paid):

```http
PUT /api/bookings/GS-1022/selection HTTP/1.1
Authorization: Bearer {{token:an}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1022-002"] }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Bạn đã thanh toán 70%, danh sách ảnh đã khóa." } }
```

The paid choice stays:

```http
GET /api/bookings/GS-1022/gallery HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1022", "selection": { "photoIds": ["ph-GS-1022-003", "ph-GS-1022-001"], "locked": true, … }, … } }
```


Tests: `R5 exactly ten is saved in her order; a later save replaces the whole choice`, `R5 eleven for a limit of ten is 422 with details, and the previous choice stays`, `R5 Premium GS-1024: 30 saved, 31 refused; a catalogue change does not move it`, `R5 class booking: 60 saved, 61 refused, also after the catalogue raises the count`, `R5 each wrong ID gets its own message, together, and nothing is saved`, `R5 the owner only, in the contract order: 401/403 role, 400 code, 404, 403 owner`, `R5 only while Đã đặt lịch: waiting, cancelled and completed bookings are 409`, `R5 once the remaining is paid the choice is locked: 409, nothing saved, notes too`, `R5 a live payment locks nothing: the choice can still be replaced` (`server/test/R5-photo-choice.test.js`); the save against a signed 70% confirmation, in both orders, in `server/test/integration-selection-payment-final-link.test.js`.

<a id="r6"></a>

### R6

Checked on a fresh seed on 15 December 2026 (branch `hang/pa4-backend-h1` at `32288b7a`, `APP_NOW=2026-10-23T14:00`), the requests in this order. On the seed GS-1020 (Linh) has its deposit paid and its shoot `Hoàn thành`, but no photo choice; GS-1022 (An) has its 70% paid (the seed's `pay-9002`) and its edit job `Hoàn thành`, but no final link. A 70% paid through the gateway needs a signed result, so for GS-1020 it is shown by its refusals; no request was sent to a gateway.

The 70% before the photo choice is refused:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1020", "type": "remaining" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chưa thể thanh toán phần còn lại ở bước này." } }
```

`Nhận ảnh` before the 70%:

```http
POST /api/bookings/GS-1020/receive HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Bạn cần thanh toán 70% trước khi nhận ảnh." } }
```

```http
POST /api/bookings/GS-1024/receive HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Booking này không thể nhận ảnh." } }
```

Tuấn cannot start editing, and Thảo cannot add the link, before the choice and the 70%:

```http
PATCH /api/staff/jobs/job-GS-1020-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%." } }
```

```http
PUT /api/admin/bookings/GS-1020/final-link HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "finalFileUrl": "https://files.example.org/GS-1020" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ gắn link khi khách đã trả đủ và việc chỉnh ảnh đã hoàn thành." } }
```

Linh saves her choice; the 70% is now allowed:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-003", "ph-GS-1020-001", "ph-GS-1020-007"] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "bookingStatus": "Đã đặt lịch", "photoLimit": 10,
  "selection": { "photoIds": ["ph-GS-1020-003", "ph-GS-1020-001", "ph-GS-1020-007"], "savedAt": "2026-10-23T14:00:00+07:00", "locked": false },
  "canPayRemaining": true, … } }
```


With the choice saved, the 70% attempt is created for the booking's remaining amount; the signed URL is made locally and nothing is sent to VNPay:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1020", "type": "remaining" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1020", "type": "remaining", "amount": 483000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null },
  "redirectUrl": "…" }
```

While it is live, the shoot cannot go back (PO 34), and `Nhận ảnh` is still refused:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "…", "details": { "expiresAt": "…" } } }
```

The message is `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau <time>.` and `details.expiresAt` is the `expiresAt` of the attempt above.

```http
POST /api/bookings/GS-1020/receive HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Bạn cần thanh toán 70% trước khi nhận ảnh." } }
```


GS-1022 is paid; without the final link `Nhận ảnh` is refused, with it the booking and its conversation become `Hoàn thành`, and a second press is refused:

```http
POST /api/bookings/GS-1022/receive HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Studio chưa gửi link ảnh cuối." } }
```

```http
PUT /api/admin/bookings/GS-1022/final-link HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "finalFileUrl": "https://files.example.org/GS-1022" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1022", "status": "Đã đặt lịch", "finalFileUrl": "https://files.example.org/GS-1022", … } }
```

```http
POST /api/bookings/GS-1022/receive HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1022", "bookingStatus": "Hoàn thành", "finalFileUrl": "https://files.example.org/GS-1022", "canReceive": false, "receiveNotice": "Bạn đã nhận ảnh cho booking này.", … } }
```

`GET /api/conversations/conv-studio-1022` as An then answers `"status": "Hoàn thành"`, and `POST /api/bookings/GS-1022/receive` again is `409 INVALID_STATUS`, `Bạn đã nhận ảnh cho booking này.`

Tests: `R6 the 70% is refused before the photo choice is saved`, `R6 the 70% is refused while the shoot job is not Hoàn thành`, `R6 the control: shoot done and a choice saved, the 70% is created for the remaining amount`, `R6 refused before the 70% is paid, also with the link, a live payment or a late result`, `R6 refused without the final link, even when paid`, `R6 refused for a booking waiting for its deposit or cancelled`, `R6 paid and linked: the booking and its conversation become Hoàn thành together`, `R6 atomic: when the conversation cannot be completed, the booking does not move either`, `R6 the edit job starts only after the 70% is paid (PO 29, 34)` (`server/test/R6-steps.test.js`); `R6 once the 70% is paid no further attempt is created, and only then Nhận ảnh is accepted` and `R6 PO35 a signed VNPay success received at the deadline is a late receipt, never Nhận ảnh, even with the final link` (`server/test/R6-remaining-payment.test.js`, results signed with a key made for the run); `R6 PO37 a double click on either provider creates one remaining attempt` (`server/test/R6-PO37-remaining-checkout.test.js`, ZaloPay stubbed in the test); the final link, `Nhận ảnh` and a second read in `server/test/integration-selection-payment-final-link.test.js`.

<a id="r7"></a>

### R7

An’s GS-1023 has a paid deposit (`pay-9003`) but still awaits a free slot. Try moving it to Mai’s busy morning on 24 October. Read it back to check that both original times on 23 October and the status survive the refusal.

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

```http
GET /api/admin/bookings/GS-1023 HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Chờ cọc 30%",
  "items": [
    { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-23T13:00:00+07:00", "end": "2026-10-23T14:00:00+07:00" },
    { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-23T14:00:00+07:00", "end": "2026-10-23T16:00:00+07:00" }
  ], … } }
```

Move to a free slot on 25 October. The paid deposit now secures it. Ask about the same times without excluding GS-1023 to see all three resources held.

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Đã đặt lịch",
  "items": [
    { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" },
    { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" }
  ], … } }
```

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": false, "clashes": [
  { "resource": "staff:mai", "message": "Mai bận 13:00–14:00 ngày 25/10/2026.", … },
  { "resource": "staff:tuan", "message": "Tuấn bận 14:00–16:00 ngày 25/10/2026.", … },
  { "resource": "room:phong-b", "message": "Phòng B bận 14:00–16:00 ngày 25/10/2026.", … }
], "outsideHours": [], "suggestion": { "items": […], "note": "…" } }
```

Cancel and repeat the identical availability check. The payment stays on the booking. Mai, Tuấn and Phòng B are all free again.

```http
POST /api/admin/bookings/GS-1023/cancel HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Đã hủy",
  "payments": [ { "id": "pay-9003", "status": "Đã thanh toán", … } ], … } }
```

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": true, "clashes": [], "outsideHours": [], "suggestion": null }
```

<a id="r8"></a>

### R8

Checked on a fresh seed on 15 December 2026. First create the attempt, and take `vnp_TxnRef` from its `redirectUrl`:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", … }, "redirectUrl": "…" }
```

A result without a valid signature is refused, whatever it claims. Unsigned:

```http
POST /api/payments/vnpay/confirm HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "parameters": "vnp_TmnCode=<VNP_TMN_CODE>&vnp_TxnRef=<vnp_TxnRef>&vnp_Amount=54000000&vnp_ResponseCode=00&vnp_TransactionStatus=00" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "parameters": "Không xác minh được kết quả thanh toán." } } } }
```

With a made-up signature (the same fields and `vnp_SecureHash` of 128 zeros):

```http
POST /api/payments/vnpay/confirm HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "parameters": "vnp_TmnCode=<VNP_TMN_CODE>&vnp_TxnRef=<vnp_TxnRef>&vnp_Amount=54000000&vnp_ResponseCode=00&vnp_TransactionStatus=00&vnp_SecureHash=00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "parameters": "Không xác minh được kết quả thanh toán." } } } }
```

With a forged reference and amount, no signature:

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

Afterwards `GET /api/payments/pay-1` still shows `Chờ thanh toán` and the booking `Chờ cọc 30%`. The PA#3 mock's unsigned outcome route does not exist on Express: `POST /api/payments/pay-1/outcome` is `404 NOT_FOUND`.

A genuine signed result, a replay of it and a failed or cancelled payment come only from the gateway: they are shown on the sandbox with `marking.env` (section 8). Offline, the tests sign with a key made for the run: `R8 unsigned, tampered, wrong-key, wrong-amount, wrong-terminal and duplicate-field returns change nothing`, `R8 sequential and concurrent replays apply a success only once without server errors`, `R8 expiry at the exact deadline refuses a signed success and records failure at the deadline`, `R8 another successful attempt prevents applying the same part twice, even after cancellation`, `R8 Express never accepts an unsigned PA3 outcome as a real payment confirmation`; ZaloPay in `server/test/R8-zalopay.test.js`.

<a id="r9"></a>

### R9

These checks use the deposit already paid on GS-1023, while GS-1024 needs a successful sandbox deposit [confirmed by the server under R4](#r4) before its reminder is scheduled.

Use the [Mailpit and command setup in section 8](#reminders). Run case A on a fresh seed with Express at `APP_NOW=2026-10-23T14:00`; case B continues from where A ends, with no new seed, whether or not A's commands were run. Override the clock only for the individual commands below. Count **new** messages in Mailpit because reseeding leaves its inbox intact.

**A. Replace an unsent reminder.** Move An’s paid GS-1023 to a free time. This confirms the booking and creates `rem-3`. Read An’s account before moving it again.

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Đã đặt lịch",
  "items": [
    { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" },
    { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" }
  ], … } }
```

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "rem-1", "bookingCode": "GS-1022", "milestone": "Trang điểm 13:00 ngày 22/10/2026", "sendAt": "2026-10-22T08:05:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" },
  { "id": "rem-3", "bookingCode": "GS-1023", "milestone": "Trang điểm 13:00 ngày 25/10/2026", "sendAt": "2026-10-24T13:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Chưa gửi" }
] }
```

Move the booking to 26 October. Only `rem-4` now represents GS-1023 in the account. The default lead is 24 hours before make-up at 10:00, one hour earlier than the shoot would imply.

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-26T10:00:00+07:00", "end": "2026-10-26T11:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-26T11:00:00+07:00", "end": "2026-10-26T13:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Đã đặt lịch",
  "items": [
    { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-26T10:00:00+07:00", "end": "2026-10-26T11:00:00+07:00" },
    { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-26T11:00:00+07:00", "end": "2026-10-26T13:00:00+07:00" }
  ], … } }
```

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "rem-1", "bookingCode": "GS-1022", "milestone": "Trang điểm 13:00 ngày 22/10/2026", "sendAt": "2026-10-22T08:05:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" },
  { "id": "rem-4", "bookingCode": "GS-1023", "milestone": "Trang điểm 10:00 ngày 26/10/2026", "sendAt": "2026-10-25T10:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Chưa gửi" }
] }
```

Run these in order from `server/`. The superseded deadline and the minute before the new deadline each give `{"sent":0,"failed":0}` and no new mail. At the new deadline expect `{"sent":1,"failed":0}`.

```sh
APP_NOW=2026-10-24T13:00 npm run reminders
APP_NOW=2026-10-25T09:59 npm run reminders
APP_NOW=2026-10-25T10:00 npm run reminders
```

Mailpit receives one message to `an@gradstudio.test` with subject `Nhắc lịch booking GS-1023` and this body.

```text
Booking GS-1023
Trang điểm 10:00–11:00 ngày 26/10/2026.
Chụp ảnh 11:00–13:00 ngày 26/10/2026 tại Phòng B.
```

The same account reminder, `rem-4`, now shows `Đã gửi`.

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "rem-1", "bookingCode": "GS-1022", "milestone": "Trang điểm 13:00 ngày 22/10/2026", "sendAt": "2026-10-22T08:05:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" },
  { "id": "rem-4", "bookingCode": "GS-1023", "milestone": "Trang điểm 10:00 ngày 26/10/2026", "sendAt": "2026-10-25T10:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" }
] }
```

Repeat at the same time. Expect `{"sent":0,"failed":0}` and no additional message.

```sh
APP_NOW=2026-10-25T10:00 npm run reminders
```

**B. Cancel before delivery.** Continue from A. Move GS-1023 once more, to 27 October, so it has a reminder that is not sent yet: 24 hours before its 13:00 make-up.

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-27T13:00:00+07:00", "end": "2026-10-27T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-27T14:00:00+07:00", "end": "2026-10-27T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Đã đặt lịch",
  "items": [
    { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-27T13:00:00+07:00", "end": "2026-10-27T14:00:00+07:00" },
    { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-27T14:00:00+07:00", "end": "2026-10-27T16:00:00+07:00" }
  ], … } }
```

An's account lists the new reminder `rem-5` for GS-1023, `sendAt` `2026-10-26T13:00:00+07:00`, `Chưa gửi`, after the GS-1022 reminder. When A's commands were run, the sent `rem-4` stays between them, `Đã gửi`; when they were not, the move replaced it, so the list after the first item is written `…`:

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "rem-1", "bookingCode": "GS-1022", "milestone": "Trang điểm 13:00 ngày 22/10/2026", "sendAt": "2026-10-22T08:05:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" },
  …
] }
```

Cancel through the Admin endpoint. An’s account keeps only the earlier reminder for GS-1022.

```http
POST /api/admin/bookings/GS-1023/cancel HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "conversationId": "conv-studio-1023", "customerId": "u-an", "status": "Đã hủy",
  "payments": [ { "id": "pay-9003", "status": "Đã thanh toán", … } ], … } }
```

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "rem-1", "bookingCode": "GS-1022", "milestone": "Trang điểm 13:00 ngày 22/10/2026", "sendAt": "2026-10-22T08:05:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" }
] }
```

At the cancelled reminder's time the command returns `{"sent":0,"failed":0}` and Mailpit receives nothing new.

```sh
APP_NOW=2026-10-26T13:00 npm run reminders
```

<a id="s1"></a>

### S1

Checked on a fresh seed on 15 December 2026. Injection in the sign-in password fails like a wrong password, never `500`:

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

In the e-mail, and as an object, it is refused by validation:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "x'; DROP TABLE users; --@gradstudio.test", "password": "demo1234" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "email": "E-mail không đúng định dạng." } } } }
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

The contract's one filter, `serviceId` of the public reviews, finds nothing; a list refuses a parameter it does not have:

```http
GET /api/reviews?serviceId=%27%20OR%20%271%27%3D%271 HTTP/1.1
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy dịch vụ này." } }
```

```http
GET /api/bookings?owner=%27%20OR%20%271%27%3D%271 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "owner": "Trường này không được hỗ trợ." } } } }
```

The same injection in a resource of `POST /api/availability/check` is `400` with `details.fields["items[0].resources"]`. Afterwards Linh still signs in (`200`) and `GET /api/bookings` lists only GS-1024 and GS-1020. The contract has no sort parameter.

Tests: the six `S1 sign-in: …` and `S1 availability: …` tests in `server/test/S1-injection.test.js`, and `server/test/S1-url-decoding.test.js`.

<a id="s2"></a>

### S2

No secret in any commit, and no start without `JWT_SECRET`. Run from the repository root on 15 December 2026, over every local and remote-tracking branch:

```sh
git log --all -p | grep -aE "^\+.*(JWT_SECRET=|postgres://[^ ]*:[^@ ]+@)" | sort | uniq -c
# only: JWT_SECRET=<random> in documentation, the CI line that makes a random key,
# JWT_SECRET=replace-with-a-long-random-string and postgres://USER:PASSWORD@… in server/.env.example,
# and a <random> password in a benchmark note
git log --all --name-only --format= | grep -E "(^|/)\.env$|marking\.env"
# nothing
cd server && env -u JWT_SECRET DATABASE_URL=postgres://localhost/x node src/index.js; echo "exit $?"
# The server cannot start: Missing environment variable JWT_SECRET. Copy server/.env.example to server/.env and fill it in.
# exit 1
```

Tests: `S2 without JWT_SECRET the server stops with a message instead of starting`, `S2 with a JWT_SECRET the same server starts and signs a demo account in`, `S2 only src/config.js reads process.env, and no value falls back to a literal`, `S2 .env.example lists every variable src/config.js reads`.

<a id="s3"></a>

### S3

Checked on 15 December 2026 with `CORS_ORIGIN` empty, as in `.env.example`. A request from another origin works but gets no `Access-Control-Allow-Origin`, so a page on that origin cannot read it:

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

A preflight `OPTIONS /api/auth/me` with `Origin: http://attacker.example` gets no `Access-Control-Allow-*` header either.

Tests: `S3 a request from another origin gets no Access-Control-Allow-Origin, and still works`, `S3 a preflight from another origin is not allowed`, `S3 only the origin in CORS_ORIGIN is allowed, by name, never *`.

<a id="s4"></a>

### S4

Checked on a fresh seed on 15 December 2026, then the data is unchanged. **Scope:** on a fresh seed GS-1024 waits for its deposit, so it has no job and no preview yet. The rubric's staff3 upload and the preview reads are therefore shown on GS-1020 (Tuấn's jobs, Linh's previews), which the seed has; the same checks on a GS-1024 preview need a sandbox deposit, Tuấn's upload and the new photo id, and were not run by hand. `server/test/S4-rubric-gaps.test.js` covers that GS-1024 path automatically, with a test helper that puts the booking in `Đã đặt lịch` (`S4 staff3 cannot upload to GS-1024 or create a file while the assignee can`, `S4 an existing GS-1024 preview is private to its customer and assignees`). As customer2, on Linh's booking and conversation:

```http
GET /api/bookings/GS-1024 HTTP/1.1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
PUT /api/bookings/GS-1024/selection HTTP/1.1
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001"] }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/conversations/conv-linh-1024 HTTP/1.1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Linh's preview:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy ảnh này." } }
```

Only their own bookings:

```http
GET /api/bookings HTTP/1.1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "bookings": [] }
```


As staff3, on the jobs of GS-1024 (none yet: it waits for its deposit) and of GS-1020 (Tuấn's):

```http
PATCH /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:staff3}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy việc này." } }
```

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:staff3}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Only their own jobs:

```http
GET /api/staff/jobs HTTP/1.1
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "jobs": [] }
```

Their upload to `job-GS-1020-shoot` is refused too, with no file written to `UPLOAD_DIR`:


From the **repository root** (the photo path is relative to it):

```sh
curl -i -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos -H "Authorization: Bearer {{token:staff3}}" -F "photo=@mock/data/previews/ph-GS-1020-001.jpg;type=image/jpeg"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

As Linh, Admin actions; as Thảo, Superadmin actions; and without a token:

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "conversationId": "conv-linh-pending", "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" } }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Linh moving GS-1024 to the agreed times:

```http
PATCH /api/admin/bookings/GS-1024/schedule HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "items": [ { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" }, { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" } ] }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
POST /api/admin/bookings/GS-1024/cancel HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
PUT /api/admin/bookings/GS-1020/final-link HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "finalFileUrl": "https://drive.example/gs1020" }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

GS-1020 keeps `finalFileUrl: null` (run again with this body on a fresh seed on 16 December 2026; the row first sent `{ "url": … }`, which is not the contract body). Thảo, Superadmin actions:

```http
POST /api/admin/accounts HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "name": "Admin Mới", "email": "moi@gradstudio.test", "password": "demo12345" }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
PUT /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "reminderLeadHours": 48 }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Without a token:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```


Afterwards GS-1024 is still `Chờ cọc 30%`, `GET /api/admin/settings` as the Superadmin still has `reminderLeadHours: 24`, the Admin list still has only `thao@` and `khoi@`, and `UPLOAD_DIR` has the same files.

Tests: `server/test/S4-ownership.test.js` (conversations), `server/test/S4-rubric-gaps.test.js` (`S4 staff3 cannot update GS-1024 while its actual assignee succeeds`, `S4 staff3 cannot upload to GS-1024 or create a file while the assignee can`, `S4 an existing GS-1024 preview is private to its customer and assignees`, `S4 customer2 cannot choose GS-1024 photos while Linh saves the same valid choice`, and three more), `server/test/f7-api.test.js` (bookings and payments), `server/test/admin.test.js` (Superadmin boundaries), `server/test/auth.test.js` and `server/test/require-auth.test.js` (tokens and roles).

<a id="s5"></a>

### S5

Checked on a fresh seed on 15 December 2026 (branch `hang/pa4-backend-h1` at `32288b7a`, `APP_NOW=2026-10-23T14:00`, `UPLOAD_DIR` an empty absolute folder outside the repository), the requests in this order. The uploads go to GS-1020's shoot job, which the seed gives to Tuấn; GS-1024 has no job before its deposit (see [S4](#s4)). From the **repository root** (file paths are relative to it). Each `curl` line is in its own block, followed by its answer, so the course checker sends it as written; `{{token:tuan}}` is Tuấn's token from `POST /api/auth/login`.

One byte over the limit. `{{file:over.png:2097153B}}` is a file of 2 097 153 bytes the checker makes (a PNG signature, then spaces); by hand on 15 December the same request was sent with a 2 097 153-byte file starting with the JPEG signature `FF D8 FF`, with the same answer:

```sh
curl -i -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos -H "Authorization: Bearer {{token:tuan}}" -F "photo=@{{file:over.png:2097153B}};type=image/jpeg"
```

```http
HTTP/1.1 413 Payload Too Large
Content-Type: application/json

{ "error": { "code": "FILE_TOO_LARGE", "message": "Ảnh tối đa 2 MB.", "details": { "field": "photo", "maxBytes": 2097152 } } }
```

An HTML page named `photo.jpg` and declared `image/jpeg` ([`checks/fixtures/html-named-photo.jpg`](checks/fixtures/html-named-photo.jpg), 57 bytes: `<!DOCTYPE html><title>x</title><script>alert(1)</script>`):

```sh
curl -i -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos -H "Authorization: Bearer {{token:tuan}}" -F "photo=@checks/fixtures/html-named-photo.jpg;filename=photo.jpg;type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photo": "Ảnh phải là JPEG hoặc PNG." } } } }
```

A real JPEG named `../../index.js` and declared `text/html`:

```sh
curl -i -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos -H "Authorization: Bearer {{token:tuan}}" -F "photo=@mock/data/previews/ph-GS-1020-001.jpg;filename=../../index.js;type=text/html"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1020-013", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-013", "alt": "Ảnh xem trước 013 của booking GS-1020", "uploadedAt": "2026-10-23T14:00:00+07:00" } }
```

The first two are refused and leave `UPLOAD_DIR` with the 15 files the seed copied and GS-1020 with 12 previews. The third sends the part header `filename="../../index.js"` with `Content-Type: text/html`; the server reads neither: it stores the 51 139 bytes as `<random UUID>.jpg` inside `UPLOAD_DIR` (nothing is written at `../../index.js`), with `content_type` `image/jpeg` from the first bytes. Read back:

```http
GET /api/previews/ph-GS-1020-013 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
Content-Length: 51139
Cache-Control: private, no-store
X-Content-Type-Options: nosniff
```

The body is the same bytes as `mock/data/previews/ph-GS-1020-001.jpg` (SHA-256 `f4cace54…0d4c821f`). Then, in the same order, each refused request leaves the folder and the previews unchanged:

| Request (`curl -F` parts) | Answer |
| --- | --- |
| Tuấn: a file of exactly 2 097 152 bytes starting `FF D8 FF` (made as above with `Buffer.alloc(2097149)`) | `201`, `ph-GS-1020-014` |
| Tuấn: `photo=@mock/data/previews/ph-GS-1020-001.jpg` and `note=hello` | `400 VALIDATION_FAILED`, `details.fields.note` `Trường này không được hỗ trợ.` |
| Tuấn: two `photo` files | `400 VALIDATION_FAILED`, `details.fields.photo` `Mỗi lần chỉ đăng một ảnh.` |
| Mai: the real JPEG to her own `job-GS-1020-makeup` | `403 FORBIDDEN`, `Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.` |
| staff3: the real JPEG to `job-GS-1020-shoot` | `403 FORBIDDEN`, `Bạn không có quyền thực hiện thao tác này.` |
| Tuấn: the real JPEG to `job-GS-1022-shoot` (70% paid) | `409 INVALID_STATUS`, `Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.` |
| no token: the real JPEG to `job-GS-1020-shoot` | `401 UNAUTHENTICATED`, `Bạn cần đăng nhập.` |

At the end `UPLOAD_DIR` holds the 15 seed files and two new `<random UUID>.jpg` files, one for each `201`.

Tests: `S5 one byte over the limit is 413 with details`, `S5 HTML sent as a JPEG is refused by its first bytes`, `S5 the file name ../../index.js and a declared text/html type are ignored`, `S5 exactly 2 097 152 bytes is accepted`, `S5 a real JPEG: 201, a server-made name in UPLOAD_DIR, the same bytes read back`, `S5 a real PNG is stored and served as image/png; both previews are listed in order`, `S5 each wrong form gets its field message; then a valid upload is the first number`, `S5 who may upload, checked before the file: 401, 403 role, 404, 403 owner and job type`, `S5 a cancelled or completed booking, or a paid remaining, takes no more previews` (`server/test/S5-upload.test.js`; the refused ones check that no file and no row are left).

<a id="uploads"></a>

## 6. Uploads

One upload: a preview photo, `POST /api/staff/jobs/{jobId}/photos` ([staff-jobs.md](docs/api/staff-jobs.md)). The requests that show it are in [S5](#s5).

**What it accepts.** `multipart/form-data` with one part, the file in the field `photo`, with a `filename` parameter whose value is never read.

| Limit | Value |
| --- | --- |
| Type | JPEG (the file starts with `FF D8 FF`) or PNG (`89 50 4E 47 0D 0A 1A 0A`), decided by `sniffImage` in `server/src/middleware/upload.js` from the first bytes only; the part's file name and declared type are ignored |
| Size | 1 byte to 2 097 152 bytes (2 MiB, `MAX_PREVIEW_BYTES`); exactly 2 097 152 is accepted, one byte more is `413 FILE_TOO_LARGE` with `details` `{ "field": "photo", "maxBytes": 2097152 }` |
| Files | One per request; a second is `400`, `Mỗi lần chỉ đăng một ảnh.` |
| Other fields | Refused with `400`, `Trường này không được hỗ trợ.` per field. Multer also caps a request at 10 text fields of 1 024 bytes and 20 parts |

**In what order.** `checkUpload` (`server/src/services/staff-jobs.js`) runs before the body is read: the token and the `staff` role, the job (`404`), its assignee (`403`), a `shoot` job (`403`), the booking `Đã đặt lịch` and its 70% not paid (`409`). Then Multer reads the file into memory, not to disk, and `previewUpload` checks the size, the count, the fields and the first bytes. Only then `addPreview`, in one transaction that locks the booking, checks the job and the booking again, takes the next number (`ph-<code>-NNN`), writes the bytes under a name it makes up, `<random UUID>.jpg` or `.png`, and adds the `previews` row: `file_name`, `content_type` (from the first bytes), `size_bytes`, `uploaded_by`, `uploaded_at`. If the transaction fails after the write, the file is deleted. A refused request therefore stores no file and no row.

**Where files go.** The folder in `UPLOAD_DIR` (`server/.env`, read by `server/src/config.js`). `.env.example` has `UPLOAD_DIR=uploads`, a path relative to the folder the server is started from: with `npm start` in `server/` that is `server/uploads/`, outside `server/src/` and in `.gitignore`. An absolute path outside the repository works the same; the checks in this file used one. The stored name is never a name the client sent. `npm run seed` copies the 15 seed previews from `mock/data/previews/` into the folder as `seed-ph-GS-1020-001.jpg` … `seed-ph-GS-1022-003.jpg`, the names the `previews` rows hold.

**Who may open them.** `GET /api/previews/{photoId}` ([gallery.md](docs/api/gallery.md)), with the token in the `Authorization` header only (`S5 a token in the query string is not accepted`). `readPreview` in `server/src/services/gallery.js` checks the caller before opening any file, refuses a stored name that is not a bare file name, and answers the stored `content_type`. Checked on a fresh seed on 15 December 2026 with `ph-GS-1020-001` (Linh's booking GS-1020; Tuấn holds its shoot and edit jobs, Mai its make-up job):

| Caller | Answer |
| --- | --- |
| Linh, the booking's customer | `200`, `Content-Type: image/jpeg`, `Content-Length: 51139`, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`; bytes `FF D8 FF` … `FF D9`, the same as `mock/data/previews/ph-GS-1020-001.jpg` |
| Tuấn, assigned the shoot and edit jobs | `200`, the same headers and bytes |
| Mai, assigned only the make-up job | `404 NOT_FOUND`, `Không tìm thấy ảnh này.` |
| staff3, not assigned | `404 NOT_FOUND`, the same |
| customer2 and An, other customers | `404 NOT_FOUND`, the same |
| Thảo (Admin), the Superadmin | `403 FORBIDDEN`, `Bạn không có quyền thực hiện thao tác này.` |
| no token | `401 UNAUTHENTICATED`, `Bạn cần đăng nhập.` |
| Linh, `ph-GS-1020-999` (no such photo) | `404 NOT_FOUND`, `Không tìm thấy ảnh này.`: the same answer as a photo she may not see |

A staff member assigned only the edit job may read too (`holdsShootOrEdit` in `server/src/repositories/gallery.js`); the seed has no such person, so that case is read from the code, not shown by a request. Tests: `S5 the owner and the shoot or edit assignee read it; others get 404, Admin 403, no token 401`, `S5 previews stay readable by the same people after the booking is cancelled`. The contract example of this read, `GET /api/previews/ph-GS-1020-001` in `gallery.md`, gets the 200 JPEG above; the course checker's strict mode still reports it as a failure because the example shows no body ([Not done](#not-done)).

## 7. Sign-in

- `POST /api/auth/login` (`server/src/services/auth.js`) checks the password with `bcryptjs` against the hash in `users.password_hash`. A wrong password, an unknown e-mail and a locked account get the same `401` with the same message, and an unknown e-mail is compared against a dummy hash so it takes as long. A successful sign-in records `users.last_login_at`.
- The token is a JWT signed with `JWT_SECRET` (HS256), holding only the account id (`sub`) and its `role`, and it **expires after 12 hours**. `requireAuth` (`server/src/middleware/auth.js`) accepts only HS256 tokens with an expiry, and reads the account on every request: the token of a locked or deleted account gets `401` on every protected route; the role always comes from the token, never from the body, the query or another header. `requireRole(...roles)` answers `403` to any other role.
- `POST /api/auth/register` only creates a `customer`; any other field, `role` included, is refused.
- **Where the front end keeps the token, and why:** in `localStorage` under `gradstudio.token`, with a copy in memory for the tab when storage is blocked (`client/src/api/tokenStore.js`); API calls attach it as `Authorization: Bearer <token>`. It survives a page reload, which the screens need. The browser does not automatically attach this bearer token to another site's request as it would a cookie. This does not remove XSS risk: an injected script could read localStorage. The app renders no HTML from the API, and the token expires after 12 hours. Signing out forgets it.

<a id="f7--customer-bookings-payments-and-account-reminders"></a>

## 8. Payments and reminders

### Payments

**Gateway.** VNPay sandbox 2.1.0. Official [integration reference](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) and [published sandbox test card](https://sandbox.vnpayment.vn/apis/docs/gioi-thieu/): NCB, `9704198526191432198`, `NGUYEN VAN A`, issue `07/15`, OTP `123456`. These are public test data, not real card details. `VNP_TMN_CODE`/`VNP_HASH_SECRET` are private merchant credentials; configure them in `.env` and the hand-in `marking.env`, never git/chat. `VNP_URL` defaults to the sandbox payment URL; `VNP_RETURN_URL` defaults to `http://localhost:4173/ket-qua-thanh-toan`. `config.js` reads all four variables. There is no fallback credential and no new package.

**Flow.** Start the server and the client preview with the normal `/api` proxy. Sign in as Linh, create a payment, follow `redirectUrl`, select NCB and use the public test card. The browser return page forwards the untouched VNPay query to `POST /api/payments/vnpay/confirm`, then reads the identified payment again. Replay errors contain the owned payment ID, so a network retry can recover by reading, without applying another payment.

**VNPay limitation: no IPN.** This implementation has no server-to-server VNPay IPN endpoint or independent VNPay status-query job. Confirmation depends on the signed return query reaching the customer's authenticated browser and then the confirmation endpoint. If the customer closes the tab after the gateway collects money, loses the return query, or never completes authenticated confirmation, the application may not learn that the gateway collected the money. A later expiry check can mark the attempt `Thất bại` without crediting the booking. That application status does not prove that no money was collected. If a valid result is eventually verified after the deadline, PO 35's late-receipt reconciliation applies; it does not credit the booking automatically. The human report covers VNPay's bank-card path, not VNPay QR or lost-return recovery.

**Payment review follow-ups.** Hằng's [PR #76 review](https://github.com/NhatVy177/grad-studio/pull/76#issuecomment-7510286781) identified mixed expiry clocks and per-read legacy recovery. Commit `c544f2f` from #80 uses explicit app/actual clocks and migration 010 instead; `main` has it (`git merge-base --is-ancestor c544f2f 0f00df61`). Stop the server and run `npm run migrate` against its existing database before restarting to upgrade without reseeding. Reads recognize trusted legacy VNPay deadlines without metadata writes. Migration 009 is the separate PO 36 change. The original PA#3 mock-error example remains intact; the PA#4 ordinary-booking example is separate. Current complete-contract failures are reported under Not done, not hidden as missing teammate work.

**ZaloPay sandbox.** Apply the migrations, set the merchant App ID as `ZALOPAY_APP_ID` and the merchant Key1 as `ZALOPAY_KEY_ONE` in `server/.env` or the private marking attachment, and set `ZALOPAY_RETURN_URL` to `/ket-qua-thanh-toan` on the client preview origin. The customer chooses ZaloPay or VNPay before creating an attempt. ZaloPay opens the sandbox wallet QR checkout. On return, or when the customer presses **Kiểm tra thanh toán** on an existing attempt, Express queries the sandbox over HTTPS and checks the confirmed amount before applying it. A reachable webhook is unnecessary for those two paths. A merchant sandbox account and the sandbox app are required to demonstrate a QR payment. [Create order](https://docs.zalopay.vn/docs/specs/order-create/) and [integration guide](https://docs.zalopay.vn/docs/developer-tools/integration-guide/).

**Sandbox hosts and test access.** The configured VNPay checkout host is `sandbox.vnpayment.vn`; its confirmation is local HMAC verification. ZaloPay's server-to-server create/query host is `sb-openapi.zalopay.vn`, with checkout URLs restricted to `sbgateway.zalopay.vn` and `qcgateway.zalopay.vn` (`services/zalopay.js`). Use HTTPS to these sandbox hosts for the marking proxy allowlist. Private merchant credentials belong in marking.env; they are separate from a customer's test-wallet login. Vy has now reported a working ZaloPay QR scan; reproducible wallet access for the marker still needs a private handoff. The earlier public NCB card is recorded above; it is not an instruction to scan a sandbox QR with a real-money banking app. No Key2/callback is required by the current signed-query path.

**Two clocks and expiry.** `ctx.now()` is the business clock from `server/src/clock.js` (`APP_NOW`, otherwise actual time); it drives story eligibility, reminders and seeded business deadlines. Actual Node time drives external gateway order timestamps and deadlines. New real `createdAt`/`expiresAt` are the actual provider timestamps, with `gateway_expires_at` equal to the sent expiry. `gateway-deadline.js:paymentExpired(payment, appNow, realNow)` considers an attempt expired when its business deadline is reached **or** its gateway deadline is reached. The gateway deadline is persisted metadata, falling back only to a trusted server-stored VNPay sandbox URL for a legacy row. It does not accept an arbitrary URL from a caller. No implicit database `CURRENT_TIMESTAMP` is used by the F7 expiry repository. Migration 010 owns persisted legacy backfill.

`VNP_PAYMENT_TTL_SECONDS` and `ZALOPAY_PAYMENT_TTL_SECONDS` are independent (both default to 900); ZaloPay accepts 300–2592000 seconds. There is no shared 15-minute cap. For example, VNPay 1200 and ZaloPay 1800 give separate 20- and 30-minute windows. Reopening does not extend a deadline. The PO 37 create check captures clocks after taking the booking lock. Gallery/staff also use fresh clocks after their booking lock (Hằng's `9940703`, details below). **Settlement differs deliberately:** receipt clocks are captured immediately after signature/query verification and before waiting for database locks; processing delay must not turn an on-time receipt into a late one (`8a1b0b6`, `R8-provider-policy.test.js`). Do not replace both clocks with frozen APP_NOW or a database transaction-start time.

**PO 37 retry and PO 38 retained deposit.** In `services/payments.js:create`, lock the booking, validate ownership/eligibility and check `repositories/payments.js:liveAttempt` before calling either provider. A live attempt for the same booking and payment type returns `409 INVALID_STATUS`, `details.paymentId` and `details.expiresAt`. Multiple tabs or changing provider cannot create a second live attempt. The client refreshes from the API and offers continuation of that attempt, without another POST. Hằng's F9 uses `usePaymentStart(code, { navigateOnConflict: false })` to retain its draft and render the full error/link; the default remains automatic navigation. After expiry or a verified terminal failure, a new attempt is allowed. Closing a tab or losing connectivity is not a verified failure. A valid deposit followed by a resource clash records received money, keeps the booking `Chờ cọc 30%`, displays the retained amount/studio-change-time notice and refuses another deposit. Tests: `R8-PO37-live-checkout.test.js`, `R4-deposit.test.js`, `R8-provider-policy.test.js`; controlled UI evidence for the F9 option is in commit `0d5e3c1`, not a human sandbox scan.

**PO 35 reconciliation.** Both providers verify the signature/query and exact amount before recording anything. A verified success received at/past the deadline leaves the attempt failed and stores `payments.gateway_response.lateReceipt`: provider, integer đồng amount, transactionId, receivedAt and label `nhận sau hạn`. It does not credit the booking, assign staff, create reminders or lock photos, even if a newer attempt already paid. Repeated confirmations do not overwrite the saved receipt. Yến exposes the amount/label/refund note in Admin detail and list for PO 39 (`61d14b1`, `dfeabd6`, both in `main`); see her R7/Admin records. The studio refunds outside the application.

**PO 34 F7 eligibility.** Customer booking reads calculate `progress.canPayRemaining` from the paid deposit, completed shoot, nonempty saved selection, booking status and lack of a paid remaining payment. The payment endpoint repeats the checks inside its transaction. The F7 client respects false even if an older gallery response still says true, and can use the current F7 decision independently when the gallery endpoint is unavailable. Staff rollback/editing guards and gallery selection locking remain with Hằng.

Provider references: [VNPay expiry parameter](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html), [ZaloPay order lifetime](https://docs.zalopay.vn/docs/specs/order-create/). Defaults are our explicit configuration; they are not a claim that every transaction on either provider must last 15 minutes. See the dated human report for ZaloPay QR and VNPay bank-card access; complete integrated settlement/booking acceptance remains separately scoped.

**Concurrency.** Payment confirmation locks booking then payment, then resource keys in stable order before its fresh check. Other reservation writers use the same resource-lock discipline in their transaction. Integration tests now exist against teammate endpoints; their exact setup/limits are recorded under R2/PO 36, R5 and R6, not inferred from the earlier F7-only tests. A paid remaining payment is the gallery contract's lock on the saved selection.

<a id="reminders"></a>

### Reminders

Start Mailpit as in [section 2](#2-how-to-run). For a local server, use these values in `server/.env` alongside the database and sign-in settings.

```dotenv
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_USER=
SMTP_PASS=
MAIL_FROM=GradStudio <no-reply@gradstudio.test>
APP_NOW=2026-10-23T14:00
```

Inside Docker use the Mailpit service hostname and its SMTP port. Supply `SMTP_USER` and `SMTP_PASS` together if the server requires authentication. An empty user disables authentication. `MAIL_FROM` sets the sender. Open <http://localhost:8025> or list messages at <http://localhost:8025/api/v1/messages> and open the new message to check its recipient, subject and body.

From `server/` with the same `DATABASE_URL` as Express, run the following command whenever reminders are due. It runs once and exits. Immediately after seeding it prints `{"sent":0,"failed":0}`. The two historical reminders are already sent and GS-1024 still awaits its deposit.

```sh
npm run reminders
```

`APP_NOW` uses Vietnam time (UTC+7) and defaults to the real clock when empty. [R9](#r9) uses shell overrides for each run. In PowerShell, set `$env:APP_NOW = '2026-10-25T10:00'` before `npm run reminders`, substituting each indicated time. Run `Remove-Item Env:APP_NOW` afterwards to use the file again.

The scheduler counts back from the earliest milestone using the configured lead (default 24 hours) and sending window. The command sends due or overdue reminders for confirmed bookings. It skips sent, replaced and cancelled reminders. SMTP acceptance marks the account row `Đã gửi`. A rejection records `Gửi lỗi` for retry on the next run. If the process stops after SMTP acceptance but before the database commit, a retry can deliver a duplicate.

## 9. Product owner decisions

Our team is the product owner of GradStudio for the class. Every decision the server relies on is below, summarised in English; the Vietnamese wording, the date and who answered are in [`docs/team/PO-DECISIONS.md`](docs/team/PO-DECISIONS.md), which is the record.

| # | Decision | Server rules | Source |
| --- | --- | --- | --- |
| 1 | Superadmin must list and create Admin accounts; lock and unlock are optional; no edit or delete. A locked Admin cannot sign in. | F11, S4 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 2 | Every job type has the statuses `Chưa bắt đầu`, `Đang làm`, `Hoàn thành`. Staff update only their own jobs; a job status never changes the booking status. | F8, S4 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 3 | `Đã hủy` is shown to Admin and customer. Only an Admin cancels, from `Chờ cọc 30%` or `Đã đặt lịch`; `Hoàn thành` cannot be cancelled (409). Cancelling frees people and room and sends no reminder; refunds are outside the system. | R7, R9 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 4 | Conversation status: `Chưa trả lời` → `Đang tư vấn` at the Admin's first reply → `Đã chốt lịch` when the customer agrees → `Hoàn thành` when its booking is received (Nhận ảnh). | F4, R6 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 5 | Rescheduling is optional; the new time gets the R1 check, a clash is refused with its reason, the booking keeps its status and the reminder is recomputed. | R7 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 6 | Extras have no price: the booking price is the package price computed by the server (GS-1024: 1.800.000đ, make-up included). | R3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 7 | A failed payment leaves the booking unchanged, with a clear message and a retry; a paid payment cannot be paid again (409). | R4, R8 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 8 | The first verified deposit re-checks and holds the slot. A later verified deposit whose slot is taken leaves its booking in `Chờ cọc 30%` with the reason; the money is recorded and refunded outside the system (see 19). | R4 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 9 | The photo choice may change until the 70% is paid; after that it is locked (409). | R5 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 10 | Costumes are not clash-checked; only people and rooms are. | R1 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| 11 | The 70% can be paid only when the shoot job is `Hoàn thành` and a choice is saved; otherwise the button is disabled with the reason. | R6 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28852825087749622) |
| 12 | A cancelled booking leaves its conversation `Đã chốt lịch`; one conversation has at most one booking, so rebooking needs a new request. | R2 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28852825087749622) |
| 13 | A declined proposal leaves the conversation `Đang tư vấn`; the Admin may propose again; Tạo booking stays disabled until the customer agrees. | R2 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28852825087749622) |
| 14 | Only Gói Tốt nghiệp Premium is fixed by the brief; the team sets the other packages. The class package is priced per person times the headcount (team choice). | R3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28852825087749622) |
| 15 | A new message joins the customer's latest conversation unless that one is `Hoàn thành` or has a booking; a booking request after a booking opens a new conversation. | F3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28852825087749622) |
| 16 | The headcount is known before the booking is created; the server checks an integer within the team's limits. | R2, R3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28853607607671370) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28854602184238579) |
| 17 | When several open conversations exist, the one with the latest message is used. | F3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28853607607671370) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28854602184238579) |
| 18 | A new proposal replaces the old one; only the latest proposal can be answered. | R2 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28853607607671370) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28854602184238579) |
| 19 | Slot taken after a paid deposit: the Admin reschedules and the deposit is kept. Rescheduling a `Chờ cọc 30%` booking with a paid deposit re-checks people and room: free confirms it as in R4, a clash is refused. | R4, R7 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 20 | Each payment attempt has a deadline equal to the one sent to the gateway. While an attempt is live the Admin cannot cancel (409 naming the time); after the deadline it counts as `Thất bại`. | R7, R8 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 21 | Rescheduling is refused the same way while an attempt is live; a success re-checks at the time that was paid for. | R7 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 22 | Ranges are half-open `[start, end)`; times must lie within the opening hours set by the Superadmin, and a refusal says why in words. | R1 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 23 | Before a booking exists, a new proposal ends an agreed one: the conversation goes back to `Đang tư vấn`. | R2 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 24 | A customer may have several bookings, each in its own conversation; rules for messages sent from the service page. | F3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 25 | Rescheduling is allowed in `Chờ cọc 30%` or `Đã đặt lịch` until the shoot job is `Đang làm`; otherwise 409. Package and price are fixed at creation. | R7, R3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 26 | Staff move their jobs in any order; make-up and shoot lock when the 70% is paid, editing locks when the final link is set (409). | F8, R6 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 27 | A choice has 1 to the package's photo count (GS-1024: 1–30); an empty choice is refused (400). | R5 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 28 | The choice saved last before the 70% is paid is the one locked; the 70% does not depend on the number of photos. | R5, R3 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 29 | The Admin picks make-up, shoot and edit staff when creating the booking; the jobs are created when it becomes `Đã đặt lịch`. Editing starts after the choice and the 70%; the final link only after the 70% and a finished edit. | R4, R6 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 30 | A reschedule recomputes the reminder from the new earliest milestone: an unsent reminder is replaced, a sent one gets a new e-mail. A due or overdue reminder is sent once, at the next run. | R9 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 31 | A changed reminder lead time applies to reminders created afterwards. A failed send shows `Gửi lỗi`; a sent reminder is never sent again. | R9, F11 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417) · [answer 1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468) · [answer 2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108) · [answer 3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345) |
| 32 | With no make-up in the package or the request, no make-up job is created and the reminder uses the earliest real milestone (the shoot). | R4, R9 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28887378394294291) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28887378394294291&reply_comment_id=28887730134259117) |
| 33 | The clash reason is given in words at the check and proposal step; the customer's booking shows the agreed times, status, package, price, deposit and remainder. | R1, F7 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28887378394294291) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28887378394294291&reply_comment_id=28887730134259117) |
| 34 | While a 70% attempt is live, shoot and make-up stay `Hoàn thành` (a rollback is 409 naming the deadline); once paid, both jobs and the choice lock. | R6 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28912925911739539) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28912925911739539&reply_comment_id=28932811376417659) |
| 35 | A verified result received after its attempt's deadline changes no booking; the amount is stored as `nhận sau hạn` for the Admin to reconcile. | R8 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28912925911739539) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28912925911739539&reply_comment_id=28932811376417659) |
| 36 | Before a booking exists, a new booking request with another date, time or package ends the agreement; a costume-only change keeps it. | R2 | [question](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28912925911739539) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28912925911739539&reply_comment_id=28932811376417659) |
| 37 | One live attempt per booking and payment type, also across gateways (409 with the deadline); a verified failure allows a new one; closing the tab is not a failure. | R8 | No post URL: answered in the team chat on 08/12/2026; question and answer quoted in `docs/team/PO-DECISIONS.md` |
| 38 | A paid deposit whose slot is taken: the booking stays `Chờ cọc 30%`, shows the amount received and that the studio will reschedule; no second deposit. | R4 | No post URL: answered in the team chat on 08/12/2026; question and answer quoted in `docs/team/PO-DECISIONS.md` |
| 39 | A late receipt is shown in the Admin booking detail with its amount and the refund note; it is never counted as paid. | R8, F10 | No post URL: answered in the team chat on 08/12/2026; question and answer quoted in `docs/team/PO-DECISIONS.md` |

<a id="not-done"></a>

## 10. Not done

Status on 19 December 2026, with the first three rows added on 28 December; the final walk by hand on `main` `708b6760` is in the row *Final walk by hand*. The 16 December baseline was `main` `2202eb9d`. The V6 walk used `2bb28171`, followed by #107 at `686d4eb9`. The [#108 checks](checks/pa4-v6-pr108-20261217/README.md) used the same application code as `686d4eb9` in a separate environment.

| Item | Owner | State |
| --- | --- | --- |
| A booking moved from time A to B and back to A, with both reminder e-mails already sent | Vy | **Fixed after the PA#5 hand-in (30 December 2026) in `27f741d2`; the tag `final` does not have it.** A new reminder is added when the latest one names another time (test in `server/test/shared-reminder-regressions.test.js`). *Before the fix, as written on 28 December:* No new e-mail goes out on the way back, so the last e-mail the customer has names B. This differs from PO 30 (a customer already reminded gets one more e-mail for the new time); PO 31 does not prevent it, as it only forbids sending the same reminder twice. `scheduleReminders` in `server/src/services/reminder-schedule.js` finds the sent reminder of A and adds none. Found by Vy's work on [#119](https://github.com/hnatzdzy/grad-studio/pull/119) and confirmed in Yến's review there. Claude Code ran it again for Vy on 28 December 2026 on `main` `0d453b40` with GS-1024 and a mailer that only records: one e-mail for A (24/10), one for B (25/10), none on the way back. The behaviour is older than #119 and rare: it takes two reschedules, each after its e-mail went out. It stays as it is for the hand-in, because the [team's JPEG review decision](docs/team/KE-HOACH.md#pa5-jpeg-review-decision) allows one fault-fix pull request by Vy, and #119 was that one. |
| Session ended with two tabs open | Vy | **Fixed after the PA#5 hand-in (30 and 31 December 2026) in `22669df7` and `61ac0fcb`; the tag `final` does not have it.** A 401 on a call without a token ends the session of that tab too. If the user pressed Đăng xuất in the other tab, this one goes to sign-in without the expiry message and without `?next=`; Hằng found that case in the review of [#122](https://github.com/hnatzdzy/grad-studio/pull/122). Tested in `client/test/session-expired.test.mjs` and `client/test/session-state.test.mjs`, and in headless Chrome with two tabs. *Before the fix, as written on 28 December:* The first tab goes to the sign-in page with its message. The second keeps its screen with "Bạn cần đăng nhập.", and Thử lại does nothing useful until the page is reloaded; the reload leads to sign-in and back. The first tab has removed the shared token, so the second calls without one and `refuseToken` in `client/src/api/tokenStore.js` ignores the 401. Found by Yến in the review of [#119](https://github.com/hnatzdzy/grad-studio/pull/119#pullrequestreview-6527393756). Claude Code repeated it for Vy on 28 December 2026 on `main` `0d453b40`: Linh in two tabs of headless Chrome, Express restarted with another `JWT_SECRET`. |
| Đăng xuất in a second tab did not sign out the tab where the user signed in | Vy | **Fixed after the PA#5 hand-in (31 December 2026) in `9c88b327` and `632b6137`; the tag `final` does not have it.** The token is kept in the memory of a tab only when the browser cannot store it in `localStorage`, so Đăng xuất in one tab reaches the others, and they leave their protected screen at once through the browser's `storage` event. **Limit:** in a browser that blocks `localStorage`, each tab has its own session. Tested in `client/test/session-state.test.mjs`, `client/test/other-tab.test.mjs` and in headless Chrome with two tabs. *Before the fix:* the tab that signed in kept its own copy and went on with it until it was reloaded or closed. Seen by Claude Code for Vy on 31 December 2026 at `61ac0fcb`: Linh signed in in tab 1, signed out in tab 2, and tab 1 still opened `/chat`. |
| Another account signed in in a second tab: the first tab kept the screens of the earlier user | Vy | **Fixed after the PA#5 hand-in (1 January 2027) in `314f3c52`; the tag `final` does not have it.** All tabs of one browser share one session. When another tab stores a new token, this tab asks `GET /api/auth/me` again and shows that account, or the "no access" screen when the role does not fit; a late answer about the older token is ignored. Found by Hằng in the review of [#122](https://github.com/hnatzdzy/grad-studio/pull/122). Tested in `client/test/other-tab.test.mjs`, `client/test/session-state.test.mjs` and in headless Chrome with two tabs. **Limit:** text being typed in the first tab is lost. Two accounts at the same time need two browsers, or a private window. *Before the fix:* the first tab still showed Linh while its calls carried the Admin's token. |
| Two parts of #119 without an automated test | Vy | The `22P05` case in `server/src/middleware/error.js` (NUL inside a JSON value) and the `onSessionRefused` listener in `client/src/auth/AuthContext.jsx`. With each one removed in a copy, `nul-text.test.js` still passes 7/7 and the client tests 17/17 (Claude Code for Vy, 28 December 2026). In the review of #119, Claude Code tried both for Yến, and they worked. **Update (31 December 2026):** the rule of that listener is now `refusedState` in `client/src/auth/sessionState.js`, tested in `client/test/session-state.test.mjs` (without the visitor rule 1 of 23 client tests fails). That `AuthContext.jsx` registers it still has no automated test, nor has the `22P05` case. |
| PA#4 contract example `gallery.md:443` (`GET /api/previews/ph-GS-1020-001`) | Vy | **The course checker without `--strict-values` passes it; only the strict mode fails it.** Run on 15 December 2026, branch `vy/pa4-fixes` at `38614adf` (server, contract, seed and checker identical to `main` `0f00df61`), Node 24.12.0, PostgreSQL 17 in Docker, a database of its own seeded fresh before each run, `APP_NOW=2026-10-23T14:00`: `node docs/requires/contract-check.mjs --base http://127.0.0.1:3112 --only gallery.md` gives **18/18, exit 0**, with the line `PASS gallery.md:443 … → 200` and the note `the example shows no body, the answer has …` (the course README: an answer that is not JSON and shows no body has only its status compared). The same command with `--strict-values`, after seeding again, gives **17/18, exit 1**: `FAIL gallery.md:443 … → 200`, `value: the example shows no body, the answer has …`. That is also what CI reports, since `checks/run-server-contract.mjs` uses the strict mode. On this branch at `cee3e355`: [push 49539889740](https://github.com/hnatzdzy/grad-studio/actions/runs/49539889740) and [pull request 49539897517](https://github.com/hnatzdzy/grad-studio/actions/runs/49539897517), gates and client build pass, server tests 721/721 (0 fail, 0 skip), PA#4 contract 17/18 files and 206/207 examples, the one failure `gallery.md:443`, backend job FAIL; Yến's review records the same for `25f1696e` ([49501179449](https://github.com/hnatzdzy/grad-studio/actions/runs/49501179449), [49501186814](https://github.com/hnatzdzy/grad-studio/actions/runs/49501186814)). A later head needs its own run. The answer itself, read with `curl` as Linh and as Tuấn: `200`, `Content-Type: image/jpeg`, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `Content-Length: 51139`; the bytes start `FF D8 FF` and end `FF D9`, and their SHA-256 `f4cace54…0d4c821f` equals that of `mock/data/previews/ph-GS-1020-001.jpg`, which the seed copies. Checker (git blob `803f58ab`, added as received in `84b9c79c`), runner, workflow, seed and contract unchanged. Backend CI remains FAIL. [AGENTS.md §7](AGENTS.md#7-git) allows a verified JPEG-only exception for merge decisions until 22:00 on 23 December 2026 (UTC+7) or earlier course guidance |
| `npm test` may exceed the 300 s limit of the marking run | Vy, with the owners of the slow files | **Option (a) done in `710d8f0f`; the risk is smaller, not closed.** Measured on 15 December 2026 by Claude Code for Vy, on Vy's laptop in the rubric's setup: `node:22-slim` (Node 22.23.5) with `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`, beside `postgres:17` on a Docker network created with `--internal`, a new empty database for every run, the whole repository at the commit (`git archive`), `npm ci --ignore-scripts`, then `npm test`. Before, at `d7ef4518`: **300.1, 274.4 and 269.3 s** (mean 281.3 s); after, at `710d8f0f`: **251.4, 214.3 and 215.1 s** (mean 226.9 s); 721/721, 0 fail, 0 skip, 0 todo in all six runs, which alternated before and after. The change: `seed()` in `server/db/seed/index.js` keeps the promise of its one `bcrypt.hash(DEMO_PASSWORD, 10)` for the rest of the process, so `npm run seed` (one seed per process) is unchanged and a test file that reseeds before every test hashes once instead of once per test; cost 10 and a random salt stay, and no test, helper or assertion changed (`git diff d7ef4518 710d8f0f -- server/test` is empty). The laptop's own load makes runs vary by up to 37 s, so the marking machine may still be slower; option (b) was deferred, (c) and (d) are not done. **Earlier figures:** The rubric stops `npm test` after 5 minutes on one CPU with 1 GB. Yến reported **721/721 in 305.5 s** on an empty database in a `node:22-slim` container with one CPU, 1 GiB and 256 processes (review of PR #100, head `25f1696e`); PR #101 records 341.3 s and 308.9 s. These three figures were measured before option (a). GitHub Actions (two CPUs) took 153.4 s and 168.6 s for `npm test` at `cee3e355` (Node's `duration_ms`; pull request run [49539897517](https://github.com/hnatzdzy/grad-studio/actions/runs/49539897517), push run [49539889740](https://github.com/hnatzdzy/grad-studio/actions/runs/49539889740)); over the 16 runs of `vy/pa4-fixes` on 15 December 2026 it took 110.6–176.9 s before option (a) (`83c2cc88` to `d7ef4518`) and 76.4–106.4 s after it (`b2792a3d` to `7376cd7d`), so CI time varies from run to run and says nothing about the marking machine. On a Windows laptop the documented command of section 2, step 3, took **396.6 s** for 721/721 on 15 December 2026. Measured on 15 December 2026 on a Windows laptop, one file at a time (`node --test <file>`, PostgreSQL 17 in Docker): the slowest files are `R9-reminder-mail` 40.1 s, `bookings-admin` 26.0 s, `staff-jobs` 25.3 s, `R2-PO36-customer-endpoints` 24.6 s, `conversations-admin` 19.4 s, `B5-reviews` 17.4 s, `conversations-customer` 16.4 s, `auth` 14.8 s. **Causes found:** (1) 48 of the 77 test files have a `beforeEach` hook, most of them reseeding before every test (`server/test/helpers/f7.js` and others); one `seed()` took 0.43–0.63 s here, of which `bcrypt.hash(..., 10)` in `server/db/seed/index.js` is about 0.12 s, repeated on every reseed; (2) 62 files start from an empty schema (`seededTestDb`/`resetDb` in `server/test/helpers/db.js`) and apply the 16 migrations again; (3) `runReminders` in `server/test/R9-reminder-mail.test.js` starts `npm run reminders` as a child process about 20 times, and each R9 test takes 1.5–5.8 s on Windows; in the one-CPU container all R9 tests together take 11.5–15.5 s before and 9.0–15.0 s after (a); (4) bcryptjs sign-ins at cost 10 in the auth tests. **Options:** (a) done as above, inside `seed()` rather than in the test helpers, so no test file changes. (b) **[Deferred after review](https://github.com/hnatzdzy/grad-studio/pull/100#issuecomment-7737832404) to keep the real npm command in R9. Original proposal:** in `runReminders` of `server/test/R9-reminder-mail.test.js`, start `process.execPath` with `--env-file-if-exists=.env src/services/reminder-mail.js` (what `npm run reminders` runs) instead of npm, and keep the test `R9 sends GS-1024 to Linh with its time and place exactly when due` on the real `npm run reminders`; every assertion, the SMTP receiver and the child process stay. In the same container ten runs of `npm run reminders` took 4.65 s and ten runs of the node command 1.94 s, so about 0.27 s per call and about 5 s for the 20 calls: small, and not enough alone to reach 240 s in the worst run. (c) reseed only in tests that change data; (d) migrate once per run and restore the seeded state between files instead of rebuilding the schema: not done, not approved. **Measured in V6 final on `main` `2bb28171` (793 tests), by Claude Code for Vy in the same setup: 237.7, 244.6 and 238.8 s by Node, 793/793 each time ([checks/pa4-v6-final-20261216/README.md](checks/pa4-v6-final-20261216/README.md)); the marking machine's speed stays unknown** |
| V6 on the local integration tree | Vy | On 15 December 2026 Claude Code ran the [first V6 checks](checks/pa4-v6-20261215/README.md) for Vy on tree `9446da8b` (`7376cd7d` of #100 + `18a1feac` of #101 + `d027ba28` of #96). Node 22 slim with one CPU, 1 GB and 256 processes on an internal network with PostgreSQL 17 gave 792/792 in 221.0 s, startup in 1.9–2.7 s, 29/29 printed by the API script (G9 limitation below), persistence after restart and API 401 after changing `JWT_SECRET`. On that tree the course checker read nine PA#3-only examples that the runner excluded. It passed 17/19 files without `--strict-values` and 15/19 with it. Before the merge the original checker passed the four affected files in both modes on `70cd5d2c`, and `calendar-sync.md` 8/8 on a local trial merge with `e2b99929` (Claude Code ran the four files for Vy on the edited files later committed as `af038b09`, and for Hằng on `70cd5d2c`; the trial merge with `calendar-sync.md` was run for Hằng only; [review](https://github.com/hnatzdzy/grad-studio/pull/105#pullrequestreview-6365301229)). On 16 December, [PR #105](https://github.com/hnatzdzy/grad-studio/pull/105) merged at `2202eb9d`. The nine examples remain in [the PA#3 set](docs/api/mock/pa3/README.md) only. The [main CI run 49725496802](https://github.com/hnatzdzy/grad-studio/actions/runs/49725496802) passed gates and 792/792 server tests. Backend failed with 18/19 strict contract files passing. The only mismatch was the JPEG body at `gallery.md:443` (HTTP 200). The full V6 run on the submission revision is still pending. **Not checked on that tree:** the walk of G1–G11 in the browser, a real VNPay or ZaloPay payment, and the 401 walk in the browser. Vy's ZaloPay sandbox deposit of 14 December (GS-1025, 540 000 đ) was made on the earlier 5173 demo and is kept as separate evidence ([`zalopay-manual-20261214.md`](checks/pa4-v6-20261215/zalopay-manual-20261214.md)) |
| [V6 on main before #107](checks/pa4-v6-final-20261216/README.md) | Vy | On 16–17 December, Claude Code for Vy ran step 1 on `2bb28171`. Server 793/793 three times (timings above), startup in 1.9–2.8 s, original checker 19/19 files by default and 18/19 strict (JPEG only). The API script printed 29/29. Data persisted after restart, then a new `JWT_SECRET` caused 401 for the old token. Codex for Vy walked G1–G11 in headless Chrome at port 4173. G1 was partial (no reviews). On GS-1024, one VNPay sandbox cancel preceded the 540 000 đ deposit. The reminders command sent one email to Mailpit and the reminder appeared in the account. Tuấn uploaded 31 previews, S4 covered `ph-GS-1024-031`, Linh chose 30, paid 1 260 000 đ via VNPay and used Nhận ảnh. Codex also checked the browser 401 after changing the secret. Claude Code read the payments and booking back from `v6f_ui`. Vy inspected the screenshots, repeated parts by hand and checked the 13 errors Codex found. [#107](checks/pa4-v6-ui-fixes-20261217/README.md) addressed them. Its merge `686d4eb9` has CI but no repeat of this full run. ZaloPay, real phone, real zoom, screen reader and W3C remain unchecked here. |
| [V6 API replay on #108](checks/pa4-v6-pr108-20261217/README.md) | Yến | Both historical 29/29 counts accepted HTTP 200 with an empty G9 limit. Codex for Yến verified `gallery.photoLimit` of 10 for GS-1020 and 30 for GS-1024, GS-1020 JPEG bytes and permissions at `0edb9b59`. GS-1025 persisted after restart and the old token got 401 after a secret change. On `a653e397` the server passed 795/795 in 252.5 s by Node. The course checker passed 19/19 files in default mode and failed in strict mode at 18/19 (JPEG only). No sandbox or browser replay. |
| [Rubric check of the candidate](checks/pa4-rubric-check-20261218/README.md) | Vy | On 17–18 December, Claude Code for Vy, in the rubric's setup (one CPU, 1 GB, internal network, empty databases). On `686d4eb9`: every endpoint given missing, wrong-type, too-long and huge fields, unknown fields, broken JSON and missing IDs, 189 OK, 0 FAIL, no 500; the tests of each of R1–R9 and S1–S5 fail at the commit that first added them (14/14 ids). On `5cc01140` (`vy/pa4-pre-v7`): §5 above with the course checker 14/14 checks, 80/80 examples by default (strict: R9, whose `npm run reminders` blocks the checker does not run, and the S5 JPEG body); every `docs/api/` file 19/19 by default, 18/19 strict (`gallery.md:443`); edited tokens 401 and a registered `role` refused; seeding twice 35 tables, 216 rows, no difference; server 795/795 in 230.8 s, then, after the seed's inserts were batched (`1b7661dc`, the same data, checked by a dump of every table), 797/797 in 203 s and 180 s. [Not weakened](checks/pa4-not-weakened-20261217/README.md): every changed test file in its first form on the final code, no weakened test; the missing `## Changes` line for Admin notification reads was added on 18 December (`6f9f5f3e`). The seed gained GS-1019, Phúc's completed and reviewed booking, so G1 shows a review on a fresh seed (`ec13256c` contract, `9b726a02` tests, `5cc01140` seed); not yet walked in the browser. On 18 December: every `## Changes` line since PA#3 checked and six missing ones added late (`6f9f5f3e`, `6ac49363`, `7304f297`); two more for the rule changes behind changed test assertions (`2ebd08b3`); R9's cancellation case continues from its first case (`314c4fe2`). On 19 December, on the final revision `dc46c1bb` (GS-1019's reminder and Hằng's GS-1019 gallery merged): server 810/810 twice in 184 s; §5 14/14 checks, 80/80 examples by default; every `docs/api/` file 19/19 by default, 18/19 strict (`gallery.md:444`); seeding twice 35 tables, 225 rows, no difference; the not-weakened replay finds the same 68 failures in 22 files, none new; 66 contract changes since PA#3, 57 with their line in the same commit. Vy has not repeated these checks. |
| [Final walk by hand](checks/pa4-final-walk-20261219/README.md) | Vy | On 19 December 2026, on `main` `708b6760`, in the rubric's setup (Claude Code set it up for Vy and read the database after each report). Vy walked G1–G11 in a browser on port 4173. GS-1025 went from request to `Hoàn thành` (VNPay deposit; a VNPay cancel; a ZaloPay attempt cancelled, then expired at its deadline; the 70% by VNPay; editing reported; final link; Nhận ảnh). GS-1024 got its 540 000 đ deposit, one reminder mail in Mailpit, 31 previews and 30 chosen. Superadmin created an admin and saved the settings. The data persisted after a restart without seed. With a new `JWT_SECRET` the old session reached the sign-in page with "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." Not done: a download from the final link, a completed ZaloPay payment. |
| Payments through the sandbox | Vy | Vy reported the ZaloPay QR and VNPay card paths working on 10 December. V6 on `2bb28171` covers the VNPay cancel and both payments. No replay of a genuine signed return or ZaloPay order was recorded there. Offline tests sign with a key made for the run (see [R4](#r4), [R8](#r8)). |
| VNPay without IPN | Vy | Confirmation depends on the signed return reaching the customer's browser (section 8, *VNPay limitation*) |
| Google Calendar sync | Vy | [Hằng approved `4586c2bf`](https://github.com/hnatzdzy/grad-studio/pull/96#pullrequestreview-6364941521) and merged [PR #96](https://github.com/hnatzdzy/grad-studio/pull/96) into `main` at `e2b99929`, meeting the [V5 approval condition](docs/team/SUA-PA4-DOT-1.md). The preliminary V6 run used `d027ba28`. [N3b](docs/team/google-calendar-sync.md) is a limitation accepted for PA#4 by Vy and Hằng on 15 December 2026: when a customer shares calendar ownership across accounts, switching accounts can reuse the earlier calendar and update or delete its events; reproduced with fake Google only. **Checked, final revision `4586c2bf` (merged at `e2b99929`):** the whole Calendar flow with a fake Google (the in-process stand-in of the server tests) and a simulated API in the browser check; CI and the independent runs are in [Hằng's approving review](https://github.com/hnatzdzy/grad-studio/pull/96#pullrequestreview-6364941521). **Not checked on that revision:** real Google (OAuth consent, creating, changing and deleting events, revoking, and keeping the Calendar project apart from Google sign-in), calendar ownership on real accounts, a screen reader, real browser zoom and a real phone. Hằng accepted these limits for PA#4 when she approved `4586c2bf`; that approval does not confirm that the real Google flow works, and she asked for a report once the separate Google Cloud project is tried (calendar ownership, and Google sign-in after disconnecting Calendar). **Older manual evidence, kept apart:** on 15 December 2026 Vy reported trying create, change of time and cancel with a real Google account, before the review fixes of that day ([`2026-12-15T08-30-vy-calendar-auto-sync.md`](docs/ai-log/entries/pa4/2026-12-15T08-30-vy-calendar-auto-sync.md); account and booking not recorded), and later, on a separate Cloud project, the same three flows on "the final #96 branch" ([V6 README](checks/pa4-v6-20261215/README.md); SHA not recorded). Neither report names a revision, so neither counts for `4586c2bf`; disconnect, reconnecting without duplicates and Google sign-in after a disconnect were not reported. |
| R2, R7, R9 rows and the reminders text | Yến | **Y1 complete.** Codex, for Yến, verified [R2](#r2) (5/5), [R7](#r7) (6/6) and [R9](#r9) (9/9) on fresh seeds, including six CLI runs and delivery to Mailpit. [Claude Code, for Vy, independently repeated](https://github.com/hnatzdzy/grad-studio/pull/101#pullrequestreview-6351320505) R2, R7 and the R9 account checks before and after cancellation. In the [later review of `18a1feac`](https://github.com/hnatzdzy/grad-studio/pull/101#pullrequestreview-6352501067), Claude Code repeated both cases in Mailpit for Vy. Case A delivered one message with no repeat, and case B delivered none after cancellation. No GS-1024 sandbox payment was made for Y1. |
| R5, R6, S5 rows and section 6 | Hằng | **H1 accepted.** [PR #104](https://github.com/hnatzdzy/grad-studio/pull/104) merged as `f7625971`. On `ededae61`, [independent HTTP checks](https://github.com/hnatzdzy/grad-studio/pull/104#pullrequestreview-6364922211) (sent by Codex for Vy; Claude Code had sent the first set for Hằng) passed for [R5](#r5) (9/9), [R6](#r6) (14/14), [S5](#s5) (11/11) and [preview access](#uploads) (10/10). GS-1020 used a locally signed payment URL and GS-1022 was already paid in the seed. The later V6 walk on `2bb28171` covered the GS-1024 sandbox deposit and S4 preview access, as recorded above. |
| "Written first" check of R7 and R9 | Yến | **Y2 complete.** [Codex, for Yến, replayed both test files](https://github.com/hnatzdzy/grad-studio/pull/101#issuecomment-7732417307). R7 went from 0/16 at `5ddacdc9` to 16/16 at `dfe85f34`. R9 went from 0/8 at `4b125347` to 8/8 at `530fed30`. Each test file was unchanged between its two commits. The original files passed 24/24 on the integrated code. Before option (a), the two local runs Codex made for Yến passed 721/721 in 341.287 s and 308.947 s, both over the 300 s limit. After option (a) (`710d8f0f`), Claude Code measured 251.4, 214.3 and 215.1 s on one CPU for Vy (see [section 10, `npm test` row](#not-done)). In V6 final on `main` `2bb28171`: 237.7, 244.6 and 238.8 s for 793/793 (see the `npm test` row). |

## History

Everything below was written earlier, with its date, and is kept as it was. It may describe trees other than `main`; the sections above are the current description.

### Current scope and evidence (10 December 2026, Vy)

This documentation branch, `vy/backend-docs-refresh`, starts from the published integration tree `7d945ffed266e9f2ed2a0d7e9045bf84a65113a7` ([PR #84](https://github.com/NhatVy177/grad-studio/pull/84)). The main branch inspected is `4239197898bc8e597bc9faee8e18beb17b60e6e7`. These are different releases. Historical results below retain their original date and runner; they do not establish that a later tree passed.

| Vy's part | In main at the inspected SHA | Additional integration work in #84 |
| --- | --- | --- |
| F2 | Sign-in/register, signed JWT, role and active-account guards ([#72](https://github.com/NhatVy177/grad-studio/pull/72)) | Uses the same guards for teammate endpoints |
| F5 | Clash checking, opening hours and resource/time-based suggestion wording ([#73](https://github.com/NhatVy177/grad-studio/pull/73), [#83](https://github.com/NhatVy177/grad-studio/pull/83)) | Called by booking creation, rescheduling and deposit confirmation |
| F7 | Customer bookings, VNPay/ZaloPay checkout and verification, account reminders ([#76](https://github.com/NhatVy177/grad-studio/pull/76)) | PO 37 one-live-attempt guard (`e2af9da`); explicit expiry clocks and migration 010 (`c544f2f`); F9 opt-out of automatic 409 navigation (`0d5e3c1`) |
| F11 | Superadmin accounts, bulk lock/unlock, lock confirmation and settings ([#75](https://github.com/NhatVy177/grad-studio/pull/75)) | Available alongside the integrated customer/staff/Admin APIs |
| Admin bell | GET notifications and per-Admin PUT read receipt, All/Unread filters and mark-all ([#85](https://github.com/NhatVy177/grad-studio/pull/85), merge `4427cc8`) | The focus/navigation follow-up is separate [#87](https://github.com/NhatVy177/grad-studio/pull/87), head `e38834f`; it is in neither inspected main nor this integration tree |
| Shared core and security | PO 36 proposal invalidation and migration 009 ([#82](https://github.com/NhatVy177/grad-studio/pull/82)); F2/F5/F7/F11 security tests | URI-decoding 400 fix, reminder replacement including failed sends, complete customer S4 routes and separate PA#3/PA#4 runners from [#80](https://github.com/NhatVy177/grad-studio/pull/80) and teammate integration |

Fresh setup and HTTP diagnostics for this tree are recorded in [checks/backend-docs-20261210/README.md](checks/backend-docs-20261210/README.md). Earlier broad checks have separate sources:

- The one-CPU, 1 GiB benchmark in [#88, commit `e476d06`](https://github.com/NhatVy177/grad-studio/blob/e476d06/checks/pa4-benchmark-20261210/README.md) tested **`7503ebf`**: server 643/643 in 265.770 seconds, root 224/224 separately in 257.321 seconds. It predates the later gallery/staff expiry fix and is not a timing result for `7d945ff`.
- The S4 audit in [#89, commit `e878b4e`](https://github.com/NhatVy177/grad-studio/blob/e878b4e/checks/s4-audit-20261210/README.md) tested **`aeffe7c` plus its seven new coverage cases**: 308/308 across 20 relevant files. Its matrix maps 46 endpoints (42 protected, four public) to concrete tests. Those seven cases are on #89, not yet in this tree or main. The four existing conversation ownership tests now pass with Hằng's API.
- [GitHub Actions run `48585957060`](https://github.com/NhatVy177/grad-studio/actions/runs/48585957060) reports PA#4 **13/14 files**, with the strict binary preview example `gallery.md:443` still failing (older records call it `:442`). The backend job exits nonzero. Do not report whole PA#4 or CI as green from partial tests.

The customer/staff, R2/R7/R9, editing and upload records by Hằng/Yến below remain intact. See the dated owner notes under [Not done](#not-done) before using their earlier local-only wording as current release status. The automated checks above do not establish end-to-end GS-1024 acceptance or a full PA#4 pass. The subsequent human report is recorded separately below.

**Human sandbox update (10 December, Vy's chat confirmation).** Vy confirmed that ZaloPay sandbox QR scanning works and that the VNPay bank-card-entry path works. Source: the quoted user messages in `docs/brief/entries/pa4/2026-12-10T23-51-vy-backend-docs-pr.md`. This supersedes the blanket statement that QR scanning is unavailable for both providers. It is human-reported evidence, not a new sandbox run by the assistant. The tested SHA, payment/booking IDs and final app statuses were not supplied, so this update does not establish every gateway failure/expiry/replay path or full integrated G1–G11 acceptance. It does not claim VNPay QR scanning.

### Integrated status of the customer and staff APIs (tree `6c63ec9`, 9 December 2026)

This section describes branch `hang/pa4-staff-gallery-api` at `6c63ec9`. The sections dated 5–8 December below are earlier snapshots and keep their own results. Nothing in this section was rerun when it was written: every count below is a historical result, with the person or tool that ran it.

**What the tree contains.** Main is integrated at `975f73c`. The head of PR #77 (`89a992c`, Yến's Admin bookings) is merged locally in `4a73a50`. The integration tests and the legacy-extras probe are in `b004b5f`, the K12 `final-link` harness and evidence in `f5f8762`, and the report and log in `1a152f8`. PR #84 on GitHub was still at `9a251cf` when this was written. Its CI result does not cover this tree, and none of the local results below is a CI result.

**Historical results on this tree** ([checks/admin-booking-integration-20261209.md](checks/admin-booking-integration-20261209.md), and the entry `2026-12-09T23-22-hang-admin-booking-integration.md` in `docs/ai-log/entries/pa4/`):

| Who ran it | What | Result |
| --- | --- | --- |
| Claude Code (Claude Opus 5.5), for Hằng | Full server suite on `127.0.0.1:55437/gradstudio_test` | 619/619, 0 skipped or cancelled |
| the same | PA#3 preserved contract on a fresh mock | 162/162 examples, 45/45 endpoints |
| the same | PA#4 strict contract on Express, `UPLOAD_DIR` in a temp folder | 13/14 files; the only failure is `gallery.md:442` (see *Not done*) |
| the same | K12 browser phase `final-link` on the merged client | 40/40; Nu HTML Checker 26.12.9: 0 errors, 0 warnings on 3 documents |
| the same | Migrations after a reset, then again | 13 files applied, then 0 |
| Codex | `npm run check`; both integration files plus the 47 PO36 customer regressions | passed; 60/60 |
| Codex | Stored browser result and the hashes of the rendered HTML against the W3C records | 40/40 recorded; hashes match. Codex did not rerun the browser, Nu, the full suite or the contracts |

PA#4 and PR #84 are **not** ready to merge, and CI is not known to be green: see [Not done](#not-done).

### Contract targets (8 December 2026)

PA#3 uses the preserved complete set in `docs/api/mock/pa3/`, including the mock payment flow and `mode=error` returning 500. Start one fresh mock, then run `node checks/run-mock-contract.mjs --base http://localhost:3001`. Do not restart the mock between its files. Provenance and checksums are in `docs/api/mock/pa3/manifest.json`; snapshot changes require explicit review.

PA#4 uses the current flat `docs/api/*.md`. Milestone scope comments select the appropriate examples; the original course checker is unchanged. The booking mock-error example is PA#3-only, and a normal historical-booking read is the PA#4 200 case. This is Vy's authorized scope clarification, without an Express behavior change. Older dated 8/9 results below describe the earlier contract.

All four conversation S4 tests remain required and now run against Hằng's integrated customer API in #84. The S4 audit linked above verifies their success; they are no longer waiting for missing routes on this tree. A missing route is still a contract failure, never proof of access control.

### Historical F7 and F11 preview (8 December 2026)

This is the earlier preview record, not a server address guaranteed to be running now. F11 and F7 subsequently merged into main in #75 and #76. The booking 8/9 and cross-file mock failures described here were superseded by the milestone-specific examples and runners described above; the remaining complete PA#4 failure is the binary preview check.

`vy/f7-real-payments` now includes main through the merged F11 PR #75. The shared route registry retains authentication, availability, Superadmin accounts/settings, customer bookings, payments and account reminders. The shared header/page gutter changes are included in the same branch. No migration or reseed was needed to restart the existing F7 preview on port 4176; F11 is available there too. The configured APP_NOW remains the rubric's October story time.

Combined verification: format/lint, client build, root tests 224/224 and server tests 204/204 passed; the server suite took about 188 seconds on the local machine while other checks also ran. The unchanged course checker through the approved PA#3 payment overlay answered 162/162 mock examples. Fresh-seed strict Express checks passed admin.md 14/14, payments.md 7/7 and reminders.md 3/3. bookings-customer.md remains 8/9: its retained `GET /api/bookings/GS-1020?mode=error` example expects 500 but Express returns a normal 200. Vy previously chose to keep and report this discrepancy; it is not counted as passing.

Three integrated Chromium groups at 360/768/1280 exercised the F7 headings and both configured payment options, cancelled the choice without creating a payment, and checked F11 account lock confirmation/cancellation and settings. The payment-option and Admin-status mutations were blocked by the temporary smoke harness so it could prove that these cancellation paths sent no request. The existing demo data was preserved.

Human completion of a sandbox QR payment remains unverified. These preview checks did not perform a new gateway charge. Catalogue/gallery were not part of that preview; they are present in the current #84 integration. The F7/shared-frame PR #76 has since merged; no further F7 PR is being requested by this historical record.

### F11 Express implementation (7 December 2026)

Branch `vy/f11-superadmin-api` implements five `docs/api/admin.md` endpoints: GET/POST `/api/admin/accounts`, PATCH `/api/admin/accounts/status` and GET/PUT `/api/admin/settings`. Each route authenticates JWT and requires Superadmin before validating endpoint inputs. Guards are scoped to F11 paths so future Admin booking routes are not intercepted.

Accounts are stored in users with role admin, active status and a bcryptjs hash. Case-insensitive duplicate email races are caught by the existing database unique index and return the contracted email field error. Responses explicitly select public account fields, never a password/hash. Newly created Admins can sign in immediately and still cannot access Superadmin settings.

Settings writes are a single atomic parameterized UPDATE of the existing settings row. Both complete legacy weekday/weekend and seven-day open/closed shapes are accepted. `reminderLeadHours` and `reminderSendWindow` keep their existing names and database columns for R9; omitting a sending window preserves it. Existing reminders are not rewritten. Account creation, status and settings survive rebuilding the HTTP application against the same database. No dependency, migration or seed change was needed.

Bulk status updates accept 1–100 distinct Admin IDs and are atomic: an unknown or non-Admin target rejects the entire request. Repeating the same status is safe. Existing authentication middleware checks database status on every request, so locking an Admin also denies their previously issued tokens. React offers visible-list checkboxes, bulk lock/unlock controls above the list, right-aligned filters and per-row actions on hover or keyboard focus; mobile actions stay visible. Success reloads API data; failure retains selection and displays the API error. Changing the search or filter clears selection. The mock serves the same endpoint.

Verification before integration: full server tests 149/149, strict F11 contract 14/14, mock contract 160/160 and root tests 224/224 passed, as did format/lint and client build. With Vy's approval, the new GET-with-body test uses node:http to send its actual request and retains the expected 400; the shared helper is unchanged. Six initial Chromium groups exercised account creation/settings at 360/768/1280. Six further groups verified bulk and row actions at those widths, real pointer hover and keyboard focus, failed PATCH selection retention, browser-injected loading/error/empty responses with retry, basic accessibility-tree landmarks/heading, and no horizontal overflow. This is not a complete accessibility or W3C audit. The isolated F11 demo at localhost:4177 has separate data from F7. F11 was merged in PR #75; combined F7/F11 verification is recorded above.

### Admin bell (Vy)

`GET /api/admin/notifications` requires the **admin** role, including for Superadmin (403). `server/src/repositories/admin-notifications.js` derives the feed from PostgreSQL in one query, including `editingCompleted`; `services/admin-notifications.js` formats messages and sorts by descending `at`, then stable ascending ID. Opening the bell only reads. Clicking a notice calls `PUT /api/admin/notifications/{id}/read`; migration 011 keys the first read by `(admin_id, notification_id)`, so Thảo and Khôi do not share read state. A repeat preserves the first timestamp; an unknown ID is 404. The current unread list can be marked through the existing individual PUTs; there is no separate bulk endpoint. All/Unread filters and counts are client views of the same feed. Stable conversation/preview IDs mean a later message or extra upload does not automatically create a new unread event.

The contract contains complete examples in [notifications-admin.md](docs/api/notifications-admin.md), including 401/403, fresh-seed feed and repeat reads. `server/test/admin-notifications.test.js` covers the Admin-only feed, stable ordering/IDs, editing event and per-Admin durable/idempotent read; this task reran those cases as part of the focused evidence linked above. The missing-focus and failed-read-navigation fixes remain on #87; do not describe them as released in main.

<a id="customer-staff-apis"></a>

### Customer and staff APIs (Hằng)

The contract of each resource is the reference; this is a map into the code. Paths are under `server/src/`.

| Feature | Endpoints (contract) | Who | Route → service → repository |
| --- | --- | --- | --- |
| F1 Catalogue | `GET /api/catalogue`, `GET /api/catalogue/packages/{packageId}` ([catalogue.md](docs/api/catalogue.md)) | public | `routes/catalogue.js` → `services/catalogue.js` (`getCatalogue`, `getPackage`) → `repositories/catalogue.js` |
| F3, F6 Customer conversations | `GET /api/conversations`, `GET /api/conversations/{conversationId}`, `POST /api/conversations/messages`, `POST /api/conversations/{conversationId}/proposal-answers` ([conversations-customer.md](docs/api/conversations-customer.md)) | customer | `routes/conversations-customer.js` → `services/conversations-customer.js` (`sendMessage`, `answer`), which calls Vy's `invalidateProposalForRequest` and `answerProposal` in `services/conversation-core.js` → `repositories/conversations-customer.js` |
| F9 Gallery, choice, Nhận ảnh | `GET /api/bookings/{code}/gallery`, `PUT /api/bookings/{code}/selection`, `POST /api/bookings/{code}/receive`, `GET /api/previews/{photoId}` ([gallery.md](docs/api/gallery.md)) | customer; previews also staff | `routes/gallery.js` → `services/gallery.js` (`saveSelection`, `receive`, `readPreview`) and `services/gallery-state.js` (`loadState`) → `repositories/gallery.js` |
| F8 Staff jobs, editing, upload | `GET /api/staff/jobs`, `GET`/`PATCH /api/staff/jobs/{jobId}`, `POST …/photos`, `PATCH …/editing`, `POST …/editing/report` ([staff-jobs.md](docs/api/staff-jobs.md)) | staff | `routes/staff-jobs.js` → `services/staff-jobs.js` (`setStatus`, `checkUpload`, `addPreview`, `updateEditing`, `report`) → `repositories/staff-jobs.js`, `repositories/gallery.js`; Multer in `middleware/upload.js` |

`server/src/services/costume-extras.js` (`COSTUME_EXTRAS`: `Thuê áo cử nhân`, `Thuê áo dài`) is the one server list of the extras that may change without ending an agreed time (PO 36). The customer request passes it to the shared invalidation; it is never read from a request body.

<a id="clocks-of-the-gallery-and-staff-jobs"></a>

**Clocks of the gallery and staff jobs** (updated 10 December 2026, Vy's policy passed on by Hằng). A remaining payment `Chờ thanh toán` stops counting as live when Vy's `paymentExpired` in `server/src/gateway-deadline.js` says so, the same helper the payment endpoints call: its business `expires_at` against the app clock (`APP_NOW` when set), or its gateway deadline (`gatewayDeadline`: the persisted `gateway_expires_at`, or for a VNPay attempt without it the deadline of its stored checkout URL, recognised only through `vnpayDeadline`'s trusted sandbox origin and path) against the actual time in Node. `remainingPayments` in `repositories/gallery.js` takes that actual time as a parameter; `loadState` in `services/gallery-state.js` captures it right after the booking lock is held on the locking paths (staff `PATCH` of a status, editing and report, preview upload, the selection save and `Nhận ảnh`), so a request that waited for the lock decides with the time it got it, and at the check on read-only paths (gallery `GET`, staff list and detail). The database's `CURRENT_TIMESTAMP` is no longer used for this decision. Reads write nothing: no payment status, receipt, URL or backfilled column; migration 010 still owns the persisted backfill. A malformed or untrusted URL gives no gateway deadline, so the business clock decides. The hold of staff rule 7 (`liveUntil`, its sentence and `details.expiresAt`) names the latest live deadline as the payment side names it, `gatewayDeadline ?? expires_at`; for a real attempt that is its `expiresAt`, for an unbackfilled legacy VNPay attempt its URL deadline, the same instant `POST /api/payments` names in its PO 37 refusal. The payment objects keep their stored `expiresAt`. The settlement rule is unchanged: a gateway result is classified on time or late by the receipt time captured before the transaction and its locks (`services/payments.js`, Vy). Tests: `server/test/gallery-expiry-clock-regression.test.js` (the two regressions, red before the fix), `server/test/gallery-expiry-clock-controls.test.js`, `server/test/gallery-gateway-expiry-boundary.test.js` (explicit actual time), `server/test/gallery-staff-payment-expiry.test.js`. Results and limits: [`checks/expiry-clock-source-fix-20261210.md`](checks/expiry-clock-source-fix-20261210.md). Before 10 December the gallery compared `gateway_expires_at` with the database's `CURRENT_TIMESTAMP` and did not read legacy URLs; that description and its audit stay in [`checks/expiry-clock-regression-audit-20261210.md`](checks/expiry-clock-regression-audit-20261210.md).

### Rules table and examples before the rebuild (15 December 2026)

The R2, R5, R6, R7 and R9 rows and examples as they stood, for Hằng and Yến to check and move into section 5.

| Rule | Enforced in | Failure-case test |
| --- | --- | --- |
| R1 — Clash check by person and room | `checkClash` in `server/src/services/availability.js`: busy blocks and the milestones of bookings in `Đã đặt lịch` only, half-open ranges, items of one request against each other, opening hours, a free time offered. Endpoint `POST /api/availability/check` (`server/src/controllers/availability.js`); booking creation, rescheduling and the deposit re-check call the same function | `server/test/R1-clash.test.js`, and `server/test/availability.test.js` for the function |
| R2 — A booking only after the customer agreed | `create` in `server/src/services/bookings-admin.js`, endpoint `POST /api/admin/bookings`: in one transaction it uses `withBookableProposal` in `server/src/services/conversation-core.js` to hold the conversation lock, refuses a conversation that already has a booking (`409 INVALID_STATUS`), and creates only when the conversation is `Đã chốt lịch` and its **current** proposal is `accepted` (`409 NOT_AGREED` for a pending, declined, replaced or absent proposal). An invalidated current proposal is refused with `409 INVALID_STATUS` and the PO36 reason before `NOT_AGREED`. It copies package, price, photo limit and milestones from that proposal, never from the body; extras currently come from the latest stored request, falling back to the proposal when absent (the legacy-extras finding remains open in [Not done](#not-done)). It rechecks them with `checkClash`, computes the amounts with `depositFor`/`remainingFor`, and stores the staff with `createJobsForBooking` | `server/test/R2-agreement.test.js`: `R2 refuses creation when the proposal is pending / declined / absent and creates only from current agreement`, `R2 two concurrent creates yield one booking and one duplicate refusal`, `R2 cancellation preserves the conversation link and prevents another creation`, `R2 an older acceptance cannot authorize a replacement proposal`, `R2 a conversation that already has a booking is refused with the contract message` |
| R2 / PO 36 — customer side: a changed request ends the agreement | `sendMessage` in `server/src/services/conversations-customer.js`, endpoint `POST /api/conversations/messages`. One transaction takes the customer's routing lock and thread rows (`lockCustomerThreads`: an advisory lock, then the threads `FOR UPDATE`), chooses the receiving thread on the locked rows, and for a `bookingRequest` calls `invalidateProposalForRequest` **before** the message is appended. A material change against the thread's latest stored request (package, preferred start, headcount, shoot type, or adding or removing `Trang điểm` or any other extra not in `COSTUME_EXTRAS`) sets the pending or accepted proposal `invalidated` with its reason; a change of `COSTUME_EXTRAS` only keeps it. A request from a booked or `Hoàn thành` thread goes to the open thread or a new one, never into the booked thread. Any failure rolls back the invalidation and the message together. `answer` refuses an invalidated proposal with `409` and the reason | `server/test/R2-PO36-customer-endpoints.test.js` (47 tests, among them the routing cases and `R2 PO36 customer a failure after the append rolls back the invalidation and the message`); its two race tests use the shared booking guard and SQL, not the Admin endpoint. Real Admin endpoint: `server/test/integration-po36-admin-customer.test.js` (9 tests, below). Vy's helper: `server/test/R2-PO36-proposal-invalidation.test.js` |
| R5 — At most the package's photo count | `saveSelection` in `server/src/services/gallery.js`, endpoint `PUT /api/bookings/{code}/selection`: locks the booking row, accepts only `Đã đặt lịch`, refuses once the 70 % is paid, checks each photo ID and note, and limits the choice to the booking's own `editedPhotos` snapshot (`photoLimitOf`), never the catalogue. A changed choice clears the editor's report | `server/test/R5-photo-choice.test.js`: `R5 eleven for a limit of ten is 422 with details, and the previous choice stays`, `R5 Premium GS-1024: 30 saved, 31 refused; a catalogue change does not move it`, `R5 class booking: 60 saved, 61 refused, also after the catalogue raises the count`, the lock cases `R5 once the remaining is paid the choice is locked: 409, nothing saved, notes too`, `R5 a live payment locks nothing: the choice can still be replaced` |
| R6 / PO 34–37 — The steps after the shoot | `loadState` (`server/src/services/gallery-state.js`) works out paid, live and expired remaining payments; `receive` in `server/src/services/gallery.js`, endpoint `POST /api/bookings/{code}/receive`, locks the booking, lets Vy's `assertTransition(…, 'receive')` decide (70 % paid and the final link stored) and sets the booking and its conversation `Hoàn thành` in one transaction. Staff status changes keep shoot and make-up held at `Hoàn thành` while a remaining payment is live, and the edit job starts only with a saved choice and the 70 % paid (`setStatus` in `server/src/services/staff-jobs.js`). A late receipt stored `Thất bại` (PO 35) never counts as paid. The 70 % itself and its single live attempt (PO 37) are Vy's payment endpoints | `server/test/R6-steps.test.js` (`R6 refused before the 70% is paid, also with the link, a live payment or a late result`, `R6 refused without the final link, even when paid`, `R6 atomic: when the conversation cannot be completed, the booking does not move either`, `R6 the edit job starts only after the 70% is paid (PO 29, 34)`), `server/test/R6-remaining-payment.test.js`, `server/test/staff-jobs.test.js` (rules 7 and 9), `server/test/gallery-staff-payment-expiry.test.js`, `server/test/R6-PO37-remaining-checkout.test.js` (against Vy's payment endpoints) |
| R7 — Rescheduling and cancelling | `reschedule` and `cancel` in `server/src/services/bookings-admin.js`, endpoints `PATCH /api/admin/bookings/{code}/schedule` and `POST /api/admin/bookings/{code}/cancel`. Both lock the booking and check its step with `bookingFacts`/`assertTransition`, then `assertNoLivePayment` refuses while a deposit or remaining attempt that can still settle is live, naming its local expiry (PO 20, 21). A `Chờ thanh toán` attempt with a real gateway deadline locks only while `gateway_expires_at` is still ahead on the actual clock, not on `APP_NOW`; once it has passed, `isExpired` lets the change through and `expirePayments` in `server/src/repositories/bookings-admin.js` stores the attempt as `Thất bại`. A move keeps milestones, people, rooms and lengths (`checkSameShape`), refuses a shoot job `Đang làm` or `Hoàn thành`, and rechecks the new times with `checkClash` excluding the booking itself (`assertSchedulable`): out of hours gives `409 INVALID_STATUS`, a clash `409 SLOT_CLASH` with who is busy and when, and nothing changes. A paid waiting booking is confirmed at the new time (`assignStaff`, `scheduleReminders`); a booked one gets its reminder recomputed. A cancel sets `Đã hủy`, which frees people and room because only `Đã đặt lịch` holds a slot, and drops the unsent reminder; jobs, payments and the conversation link stay | `server/test/R7-change-cancel.test.js`: `R7 a clash at the proposed time names Mai and the busy interval and preserves the booking`, `R7 moving into another appointment succeeds while it awaits deposit and clashes once booked`, `R7 cancelling releases both staff and the room and keeps jobs, payment and conversation`, `R7 a paid deposit confirms the new slot once and moves the unsent reminder`, `R7 moving a booked appointment keeps its sent reminder and uses the current lead hours`, `R7 reschedule / cancel locks a live deposit / remaining until its local expiry`, `R7 outside-hours moves identify the interval and hours and allow an in-hours past date`, `R7 a shoot marked Đang làm / Hoàn thành prevents rescheduling`, `R7 a booking marked Đã hủy / Hoàn thành refuses a move and a cancellation`, `R7 reschedule / cancel ignores an abandoned attempt when the deposit is already paid`; `server/test/R7-gateway-expiry.test.js`: `R7 reschedule is allowed once a real gateway deadline has passed`, `R7 cancel is allowed once a real gateway deadline has passed`, `R7 reschedule stays locked while the real gateway deadline is ahead`, `R7 cancel stays locked while the real gateway deadline is ahead` |
| R9 — Reminder e-mails | `sendReminders` in `server/src/services/reminder-mail.js` via `npm run reminders`. Sends due current reminders through SMTP, persists success or failure, retries failures and excludes cancelled bookings | `server/test/R9-reminder-mail.test.js` |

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

#### R2/PO 36, R5 and R6: locks and failure cases

- **Request against booking.** The customer request takes the customer's advisory lock and thread rows; `POST /api/admin/bookings` (Yến) locks the conversation row in `withBookableProposal` and reads the current proposal again under that lock. Whichever commits first decides:
  - the request first: the proposal is `invalidated` before the request's message is appended, and the Admin booking is refused `409 INVALID_STATUS` with `Khách đã gửi yêu cầu đổi giờ`; no booking is created and the conversation is `Đang tư vấn`;
  - the booking first: the request is routed again on rows read anew, so it goes to a new thread (`Chưa trả lời`, no proposal); the booked thread, its proposals and messages are not changed, and the booking keeps the accepted proposal's snapshot.
- **Costume-only changes** keep the proposal `accepted` with no `invalidationReason`. Booking creation then uses the time, price, photos and make-up of the proposal, with the latest costumes.
- **Selection against payment.** `saveSelection` and the payment confirmation both lock the booking row. A remaining attempt that is only `Chờ thanh toán` locks nothing: the choice can still be replaced. Once a confirmation records `Đã thanh toán`, a later save is `409 INVALID_STATUS` `Bạn đã thanh toán 70%, danh sách ảnh đã khóa.`, and the paid choice stays.
- **Nhận ảnh** is the only step that completes a booking from the customer side: the 70 % paid and the final link stored, then booking and conversation become `Hoàn thành` together, or neither does.

**Integration tests on the real endpoints** (added in `b004b5f`). Both run against production routes only; SQL is used only as named setup or control (a test trigger that holds one transaction on an advisory lock so the order is proven by lock waits in `pg_stat_activity`, the helpers' booked state, and the edit job's `Hoàn thành`). Triggers and functions are dropped in `finally`. Payments are confirmed with a test-signed VNPay return from `server/test/helpers/f7.js`; no gateway is called.

| File | What it proves |
| --- | --- |
| `server/test/integration-po36-admin-customer.test.js` (9) | Both race orders between `POST /api/conversations/messages` and `POST /api/admin/bookings`; four costume add/remove cases; two `Trang điểm` changes that invalidate; booking after a new proposal is accepted again |
| `server/test/integration-selection-payment-final-link.test.js` (4) | Pending attempt does not lock, a confirmed one does; both race orders between the save and the signed 70 % confirmation; `PUT /api/admin/bookings/{code}/final-link` refused before the 70 % and while the edit job is open, accepted after it, then `POST …/receive`, a second read and the Admin detail agree, and a later PUT is `409` |

The earlier races in `server/test/R2-PO36-customer-endpoints.test.js` use the production customer endpoint against the shared booking guard plus a SQL insert. `server/test/R2-PO36-proposal-invalidation.test.js` instead exercises the shared operations through test-only HTTP adapters and SQL. Both stay as regressions; neither establishes the production Admin booking endpoint race.

**Checking F9/K12 by hand.** Follow [checks/f9-browser-acceptance-20261209.md](checks/f9-browser-acceptance-20261209.md) and the final-link part of [checks/admin-booking-integration-20261209.md](checks/admin-booking-integration-20261209.md). `node --env-file=server/.env checks/f9-payment-ui.express-setup.mjs <absolute upload dir> <stage>` **erases** the test database and prepares GS-1020:

| Stage | Setup (not product path) | Then, through the real API |
| --- | --- | --- |
| `unpaid` | seed, saved choice of three photos, booking `Đã đặt lịch` (test helpers) | the gallery and preview reads of K11/K12 before the 70 % |
| `paid-link` | the same, plus a paid remaining row and an example final link (`setBookingState`) | `POST …/receive` (Nhận ảnh) |
| `paid-edited` | the paid remaining row (`setBookingState`) and the edit job `Hoàn thành` (one SQL update), no link | `PUT /api/admin/bookings/GS-1020/final-link` as Thảo, then `POST …/receive` |

The paid row of `paid-link` and `paid-edited` is helper data, and the signed return in the server tests is a test signature: neither is a gateway payment. The staff endpoint completing the edit job is not part of this acceptance. Start Express with `UPLOAD_DIR` set to the same absolute folder and `APP_NOW=2026-10-23T14:00`, then run `checks/f9-payment-ui.browser.mjs --mode acceptance --phase <unpaid|paid-link|final-link>` as the report shows. The recorded artifacts are in `checks/f9-payment-ui/acceptance-*/`.

### Security table before the rebuild (15 December 2026)

**Vy's current coverage.** The S4 audit linked at the top maps every protected endpoint to missing-authentication, wrong-role, foreign-owner (where applicable) and legitimate-success checks. In particular, `auth.test.js` and `require-auth.test.js` cover altered/expired/wrong-secret/unsigned tokens, token-role mismatch and locked/deleted users; `f7-api.test.js` covers booking/payment ownership; `admin.test.js` and `admin-status.test.js` cover Superadmin boundaries and atomic account changes. `S1-injection.test.js`, `S2-secret.test.js` and `S3-cors.test.js` cover the three shared security flaws. Undecodable route parameters such as `/api/bookings/%ZZ` are `400 VALIDATION_FAILED` on the integration tree (`bf8da48`, `server/src/middleware/error.js`); no raw Express 500 is intended for this invalid URL. The setup smoke reran this request and the focused tests listed in its report. These statements do not substitute for Hằng's S5 file-content/upload tests below. The dated S2 history search is historical evidence, not a fresh full-history secret audit.

| Flaw | Fix | Test |
| --- | --- | --- |
| S1 — A query built from strings | Every query in `server/src/` and `server/db/` takes request data as `$n` parameters (`server/src/repositories/`); no SQL is a template string with request data or joined with `+`. Sign-in fields, and the `resources`, `start` and `end` of the clash check, are checked against their form first, so injection strings and `{"$ne": null}` are refused by validation; a query parameter other than `mode` is refused on the availability endpoints | `server/test/S1-injection.test.js` (sign-in and the clash check so far; each search, filter and sort parameter adds its cases there) |
| S2 — A secret in the code | `server/src/config.js` is the only module that reads `process.env`; without `JWT_SECRET` the server prints a message and exits with 1; no fallback value. `.env` and `marking.env` are in `.gitignore`; `.env.example` has placeholders only. Tests sign with `JWT_SECRET` from the environment or a random key made for the run; CI makes one per run | `server/test/S2-secret.test.js`, `server/test/config.test.js` |
| S3 — `cors()` open to every origin | No CORS by default (the Vite proxy needs none). `server/src/middleware/cors.js` answers with `Access-Control-Allow-Origin` only for the one origin in `CORS_ORIGIN`, by name; never `*`, never an echo. No `cors` package | `server/test/S3-cors.test.js` |
| S4 — Another user's data (customer and staff APIs) | Role in middleware before any handler (`requireAuth`, `requireRole('customer')` on conversations and gallery routes, `requireRole('staff')` on staff jobs). Then ownership in the service before reading or writing: `ownThread` (`services/conversations-customer.js`) for a conversation, `ownedState` (`services/gallery.js`) for a booking's gallery, `ownJob` (`services/staff-jobs.js`) for a job assigned to the caller. A preview is read only by the booking's customer or its shoot or edit assignee; anyone else gets the same `404` as a missing photo | `server/test/S4-ownership.test.js` (4 conversation tests), `R5 only the owning customer: 401, 403 for staff and Admin and another customer, 404, 400` (`R5-photo-choice.test.js`), `R6 who may press it: 401, 403 role and owner, 404, 400 for a code or a body field` (`R6-steps.test.js`), the who-and-which-job cases of `server/test/staff-jobs.test.js` |
| S5 — Upload | `previewUpload` in `server/src/middleware/upload.js`: Multer in memory, one file, at most 2 MiB (`413 FILE_TOO_LARGE`), type from the first bytes only (JPEG or PNG), client name and declared type ignored, unknown fields refused. `checkUpload` checks role, owner, shoot job and booking state **before** the body is read; `addPreview` checks again with the booking locked, writes a random UUID name into `UPLOAD_DIR` and removes the file if the transaction fails. `readPreview` answers only the stored content type and refuses a stored name that is not a bare file name | `server/test/S5-upload.test.js`: `S5 HTML sent as a JPEG is refused by its first bytes`, `S5 one byte over the limit is 413 with details`, `S5 exactly 2 097 152 bytes is accepted`, `S5 the file name ../../index.js and a declared text/html type are ignored`, `S5 who may upload, checked before the file: 401, 403 role, 404, 403 owner and job type`, `S5 a token in the query string is not accepted` |

**Editing report (F8).** `PATCH /api/staff/jobs/{jobId}/editing` and `POST …/editing/report` carry the editing `version`: a stale version is `409` and changes nothing. A report is accepted only when every chosen photo is `Đã xong`; it records `reportedAt`, `reportedBy` and an optional hand-off link with its time and author, and `report_version` (migration 100) so a retry with the preceding input version is answered unchanged only while nothing changed after the report. A changed photo choice clears the report; the final link or a cancellation locks editing. Tests: `server/test/staff-jobs.test.js`, `describe('detailed editing: …')`, e.g. `F8 a stale version is 409 and changes nothing`, `F8 report retry: after a due-date-only edit, the preceding input version is stale`.

### F7 notes (Vy)

Core F7 is merged in main through #76 (`6a0a1a1`). Integration #84 adds the PO 37 guard, migration 010 and teammate gallery/staff flows. [checks/f7-real-payments/README.md](checks/f7-real-payments/README.md) is the preserved **5–6 December** record, including its then-unresolved PR/contract/gallery items. Its recorded NCB test-card confirmations do not establish later integration acceptance; the separate human ZaloPay QR/VNPay card report is at the top of this document. Current contract scope is described above; the former booking 8/9 is no longer an open discrepancy on this tree.

| Rule | Enforced in | HTTP failure-case test |
| --- | --- | --- |
| R3 — Server decides money | `server/src/services/payments.js` uses the agreed booking price with `depositFor`/`remainingFor`; request amounts/prices are refused | `server/test/R3-money.test.js` |
| R4 — Deposit reserves only after re-check | `services/payments.js`, `repositories/payments.js`: one transaction locks booking/payment and resource rows, records received money even on a clash, and calls `checkClash`, `assignStaff`, `scheduleReminders` | `server/test/R4-deposit.test.js` |
| R8 — Verified real gateway | `services/gateway.js` verifies sorted encoded HMAC-SHA512 fields, merchant/reference/amount; `services/payments.js` applies once. Unsigned PA#3 outcomes are not accepted by Express | `server/test/R8-gateway.test.js` |
| S4 — F7 ownership only | Role middleware and booking-owner checks before returning or changing data; lists filter by caller | `server/test/f7-api.test.js`; whole-server mapping and added coverage are in the #89 S4 audit cited above |

**Flow.** Start the server and the client preview with the normal `/api` proxy. Sign in as Linh, create a payment, follow `redirectUrl`, select NCB and use the public test card. The browser return page forwards the untouched VNPay query to `POST /api/payments/vnpay/confirm`, then reads the identified payment again. Replay errors contain the owned payment ID, so a network retry can recover by reading, without applying another payment.

**VNPay limitation: no IPN.** This implementation has no server-to-server VNPay IPN endpoint or independent VNPay status-query job. Confirmation depends on the signed return query reaching the customer's authenticated browser and then the confirmation endpoint. If the customer closes the tab after the gateway collects money, loses the return query, or never completes authenticated confirmation, the application may not learn that the gateway collected the money. A later expiry check can mark the attempt `Thất bại` without crediting the booking. That application status does not prove that no money was collected. If a valid result is eventually verified after the deadline, PO 35's late-receipt reconciliation applies; it does not credit the booking automatically. The human report covers VNPay's bank-card path, not VNPay QR or lost-return recovery.

For an eligible remaining payment the same flow uses `type: remaining`, amount 1.260.000đ, and does not complete the booking: Nhận ảnh remains F9. The original NCB sandbox check prepared the completed shoot and saved selection with a test helper. Gallery/staff are now implemented in #84, with separate integration records by Hằng below; their offline test signatures/helper-paid rows do not prove a new real gateway settlement through that whole flow.

**Earlier F7 checks (05/12).** In `server/`, `npm test` runs all tests offline with a separate database; the earlier full run was 166/166, 78.1 s on Windows Node 24.12.0 and PostgreSQL 17.12. Root mock/log tests were 224/224. Native Windows Node 24 sometimes aborted after the payment contract checker printed 5/5; unchanged checker in a Linux Node 22 container exited 0 with payments 5/5 and reminders 3/3. Customer booking examples were 8/9 because Vy chose to retain the `mode=error` example. Whole mock examples were 129/151 after that contract transition.

**Provider policy verification (07/12).** Full Express suite: 193/193, 134.4 s on the isolated test database; root mock/log tests: 224/224. The new provider-policy file passes 11/11, including independent 1200/1800-second lifetimes, continued payment after minute 15, exact stored gateway deadlines, foreign-owner and forged-result refusals, late deposits after a newer attempt paid, late remaining payments and cancelled bookings without booking/photo side effects, replay idempotency and live F7 eligibility after shoot rollback. Strict Express payment contract: 7/7; customer booking contract: 8/9 with only the deliberately retained mode=error example unmet. Approved PA#3 mock overlay: 160/160 on Docker Node 22. Six Chromium groups at 360/768/1280 verify F7 false overrides stale gallery true, while F7 true can open the correct 1.260.000đ remaining-payment picker when gallery is unavailable; no payment was submitted by those browser checks. Check and client build passed. These are automated/controlled checks, not evidence of successful human sandbox QR scanning.

**Final receipt-time verification (07/12).** An additional regression delays database processing past the deadline after a valid return was already verified. Receipt clocks are captured immediately after verification, before reference lookup/transaction waits; the later processing clock cannot reclassify the result as late. This test failed before the fix (409 instead of 200). The final full Express suite passed 194/194 in 131.9 seconds; the existing tests and seed were not edited.

### Reminders text before the rebuild (15 December 2026)

Run the following command in server/ after a deposit or reschedule has created reminders, and whenever due reminders should be delivered.

```sh
npm run reminders
```

The command uses APP_NOW when set and otherwise the real clock. It sends all pending or failed reminders whose send_at has arrived, including overdue reminders, for bookings in Đã đặt lịch at their current earliest milestone. It preserves the scheduler’s stored lead-hour and sending-window calculation. A successful delivery records Đã gửi and sent_at on the same account-channel row. SMTP rejection records Gửi lỗi and the next command retries it. Sent, replaced and cancelled reminders are excluded. Concurrent command runs lock the booking and reminder rows.

Set SMTP_HOST, SMTP_PORT and MAIL_FROM. Set SMTP_USER and SMTP_PASS only when authentication is required. Empty SMTP_USER omits authentication. Port 465 uses implicit TLS; other ports allow ordinary SMTP and opportunistic STARTTLS. Inside the grading Docker network, set SMTP_HOST to the Mailpit hostname. Local Mailpit uses localhost:1025 and shows received messages at http://localhost:8025. The command runs once and exits, so invoke it again when reminders become due.

The original seed already marks its two historical reminders sent and leaves GS-1024 awaiting its deposit. Running the command immediately after seeding sends zero messages. Follow the [R9 check](#r9) to create the due reminder through the booking flow.

SMTP acceptance and the PostgreSQL commit are separate operations. A process or database failure after SMTP acceptance but before the status commit can leave a delivery eligible for retry.

### Not done before the rebuild

#### Current release notes (10 December 2026, Vy)

This branch only refreshes documentation; it neither merges the integration nor resolves its remaining failures. The table below is a preserved **9–10 December historical owner record**, including statements that were true before those commits were pushed. Current deltas, verified against published Git refs and code:

| Item | Current status and owner follow-up |
| --- | --- |
| Mandatory PA#4 strict binary example | Still fails at `gallery.md:443` in the cited CI run; older records use `:442`. The course README allows non-JSON examples without a body, while strict checker code rejects the returned bytes. Keep the real image response and unchanged checker/runner. No course-issued correction or approved marking exception is recorded here. A partial result cannot be called a complete pass |
| CI upload directory | Vy's `6eb01ff` is already integrated and published in #84. Workflow sets and creates a temporary `UPLOAD_DIR`; the Actions run linked at the top now reaches staff-jobs 52/52 and PA#4 13/14. The older “not verified in CI” line no longer describes the published workflow |
| Legacy extras | Yến's `f5c34b2` and test `f9dbc33` are in this integration ancestry. `bookings-admin.js` now imports `COSTUME_EXTRAS` and preserves accepted non-costume extras when applying latest costumes. **Yến:** refresh your R2 description and old open-finding row after final branch integration; this documentation change leaves them intact |
| Gallery/staff expiry | `41376d0`, `9940703`, `499480a` are published in #84. **Hằng:** update your local-only wording and test/CI evidence for the final integrated head. Existing local 650/650 remains attributed to its original runner/tree, not a fresh full-suite run by this task |
| Admin reschedule/cancel expiry | **Yến:** still review `services/bookings-admin.js:isExpired` and `repositories/bookings-admin.js:expirePayments` against the shared clock policy. Source still combines Node actual time and database `CURRENT_TIMESTAMP`, with no trusted legacy URL fallback. No source change or newly reproduced HTTP failure is claimed here |
| Main versus integration | #80/#84 shared fixes and #77/#86 endpoint changes are not merged into inspected main. #87 UI follow-up, #88 benchmark report and #89 added S4 coverage also remain separate PRs. Source is pinned at the top; recheck refs before release |
| Live sandbox/manual acceptance | Vy reports ZaloPay QR and VNPay bank-card access working (see the dated human update). VNPay QR, final app statuses and complete integrated GS-1024 acceptance are not established by that report. Old NCB test-card evidence retains its earlier F7 scope. Supply working private merchant credentials and reproducible sandbox access in the private handoff, not git |

The R9 mail command is already in main via #79. Hằng/Yến retain ownership of their sections and acceptance records; this task has not rewritten them or declared all ten rubric items complete.

#### Local integration note (11 December 2026 09:57, Hằng; corrected 10:16)

The Admin reschedule/cancel rows in the two tables of this section (“still review `services/bookings-admin.js:isExpired` …” and the last sentence of “One clock for gateway deadlines”) describe published #84 at `7d945ff`, before Yến's fix. The local branch `hang/pa4-staff-gallery-api` now contains that fix. These rows are kept as written; this note supersedes them for the local tree only.

- Local merge commits: #77 `c0ce349` in `39035d2`, #89 `8788605` in `04e1268`, #90 `e63351b` in `c03373b`, main `1ace55b` (#87) in `5a9d40d`. They are **not pushed**; published #84 is still `7d945ff`, so its CI does not cover them.
- Yến's source `8a4602e`: `assertNoLivePayment` captures one actual time after the booking lock and passes it to the shared `paymentExpired` for both the decision and `repositories/bookings-admin.js:expirePayments`, which updates the computed IDs instead of comparing with `CURRENT_TIMESTAMP`. A legacy VNPay attempt with `gateway_expires_at = NULL` uses its trusted stored URL through `gatewayDeadline`; the refusal names `gatewayDeadline ?? expires_at`. Tests: `server/test/R7-admin-payment-expiry.test.js` (21 cases).
- Checks on tree `6b80fd3` (Claude Code, local Windows, Node 22.20.0, PostgreSQL 17.11 test database), evidence in [`checks/pa4-integration-20261211/`](checks/pa4-integration-20261211/):
  - ten targeted server files **86/86**;
  - full server suite **FAIL, 679/680**: `R7 Admin cancel deposit persists expiry after waiting across the gateway deadline` failed at `Node actual clock also passed before release` (`R7-admin-payment-expiry.test.js:173`), while the lock was still held and before the Admin request was released. Three later runs of that file passed 21/21. A timing issue in the test setup is suspected but not proven, and no product defect is ruled out. Reported to Yến on #77 (comment `7608524281`);
  - PA#4 strict contract **174/175 examples, 13/14 files**, only `gallery.md:443`, still FAIL;
  - PA#3 normal 162/162, root 224/224, runner 6/7 (Windows signal limitation).
- No real gateway, SMTP or manual GS-1024 acceptance is claimed.

#### Historical owner snapshot

State of tree `6c63ec9` on 9 December 2026. PA#4 and PR #84 are not ready to merge, and no green CI run covers this tree.

| Open item | Owner | State |
| --- | --- | --- |
| Legacy extras in booking creation | Yến | `create` in `server/src/services/bookings-admin.js` copies `latestRequestExtras(...) ?? proposal.extras` whole and does not import `COSTUME_EXTRAS`. A request stored without the PO 36 check (inserted by SQL in `checks/po36-legacy-extras-probe.mjs`) can put non-costume extras on the booking, which then disagrees with its own make-up snapshot. Two cases are recorded in [the integration report](checks/admin-booking-integration-20261209.md). Yến is fixing it; PO 36 is not complete until then, and the green costume tests do not cover this path |
| `UPLOAD_DIR` in CI | Vy | Configured locally: Vy's `6eb01ff` (`vy/ci-pa4-uploads`, head `2f6631a`) is integrated in merge commit `268f260` (10 December 2026). The PA#4 contract step sets `UPLOAD_DIR` to `${{ runner.temp }}/gradstudio-pa4-uploads` and creates it before `checks/run-server-contract.mjs`, which seeds with that folder and passes it to each forked Express. **Not verified in CI:** no GitHub Actions run exists on the integrated tree until it is published and run. Vy's own check was a narrow staff-jobs diagnostic on the published `9a251cf`, not this tree |
| `gallery.md:442` in the PA#4 checker | — | The example of `GET /api/previews/{photoId}` shows no body for binary image bytes, so the strict checker reports a body mismatch. A checker limit, not changed to turn the run green |
| One clock for gateway deadlines | Vy (payments), Hằng (gallery) | **Gallery and staff side committed locally on 10 December 2026:** contract clarification `41376d0`, source and boundary setup `9940703`, extra controls `499480a`. They call `paymentExpired`/`gatewayDeadline` with actual time captured after the booking lock or at a read-only check (see [Clocks](#clocks-of-the-gallery-and-staff-jobs)). Claude's local full server run passed650/650; this fix has not been pushed or verified in GitHub CI. Still open: a real difference between database and Node clocks was not produced in a test (nothing on this path reads the database clock any more); the `Nhận ảnh` lock wait is not exercised (its rule reads only paid, not live); no real pre-`3344ebe` row from a deployed database was examined. Admin reschedule and cancel (Yến) are outside this change: `isExpired` in `services/bookings-admin.js` compares `gateway_expires_at` with Node time, while `expirePayments` in `repositories/bookings-admin.js` writes with the database's `CURRENT_TIMESTAMP`; neither reads a legacy URL |
| Real gateway and manual acceptance | team | The integrated F9 checks do not establish a fresh gateway payment or a manual walk-through of the whole GS-1024 story on Express. Earlier F7 VNPay sandbox evidence is recorded separately in [checks/f7-real-payments/README.md](checks/f7-real-payments/README.md); it does not establish the later gallery/staff integration. In these F9 checks the 70 % is helper data or a test-signed return, and the edit job completion is SQL setup, not the staff endpoint. Human ZaloPay QR completion is not established by these F9 records |

Cancelling is available through Yến's `POST /api/admin/bookings/{code}/cancel` (see R7); `sendReminders` skips bookings not in `Đã đặt lịch` (tested by `R9 sends no mail for a cancelled booking with a due reminder`).

**PA#4 strict contract on [integration PR #84](https://github.com/hnatzdzy/grad-studio/pull/84), 12 December 2026.** The original checker reports `value: the example shows no body, the answer has …` for the JPEG bytes returned by `GET /api/previews/ph-GS-1020-001` (`gallery.md:443`). The example expects HTTP 200 and omits the binary body.

- [Historical run 48737320667](https://github.com/hnatzdzy/grad-studio/actions/runs/48737320667) at `1a01e62` had 680/680 server tests and 13/14 contract files passing. [Yến’s HTTP evidence](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7649791542) covers that revision only.
- [Push run 48970972339](https://github.com/hnatzdzy/grad-studio/actions/runs/48970972339) at `8074641c` had green gates, 680 server tests passing, zero failures or skips and 13/14 contract files passing. [Backend FAIL](https://github.com/hnatzdzy/grad-studio/actions/runs/48970972339/job/150621474087) records HTTP 200 and the JPEG body mismatch. The [manual review procedure](AGENTS.md#7-git) still requires HTTP evidence and independent approval for that exact SHA. This record establishes no calendar result or merge approval.

## Rules moved from AGENTS.md: back end

Moved here word for word from `AGENTS.md` on 20 December 2026, when the rules file was cut to a two-minute read for PA#5 (see `HARNESS.md`, *Rules file timeline*). A reference to "AGENTS.md §n" in an older document means the section of the same number below.

### Former AGENTS.md §6. Back-end rules (PA#4)

- Stack of `server/`: Node 22+, Express, PostgreSQL 17 reached only through `DATABASE_URL`, `jsonwebtoken`, `bcryptjs`, Multer for uploads, e-mail through SMTP, and one payment gateway in its sandbox mode (chosen later; its name and test account go into `BACKEND.md`). Every package must install with `npm ci --ignore-scripts`.
- Sign-in gives a JWT signed with `JWT_SECRET` that expires in 24 hours or less. The role always comes from the token, never from the request body.
- Whenever the server compares a date with today (a reminder that is due, a slot in the past), it reads today from `APP_NOW` when that is set.
- The shared functions and test helpers listed in `docs/team/KE-HOACH.md` §10.2 are changed only by Vy, in Vy's pull request; the other members call them and ask Vy for a change.
- Every business rule (R1–R9) is enforced **by the server**, even when the UI also prevents it. Test the failure case of each rule.
- Every route checks authentication and role in middleware; every query that reads a booking, conversation or gallery also checks it belongs to the caller (or the caller is admin).
- Validate every request body; reject unknown fields. Parameterised SQL only — never build SQL from strings.
- Passwords hashed with `bcryptjs`. JWT secret and SMTP credentials come from `server/.env`, which is never committed (`server/.env.example` is).
- Uploaded files: check the first bytes and the size, store them in the folder named by `UPLOAD_DIR`, outside `server/src/`, under a name the server makes up; never serve a path the client chose, and serve a stored file with an image content type, never as HTML.
- The seed recreates GS-1024 and the demo accounts from scratch with one command.
