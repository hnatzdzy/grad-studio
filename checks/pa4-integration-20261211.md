# Local integration of #77, #89, #90 and main (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T09-31-hang-integrate-reviewed-pa4-updates.md`, committed in `71695617213c3213ea7078fd2f51e8d9355ecc99`. Work by Claude Code (Claude Opus 5.5) for Hằng, sequential, in the main workspace. Evidence: [`pa4-integration-20261211/`](pa4-integration-20261211/). Earlier review of the targets: [`tagged-pr-followup-20261211.md`](tagged-pr-followup-20261211.md).

Nothing was pushed and nothing was changed on GitHub. The two Approve reviews on #89 (`6291917880`) and #90 (`6291918239`) were posted by Codex with Hằng's approval before this turn; they are not this turn's work.

## Starting state and targets

| | Value |
| --- | --- |
| Branch / HEAD | `hang/pa4-staff-gallery-api` at `7169561`; tracked tree and index clean; only `client/dist/` untracked (99 files) |
| Remote refs at start (`git ls-remote`, `gh pr view`) | `yen/bookings-admin` = `c0ce349` (#77 OPEN Draft), `vy/s4-audit` = `8788605` (#89 OPEN, APPROVED), `vy/backend-docs-refresh` = `e63351b` (#90 OPEN, APPROVED), `main` = `1ace55b`, `hang/pa4-staff-gallery-api` = `7d945ff` (#84 OPEN Draft). All equal the pinned SHAs; no newer commit out of scope |
| Not yet in HEAD | `c0ce349` 7 commits, `8788605` 5, `e63351b` 4, `1ace55b` 8 |
| Author | `Truc Hang`, as configured; no AI co-author or sign-off |

## Merge commits

Each step: `git merge --no-ff --no-commit <full SHA>`, staged paths listed, each staged blob compared with the target's blob, `git write-tree` compared with `git merge-tree --write-tree`, `git diff --cached --check`, then `npm run check` (exit 0) immediately before the commit. No conflict at any step.

| Step | Commit | Parents | Tree | Staged paths |
| --- | --- | --- | --- | --- |
| #77 | `39035d2c8177fe4457f7aee1230a6f7eedec3f09` — Merge the post-lock Admin payment expiry fix for rescheduling and cancellation (#77) | `7169561`, `c0ce349` | `db7ad90` | M `server/src/services/bookings-admin.js`, M `server/src/repositories/bookings-admin.js`, A `server/test/R7-admin-payment-expiry.test.js`, A Yến's brief and AI-LOG |
| #89 | `04e12686b9e3f6d4bc868ee0031719cda0575e7e` — Merge the strengthened S4 ownership and role audit (#89) | `39035d2`, `8788605` | `d5aade7` | A `server/test/S4-rubric-gaps.test.js`, `checks/s4-audit-20261210/` (README, two TAP), two briefs, two AI-LOG entries |
| #90 | `c03373bc5451ae76191ed98a1587385eb9887843` — Merge the refreshed backend documentation and reproduction notes (#90) | `04e1268`, `e63351b` | `bc04d4d` | M `BACKEND.md`, A `checks/backend-docs-20261210/` (9 files), three briefs, three AI-LOG entries |
| main | `5a9d40d3b45383ca476f46bcb4c01b1dad09cc44` — Merge main with the Admin bell follow-up (#87) into the staff gallery integration | `c03373b`, `1ace55b` | `6b80fd3` | M `AdminNotifications.jsx`, `Layout.jsx`, `StudioHeader.jsx`, `studio-chrome.css`; A bell harness, its evidence (6 PNG) and two briefs/AI-LOG entries |

Every staged blob equalled the target's blob. Whole result: `git diff --name-only 7169561 5a9d40d` (45 paths) equals the union of the four target deltas, and every one of those paths has the target's blob. The subtrees `client/src/pages/customer`, `client/src/pages/admin`, `client/src/styles`, gallery source and `server/src/gateway-deadline.js` have no diff from `7169561`: O1, catalogue refresh, gallery/staff expiry, request-form CSS and the #86 focus guard are preserved.

**Whitespace:** `git diff --cached --check` reported one line on the #77 step: `docs/brief/entries/pa4/2026-12-11T00-11-yen-bookings-admin-payment-expiry-audit.md:31: new blank line at EOF`. That is Yến's file, byte-equal to the target; it was kept, not edited. All other paths were clean, and the other three steps were clean.

**#87 overlap:** the four chrome files had no local change since `4239197`, so there was no textual overlap. #87 adds `tabIndex={-1}` to `main` and an inline Admin-only alert. Behaviour was checked in the browser runs below.

## Verification on tree `6b80fd3` (HEAD `5a9d40d`)

Environment: Windows, Node 22.20.0, Chrome (installed), PostgreSQL 17.11 in container `gradstudio-hang-pg17-test` at `127.0.0.1:55437/gradstudio_test`. Docker Desktop was not running at first. With Hằng's approval in the session, Claude launched it; the container came up with the engine (started 09:43 +07), and 0 other sessions were on the database. Every server process ran through a wrapper (scratchpad `with-test-env.mjs`): it reads only `DATABASE_URL` from `server/.env`, refuses any other host/port/database, removes `VNP_*`, `ZALOPAY_*`, `SMTP_*`, `MAIL_*` and `JWT_*`, and sets `APP_NOW=2026-10-23T14:00`, a random `JWT_SECRET` and a temporary `UPLOAD_DIR`. For the contract run it adds a random `VNP_HASH_SECRET` and `VNP_TMN_CODE=CONTRACTCHECK`, as CI does. No `--env-file`, gateway or SMTP. Runs were sequential.

| Check | Command | Result | Evidence |
| --- | --- | --- | --- |
| `npm run check` | before each merge commit | exit 0 ×4 | — |
| Runner tests | `node --test checks/*.test.mjs` | **6/7**, exit 1: `checker crashes, signals…` gets `null` instead of `SIGTERM`. Known Windows limitation (Yến's log; Ubuntu CI 7/7). Runner files unchanged by the merges | `runner-tests.txt` |
| Root tests | `npm test` | **224/224** | `root-tests.txt` |
| PA#3 normal | fresh `node mock/server.mjs` on 3001, `node checks/run-mock-contract.mjs --base http://localhost:3001` | **162/162** | `pa3-mock-contract.txt` |
| Client build | `npx vite build --outDir <abs temp> --emptyOutDir` | exit 0; existing >500 kB chunk warning | `client-build.txt` |
| Targeted server | `node --test --test-concurrency=1` on the 10 files of the brief | **86/86**, 59 s; includes all 21 `R7 Admin …` and all 7 S4-rubric cases | `targeted-tests.tap` |
| Full server | `node --test --test-concurrency=1 "test/*.test.js"`, once | **679/680, exit 1**, 386 s, 84 suites, 0 cancelled/skipped/todo | `server-full.tap`, `.exit.txt` |
| Rerun of the failing file | `R7-admin-payment-expiry.test.js` ×3 | 21/21 each time | `r7-admin-rerun-{1,2,3}.tap` |
| PA#4 strict | `node checks/run-server-contract.mjs --output …` | **FAIL, exit 1: 174/175 examples, 13/14 files**, only `gallery.md:443 GET /api/previews/ph-GS-1020-001 → 200` | `pa4-contract.txt`, `pa4-contract-results.json` |
| Admin bell (#87) | `node checks/admin-bell-review.browser.mjs`, simulated API | **9/9**: focus and both failed-receipt routes at 360/768/1280 | `admin-bell.txt`, `admin-bell/` |
| #86 guard on Express | `checks/pr86-accessibility/setup.mjs`, Express on 3001, `focus-guard-review.browser.mjs --run guard` | **47/48**: all 8 cases (send/create, wait/moved, 360/1280) pass; held POSTs answered 201. The one failure is the Nu step: `UnsupportedClassVersionError`, vnu 26.12.9 needs Java 17+, only Java 11.0.33 is installed | `focus-guard-guard.txt`, `focus-guard/guard/` |
| Request form, Chrome text 32 px | `customer-po36-ui/setup.mjs`, Express, `customer-final-verification.browser.mjs --scenario catalogue-32`, no `--vnu` | **78/78**. Same 78 check names as the earlier 79/79 run; the missing one is the Nu check, not run | `customer-catalogue-32.txt`, `customer/catalogue-32/` |
| Request form, 16 px control | same, `--scenario catalogue-16` | **77/77**. Earlier 78/78 minus the Nu check | `customer-catalogue-16.txt`, `customer/catalogue-16/` |
| `client/dist/` | per-file `sha256sum`, sorted, start vs end | identical, 99 files | — |

The catalogue fixture read a temporary env file with only `DATABASE_URL`. JSON evidence was formatted with Prettier after the runs; TAP/TXT are raw.

**Raw evidence whitespace (kept byte for byte):** 30 text files have trailing blanks.
- 26 `customer/*/html/*.html.txt`, line 12 only: the app's own markup, as in earlier evidence. *(Wrong distribution: see the 10:16 correction.)*
- Four raw tool outputs: `client-build.txt`, `runner-tests.txt`, `customer-catalogue-16.txt` and `customer-catalogue-32.txt`.

A staged whitespace check of the evidence commit should exclude exactly these paths. The report, the AI-LOG entry and the `BACKEND.md` change are clean.

## Findings

1. *(Cause stated too firmly: see the 10:16 correction.)* **Medium (owner Yến), intermittent test failure, not a product failure.** In the full run, `R7 Admin cancel deposit persists expiry after waiting across the gateway deadline` failed at its own precondition `assert.ok(new Date() >= new Date(deadline), 'Node actual clock also passed before release')` (`R7-admin-payment-expiry.test.js:173`). This check runs while the competing lock is still held, before the Admin request is released, so it does not exercise the fix. `waitUntilActualTimePasses` returns as soon as PostgreSQL's microsecond `clock_timestamp()` passes the deadline, but `Date` has millisecond resolution. In the three reruns, the PostgreSQL margin past the deadline was 612 µs to 16.3 ms. A measured PostgreSQL−Node offset of −0.4…+0.7 ms (10 samples) can leave Node just before the deadline. Suggested fix for Yến: wait until Node also passes, or add a margin, rather than asserting it. Not changed here (test, owner's file).
2. **Unchanged, open:** binary `gallery.md:443` FAIL in PA#4 strict. Checker, runner and contract untouched; no exception decided.
3. **Environment, not product:** Windows runner 6/7; Nu not run (Java 11).

No new product failure was found in the integrated tree. *(See the 10:16 correction: the full suite is FAIL and the cause of its one failure is not proven.)*

## Not run or not established

- Nu HTML validation of the new rendered documents (Java 17+ missing). *(Done later as a separate run: see the 10:16 correction.)*
- Runs `main`, `text-200`, `extra` of the guard harness, and the customer `decline`/`pending-leave` scenarios. Their source did not change in these merges; the brief asked for the affected interactions only.
- CI on the integrated head: published #84 is still `7d945ff`. This local verification is not CI.
- Screen reader, Accessibility pane by a person, contrast, cross-browser, touch, real gateway or SMTP, and a manual GS-1024 walk-through.

## Documentation

`BACKEND.md` gets a dated section “Local integration note (11 December 2026 09:57, Hằng)” under *Not done*. It says the Admin reschedule/cancel rows describe `7d945ff` and that the local tree has `8a4602e`. It lists the merge commits, the not-pushed state and the checks above. Earlier rows and other people's text are unchanged.

## Open decisions for Hằng

- Whether finding 1 should be raised with Yến before pushing, or pushed as is with the note.
- Push the local branch to #84 (separate approval), then read CI on the new head.
- The binary `gallery.md:443` decision.

## Correction (11 December 2026 10:16)

Request: `docs/brief/entries/pa4/2026-12-11T10-08-hang-correct-integration-record-and-complete-nu.md`, committed in `4f357a2`, after Codex reviewed this report. The text above is kept as first written. Where it differs, this section replaces it.

### Finding 1: facts versus hypothesis

Facts from the saved evidence:

- The full server suite on tree `6b80fd3` is **FAIL, 679/680**, exit 1 (`server-full.tap`, `server-full.exit.txt`). It stays FAIL in this record.
- The failure is `R7 Admin cancel deposit persists expiry after waiting across the gateway deadline`, at the assertion `Node actual clock also passed before release`, `server/test/R7-admin-payment-expiry.test.js:173`. This assertion is inside the `withBookingLockHeld` callback of `afterLockWait`, so it ran while the lock was held and before the Admin request was released.
- The ten targeted files passed 86/86 (`targeted-tests.tap`). Three later runs of that file alone passed 21/21 each (`r7-admin-rerun-{1,2,3}.tap`).
- The failing case printed no `blocked/deadline/observed` line, so its own margin is unknown.
- Each passing lock-wait case prints one JSON line with `deadline` and `observed` (PostgreSQL `clock_timestamp()`). In the 14 saved lines (`server-full.tap` 2, `targeted-tests.tap` 3, each rerun 3), `observed − deadline` ranges from **612 µs** (rerun 1) to **19.3 ms** (`server-full.tap`). These values were computed by subtracting the two timestamps of each line.

Hypothesis, not proven: the harness stops waiting once PostgreSQL's microsecond clock passes the deadline. Line 173 then compares Node's millisecond `Date` with that deadline. With a small margin, Node could still be before it, so the failure may be a timing issue in the test setup.

- The earlier statement “not a product failure” is withdrawn. The evidence supports the timing hypothesis but does not prove it, and it does not show that the product has no defect.
- The earlier “measured PostgreSQL−Node offset of −0.4…+0.7 ms (10 samples)” came from a one-off script in the previous session. Its output went only to the console and was **not saved**, so it cannot be checked against raw evidence and Codex has not verified it. It is withdrawn as evidence.
- The failure was not reproduced again in this turn.

Reported to Yến, with these facts and the hypothesis marked as unproven: https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7608524281. Her test was not changed.

### Raw files with trailing blanks: exact list

The earlier count “26 customer HTML” was wrong. The 30 files are:

- 18 customer HTML: 9 in `customer/catalogue-32/html/` and 9 in `customer/catalogue-16/html/`, line 12 each;
- 8 Admin guard HTML in `focus-guard/guard/html/`, line 12 each;
- 4 tool outputs:
  - `client-build.txt`, line 136;
  - `runner-tests.txt`, lines 14, 16, 26 and 28;
  - `customer-catalogue-16.txt`, line 47;
  - `customer-catalogue-32.txt`, line 48.

The lists were made with `grep -lE "[[:blank:]]$"` over the TXT/TAP/JSON files of the folder. The new `nu-supplementary/` files have no trailing blanks. Exclude exactly these 30 paths from the staged whitespace check of the evidence commit, and no others:

  - `checks/pa4-integration-20261211/client-build.txt`
  - `checks/pa4-integration-20261211/customer-catalogue-16.txt`
  - `checks/pa4-integration-20261211/customer-catalogue-32.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-blocked-text-16-1280.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-blocked-text-16-360.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-blocked-text-16-768.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-dropped-text-16-1280.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-dropped-text-16-360.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-dropped-text-16-768.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-restored-text-16-1280.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-restored-text-16-360.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-16/html/cat16-restored-text-16-768.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-blocked-text-32-1280.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-blocked-text-32-360.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-blocked-text-32-768.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-dropped-text-32-1280.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-dropped-text-32-360.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-dropped-text-32-768.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-restored-text-32-1280.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-restored-text-32-360.html.txt`
  - `checks/pa4-integration-20261211/customer/catalogue-32/html/cat32-restored-text-32-768.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-create-1280-moved.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-create-1280-wait.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-create-360-moved.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-create-360-wait.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-send-1280-moved.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-send-1280-wait.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-send-360-moved.html.txt`
  - `checks/pa4-integration-20261211/focus-guard/guard/html/guard-send-360-wait.html.txt`
  - `checks/pa4-integration-20261211/runner-tests.txt`

### Supplementary Nu run (separate from the browser runs)

Details: [`pa4-integration-20261211/nu-supplementary/README.md`](pa4-integration-20261211/nu-supplementary/README.md).

The 26 saved HTML documents above (18 customer, 8 guard) were validated in place with the same `vnu.jar` 26.12.9 (SHA-256 `92b0cb70…`). The runtime was a verified Temurin JRE 21.0.13.1 archive in the session scratchpad. Result: **exit 0, 26 documents, 0 errors, 0 warnings**. A control document with three deliberate errors gave exit 1 and 3 errors.

The browser results are unchanged:

- guard `results.json` stays **47/48**, with its failed Nu step;
- `catalogue-32` stays 78/78 and `catalogue-16` 77/77, both without Nu.

This later run does not replace the server tests, PA#4 strict (still FAIL at `gallery.md:443`) or CI on #84.

### Preservation

- The 224 original evidence files have the same per-file SHA-256 as at the start of this turn (`sha256sum`, sorted, compared line by line). The 6 new files are all under `nu-supplementary/`.
- `client/dist/` keeps its 99 file hashes.
- No product source, test, helper, contract, seed, checker, runner or merge commit changed, and no DB or Docker was used.
