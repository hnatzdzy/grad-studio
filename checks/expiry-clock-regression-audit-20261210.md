# Expiry clock audit and regressions, gallery/staff against payments (10 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-10T10-38-hang-expiry-clock-regression-audit.md`, committed in `b63d52d`. Assistant: Claude Code, Claude Opus 5.5, for Hằng. Test-only turn: no production source, shared helper, schema, seed or contract changed. Nothing staged or committed.

## Tree

- Branch `hang/pa4-staff-gallery-api`, HEAD `b63d52dd904a5d96bf8773218498ce8df844b090`. Index empty, no `MERGE_HEAD`. Before the work only `client/dist/` was untracked; it is untouched.
- New files (untracked):

| File | git blob | SHA-256 |
| --- | --- | --- |
| `server/test/gallery-expiry-clock-regression.test.js` | `6b782449c8f62371d51aaf537116f98a0154316b` | `126538a3f5ef1239a968c9b3d8b474ae3bbb72b1abe85eebafa67fb7f02dddc2` |
| `server/test/fixtures/gallery-expiry-clock-regression.js` | `f4d1d18e08e42cb299c8c0f14def33dc2db557ce` | `af5c4b8fb7d122fbf0912aa61a82d3baff6d0bc687c8aa0d6f262d7a56ceab0d` |

Plus this report and the AI-LOG entry `docs/ai-log/entries/pa4/2026-12-10T10-50-hang-expiry-clock-regression-audit.md`.

## Clock matrix (source at `b63d52d`)

| Path | Business deadline | Gateway deadline compared with | Legacy URL deadline | Writes |
| --- | --- | --- | --- | --- |
| `GET /api/bookings/{code}/gallery` → `loadState` → `remainingPayments` (`repositories/gallery.js`) | `expires_at <= ctx.now()` | `CURRENT_TIMESTAMP` of the database (one statement, pool) | not read | no |
| `GET /api/staff/jobs[/{id}]` → `loadState` | same | `CURRENT_TIMESTAMP` (pool, per statement) | not read | no |
| `PATCH /api/staff/jobs/{id}` → `inTransaction` → `ownJob(lock)` → `loadState(lock)` | same | `CURRENT_TIMESTAMP` = **start of the transaction**, before the booking lock is acquired | not read | job only |
| `PUT …/selection`, `POST …/receive` (`services/gallery.js`) | same | `CURRENT_TIMESTAMP` = transaction start, before the lock | not read | booking/choice |
| `POST /api/payments` → `liveAttempt` (Vy) | `paymentExpired(p, ctx.now(), new Date())` | Node `new Date()` read after the booking lock | `vnpayDeadline` of `gateway_response.redirectUrl` when the column is NULL | inserts a new attempt |
| `GET /api/payments/{id}` → `expireOne` (Vy) | same | Node `new Date()` at the call | same | stores `Thất bại` |
| `confirm` / `settle` (Vy) | same | Node `receivedAt`, captured **before** the transaction and lock | same | settles |
| Migration 010 (Vy) | — | — | backfills `gateway_expires_at` (and `expires_at` when later than `created_at`) of pending VNPay rows from a canonical sandbox URL, once | yes |

Each side captures its actual time at a different point: payment creation after the lock, settlement before it, the gallery and staff transactions at `BEGIN`. `payments.md` says expiry "receives the application clock and actual gateway clock explicitly, with no implicit database wall clock"; the gallery/staff path uses the implicit database clock. `gallery.md` and `staff-jobs.md` *Live, expired and paid* say a real gateway attempt is compared "with the actual current time", and name "legacy" attempts only among those "with no real gateway link". Whether a VNPay attempt whose deadline is only in its stored URL is "legacy" (business clock) or "real gateway" (URL deadline) is not decided by those two contracts.

## Commands

All sequential on `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`, PostgreSQL 17). Docker Desktop was stopped at the start and was started by the assistant; the container came up and no other session was connected (`pg_stat_activity` count 0) before each run. Port 3001 free. No Express left running between runs (the tests start their own in-process server). Random test secrets from the test helpers, `gatewayEnv` of `test/helpers/f7.js`; no gateway, sandbox or SMTP contacted. Node 22.20.0, Windows.

