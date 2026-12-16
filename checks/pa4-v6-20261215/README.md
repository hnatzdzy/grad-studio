# V6 — the hand-in run like the marker (15 December 2026)

Task V6 of `docs/team/SUA-PA4-DOT-1.md` (#99). Brief `docs/brief/entries/pa4/2026-12-15T22-19-vy-v6-clean-run.md`. Run by Claude Code (Claude Opus 5.5) for Vy on Vy's laptop; nothing here was run by Hằng or Yến.

## What was tested

Nothing of the hand-in is merged into `main` yet, so V6 ran on a **local integration** (not pushed) of the four heads that are meant to be handed in:

| Part | Branch | SHA | State on GitHub |
| --- | --- | --- | --- |
| Base | `main` | `0f00df61` | — |
| Round 1 fixes of Vy | `vy/pa4-fixes` | `7376cd7d` | PR #100, ready, reviewed by Yến (comment), not approved |
| R2, R7, R9 rows of Yến | `yen/pa4-fix-round-1` | `18a1feac` | PR #101, approved by Vy, base `vy/pa4-fixes` |
| Google Calendar sync | `vy/google-calendar-invitations` | `d027ba28` | PR #96, draft, includes #102 (Hằng) |

`git merge` of #101, then #96, onto `7376cd7d`, with no conflict, gave the tree **`9446da8bfc28bf9a43290395d275082b251b7fdd`** (local commit `b030bd37`). Rebuilding the same merges from the four SHAs gives the same tree. Not in it: #103 (only `AGENTS.md`), #99 (only the plan), H1 of Hằng (not written yet).

**If a SHA changes:** a change to `server/`, `client/` or `docs/api/` in any of the three PRs needs the server suite, the contract run and the G1–G11 API checks again; `client/` also needs a new build and the UI walk. A change limited to `BACKEND.md`, `SELF_ASSESSMENT_REPORT.md`, `HARNESS.md` or log entries needs only a re-read. If #96 stays out of the hand-in, the server suite (721 tests instead of 792) and `calendar-sync.md` change and must be run again.

## Environment

As in step 2 of the marking procedure of `docs/requires/PA4-rubric-express-back-end.md`, with the scripts in this folder:

- A clean copy: `git archive` of the integration commit in a Docker volume; `npm ci --ignore-scripts` in `server/` and `client/` while the network was still open. `client/dist/` built afterwards with `--network none`.
- `node:22-slim` (Node 22.23.5) with `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`, `postgres:17` and `axllent/mailpit` on a Docker network created with `--internal`. A new empty database for each phase: `v6_test` (npm test), `v6_contract`, `v6_ui`; Vy's demo database was not touched.
- `server/.env` made as in marking step 3 (`env.sh`): `.env.example`, then `PORT=3001`, `DATABASE_URL`, a random `JWT_SECRET`, `SMTP_*` to Mailpit, and the four variables of `marking.env` (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `ZALOPAY_APP_ID`, `ZALOPAY_KEY_ONE`); every other variable keeps the example's value (`APP_NOW=2026-10-23T14:00`, `UPLOAD_DIR=uploads`, Calendar and Google sign-in off). `marking.env` lives outside every repository; no value is in this folder (checked by searching these files for each value).
- Network: the server reaches **only** `sb-openapi.zalopay.vn` (the ZaloPay sandbox host BACKEND.md names), through a bridge that passes TLS to that one host (`gw.mjs`, `--add-host`). Checked from the server container: `https://sb-openapi.zalopay.vn/v2/query` reachable (HTTP 404 for a GET), `sandbox.vnpayment.vn`, `www.google.com` and `registry.npmjs.org` blocked (`EAI_AGAIN`). VNPay needs no call from the server: its result is checked by HMAC in `services/gateway.js`. The same bridge exposes port 3001 and Mailpit (64581) to this machine only. Until 23:37 (the bridge with the ZaloPay route started at 16:37 UTC) the server had no outside access at all; the test, contract, G1–G11 API, restart and `JWT_SECRET` phases ran that way.
- The marker's static server is emulated by `static.mjs`: `client/dist/` on `http://localhost:4173`, `/api` forwarded to port 3001.
- The scripts in this folder are the ones that ran, except that before committing `g-api.mjs`, `gw.mjs` and `static.mjs` received the imports, `console.info` and formatting that `npm run check` asks for; their logic is unchanged. They contain no credential; the paths in them are those of Vy's laptop.

## Results — checked by the assistant

| # | Check | Result |
| --- | --- | --- |
| 5 | `npm run check` (root, integration tree) | **PASS**, 77 s (`check-tail.txt`) |
| 5 | `client` `npm run build`, offline | **PASS**, 2 s; Vite warns that one chunk is over 500 kB (a warning, not an error) |
| 5 | `npm test` on an empty database (0 tables before), limits above | **792/792**, 0 fail, 0 cancelled, 0 skipped, 0 todo, **221.0 s** by Node (222.4 s wall), **79 s under the 300 s limit** (`npm-test-summary.txt`) |
| 5 | Server answers after `npm start` | 1.9–2.7 s in every start (limit 30 s) |
| 5 | Original checker `docs/requires/contract-check.mjs`, **without** `--strict-values`, every file of `docs/api/`, server stopped, seeded and started before each file | **17/19 files**; failing: `bookings-customer.md:168` and six examples of `staff-jobs.md` (904–979), see below (`contract-original-checker*.txt`) |
| 5 | The same with `--strict-values` | **15/19 files**; in addition `catalogue.md:184`, `catalogue.md:267` and `gallery.md:443` (`contract-strict-values*.txt`) |
| G1–G11 | API walk on one fresh seed (`g-api.mjs`) | **29/29**: catalogue without sign-in; all eight demo accounts sign in with their role, a wrong password 401; conversations with their statuses; the 09:00 clash "Mai bận 08:00–12:00 ngày 24/10/2026."; `Tạo booking` 409 `NOT_AGREED` before agreement, then 201 `GS-1025` `Chờ cọc 30%`; GS-1024 1 800 000 / 540 000 / 1 260 000; VNPay and ZaloPay listed as available; reminders, staff jobs, galleries and their refusals; Admin bookings; Superadmin accounts and settings, Admin 403 (`g1-g11-api-checks.txt`). It does not pay, upload or press Nhận ảnh |
| 4 | Restart without seed on `v6_ui` | **PASS**: 13 users, 5 bookings, 5 payments before and after; an account registered before the restart (201) signs in after it (200) |
| 4 | New `JWT_SECRET`, restart without seed | **PASS on the API**: Linh's old token 200 before; after the change 401 `UNAUTHENTICATED` "Bạn cần đăng nhập." on `/api/auth/me`, `/api/bookings`, `/api/admin/bookings`; signing in again gives a token that gets 200 |
| R8 | ZaloPay create/query through the allowed host | **Not checked**: only reachability; no order was created |

**Contract failures by cause.** Every one is an example the team scoped to PA#3 with `<!-- contract:pa3:start -->` … `<!-- contract:pa3:end -->` (decision of 8 December, `checks/contract-targets-20261208.md`), plus the JPEG body:

| File | Lines | Requests | Without strict | With strict | What it is |
| --- | --- | --- | --- | --- | --- |
| `bookings-customer.md` | 167–179 | 1 | FAIL (500 expected, 200 given) | FAIL | the PA#3 mock `?mode=error` example |
| `catalogue.md` | 183–194, 266–277 | 2 | PASS (status matches) | FAIL (lists not empty) | the PA#3 mock `?mode=empty` examples |
| `staff-jobs.md` | 903–990 | 6 | FAIL | FAIL | the mock payment sequence (`POST /api/payments/pay-3/result`, which Express does not have) |
| `gallery.md` | 443 | 1 | PASS | FAIL | the JPEG answer of an example with no body (AGENTS.md §7 exception) |

CI never shows the first three because `checks/run-server-contract.mjs` builds a PA#4 view that drops the `contract:pa3` blocks (`checks/contract-view.mjs`) before calling the same checker. The course's checker reads every fenced example of `docs/api/*.md` and knows nothing of these markers (`docs/requires/contract-check-README.md`, *What it reads*), so a marker running it as its README says gets the failures above. **No contract, checker, runner or rule was changed.**

**Options for the team (none applied):**

1. **Ask the course** whether the marking run honours the milestone scopes. Cheapest; the answer may come late.
2. **Take the PA#3-only examples out of `docs/api/*.md`.** They are already kept, with checksums, in `docs/api/mock/pa3/` (15 files), which the PA#3 job reads and the course checker does not (it reads `docs/api/*.md` only). A contract change in its own commit, with a line under `## Changes` of the three files and of `docs/api/README.md`, before anything else; CI and the mock job need a check that they still pass. Recommended by the assistant if the course does not answer, because it makes the course checker and CI agree.
3. Make Express answer `?mode=error` / `?mode=empty` or serve the mock payment route: **rejected**, it would fake behaviour on the real server.

## Results — checked by Vy (user interface)

| Step | Vy's report | Checked on this run? |
| --- | --- | --- |
| G1–G11 in the browser | Vy reported having checked the interface | **No.** No sign-in reached the V6 server: `users.last_login_at` has no value after the server started (22:35), there is no new payment, booking, preview, selection or reminder in `v6_ui`, and GS-1024 is still `Chờ cọc 30%`. The walk was therefore not made on `http://localhost:4173` of this run (possibly on the 5173 demo, which runs other code and data). Counted as **not checked on this SHA** |
| Real sandbox payment of GS-1024 (deposit and remainder) | — | **Not checked**: no VNPay or ZaloPay attempt exists in `v6_ui`; the server-side verification, amount, transaction reference and final status of a real payment are not established |
| Photos chosen, Nhận ảnh, reminder mail of GS-1024 | — | **Not checked** (they follow the payment) |
| 401 in the browser after the new `JWT_SECRET` (redirect to sign-in with a message, then sign in again) | — | **Not checked**; the API part above passes |
| Google Calendar on a separate Cloud project, create / reschedule / cancel | Vy reports on 15 December that she created the separate project per `docs/team/google-calendar-sync.md` and the three flows worked on the final #96 branch | Not part of this run; the SHA Vy used was not recorded by the assistant |

## Still open after V6

- The UI walk G1–G11 on `http://localhost:4173` of this run, with a real VNPay sandbox payment (deposit, then remainder), and the browser half of step 4. The run is still up: server on 3001, static server on 4173 (PID 19304), Mailpit on 64581, database `v6_ui` with the state above.
- A ZaloPay order through the allowed host, if the team wants ZaloPay shown as well as VNPay.
- The `contract:pa3` decision (options above), and the JPEG example (AGENTS.md §7, #103).
- `KE-HOACH.md`/`YEU-CAU.md` still say 16/12 (Vy's choice).

## Added on 16 December 2026 (results above unchanged)

- [pa3-scope-plan.md](pa3-scope-plan.md): option 2 for the `contract:pa3` examples, the nine requests, their verbatim copies in `docs/api/mock/pa3/`, the proposed diff and its checks. Proposed only; nothing in `docs/api/` or `checks/` was changed.
- [zalopay-manual-20261214.md](zalopay-manual-20261214.md): Vy's ZaloPay sandbox deposit of 14 December on the 5173 demo (`pay-4`, GS-1025, 540 000 đ, `Đã thanh toán`), data verified read-only. Not on the V6 run, so not counted as checked on this SHA.
- [ui-walk-guide.md](ui-walk-guide.md): where and how to walk G1–G11 on this run (`http://localhost:4173`, database `v6_ui`, tree `9446da8b`).
