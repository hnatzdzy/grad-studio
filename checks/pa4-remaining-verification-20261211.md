# Remaining PA#4 verification and readiness (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md`, committed in `01944cfe89d506a7d979f8a61798ed8c33a3a4a7`. Work by Claude Code (Claude Opus 5.5) for Hằng, one task at a time, in the main workspace, from 10:34 to 11:40 +07. Evidence: [`pa4-remaining-verification-20261211/`](pa4-remaining-verification-20261211/README.md). Companion files: [`pa4-binary-checker-decision-20261211.md`](pa4-binary-checker-decision-20261211.md) and [`pa4-self-assessment-draft-20261211.md`](pa4-self-assessment-draft-20261211.md).

**Nothing was staged, committed or pushed, and nothing was written to GitHub** (no comment, review, PR edit or merge). GitHub was only read (`git ls-remote`, `gh pr view`, `gh api` GET of comments, reviews and runs). No product source, test, fixture, helper, contract, seed, checker, runner, CI file or `docs/requires`/`AGENTS`/root log file was changed. `client/dist/` was not touched. No message was sent to Vy, Yến or the course: the drafts are in §9.

The earlier results quoted below are **read** from committed evidence and keep their original runner and SHA. Only the rows marked *new* were run in this turn.

## 0. Starting state

| | Value |
| --- | --- |
| Branch / HEAD | `hang/pa4-staff-gallery-api` at `01944cf` (the brief commit on top of `34c1001`); tracked tree and index clean; only `client/dist/` untracked (99 files) |
| Tree under test | `git diff 5a9d40d 01944cf` touches only `BACKEND.md` (the dated note), `checks/pa4-integration-20261211*`, two brief files and one AI-LOG entry; no source, test or contract change since the integration tree `6b80fd3` |
| Local vs published | 48 local commits not in `origin/hang/pa4-staff-gallery-api` (`7d945ff`); 0 remote commits missing locally |
| Scratchpad | empty at start: the earlier session's wrapper was gone, so a new one was written (same rules, see the evidence README) |

## 1. Live coordination state (read only)

Read at 10:34 +07 with pagination; nothing was posted.

| Ref | Remote head | Same as the brief's 10:26 snapshot |
| --- | --- | --- |
| #77 `yen/bookings-admin` (OPEN, Draft, base `main`) | `c0ce349` | yes |
| #84 `hang/pa4-staff-gallery-api` (OPEN, Draft, base `main`) | `7d945ff` | yes |
| #88 `vy/pa4-test-benchmark` (OPEN, APPROVED, base `yen/bookings-admin` at `7503ebf`) | `9556f33` | yes |
| #89 `vy/s4-audit` (OPEN, APPROVED) | `8788605` | yes |
| #90 `vy/backend-docs-refresh` (OPEN, APPROVED) | `e63351b` | yes |
| `main` | `1ace55b` | yes |

- **#77:** the last item is Hằng's comment [7608524281](https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7608524281) (03:15:59Z = 10:15:59 +07) about the intermittent R7 Admin case. No reply, review, inline comment or push from Yến since. **Status: waiting.** No reminder drafted (the comment already says what is needed) and the full suite was not rerun.
- **#84:** last activity Hằng's comment 7607490632 (02:19Z) and Vy's review 6284419875 on `7d945ff`; nothing new. CI on the branch: runs `48585957060`, `48585949551` on `7d945ff` (failure: the binary example); none on the local head.
- **#88/#89/#90:** no new comment or review after the Approve reviews `6291917880` (#89) and `6291918239` (#90), which Codex posted earlier with Hằng's approval.
- **Unchanged conclusion on #77's failure:** the assertion at `R7-admin-payment-expiry.test.js:173` runs while the competing lock is held, before release. The timing explanation is a hypothesis; a product defect is not ruled out. The only figures read from raw output are 14 margins `observed − deadline` (612 µs to 19.3 ms), not a PostgreSQL−Node offset of the failing run.

## 2. Findings, most severe first

