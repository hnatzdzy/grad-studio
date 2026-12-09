### 2026-12-09 12:46 — Yến — The Admin list also carries the late receipt

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Brief of this turn](../../../brief/entries/pa4/2026-12-09T12-35-yen-bookings-admin-list-receipt.md), commit `4cbdcf5`. Yến chose option 1 ("Cách 1"): the list carries `lateReceipt` too, so the committed "list equals detail" test of `5ddacdc` stays as it is.
- **Changed:**
  - `c3b18ce` changes `docs/api/bookings-admin.md`. Every Admin booking response, the list included, has `lateReceipt` on each payment, so a list element still equals its detail. Showing the receipt in A2 stays optional (PO 39). A `## Changes` line dated 2026-12-09 records this.
  - `0d75e5e` replaces the committed test `R8 PO39 the Admin list leaves the late receipt out` (`65717a2`) with `R8 PO39 the Admin list carries the same late receipt as the detail`. Yến approved this change to a committed test by choosing option 1. The new test makes a late receipt through real F7 VNPay (transaction `14822013`). It checks that every listed payment has exactly the nine payment keys, and that the GS-1024 receipt carries the transaction and the note. It also checks that the GS-1024 list element deep-equals its detail. No other committed test changed: `R2-agreement`, `R7-change-cancel`, `R7-gateway-expiry` and `bookings-admin` keep their blobs (`1f30e7d`, `beff2fa`, `7bc97c3`, `aa5de5d`).
  - `dfeabd6` changes `server/src/services/bookings-admin.js`. It drops the `withLateReceipt` flag, so `paymentOut` always adds `lateReceipt` and `list()` and `detail()` shape bookings the same way. Both still read through the `REPEATABLE READ READ ONLY` snapshot of `61d14b1`.
- **Rejected:** Option 2 from the previous turn: keep the list without the field and weaken the old "list equals detail" test.
- **Went wrong → caught by → corrected:** The first run of the replaced test failed with `ECONNREFUSED` on 5432. Docker Desktop was not running after the restart. Claude Code opened Docker Desktop and ran `docker start gradstudio-pg gradstudio-mail`. No container was removed, recreated or stopped, and `olist-postgres` was left stopped. The rerun then showed the expected red.
- **Checks:**

| Check | Real result |
| --- | --- |
| PO39 file with the replaced test, code `61d14b1` | 8 tests, 7 pass, 1 fail: the new list test, at the key list of `pay-1` (`lateReceipt` missing) |
| `server/`: `npm ci --ignore-scripts` | 0 vulnerabilities |
| Full `npm test` on `dfeabd6`, `gradstudio_yen_bk_test` | 303 tests, 303 pass, 0 fail, cancelled, skipped or todo, 149.2 s. No `.only`, `.skip` or `todo` in `server/test/` |
| `bookings-admin-concurrency.test.js`, 3 runs | 3/3 pass |
| `contract-check --only bookings-admin.md` on 3101 freshly seeded | 12/12, 0 FAIL |
| Reseed, the same with `--strict-values` | 12/12, 0 FAIL |
| Root `npm run check` | exit 0 |

  The 3101 server was stopped; ports 3001, 3101 and 5173 are free. `gradstudio-pg` and `gradstudio-mail` are left running.
- **Not checked yet:**
  - Review round seven of the late receipt tests, the snapshot test and the code.
  - The CI mock step still runs `bookings-admin.md` on the PA#3 mock until Vy applies the overlay proposed on PR #77.
  - The A3 screen does not show the receipt yet. That is client work, not part of this API turn.
  - Not pushed.
