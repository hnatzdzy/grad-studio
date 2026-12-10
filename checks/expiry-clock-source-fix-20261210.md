# Expiry clock source fix, gallery and staff (10 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-10T14-30-hang-expiry-clock-source-fix.md`, committed in `b0f6aff`. Assistant: Claude Code, Claude Opus 5.5, for Hằng. Nothing staged, committed or pushed. Earlier audit and its corrections: `checks/expiry-clock-regression-audit-20261210.md`.

## Tree

- Branch `hang/pa4-staff-gallery-api`, HEAD `b0f6aff7487edb3e008bc5402c0eb6cca95300a3`, tree `847e8ba9a52b0161497e054273ff1b43b802772a`. Index empty, no `MERGE_HEAD`. Only `client/dist/` untracked at the start; it is untouched.
- The red-test commit `264646233de83e0f1f9fc2961275d8cc8293b02a` is an ancestor of HEAD (`git merge-base --is-ancestor`, exit 0). The two committed test files are unchanged: blobs `9c85497b6e1ffd6e6b16694586d806cf6d8f4960` (test) and `1805572f7e38a6b958127d99ca57573725c55e29` (fixture), as in the audit's correction table.

Changed files (working tree):

| File | Owner | HEAD blob | After blob | SHA-256 after |
| --- | --- | --- | --- | --- |
| `server/src/repositories/gallery.js` | Hằng | `72d0dc7f` | `6daafaca6825cc6525ad4d321396c93bd7223095` | `28daa9545577ccef7e2c0053ce70f4d2c8dfe06bc15fb9c9041ca8bf250f48c8` |
| `server/src/services/gallery-state.js` | Hằng | `4e450d10` | `a37d6532b42d0ed9d3af09a0ee0b2da5d2144642` | `f03b21fed05f74c51795900fb80d6a7d0dee06be5e5e17d18f9f7473ef915b94` |
| `server/test/gallery-gateway-expiry-boundary.test.js` | Hằng | `ce4510f6` | `83c2abd2819a3a6330b25bb850e225297a5b875c` | `554f981575fa97f0f4dc049ff8eefbe436fe30d06d5945ecb0849261653d6281` |
| `server/test/gallery-expiry-clock-controls.test.js` (new) | Hằng | — | `6644d2347ef11108b672c44aec5e70497211bd25` | `b9dbb64331a2609289eb9bf4249ac5b882830f492a7883aea9cebf56958ce4bb` |
| `BACKEND.md` | shared | | | *Clocks of the gallery and staff jobs* paragraph and the *One clock for gateway deadlines* row of *Not done* |

Not changed: `server/src/gateway-deadline.js`, payment repositories and services, `clock.js`, `db.js`, app, test helpers, Vy's and Yến's source (including `bookings-admin`), schema, migrations, seed, `docs/api/`, mock, client, root `AI-LOG.md`/`brief.md`. F5 and O1 of the customer UI and Yến's legacy-extras/focus work are outside this turn.

## Source change

1. `remainingPayments(q, code, now, realNow)` reads `provider`, `gateway_expires_at` and `gateway_response` in addition to the payment columns, and decides `expired` in Node with Vy's `paymentExpired(row, now, realNow)`, only for `Chờ thanh toán` rows. It adds `deadline = gatewayDeadline(row) ?? expires_at`. The three gateway columns are dropped from the returned rows, so no DTO can carry them. The SQL no longer contains `CURRENT_TIMESTAMP`.
2. `loadState(q, code, now, { lock, realNow })` captures the actual time with `new Date()` immediately after `lockBooking` returns when `lock` is set, otherwise just before the payments are read; a given `realNow` (tests) takes precedence. Lock order unchanged: booking, then (in the staff callers) the job, then choice and editing rows.
3. `liveUntil` is the latest `deadline` of the live attempts, the instant the payment side names in its PO 37 refusal (`gatewayDeadline(pending) ?? pending.expires_at` in `services/payments.js`). For a real attempt it equals the served `expiresAt` (both are written from one deadline by `create`), so contract outputs for real attempts are unchanged. `paymentDto` is unchanged: an expired pending row is served `Thất bại`, settled at its stored `expiresAt`, as `expireOne` stores it.

No helper signature changed. Settlement (`receivedAt` captured before the transaction, `services/payments.js`) is not touched.

### Call paths checked

| Path | Lock | Actual time captured |
| --- | --- | --- |
| `GET …/gallery` (`ownedState`) | no | before the payments read |
| `PUT …/selection`, `POST …/receive` (`ownedState` lock, then answer `loadState`) | yes | after `lockBooking`; the answer's read inside the same transaction, also after the lock |
| `GET /api/staff/jobs`, `GET …/{id}`, `checkUpload` (`ownJob` without lock) | no | before the payments read |
| `PATCH …/{id}`, `POST …/photos`, `PATCH …/editing`, `POST …/editing/report` (`ownJob` lock, answer `loadState`) | yes | after `lockBooking`; the answer's read, also after the lock |