| # | Severity | Finding | Owner | Evidence | Suggested next step |
| --- | --- | --- | --- | --- | --- |
| F-A | Medium (open, carried) | Full server suite FAIL 679/680: `R7 Admin cancel deposit persists expiry after waiting across the gateway deadline`, assertion at `:173`; cause unproven | Yến | `pa4-integration-20261211/server-full.tap` | wait for Yến (already asked in #77) |
| F-B | Medium (open, carried) | PA#4 strict 174/175, `gallery.md:443`; README and code of the course checker disagree for a bodyless binary example | team / course | [binary packet](pa4-binary-checker-decision-20261211.md) | decide whether to send the course question (draft in the packet) |
| F-C | **Medium, new** | **K11 `/chon-anh/:code`: keyboard focus on a photo's check box or zoom button is entirely hidden under the sticky bottom bar** (*Đã chọn n/10*, *Thanh toán 70%*). Fails at 360 and 768 px, at text 200 % / 1280 px and in both zoom emulations; not at 1280 px with 16 px text. The page does not scroll because the box is inside the viewport, under the bar. WCAG 2.4.11 (Focus Not Obscured, AA) | Hằng (F9 UI) | `shell-matrix.txt`; screenshots `shell-matrix/stop-shots/014…027`, `032…039` (e.g. `016-…-w768.png`, `032-…-text200-w1280.png`); probe: `visibleFraction: 0`, covered by `div.cu-g-bar-row` / `p.cu-g-why` | a CSS-only change such as a page `scroll-padding-bottom` equal to the bar height (as `superadmin.css:661` does for its save bar), in its own brief, then rerun this matrix and the F9 acceptance |
| F-D | Low, **needs a person** | Native `type=date` and `type=time` inputs show no focus ring in headless Chrome 158: the input does not match `:focus-visible`, computed outline `none`, screenshot shows no ring | Hằng (`/yeu-cau` Ngày, Giờ bắt đầu); Yến (`/admin/hoi-thoai` Ngày chụp, Giờ bắt đầu; `/admin/booking` Từ/Đến ngày chụp) | `stop-shots/004…013`, `028…031`, `040…`; `results.json` observations | check in headed Chrome, Edge and Firefox (manual checklist E). Fix only if a person confirms it |
| F-E | Low, new | Home `/` at text 200 % and 360 px: the hero dot **Ảnh 1** takes focus while clipped wholly outside the viewport (left −127 px) | Hằng (F1) | `stop-shots/001-public-text200-w360.png`, `shell-matrix.txt` | own brief later; low impact |
| F-F | Minor (open, carried) | Admin F2/F3/F4 of `yen-legacy-extras-admin-focus-review-20261210.md` | Yến | see §3.3 | one summary message (draft §9.2) |
| F-G | Note | The sticky customer header is 209 px tall at text 200 % / 360 px (23 % of a 900 px viewport). Tall F1 slices start under it, partly visible: noted, not failed | Hằng | `results.json` `partlyObscured` | none now |
| F-H | Note | Since #87, a mouse click on empty space in `main` of the Layout routes (staff, Admin, sign-in) focuses `main` (`tabIndex=-1`). No ring is drawn (`:focus-visible` false). Customer routes use `PublicLayout` and are unaffected | Vy (#87) | `results.json` `mainClick` | none |
| F-I | Note | `README.md` tells `cd server && npm install`; the rubric runs `npm ci --ignore-scripts` | Vy (README) | `README.md:28–33` | Vy may align it at release |

No product failure was found by the offline API walk-through.

## 3. Accessibility, browser and interaction (§2 of the brief)

### 3.1 New runs on the integrated build

All with headless Chrome 158 against Express on a fresh seed, build of `01944cf`. Details and hashes: evidence README.

| Run | Why it was due | Result |
| --- | --- | --- |
| Guard harness `main` | listed as not run in the integration report | **49/49**, same names as before, Nu 0/0 |
| Guard harness `text-200` | same | **49/49**, Nu 0/0 |
| Guard harness `extra` | same | **29/29**, Nu 0/0 |
| Customer `decline` | same | **70/70**, Nu 0/0 |
| Customer `pending-leave` | same | **38/38**, Nu 0/0 |
| F9 acceptance `unpaid`, `paid-link`, `final-link` | K11/K12 render inside the shared chrome; #87 changed shared chrome files | **80/80, 38/38, 40/40**, same names, Nu 0/0 |
| *New* shared-shell matrix: 19 routes × 7 configurations + 10 flow checks | #87 changed `Layout.jsx` for staff/Admin; F8 staff UI had only mock evidence | **FAIL 431/447**: the 16 failures are F-C (5 configurations), F-D (10) and F-E (1) |

Flow checks of the matrix, all **pass**: guard `/lich-chup` → `/dang-nhap?next=/lich-chup` → back after the form; Back from a booking link; reload of `/lich-chup/GS-1020`; Linh on `/admin/booking` gets the no-access screen and no Admin request; customer drawer and studio menu at 360 px open with Enter, keep Tab inside, close with Escape and return focus; *Đăng xuất* clears `gradstudio.token` and shows `/dang-nhap` in both headers.

Per page, all **pass** in every configuration: no horizontal overflow, one `h1`, one `main`, no exception or foreign request, Shift+Tab back to the previous stop. Computed contrast: 1233 text elements measured on 19 pages at 1280 px, 0 below 4.5:1 (3:1 large); 16 skipped (disabled controls or text over an image/gradient).

### 3.2 What these checks do and do not show

- **Text 200 %** is Chrome's default font size at 32 px in a temporary profile (the team's 200 % rule). **Zoom** is emulated by viewport and device pixel ratio, which reproduces zoom's layout effect, not Chrome's zoom control, its minimum-font interaction or OS scaling. A person must still try real Ctrl + zoom (checklist D).
- The Tab walk stops after 30 stops per page, so long pages are walked only in their first part. “Ring” means an outline or box-shadow on the stop, its parent, grandparent, next sibling or label; a ring drawn another way is reported as missing and needs the screenshot.
- Contrast is computed against the first opaque ancestor background; it skips text over images and gradients, and measures no hover, active, disabled or placeholder state.
- Screenshots, AX data and `role="status"` do not show what a screen reader announces.
- Only Chrome on Windows was used. No other browser or assistive technology was installed or run.