```sh
cd server
node --env-file-if-exists=.env --test --test-concurrency=1 test/gallery-expiry-clock-regression.test.js
node --env-file-if-exists=.env --test --test-concurrency=1 test/gallery-gateway-expiry-boundary.test.js
node --env-file-if-exists=.env --test --test-concurrency=1 test/gallery-staff-payment-expiry.test.js
node --env-file-if-exists=.env --test --test-concurrency=1 test/R8-clock-backfill.test.js
node --env-file-if-exists=.env --test --test-concurrency=1 test/R8-vnpay-deadline.test.js
cd .. && npm run check
```

## Results

New file `gallery-expiry-clock-regression.test.js`: **7 tests, 4 pass, 3 fail, exit 1.** The three failures are the intended red regressions; the same three failed in each of three runs (the last after Prettier formatting, on the hashed bytes above). An earlier run failed differently: section 1 could not see the blocked PATCH because `pg_stat_activity` is snapshotted inside a transaction; the fixture now calls `pg_stat_clear_snapshot()` before each poll. That was a test defect, not a product result.

| # | Test | Result | Level |
| --- | --- | --- | --- |
| 1a | a deadline passed after the PATCH began but before it read is expired (expected red) | **fail** | HTTP |
| 1b | control: a deadline before the PATCH began is expired after the same lock wait | pass | HTTP |
| 2a | before migration 010 gallery and staff agree with the payment read (expected red) | **fail** | HTTP |
| 2b | control: after migration 010 backfills the stored deadline, gallery and staff see it expired | pass | HTTP |
| 2c | control: a malformed vnp_ExpireDate is not trusted; both sides follow the business clock | pass | HTTP |
| 2d | control: an untrusted host is not trusted; both sides follow the business clock | pass | HTTP |
| 3 | the same row and the same later actual time give the same answer (expected red) | **fail** | repository, not HTTP |

Existing tests, run as controls: `gallery-gateway-expiry-boundary` 4/4, `gallery-staff-payment-expiry` 9/9, `R8-clock-backfill` 5/5, `R8-vnpay-deadline` 3/3. `npm run check` passed after `prettier --write` on the two new files (the first check reported their formatting). Whitespace: no trailing blanks, no CR, final newline, `git diff --no-index --check` clean for both files.

Not run: the full server suite, PA4/PA3 runners, browser, CI. Nothing they cover changed.

## Red assertions

**1a, capture point (HTTP, `PATCH /api/staff/jobs/job-GS-1020-shoot`).** A real VNPay remaining attempt is created through `POST /api/payments`. The test holds GS-1020's booking lock in its own transaction, sends the PATCH `Hoàn thành → Đang làm`, waits until `pg_stat_activity` shows it blocked on `SELECT code FROM bookings WHERE code = $1 FOR UPDATE`, reads that session's `xact_start`, sets the stored deadline (and `expires_at`) to `xact_start + 1 ms`, checks on `clock_timestamp()` that the actual time is already past it, and commits. Expected the PATCH to be accepted, because at the moment it reads the payment the deadline has passed:

```
actual   { patchStatus: 409, patchJob: 'Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau 10:48 ngày 10/12/2026.',
           paymentsLive: false, paymentsExpired: true, gallery: 'Thất bại' }
expected { patchStatus: 200, patchJob: 'Đang làm', paymentsLive: false, paymentsExpired: true, gallery: 'Thất bại' }
```

On the same unchanged row, Vy's `liveAttempt` and `paymentExpired` (given a later `clock_timestamp()`) and a gallery read made right after all say expired, while the PATCH refused with a hold whose deadline had already passed. Control 1b (deadline 1 ms before `xact_start`) is accepted, so the lock wait itself does not cause the 409. The window is the lock wait: a PATCH queued behind another booking transaction across the deadline is refused.

