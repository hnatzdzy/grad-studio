### 2026-12-09 00:11 — Yến — Round six fixes and the late receipt code: stopped on a test conflict

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Brief of this turn](../../../brief/entries/pa4/2026-12-09T00-01-yen-bookings-admin-fx6.md), commit `8f2e87d`.
- **Changed:**
  - `0c16296` copies the round six review records `2026-12-08T23-57-yen-review-bookings-admin-late-receipt.md` (brief and AI-LOG). `cmp` shows both identical to `D:\Temp\gs-yen-review-out\vong-6\A\`.
  - `65717a2` commits `server/test/PO39-late-receipt-admin.test.js`. The review fixes made before the commit:
    - A-1: the `extra.length > 0` check is gone. A parameterised `UPDATE … jsonb_set` now adds the sentinel `reviewTopSecret: TOP-SENTINEL` at the top of `gateway_response` and `reviewRawSecret: RAW-SENTINEL` inside `lateReceipt`. The test checks that neither key nor value reaches the Admin answer. A comment gives the reason: the test should not depend on which raw fields F7 keeps.
    - A-2: two new tests.
      - `R8 PO39 the Admin list leaves the late receipt out` was green before any code. It is the guard case.
      - `R8 PO39 cancelling keeps the late receipt in the Admin answer and counts nothing` was red at the receipt fields.
  - `021e788` adds the regression test `server/test/bookings-admin-concurrency.test.js` (`F10 a deposit confirmed during an Admin detail read leaves that read in one snapshot`). It follows the lane B pattern: a separate pool whose hook holds the first payments SELECT of the GS-1024 detail before it reaches PostgreSQL, while the deposit is confirmed through real F7 VNPay (200). The hook is in the test file, and no helper changed.
  - `61d14b1` is the code, in `server/src/services/bookings-admin.js` only:
    - `lateReceiptOut` gives the six fields, taking `provider` and `transactionId` from the stored receipt, with `receivedAt` at +07:00 and a fixed label and note.
    - `detail()` adds `lateReceipt` to each payment, and `list()` leaves it out.
    - Both read through `snapshot()`: `inTransaction` with `SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY`, which passes the transaction client to `bookingRows`.
    - No shared function changed.
- **Rejected:** None.
- **Went wrong → caught by → corrected:** The full suite after `61d14b1` caught one failing committed test, and the code is **not corrected**. `list returns the five seeded bookings in descending order with full detail` (`server/test/bookings-admin.test.js:246`, committed in `5ddacdc`) requires each list element to deep-equal its detail. The contract of `33a52d8` puts `lateReceipt` in the detail but not in the list, and the committed test `R8 PO39 the Admin list leaves the late receipt out` requires that. No code can satisfy both committed tests. The contract choice of the previous turn caused the conflict, and the round six review did not see it. Tests and contract are not to be changed without Yến, so the work stops here and goes back to Yến.
- **Checks:**

| Check | Real result |
| --- | --- |
| PO39 file before code (after the A-1, A-2 fixes) | 8 tests: 1 pass (the list guard case), 7 fail, each at the first read of `lateReceipt` |
| Full `npm test` before code | 302 tests, 295 pass, 7 fail (the seven above), 149.8 s |
| Concurrency test before code, 3 runs | 3/3 fail for the expected reason: the in-flight GET answered `Chờ cọc 30%` with the deposit `Đã thanh toán` (`settledAt` set), unlike the read before |
| PO39 and concurrency files on `61d14b1` | 9/9 pass; concurrency test 3 runs, 3/3 pass |
| `server/`: `npm ci --ignore-scripts` | 0 vulnerabilities |
| Full `npm test` on `61d14b1` | 303 tests, 302 pass, **1 fail** (`list returns the five seeded bookings … with full detail`: `+ lateReceipt: null` on the detail), 0 cancelled, skipped or todo, 143.9 s |
| `contract-check --only bookings-admin.md` on 3101 freshly seeded | 12/12, 0 FAIL |
| Reseed, the same with `--strict-values` | 12/12, 0 FAIL |
| Root `npm run check` | exit 0 |

  The 3101 server was stopped; ports 3001, 3101 and 5173 are free.
- **Not checked yet:** Yến needs to choose a way out of the conflict before review round seven, so the push waits. The two ways:
  1. The list also carries `lateReceipt`, which keeps the "list equals detail" invariant. This needs a contract change and a replacement for the PO39 list test.
  2. The list keeps leaving it out. This needs a change to the old committed test.

- **Update (2026-12-09):** Claude Code review, round 7, A-1 caught concurrent queries on the single snapshot connection introduced by 61d14b1. Codex reproduced the pg deprecation warning with --trace-deprecation, then serialized the resource repository queries in 5145209. The full suite passes 303/303 with zero DeprecationWarning messages.