### 3.3 Admin F2, F3, F4 against the current source

Source read at `01944cf`; it is unchanged since #86 (`4d2495d`) for these lines.

| Item | Current code | Still present | Classification |
| --- | --- | --- | --- |
| F2: after *Gửi đề xuất vào chat* focus goes to the whole log (“Nội dung hội thoại”), and from 48rem there is no status text | `ConversationsPage.jsx:310–315`: `sent()` returns before `setNotice` unless `max-width: 47.99rem` | yes | minor accessibility (WCAG 4.1.3 risk on wide screens); not a functional fault. Needs a screen-reader check (checklist A3) before calling it a defect |
| F3: after a failed send or create, focus is on `body` | `ConversationsPage.jsx:299–301` (`catch` sets the error only); `BookingPanel.jsx:111–116` focuses a field only when the error names an assignment | yes | minor, pre-existing; the error is in `role="alert"` |
| F4: `onBooked()` inside the `try` of `createBooking` | `BookingPanel.jsx:108–111` | yes | nit; `booked()` only sets refs and a view, no throwing path found, so no real trigger |

Owner Yến; the source was not changed. Draft summary message: §9.2.

### 3.4 Not run or not applicable in this turn

- Catalogue scenarios `catalogue-32`/`catalogue-16`, guard `guard`, Admin bell: run in the integration report (78/78, 77/77, 47/48 with the Nu step, 9/9); no relevant change since.
- F8 staff **actions** on Express (status select, upload, file errors): the 504 + 80 assertions of `f8-ui/` ran on mocks on 1 December; their harness is not in the repository. The matrix only opened N1–N3 on Express. The API side of staff status and uploads is covered by the walk-through.
- Superadmin routes (`/he-thong/…`) and A2/A3/A4 browser checks on Express: not in the matrix; A2–A4 evidence in `checks/a2`–`a4` is on mocks.
- Loading, error with *Thử lại*, empty: Express has no mock modes; the PA#3 mock evidence and the F9 harness's injected 500/held answers remain the evidence.
- Screen reader, Accessibility pane by a person, real zoom, other browsers, touch: checklist §8.

## 4. Main flow, payments and reminders (§3 of the brief)

### 4.1 Matrix

Evidence key: **T** = server test in the full local run on `6b80fd3` (all passed except the one R7 Admin case); **W** = new offline walk-through on Express (`walkthrough/flow.json`, 80/80; `after-restart.json`, 6/6); **B** = browser harness on Express (this turn or the integration report); **M** = mock-only evidence; **H** = a person's report; **CI** = Actions on `7d945ff`.

| Step / feature | Role | API / route | Rules | Evidence | Missing |
| --- | --- | --- | --- | --- | --- |
| G1 / F1 Home and catalogue | visitor | `GET /api/catalogue`, `/packages/{id}`; `/`, `/goi`, `/goi/:id` | — | T `catalogue.test.js`; W; B shell matrix (F-E at text 200 %/360) | screen reader; real zoom |
| G2 / F2 Sign-in and roles | all | `POST /api/auth/login`, `GET /api/auth/me`; `/dang-nhap` | S2, S4 | T `auth`, `require-auth`, `S2-secret`; W 7 accounts; B guard/next, wrong role, sign-out | **401 after restarting Express with another `JWT_SECRET`, in the browser** (rubric criterion 3) |
| G3 / F3 Ask the studio | customer | `POST /api/conversations/messages`; `/chat`, `/yeu-cau` | — | T `conversations-customer`, `R2-PO36-customer-endpoints`; W; B customer reports | screen reader announcements |
| G4 / F4 Conversations | admin | `/api/admin/conversations…`; `/admin/hoi-thoai` | — | T `conversations-admin*`; W; B guard 49/49/29 | F2/F3 minor (Yến) |
| G5 / F5 Clash check | admin | `POST /api/availability/check` | R1, S1 | T `R1-clash`, `R1-suggestion-note`, `S1-*`; W 09:00 clash names Mai 08:00–12:00 with a suggestion; afternoon free | — |
| G6 / F6 Agreement and booking | customer, admin | `…/proposal-answers`, `POST /api/admin/bookings` | R2 | T `R2-*`; W `NOT_AGREED` before agreement, create after, second create 409; B `decline` 70/70 | — |
| G7 / F7 Bookings and deposit | customer | `POST /api/payments`, `…/vnpay/confirm`, `GET /api/reminders`; `/lich-chup/:code` | R3, R4, R8 | T `R3`, `R4`, `R8-*`, `f7-*`; W: client amount refused, failure keeps `Chờ cọc 30%`, signed success books, replay 409, tampered amount and signature 400, PO 37 409, reminder due 2026-10-23 13:00, second booking on the same slot stays `Chờ cọc 30%` with `SLOT_CLASH`; H Vy: ZaloPay QR and VNPay card work (no SHA, IDs or final statuses); earlier F7 sandbox evidence in `checks/f7-real-payments/` on an older branch | **a sandbox payment on the final tree with SHA, IDs and statuses** (packet §6); VNPay QR not reported |
| G8 / F8 Staff jobs | staff | `/api/staff/jobs…`, `…/photos`; `/staff/…` | S4, S5 | T `staff-jobs`, `S5-upload`, `S4-*`; W staff3 403, HTML-as-JPEG 400, real JPEG 201, `../../index.js` stored under a server name, status changes, editing report; B shell matrix N1–N3 | staff UI actions on Express (M only) |
| G9 / F9 Gallery and completion | customer | `…/gallery`, `…/selection`, `/api/previews/{id}`, `…/receive`; `/chon-anh/:code`, `/nhan-anh/:code` | R5, R6 | T `R5`, `R6-*`, `integration-selection-payment-final-link`; W foreign photo 400, 70 % refused before shoot/choice, lock after 70 %, receive refused before 70 % and before the link, `Hoàn thành`; B F9 80/38/40 | **F-C** focus under the bar; sandbox 70 % with IDs |
| G10 / F10 Manage bookings | admin | `/api/admin/bookings…` schedule, cancel, final-link | R7 | T `R7-*` (one failing case, F-A); W move to 09:00 refused with *Mai bận 08:00–12:00 ngày 24/10/2026.*, move to 25/10 accepted, cancel, `Hoàn thành` cannot move, link refused before 70 % | F-A; date-input ring (F-D) |
| G11 / F11 Superadmin | superadmin | `/api/admin/accounts`, `/api/admin/settings` | S4 | T `admin*`; W settings read, Thảo 403 on settings and accounts | browser on Express not in this turn |
| S1 | — | sign-in, search/filter/sort | S1 | T `S1-injection`, `S1-url-decoding` | — |
| S2 | — | history, start without `JWT_SECRET` | S2 | T `S2-secret` | history search over every branch at release |
| S3 | — | `Origin: http://attacker.example` | S3 | T `S3-cors` | — |
| S4 | — | the rubric's ownership table | S4 | T `S4-ownership`, `S4-rubric-gaps` (#89); W spot checks | — |
| S5 | — | uploads | S5 | T `S5-upload`; W | — |
| Persistence | — | restart without seed | rubric criterion 3 | W after restart: GS-1024 `Hoàn thành`, link and choice, preview file, reminder, cancelled booking, jobs | in the browser, after a sandbox walk |
| R9 | system | `npm run reminders` | R9 | T 8 `R9 …` tests pass (in-process SMTP capture; once only; cancelled none; reschedule; failure retried; listed in the account) | **Mailpit delivery** of the R4 reminder after a real deposit (owner Yến); not run here: no Mailpit environment, none installed |