**2a, unbackfilled legacy VNPay (HTTP, gallery, staff detail, staff PATCH, then `GET /api/payments/{id}`).** The attempt is created through the API, then the fixture gives it the shape `create` wrote before `3344ebe`: `created_at` 14:00 and `expires_at` 14:15 on the business clock (23/10/2026), `gateway_expires_at` NULL, the stored checkout URL with `vnp_ExpireDate=20261201090000` (1/12/2026 09:00, before the actual time; checked on both clocks). Gallery and staff are read first; the payment read, which stores the expiry, is last, and the row is checked still `Chờ thanh toán` before it.

```
actual   { gallery: 'Chờ thanh toán', canPay: true, notice: 'Khách đang thanh toán 70%. … sau 14:15 ngày 23/10/2026.', allowed: [], patch: 409, payments: 'Thất bại' }
expected { gallery: 'Thất bại',       canPay: true, notice: null,                                                   allowed: ['Chưa bắt đầu','Đang làm'], patch: 200, payments: 'Thất bại' }
```

Customer impact: the gallery lists a pending attempt (the client offers to resume it through `/thanh-toan-thu/{id}`), whose payment read then answers `Thất bại`; both staff jobs are held until 14:15 on the business clock. Control 2b: after rerunning migration 010 on the same shape the column holds 1/12 09:00 and the gallery, staff detail, PATCH (200) and payment read agree. Controls 2c/2d: a malformed stamp and an untrusted host are not trusted by either side; both follow the business clock (pending, hold until 14:15), and the column stays NULL.

**3, repository comparison (not HTTP).** In one transaction, the stored deadline is `CURRENT_TIMESTAMP + 1 s`. `paymentExpired(row, APP_NOW, CURRENT_TIMESTAMP + 1 s)` is `true`; `remainingPayments(client, 'GS-1020', APP_NOW)` gives `expired: false` for the same row. `remainingPayments` has no parameter for the actual time, so a caller cannot give it the clock the payment side uses. The `+1 s` stands for a later Node observation or a Node clock ahead of the database; it is an explicit parameter, not a measured skew.

## Controls already established elsewhere (reused, not redone)

- Seed attempt without a gateway link follows the business clock, equality included: `gallery-staff-payment-expiry` *a seed attempt with no gateway link…*, `gallery-gateway-expiry-boundary` *without a gateway deadline…*.
- Paid stays paid after its gateway deadline: `gallery-staff-payment-expiry` *paid before its deadline…*, `gallery-gateway-expiry-boundary` *a paid gateway attempt…*.
- Migration 010 keeps terminal `Thất bại`/`Đã thanh toán` rows and their reconciliation data, and skips malformed/untrusted URLs: `R8-clock-backfill` *migration 010 backfills…*.
- Gateway equality around transaction time at repository level: `gallery-gateway-expiry-boundary`.

## Fixture provenance

`server/test/fixtures/gallery-expiry-clock-regression.js` (new, Hằng). Every payment starts as a real API-created attempt (`POST /api/payments`, test-signed VNPay URL, no sandbox call). `shapeLegacyVnpayAttempt` then rewrites it to the pre-`3344ebe` shape: constructed test data, not a transaction a gateway knows, and its URL signature no longer matches; it is never confirmed. `setGatewayDeadline` moves a real attempt's deadline, `expires_at` and `created_at` together, as `moveGatewayDeadlineToPast` does. `holdBookingLock` / `waitForBlockedLock` use the same lock statement as `lockBooking` and synchronise on `pg_stat_activity` (10 ms polls, 5 s limit, error on timeout); the poll is synchronisation, the proof is the `clock_timestamp()` precondition. Shared helpers (`test/helpers/*`, `fixtures/staff-gallery.js`) and Vy's `migrate`, `liveAttempt`, `paymentExpired` are called, not edited.

## Limitations

