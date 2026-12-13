### 2026-12-08 19:16 — Yến — Bookings admin push to the draft pull request

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Brief of this turn](../../../brief/entries/pa4/2026-12-08T19-06-yen-bookings-admin-push.md), commit `1440869`. It asks to merge a newer `main`, run the self-check table, write this log, push to draft PR #77, update its description and report CI. After the merge conflict below Yến also replied in chat: "Đồng ý, làm tiếp", approving the proposed resolution and the expiry fix.
- **Changed:**
  - `00077ad` merges `origin/main` `6a0a1a1` (PR #76, Vy's F7 real payments) with a merge commit. The only conflict was the import block of `server/src/routes/index.js`; all four imports were kept (`bookingsAdminRouter`, `bookingsCustomerRouter`, `paymentsRouter`, `remindersRouter`), and the router lines merged on their own.
  - `e6b5d13` adds the new test file `server/test/R7-gateway-expiry.test.js` (4 tests). It covers the Admin payment lock for a real sandbox attempt whose `gateway_expires_at` is on the actual clock while APP_NOW stays in October 2026: reschedule and cancel are allowed after the real deadline and show the attempt `Thất bại`, and stay locked before it.
  - `eb543b3` changes `isExpired`/`paymentOut`/`assertNoLivePayment` in `server/src/services/bookings-admin.js` and `expirePayments` in `server/src/repositories/bookings-admin.js`. An attempt now also counts as expired when its gateway deadline has passed in real time, the same condition as `expireOne`/`expireOwned` in Vy's `server/src/repositories/payments.js`.
  - The three committed test files of `5ddacdc` and the contract are unchanged.
- **Rejected:** None. Nothing proposed in this turn was turned down.
- **Went wrong → caught by → corrected:** The first merge attempt stopped on the conflict above. The brief says to stop on a conflict, so the merge was aborted (`git merge --abort`, branch back at `1440869`), and Yến got the conflict and a second finding. On `main`, `payments.md` and the payments repository expire real gateway attempts against `gateway_expires_at` on the actual clock. The lane A lock compared only `expires_at` with APP_NOW, so a real attempt made in December would have blocked rescheduling and cancelling forever under the October demo clock. The committed tests could not catch this because the seed has no gateway deadline. Yến approved the merge and the fix. The new test ran red first, from `e6b5d13` with the old code: the two "allowed after the real deadline" cases answered 409 instead of 200, and the two "stays locked" cases passed. After `eb543b3` all four pass.
- **Checks:** On HEAD `eb543b3`, before this log:

| Check | Real result | Pass |
| --- | --- | --- |
| Root `npm run check` | Prettier and ESLint passed, exit 0 | Yes |
| `server/`: `npm ci --ignore-scripts` | Installed, 0 vulnerabilities | Yes |
| `npm test` on `gradstudio_yen_bk_test` | 294 tests, 294 passed, 0 failed, cancelled, skipped or todo, 137.5 s. No `.only`, `.skip` or `todo` found in `server/test/` | Yes |
| `contract-check --only bookings-admin.md` on freshly seeded 3101 | 11/11 answered as written, 0 FAIL | Yes |
| The same with `--strict-values`, after reseeding | 11/11, 0 FAIL | Yes |
| `npm run seed` twice | Digest of every public table (bcrypt masked) and every sequence: 35 lines, identical | Yes |
| Three test files against `5ddacdc` | `R2-agreement`, `R7-change-cancel`, `bookings-admin` have the same blob ids as at `5ddacdc` | Yes |
| `git diff 5ddacdc -- server/test docs/api server/db` | Every changed file has the same blob as `origin/main`, except the new `R7-gateway-expiry.test.js` approved in this turn | Yes |
| Commit order | Tests `5ddacdc` → code `dfe85f3` → logs. The new test `e6b5d13` comes before its code `eb543b3` | Yes |
| Brief and log per turn | 15:27/15:37, 15:38/15:42, 17:59/19:04, 19:06/this entry | Yes |

  Stopped the 3101 server; ports 3001, 3101 and 5173 are free. `gradstudio-pg` and `gradstudio-mail` are left running.
- **Not checked yet:**
  - CI on the pushed commit: it runs after this log is committed and pushed, and its result is reported to Yến in chat.
  - Not done: admin reconciliation of `lateReceipt` (PO 35 in `payments.md` assigns it to the F10 owner), PO 36, and the red Contract check step of the PR. Each needs its own turn.
  - The A4 screen was not walked again after the merge.