### 4.2 The walk-through in one paragraph

From a fresh seed, only HTTP as the demo accounts: Linh and Thảo talk; the 09:00 clash and the free afternoon; R2 refusal, Linh accepts `prop-linh-pending`, Thảo creates GS-1025 in `Chờ cọc 30%` with 1.800.000/540.000/1.260.000; GS-1024's deposit fails once, then succeeds (`Đã đặt lịch`, reminder for 2026-10-23 13:00), the replay answers 409; GS-1025's later deposit on the same slot answers `SLOT_CLASH` and stays `Chờ cọc 30%`; Mai and Tuấn finish their jobs, Tuấn uploads two JPEGs; Linh saves both, pays 70 %, Tuấn reports the editing, Thảo stores the link, Linh receives (`Hoàn thành`); GS-1025 is moved (clash refused, free time accepted) and cancelled; Superadmin reads settings. Every refusal along the way is in `flow.json` with its status, code and message. Express was then restarted without a seed and the results were still there. The gateway was an **offline stub**: the script signed VNPay return queries with the random key of that Express process. This is not a sandbox payment and not settlement evidence. A first version of the script (`walkthrough-try1/`) is superseded because its R7 step passed on a 400 caused by a wrong body.

### 4.3 R9 audit

`server/src/services/reminder-mail.js` (`npm run reminders`) reads `APP_NOW` through `config.appNow` (`makeNow`), sends due current reminders over SMTP, stores success or failure on the reminder row, retries failures and skips cancelled bookings. `.env.example` has `SMTP_HOST=localhost`, `SMTP_PORT=1025` (Mailpit) and empty credentials. The eight R9 tests run the command against an in-process SMTP listener and pass. Reminder timing (earliest milestone minus the setting) is also shown by the walk-through (13:00 make-up → 2026-10-23 13:00). Not established: delivery through a real Mailpit, the message as rendered, and a run after a sandbox deposit. Owner Yến; draft in §9.2. R9 is not claimed from reading the code.

## 5. Binary checker (§4 of the brief)

See [`pa4-binary-checker-decision-20261211.md`](pa4-binary-checker-decision-20261211.md): example, the tests that check bytes and headers, the strict FAIL line, README line 54 against code lines 563 and 566–567, a reproduction, options and a Vietnamese draft for the course. The binary and merge decisions stay open.

## 6. Sandbox packet for a person (not done by Claude)

For Hằng, or Vy if the merchant account is hers. Do not send any credential, token, terminal code, hash secret or full return URL in chat; keep them in your own `server/.env`.