- A real difference between the database server's clock and Node's clock was not produced: it needs a machine clock change or a source seam, both outside this turn. Measured once for information: database minus Node ≈ +1.5 to +2.5 ms on this machine (five samples). Section 3 covers it only at repository level with an explicit parameter.
- The gallery GET and staff GET run each query outside a transaction, so their `CURRENT_TIMESTAMP` is the statement start; only the lock-wait window of transactional paths (staff PATCH tested; selection save and receive have the same structure, not tested) was shown over HTTP.
- No real legacy row from a database written before `3344ebe` was examined; the shape comes from `create` at `3344ebe^`. Whether such rows exist anywhere outside migrated databases is not known.
- ZaloPay legacy rows were not tested: neither side recovers a ZaloPay deadline from the URL.
- The three red tests assert one candidate invariant (gallery/staff agree with the payment side at the moment of the check). The clock policy itself (capture point, legacy semantics) is an owner decision; see the hand-over.

## Correction (10 December 2026, 11:02)

Follow-up brief `docs/brief/entries/pa4/2026-12-10T10-54-hang-expiry-regression-review-follow-up.md`, committed in `bc28d64`. Codex reviewed the test, fixture, report, AI-LOG entry, the lock and transaction call paths and `create` at `3344ebe^`, and confirmed the two test blobs above; Codex ran no DB tests. Everything run below was run by the assistant (Claude Code, Claude Opus 5.5). The sections above are kept as the record of the first turn; where they disagree with this section, this section applies.

### What changed (test and fixture only)

1. **Repository case 3 removed from the test file and reclassified as a diagnostic.** It set the stored deadline to transaction start + 1 s and gave that instant only to `paymentExpired`, while `remainingPayments` takes no actual-time parameter and kept the transaction start. Its expectation `{ gallery: true, payments: true }` was therefore one candidate clock-injection policy, not two production reads at one observed time, and the deadline was still in the future on the real clock: even a fix reading Node `new Date()` would not necessarily make it pass. It was **not** an independent regression and the earlier claim "the same later actual time" in *Results* and *Red assertions* is withdrawn. What it does show, as a diagnostic from the source: `remainingPayments` has no parameter through which a caller could supply the clock the payment side uses. Proving it at one observed time would need a source seam, which this turn does not add.
2. **Lock-wait precondition established before the lock is released.** `waitUntilActualTimePasses` polls `clock_timestamp() > deadline` on the holder's session (5 ms apart, 2 s limit; on timeout it throws a `setup:` error, which is not a test result) and the lock is committed only after that. `waitForBlockedLock` and `setGatewayDeadline` now pass `xact_start` and the stored deadline as PostgreSQL text, and the test compares them in SQL, so microseconds are not truncated by JavaScript dates.
3. **Single ownership of the holder's client.** `holdBookingLock` and `release` are replaced by `withBookingLockHeld(db, code, whileHeld)`: it begins, locks, runs `whileHeld`, commits on success or rolls back on failure, and releases the client exactly once in `finally` (destroying it after a failure). An `error` listener on the held client keeps a lost connection from becoming an uncaught error. In `patchAfterLockWait` the PATCH promise is wrapped so it never rejects, and it is always awaited after the lock is gone, also when the setup fails.

### Error-branch check (probe, not part of the repository)

A temporary script in the assistant's scratchpad, run once against the same database, called the real fixture with a real Express: (a) success returns the value and the lock is free; (b) a throw inside propagates, the pool's client count drops by one (destroyed, not returned) and the lock is free; (c) a throw while a staff PATCH is blocked propagates, and the PATCH then completes with `200` and is awaited; (d) the holder's backend terminated with `pg_terminate_backend` rejects, the lock is free and no uncaught error remains. The first probe version showed (d) as an uncaught `Connection terminated unexpectedly`, which led to the `error` listener above; after it, all four passed. The probe is not committed: it would mostly repeat the fixture's implementation.

### Results after the correction

Sequential, same database and container, 0 other sessions and port 3001 free before each run, no gateway or SMTP.

- `gallery-expiry-clock-regression.test.js`: **6 tests, 4 pass, 2 fail, exit 1**, the same in two runs on the final bytes. Both failures are the intended HTTP regressions and fail at their final assertion, after their preconditions passed:
  - 1a lock-wait PATCH: `patchStatus 409` with the hold sentence, expected `200` `Đang làm`; the payment side and the following gallery read say expired.
  - 2a unbackfilled legacy VNPay shape: gallery `Chờ thanh toán`, staff held until 14:15 (23/10/2026), PATCH `409`; payment read `Thất bại`.