No other caller of `remainingPayments` or `loadState` exists in `server/src`.

## Baseline (before the fix, HEAD `b0f6aff`)

Run once because the audit's runs were on untracked files over `b63d52d`, not on the committed tree. Server source is identical between `b63d52d` and `b0f6aff` (`git diff b63d52d HEAD -- server/` lists only the two test files).

```sh
cd server
node --env-file-if-exists=.env --test --test-concurrency=1 test/gallery-expiry-clock-regression.test.js
```

**6 tests, 4 pass, 2 fail, exit 1.** Failing: 1a (lock-wait PATCH) and 2a (unbackfilled legacy VNPay). Controls 1b, 2b, 2c, 2d pass. Same result as the audit's correction.

## After the fix

Environment: `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`, PostgreSQL 17), 0 other sessions and port 3001 free before each run, everything sequential. Node 22.20.0, Windows. Tests start their own in-process Express with test secrets (`gatewayEnv`); no gateway, sandbox or SMTP contacted.

| Command (from `server/` unless noted) | Result |
| --- | --- |
| `test/gallery-expiry-clock-regression.test.js` | **6/6 pass**, exit 0 (1a and 2a now green; controls unchanged) |
| `test/gallery-expiry-clock-controls.test.js` (new) | **3/3 pass** |
| `test/gallery-gateway-expiry-boundary.test.js` (setup refactored, below) | **4/4 pass** |
| The three files above again after `prettier --write` (final bytes) | 13/13 pass |
| `gallery-staff-payment-expiry`, `R8-clock-backfill`, `R8-vnpay-deadline`, `R8-receive-time`, `R8-PO37-live-checkout`, `R6-PO37-remaining-checkout`, `R6-remaining-payment`, `R6-steps`, `R5-photo-choice`, `staff-jobs`, `integration-selection-payment-final-link`, `clock` | **102/102 pass** |
| `npm test` (full server suite, sequential) | **650/650 pass**, 84 suites, 455 s (641 before + 6 regression + 3 controls) |
| From the root, PA#4 strict runner as CI runs it: random `JWT_SECRET` and `VNP_HASH_SECRET`, `VNP_TMN_CODE=CONTRACTCHECK`, `UPLOAD_DIR` and `--output` in a temporary folder outside the repository, `node --env-file-if-exists=server/.env checks/run-server-contract.mjs` | **exit 1**: 13/14 files pass, 175/176 examples. The one failure is the known binary `gallery.md:442` (`GET /api/previews/ph-GS-1020-001`). Not counted as a pass. `staff-jobs.md` 52/52, `payments.md` 8/8, `gallery.md` otherwise 17/18 |
| From the root, one fresh mock on 3001, `node checks/run-mock-contract.mjs --base http://localhost:3001` (preserved PA#3 set) | **162/162**, exit 0; mock stopped after, port 3001 free |
| `npm run check` (root) | pass, after `prettier --write` on the two test files (the first check reported their formatting) |

Not run: browser checks (no UI behaviour changed), CI (nothing pushed).

### New controls (`gallery-expiry-clock-controls.test.js`)

Run once against the pre-fix source (the two source files temporarily replaced by their HEAD versions, then restored; blobs above checked after): 1 pass, 2 fail. So controls 2 and 3 cover the change, control 1 guards against expiring too early.

1. **Live attempt after a lock wait.** A real attempt from `POST /api/payments` (deadline about 15 minutes ahead on the actual clock). The test holds GS-1020's lock, sends the shoot `PATCH`, waits until it is blocked (`pg_stat_activity`), releases. Answer `409` rule 7 with `details.expiresAt` and the sentence naming the stored gateway deadline; gallery still `Chờ thanh toán`. Green before and after.
2. **Selection save after a lock wait.** Same synchronisation for `PUT …/selection`; while it is blocked the deadline is set to its transaction start + 1 ms and the lock is released only once `clock_timestamp()` is past it. The `200` answer lists the attempt `Thất bại`, `settledAt` = `expiresAt`; the row stays `Chờ thanh toán` (no write). Red before the fix (pending), green after.
3. **Legacy URL-only VNPay attempt still ahead.** API-created attempt given the pre-`3344ebe` shape (business 14:00–14:15 on 23/10/2026, `gateway_expires_at` NULL, URL stamp one day after the actual time). Gallery `Chờ thanh toán` with served `expiresAt` 14:15 (the row); staff detail and `PATCH` hold to the URL deadline (`409`, `details.expiresAt` = URL deadline); a second `POST /api/payments` refuses with PO 37 and the same `expiresAt`; payment read `Chờ thanh toán`; the column stays NULL. Red before the fix (the hold named 14:15), green after.

### Boundary test refactor (`gallery-gateway-expiry-boundary.test.js`)

The file fixed the actual time through PostgreSQL's `CURRENT_TIMESTAMP` of its transaction; the source no longer reads it. Its setup now gives one explicit `ACTUAL_NOW` (`2026-12-10T15:00+07:00`) to `remainingPayments` (fourth argument) and `loadState` (`realNow`) and places each gateway deadline at `ACTUAL_NOW` plus the same offsets (0, −1 s, +1 s). Every assertion is kept as it was: equality expired, before live, after expired, `liveUntil` of the live row, paid stays paid with its own `settledAt`, no-gateway follows the business clock at its instant. Header comment updated to say so. No test of Vy or Yến was edited.

## Limits

- A real difference between the database server's clock and Node's clock was not produced; after the fix nothing on these paths reads the database clock for the decision, but the HTTP lock-wait proofs still establish the deadline on `clock_timestamp()` (database) while the code captures Node time after the lock. Measured skew in the audit: database ahead of Node by about 1.5–2.5 ms. In 1a and control 2 the deadline is the blocked request's transaction start plus 1 ms, and the lock is released only after the block was observed (10 ms polls), the deadline written and `clock_timestamp()` seen past it, so the margin is usually several milliseconds; it was not measured, and a run where Node's time after the lock is still before the deadline would fail those tests. Each passed in every run of this turn (three runs of each file).
- `POST …/receive` after a lock wait is not exercised: its rule reads only *paid*, not *live*, and it shares `ownedState`/`loadState` with the selection save, which is exercised. Staff editing, report and upload share `ownJob`/`loadState` with the staff `PATCH`, which is exercised. This is source and call-path review, not a test.
- The legacy rows are constructed old-shape data from API-created attempts, never confirmed; no row from a deployed pre-`3344ebe` database was examined.
- ZaloPay rows without a stored deadline have no URL fallback, on both sides (Vy's helper).
- **Contract note (Hằng to decide):** `staff-jobs.md` rule 7 says the hold names "the latest live `expiresAt`". For real attempts that is the same instant. For an unbackfilled legacy VNPay attempt it now names the URL deadline (as the payment side's PO 37 refusal does) while that payment is still served with its stored business `expiresAt`. This follows the brief's requirement that hold deadlines agree with the helper; if the contract wording should say so, it is a separate contract commit. No contract file was changed.
- Admin reschedule and cancel (Yến, `bookings-admin`) keep their own expiry check (`isExpired` with Node time; `expirePayments` with `CURRENT_TIMESTAMP`, no legacy URL). Not changed here.
- Session cleanup: 0 other sessions on the test database after the runs; the mock and every Express started by the runners were stopped, port 3001 free.

## Codex review and contract decision (10 December 2026, 16:01)

Codex reviewed the two production diffs, call sites, new controls, boundary refactor and records. The four after-blobs match the table above; the original two regression files and Vy's gateway/payment source have no Git changes. An AST comparison confirms all14 boundary assertions are unchanged; only fixture/setup clocks and function arguments changed. Syntax checks on the modified source and new controls passed. Codex did not rerun DB/server/contract suites; the650/650 and other execution counts remain Claude's local results. No new source blocker was found in this review, subject to the clock-skew and call-path limits above.

The contract decision is to name the latest effective live deadline in staff rule7, including the trusted stored VNPay URL fallback. For an unbackfilled historical row, the rule7 message/details deadline can differ from the stored `expiresAt` retained on a payment DTO. That is now drafted explicitly in `docs/api/staff-jobs.md`, with matching legacy/capture-point clarification in `docs/api/gallery.md`; neither adds a response field. Executable examples remain byte-equivalent after newline normalisation (staff116blocks, gallery36blocks). Both resource change sections record the clarification. The contract-only commit must precede the source commit; the source and its boundary-call compatibility setup should be committed atomically. No source was changed by Codex, and no commit or push was made during this review.

## Approved local commits (10 December 2026, 16:04)

Hằng approved four separate groups. Codex ran `npm run check` successfully before each of the first three commits and verified their exact staged paths and whitespace: contract `41376d0898056d60455430577ad2418da7f094a7` (gallery/staff documents, executable examples preserved), source plus boundary compatibility setup `9940703ef89a94967e1114f9ba10172c680f0c3d` (three files matching the reviewed blobs), and new controls `499480a10d1dd4d959c7c7a26d582b5e9a2fe049` (the reviewed control blob only). Contract is an ancestor of source, and the original red-test commit remains earlier in history. Records form the fourth approved group. Codex did not rerun DB/server/contract tests during committing, so650/650 remains Claude's local result. No push or GitHub merge was performed; the published CI on a8f6a80 predates this fix.
