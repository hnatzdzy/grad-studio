### 2026-12-09 12:24 — Hằng — Align staff payment holds with gateway deadlines and PO 37

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-09T12-21-hang-staff-payment-clock-contract.md` (committed in `ebb668c`), on `hang/pa4-staff-gallery-api`. The brief was drafted by Codex and committed under Hằng's identity with Hằng's approval. This turn changes the contract only: no test, source, helper, seed or mock change, and no stage, commit, merge or push.
- **Read:** `docs/api/gallery.md` *Live, expired and paid* (`e8f3d68`), `docs/api/payments.md`, `checks/pa4-f9-payment-audit-20261209.md` (*Follow-up 11:58*).
- **Changed (not committed):**
  - `docs/api/staff-jobs.md`, *Remaining payments: live, expired and paid*. The single `APP_NOW` "Now" is replaced by:
    - **Two deadlines:** a seed or legacy attempt is checked against its business deadline on the business clock. A real gateway attempt is checked against its stored gateway deadline on the actual time.
    - **Live:** an attempt is live until any payments.md expiry condition is reached. It is expired at its deadline exactly, with no callback.
    - **Decided at every read and check:** every job read and status check decides expiry itself, with no payments or bookings request first. A read never records a late receipt; the confirmation endpoints of payments.md handle the receipt.
  - *The shoot and make-up lock*:
    - "payments lets the customer start another attempt while one is pending" is replaced by PO 37, with Vy's `eb6aa4d` marked not merged. The lock still reads every remaining payment and does not assume one pending.
    - The deadline sentence follows the new definitions.
  - Test plan: the clock wording is corrected, and one line is added for the gateway-deadline case (planned, not implemented).
  - Decisions: the PO 35 wording, and a new PO 37 row.
  - One new Changes line. The historical lines are unchanged.

  Rules, order, messages, `details`, fields, values and `http` examples are unchanged. The PA#3 snapshot is unchanged.
  - This entry.
- **Checks (assistant):**
  - `npm run check` passed, and `git diff --check` is clean.
  - `checks/contract-targets.test.mjs` 4/4. The PA3 contract view builds, so the checksums match, and `docs/api/mock` has no diff.
  - Not run: the server suite, the PA4 contract runner (no `http` example changed), DB tests.
  - The 4 R6 PO 37 cases committed in `0ae7c45` stay red until Vy's guard is merged. They were not run in this turn.
- **Planned regression matrix for the next turn (not written, not run):**
  - **Setup:**
    - GS-1020, Linh, choice saved, shoot and make-up `Hoàn thành`, business clock 23/10/2026.
    - A real gateway attempt is created through `POST /api/payments` with the VNPay test environment. A fixture in `test/fixtures/` then sets its stored gateway deadline to a past actual time, with parameterised SQL in the test, so nothing waits in real time and no sandbox is called. Vy's shared helpers are not edited.
    - Assertions are made **before any payments or bookings request**, so no other read can expire the row and hide the bug.

  | # | Case | Gallery `GET …/gallery` | Staff `GET /api/staff/jobs/{id}` and `PATCH` shoot/make-up to `Đang làm` |
  | --- | --- | --- | --- |
  | 1 | Real gateway deadline past, business clock not past (the bug) | Attempt not live: `remainingPayments` shows it `Thất bại`, `canPayRemaining` unchanged, selection not locked | No rule 7: `notice` `null`, `allowedStatuses` open, `PATCH` 200. Expected **red** on the current code |
  | 2 | Control: real gateway deadline in the future | Live, `Chờ thanh toán` | Rule 7: 409 with the sentence and `details.expiresAt`, a same-status request 200 |
  | 3 | Real gateway deadline equal to the actual now (exact deadline) | Expired | No rule 7 |
  | 4 | Paid before the deadline (signed result), then the gateway deadline passes | Still paid, `locked` | Rule 6 holds: `readOnly`, 409 |
  | 5 | Seed or legacy attempt with no gateway link: business clock before, then at `expiresAt` | Live, then expired | Rule 7, then free, by the business clock only |
  | 6 | Several attempts: an old failed one, a legacy pending one, a real attempt with a past gateway deadline, and a live one | The latest live deadline counts | Rule 7 with the latest live `expiresAt`, and free once none is live |
  | 7 | A late receipt is not created by reading | After rows 1 and 3, no `lateReceipt` is recorded | Same |

  - The tests are committed red before the source fix in `server/src/services/gallery-state.js` (`loadState()`, `paymentDto()`).
- **What was wrong:** nothing new in this turn.
- **Still open:**
  - Committing this contract, then the red regressions, then the source fix.
  - The merge of Vy's PO 37 branch.
  - Vy's 409 opt-in in `usePaymentStart`.
  - The F9 source turn.
  - F9 and PA#4 are not done.