**Preconditions.** The SHA you test (write it down: `git rev-parse HEAD`); a client build of that SHA in a temporary folder (not `client/dist/`), served with `npx vite preview --outDir <folder> --port 4173` so the gateway's return URL `http://localhost:4173/ket-qua-thanh-toan` works; Express with your private `server/.env` and `APP_NOW=2026-10-23T14:00`; a fresh `npm run seed` on a test database you own.

**Steps.**

1. Linh: `/lich-chup/GS-1024` → *Thanh toán cọc 30%* → VNPay → the sandbox page → cancel there. Expected: the app says the payment failed, GS-1024 stays `Chờ cọc 30%`.
2. Again → VNPay, NCB test card from `BACKEND.md` (*Payments*). Expected: back on the result page, GS-1024 `Đã đặt lịch`; `/thong-bao` lists the reminder.
3. Press the browser's Back to the return URL once more. Expected: no second charge or change; a message that the payment was already handled.
4. Close the tab on the sandbox page during a new attempt (use GS-1025 from step 1 of the walk-through, or another booking in `Chờ cọc 30%`). Reopen the booking: *Tiếp tục thanh toán* resumes the same payment; it must not create a second one.
5. Staff and Admin steps through the screens (Tuấn finishes the shoot, uploads a preview; Linh saves a choice), then the 70 % with ZaloPay QR. Expected: the choice is locked after payment; *Nhận ảnh* is refused until Thảo stores the final link, then the booking is `Hoàn thành`.
6. Restart Express without seeding, reload `/lich-chup/GS-1024`, `/nhan-anh/GS-1024`. Expected: the same state.
7. Optional: `npm run reminders` with Mailpit running locally (Yến's setup), then look for the GS-1024 message.

**Record for each payment** (one row, no secrets): local time (+07), SHA, provider and method (VNPay card / VNPay QR / ZaloPay QR), part (deposit/remaining), booking code, payment ID (`pay-N`), amount shown on the gateway page, gateway result, app status on return, after refresh, after restart. Screenshots: crop the address bar. Send the table and any screenshots to me in chat; I will add them to the evidence with your name as the person who ran them.

## 7. Performance, reproducibility, documentation, hand-in (§5–§7 of the brief)

### 7.1 Time and resources

| Item | Fact | Source |
| --- | --- | --- |
| Rubric | `npm test` in `server/` within 5 minutes, in `node:22-slim` with 1 CPU, 1 GiB, 256 processes; the server answers within 30 s of `npm start` | PA#4 rubric, “Criteria 1–7 are marked by running your server” |
| #88 benchmark | `7503ebf`, 643 tests, **265.770 s**, Node 22.23.5 Linux, PostgreSQL 17.12, `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`, offline locked install | `git show 9556f33:checks/pa4-benchmark-20261210/README.md` (not integrated) |
| Current tree | 680 tests; one local Windows run, unconstrained, **385.5 s** total and FAIL; not a benchmark | `server-full.tap` |
| New time since #88 | the 21 `R7 Admin …` tests took 12.2 s in that run (they wait across real deadlines); 37 tests added in total | `server-full.tap` durations |
| Margin | #88 left 34.2 s under 300 s; the current tree's constrained time is **unknown** | — |

No benchmark or full suite was run in this turn (the suite has the open failure). Plan for when Yến's fix is in and the release SHA is chosen, following #88's method:

```sh
git archive <release SHA> | tar -x -C /tmp/gs-bench              # no .env, no node_modules
git show 9556f33:checks/pa4-benchmark-20261210/measure.mjs > /tmp/measure.mjs
docker network create --internal gs-bench-net
docker run -d --name gs-bench-pg --network gs-bench-net -e POSTGRES_PASSWORD=<random> \
  -e POSTGRES_DB=gradstudio_benchmark_test postgres:17
# npm cache prepared beforehand from the two lockfiles, then:
docker run --rm --network gs-bench-net --cpus=1 --memory=1g --memory-swap=1g --pids-limit=256 \
  -v /tmp/gs-bench:/work -v /tmp/measure.mjs:/measure.mjs -v <npm cache>:/cache -v <results>:/results \
  -e DATABASE_URL=postgres://postgres:<random>@gs-bench-pg:5432/gradstudio_benchmark_test \
  -e APP_NOW=2026-10-23T14:00 -e BENCHMARK_OUTPUT=/results node:22-slim \
  sh -c 'cd /work && npm ci --offline --ignore-scripts --cache /cache && cd server && npm ci --offline --ignore-scripts --cache /cache && node /measure.mjs'
```

Owner: Vy (#88). Record the SHA, Node/PostgreSQL versions, cgroup limits, test count and time; do not reuse 265.770 s for the new tree.

### 7.2 Reproducibility (light checks, no database)

- `server/package-lock.json` and the root lockfile have **no** `hasInstallScript` package; `client/package-lock.json` has one, `fsevents` (optional, macOS only, client dev): not installed by the marking run.
- Every variable the server reads (`process.env` in `server/src`, 20 names) is in `server/.env.example`, and every line there is read.
- `server/package.json`: `engines.node >=22.9`, scripts `start`, `test`, `seed`, `migrate`, `reminders` with `--env-file-if-exists=.env`.
- Seed, migrations, `package*.json` and `.env.example` are unchanged since `7d945ff`, where Vy's Linux smoke ran `seed` twice and `migrate` with no pending migration (`checks/backend-docs-20261210/smoke.json`). The only server change since then is Yến's `bookings-admin` fix.
- Restart without seed keeps data and uploaded files (walk-through, §4).
- Not done: a clean `npm ci --ignore-scripts` from the locked files on Linux for the final tree (Vy did it on `7d945ff`).

### 7.3 Documentation

- `BACKEND.md` already has the dated local note (09:57, corrected 10:16) for the merged #77/#89/#90/#87 and the FAIL results. Still accurate for the local tree; no edit made. Open owner items in its *Current release notes*: **Hằng** to refresh her gallery/staff expiry wording for the final integrated head once CI on that head exists; **Yến** to refresh the R2 legacy-extras row and the Admin expiry row after her fix lands.
- New this turn, for the next dated note at release time (not written now): the offline walk-through and the keyboard findings F-C/F-D/F-E (these are front-end, so `FRONTEND.md` is the place if the team wants them recorded).
- README: F-I.

### 7.4 Dossier and logs

- Every commit ID cited in today's brief and AI-LOG entry files exists (116 checked). `6b80fd3` is a tree and `22148e1…` a blob, as their entries say.
- Brief entry file names and headings agree in time (all 173 PA#4 brief files).
- `npm run logs:check` and `logs:build` were run only in a temporary `git archive` export of `HEAD`: check before build exit 1 (*Out of date*), as expected while the root files are not rebuilt; after build, check exit 0. Entry files: 168 AI-LOG, 173 brief; headings between the markers after the build: 168 and 173 **dated** headings. The brief part also has 4 undated `###` lines quoted inside prompts, so step 4 of the hand-in checklist should count `^### [0-9]{4}-` lines, not every `###`.
- Root `AI-LOG.md`/`brief.md` not rebuilt (brief).

**Hand-in log checklist:** after the last feature merge on `main`, in `<name>/rebuild-logs`: `npm run logs:build`; `npm run logs:check` prints “match the entry files”; dated-heading counts equal the file counts; `git diff` shows only the lines between the markers; open three entries and check their commits exist; commit “Rebuild AI-LOG.md and brief.md from the entries (no new text)”; review, merge commit, tag; `logs:check` again on the tag.

### 7.5 Release checklist for Vy and the team (nothing done here)

| Item | Owner | Status |
| --- | --- | --- |
| Final tree chosen; CI green on that exact SHA (gates, server, PA#4 contracts) | Vy | pending (binary red; local head not pushed) |
| R7 Admin failure resolved and rerun | Yến | pending |
| Benchmark of the final SHA (§7.1) | Vy | pending |
| `client/dist/` rebuilt from the final SHA in a separate release task | Vy (or the person assigned) | pending; untouched here |
| Zip of the working folder **with** `.git`, without `node_modules/`, `server/.env`, uploads; keeps `client/dist/` | release owner | pending |
| `marking.env` beside the zip, sandbox credentials, variable names of `.env.example`, private hand-off, never in git | Vy | pending; not created |
| Migrations and seed from scratch; demo accounts table in `BACKEND.md` | Vy | present; recheck on final SHA |
| Contract commands in `BACKEND.md` checks; binary decision recorded | team | pending (§5) |
| `SELF_ASSESSMENT_REPORT.md` for PA#4 (root still PA#3) | team | draft in `checks/` |
| Zip name `23120192-23120193-23120201_<total>.zip`, total = the self-assessment | team | pending |
| `logs:build` / `logs:check` (§7.4) | release owner | pending |
| S2 history search over every branch | Vy | pending |
| Submit before 20:00 on 16/12 to test `marking.env` | team | pending |

### 7.6 Push and CI (prepared, not executed)

- Local `hang/pa4-staff-gallery-api` = `01944cf`, 48 commits ahead of the published `7d945ff` (24 by Truc Hang, 16 by Vy, 8 by Yến: the merged #77, #89, #90 and `main` commits plus Hằng's records), 0 behind. No remote commit outside scope. #88 `9556f33` is not in the local tree (by design).
- Two ways on, for Hằng to choose:
  1. **Wait** for Yến's answer on #77, review and integrate her fix locally, then push once.
  2. **Ask Hằng's approval to push now as Draft** to get Ubuntu CI on the integrated head and publish the evidence, knowing it will show the full-suite failure if it reproduces there, and the binary example.
- Merging on GitHub and any binary exception are separate decisions.

Draft update for the #84 description or a comment, after a push is approved (Vietnamese, for Hằng to post):

> @NhatVy177 @liberosis121 Hằng đã push cây tích hợp local lên #84 (head `<SHA sau push>`), vẫn để Draft. Cảm ơn Vy và Yến đã review và sửa rất nhanh nha.
>
> - Đã gộp bằng merge commit: #77 `c0ce349` (`39035d2`), #89 `8788605` (`04e1268`), #90 `e63351b` (`c03373b`), main `1ace55b` (#87, `5a9d40d`).
> - Kiểm local (Windows, chưa phải CI): 10 file server 86/86; full suite **FAIL 679/680** (ca `R7 Admin cancel deposit …`, dòng 173, đã báo ở #77, nguyên nhân chưa chứng minh); PA#4 strict 174/175, chỉ `gallery.md:443` (binary); root 224/224; PA3 162/162; runner 6/7 do giới hạn signal trên Windows (Ubuntu CI 7/7 trước đây).
> - Nu bổ sung cho 26 HTML mới: 0 lỗi; browser guard/khách/F9 trên Express đều đạt; matrix shell mới có 3 nhóm lỗi bàn phím (chi tiết `checks/pa4-remaining-verification-20261211.md`).
> - Walk-through HTTP offline GS-1024 80/80 và sau restart không seed 6/6; cổng thanh toán là stub ký offline, chưa phải sandbox.
> - Approve trên #89/#90 chỉ áp dụng cho các head đó, không phải cho #84.
> - CI của head mới: `<link run>` — Hằng sẽ cập nhật khi chạy xong.

## 8. Manual checklist for Hằng (not done; nothing here is claimed as checked)

Write for each item: route, browser and version, assistive technology and version if any, pass/fail, one line of what you saw. No token, password or URL query in the notes or screenshots.

**A. Screen reader** (Windows Narrator is built in; NVDA if you have it):
1. Linh, `/chat?conversationId=conv-linh-pending`: the proposal card is read with its times; *Đồng ý* → the result (“chưa phải booking”) is announced; if Thảo sent a newer proposal first, the 409 message is read.
2. Linh, `/yeu-cau`: send empty → the error summary or the first field error is read and focus is on the first invalid field.
3. Thảo, `/admin/hoi-thoai?conversationId=conv-linh-1024` at 1280 px: after *Gửi đề xuất vào chat*, is anything announced (F2)? After a failed *Tạo booking*, is the alert read (F3)?
4. Thảo, the bell: a failed read receipt alert is read.
5. Linh, `/chon-anh/GS-1020`: ticking 11 photos → the limit message is read; *Thanh toán 70%* dialog: its title is read and Escape returns focus.

**B. DevTools Accessibility pane** (Chrome): on `/`, `/chon-anh/GS-1020`, `/staff/viec-cua-toi`, `/admin/booking`: landmarks banner/navigation/main/contentinfo; the polaroid buttons on `/` have names (from the image alt); date/time inputs have their labels; dialogs have role `dialog` and a name.

**C. Contrast the tool skipped**: hero text over photos on `/`; polaroid captions; hover and disabled buttons on `/chon-anh` and `/admin/booking`; the light focus ring (`rgb(250, 246, 240)`) on the hero.

**D. Real browser zoom** (Ctrl and +) on a 1280 px window, at 200 % and 400 %:
1. `/chon-anh/GS-1020`: Tab through the photos; is the focused check box hidden under the bottom bar (F-C)?
2. `/yeu-cau`, `/admin/hoi-thoai`: date and time fields: can you see where focus is (F-D)?
3. `/` with Chrome's font size set to *Very large* at a narrow window: does focus go to a dot you cannot see (F-E)?

**E. Other browsers**: Edge and Firefox (if installed) on `/yeu-cau` and `/admin/booking`: Tab into *Ngày* and *Từ ngày chụp*; is a focus ring visible?

**F. Touch** (a phone on the same network, or DevTools device mode as a weaker substitute, say which): `/chon-anh/GS-1020` stack view swipe; the customer drawer; buttons easy to hit.

## 9. Drafts for Hằng to send (not sent)

### 9.1 To Vy

> @NhatVy177 Vy ơi, Hằng gửi Vy mấy việc còn mở trước khi chốt PA#4 nha, cảm ơn Vy đã giữ nhịp cho cả nhóm.
>
> 1. **Binary `gallery.md:443`:** Hằng đã soạn sẵn hồ sơ và câu hỏi gửi lớp (`checks/pa4-binary-checker-decision-20261211.md`): README của contract-check nói ví dụ không body thì chỉ so status, còn code ở `--strict-values` lại FAIL. Vy xem giúp nên gửi câu hỏi này không, và ai gửi.
> 2. **Benchmark:** số 265.770 s của #88 là cho `7503ebf` (643 test); cây hiện tại 680 test, có 21 test R7 Admin chờ qua deadline thật (khoảng 12 s trên máy Hằng). Khi Yến sửa xong ca R7, Vy chạy lại benchmark trên SHA chốt giúp nhé; lệnh theo đúng cách của #88 có trong report §7.1.
> 3. **README:** phần chạy server còn ghi `npm install`, đề chạy `npm ci --ignore-scripts`. Vy cập nhật khi release nếu Vy thấy cần.
> 4. **Release:** checklist ở report §7.5 (CI đúng SHA, build `client/dist/` riêng, zip có `.git`, `marking.env` riêng tư, `logs:build`/`logs:check`, self-assessment). Hằng chưa build `dist`, chưa tạo zip hay `marking.env`.
> 5. **Sandbox:** Vy đã xác nhận ZaloPay QR và VNPay thẻ chạy được, cảm ơn Vy. Để ghi bằng chứng, khi rảnh Vy gửi giúp SHA đã thử, mã booking, `pay-N`, trạng thái app sau khi quay về và sau refresh (không gửi khóa merchant). Mẫu ghi ở report §6.

### 9.2 To Yến

> @liberosis121 Yến ơi, Hằng tổng hợp mấy điểm nhỏ phía Admin còn mở, không gấp bằng ca R7 ở #77 đâu nha. Cảm ơn Yến nhiều!
>
> 1. **F2/F3/F4 (review 10/12):** vẫn còn trên cây hiện tại. F2: sau *Gửi đề xuất vào chat* ở màn rộng không có dòng trạng thái, focus vào cả khung log (`ConversationsPage.jsx:310–315`). F3: gửi/tạo lỗi thì focus rơi về `body` (`:299–301`, `BookingPanel.jsx:111–116`). F4: `onBooked()` nằm trong `try` (`BookingPanel.jsx:110`), hiện chưa có đường gây lỗi thật. Yến xem có muốn sửa F2/F3 không nhé.
> 2. **Ô ngày/giờ:** Chrome headless không thấy viền focus ở *Ngày chụp*, *Giờ bắt đầu* (`/admin/hoi-thoai`) và *Từ/Đến ngày chụp* (`/admin/booking`); bên khách `/yeu-cau` cũng vậy. Hằng sẽ thử tay trên Chrome/Edge/Firefox rồi báo lại, chưa phải lỗi chắc chắn.
> 3. **R9:** 8 test R9 đều qua (SMTP giả trong test). Còn thiếu một lần gửi thật vào Mailpit sau khi đặt cọc. Nếu Yến có sẵn môi trường Mailpit, Yến ghi giúp SHA, lệnh và ảnh thư nhận được nhé.

### 9.3 To both (only after a push is approved)

The #84 text in §7.6.

## 10. Decisions for Hằng

1. Push the local branch to #84 as Draft now (path 2 of §7.6), or wait for Yến (path 1).
2. Whether to send the course question on the binary example, and who sends it.
3. Whether to open a brief for F-C (K11 focus under the bar, your F9 UI) now; F-D after the manual check; F-E later.
4. Whether to send the drafts §9.1 and §9.2.
5. Approval of the commit grouping below.
6. Whether to commit all 45 failing-stop screenshots (25 MB, mostly the zoom-emulation captures at DPR 2 and 4) or only a representative subset (the report cites `001`, `008`, `016`, `032`).

## 11. Checks run in this turn (Claude Code)

| Check | Result |
| --- | --- |
| `git ls-remote`, `gh pr view` ×5, `gh api` comments/reviews/inline for #77/#84/#88/#89/#90, `gh run list` | read only; heads as in §1 |
| Client build to the scratchpad | exit 0 |
| Guard `main`/`text-200`/`extra`, customer `decline`/`pending-leave`, F9 acceptance ×3 | all pass, counts in §3.1 |
| Shared-shell matrix | FAIL 431/447 (F-C, F-D, F-E) |
| Walk-through flow / after restart | 80/80, 6/6 |
| Prettier, ESLint, `node --check` on the two new scripts | pass |
| `logs:build`/`logs:check` in a temporary export | as in §7.4 |
| `client/dist/` per-file SHA-256, start vs end | identical, 99 files |
| Pre-existing `checks/` files per-file SHA-256, start vs end | identical, 3285 files |
| `npm run check` | exit 0 after the last file was written (format check and ESLint) |

Not run: full server suite, PA#4 strict contract, benchmark, Nu on the 26 earlier documents, any gateway, SMTP or Mailpit, any other browser or assistive technology.

## 12. Proposed commits (for Hằng to approve; author Truc Hang, no AI co-author)

1. `checks/pa4-remaining-verification-20261211/` (all files, including the two new scripts and the README) — *Add the remaining PA4 shell, interaction and walk-through checks on the integrated tree*
2. `checks/pa4-remaining-verification-20261211.md`, `checks/pa4-binary-checker-decision-20261211.md`, `checks/pa4-self-assessment-draft-20261211.md` — *Report the remaining PA4 verification with the binary checker packet and a self-assessment draft*
3. `docs/ai-log/entries/pa4/2026-12-11T11-34-hang-complete-remaining-pa4-verification.md` — *Record the remaining PA4 verification in the AI log*

Run `npm run check` before each. For the staged whitespace check of commit 1, exclude exactly these 42 raw files and no others:

- the rendered HTML documents (line 12 each): `checks/pa4-remaining-verification-20261211/guard-main/html/*.html.txt` (6), `guard-text-200/html/*.html.txt` (6), `guard-extra/html/*.html.txt` (6), `customer-decline/html/*.html.txt` (6), `customer-pending-leave/html/*.html.txt` (3), `f9-acceptance-unpaid/rendered/*.html.txt` (8), `f9-acceptance-paid-link/rendered/*.html.txt` (3), `f9-acceptance-final-link/rendered/*.html.txt` (3);
- `checks/pa4-remaining-verification-20261211/customer-pending-leave.txt` (line 24).

Those globs match exactly those 41 files and no other file in the folder (`git diff --no-index --check` was run on every text file of the folder: these 42 are the only ones flagged).