- Controls green: 1b (deadline before the PATCH began), 2b (after migration 010), 2c (malformed stamp), 2d (untrusted host).
- Diagnostic, not counted as a regression and no longer a test: the former case 3 (see 1 above).
- Existing control files were not rerun in this turn; nothing they import changed. Their results above are from the first turn.
- `npm run check` and explicit whitespace checks: see the AI-LOG entry of this turn.

| File | git blob | SHA-256 |
| --- | --- | --- |
| `server/test/gallery-expiry-clock-regression.test.js` | `9c85497b6e1ffd6e6b16694586d806cf6d8f4960` | `22ca71986078fff8595bf1d83390d0614efa9150d5f9de01934d4c81ea203889` |
| `server/test/fixtures/gallery-expiry-clock-regression.js` | `1805572f7e38a6b958127d99ca57573725c55e29` | `8895a8835fbfb407e9c6598441be1593844d01c396586795fbae765e18bc0c39` |

### Scope, unchanged

The capture-point finding is shown for the staff PATCH only; the selection save and `Nhận ảnh` have the same structure and are not tested. The legacy finding uses constructed test data in the pre-`3344ebe` shape; no deployed database was shown to hold such a row. A real database/Node clock difference was not produced. These tests are in the working tree only, not in the published #84 tree, so they do not change what #84's CI reports.

## Codex follow-up review (10 December 2026, 11:07)

Codex read the corrected test, fixture and dated records, and independently verified the two current Git blob hashes in the correction table. The repository-only case is no longer a test. The lock holder now waits for a PostgreSQL-observed time past the deadline before committing; timestamp text preserves microseconds for the setup comparisons. Client release has one owner in `withBookingLockHeld`, and the PATCH promise is drained after that scope exits. No new blocking issue was found in this source review. The two HTTP regression failures and four passing controls remain results reported by Claude, not DB tests rerun by Codex. The temporary error-path probe is described evidence, not a retained runnable test. Clock capture and legacy semantics still require coordination with Vy before a source fix; no red test is included in the published #84 head.

## Owner decision and approved red-test commit (10 December 2026, 14:34)

Vy subsequently confirmed the policy through Hằng: use the business clock for business deadlines and capture actual Node time after the booking lock for staff checks and other locking gallery operations; capture actual time when checking a read-only gallery response; reuse `paymentExpired`/`gatewayDeadline`, including their trusted persisted VNPay URL fallback; preserve settlement receipt time captured before the lock. Legacy fixture provenance remains constructed old-shape data, not proof of a deployed legacy row. No shared-helper source change is authorised by that decision.

After Hằng approved separate red-test, record and brief commit groups, Codex ran `npm run check` successfully and committed the two reviewed test files as `264646233de83e0f1f9fc2961275d8cc8293b02a` (`Add regressions for gallery and staff payment expiry`). Both blobs match the correction table, and staged whitespace checks passed. The two HTTP tests remain intentionally red until the source fix. Codex did not rerun the DB tests; their 6-test/4-pass/2-fail execution remains Claude's reported result. No production source or published #84 head changed in this commit turn, and no push was performed.

The source-fix scope is in `docs/brief/entries/pa4/2026-12-10T14-30-hang-expiry-clock-source-fix.md`, to be committed before its handoff. F5 and O1 of the customer UI, and Yến's legacy-extras/focus changes, remain separate.

## Update (10 December 2026, 15:01)

The source fix of brief `docs/brief/entries/pa4/2026-12-10T14-30-hang-expiry-clock-source-fix.md` (committed in `b0f6aff`) is in the working tree, not committed. On the committed tree `b0f6aff` the two committed regressions ran red again (6 tests, 4 pass, 2 fail); after the fix all 6 pass. Results, new controls, the boundary-test setup change and limits are in `checks/expiry-clock-source-fix-20261210.md`. The sections above stay as the record of the audit.
