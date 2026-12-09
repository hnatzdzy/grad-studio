### 2026-12-08 23:40 — Yến — Late receipt on the Admin booking detail (PO 39): contract and red tests

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Brief of this turn](../../../brief/entries/pa4/2026-12-08T23-34-yen-bookings-admin-late-receipt.md), commit `accb5bb`. It asks for a merge of `main`, the `lateReceipt` contract and new red tests. The test file stays uncommitted until the next review. No push.
- **Changed:**
  - `6270b77` merges `origin/main` `e6deca3` (PR #81, Vy's PO 37–39 decisions) with a merge commit. There were no conflicts.
  - `33a52d8` changes `docs/api/bookings-admin.md`:
    - Each payment in single-booking Admin responses (detail, create, schedule, cancel, final link) now has `lateReceipt`. It is `null`, or exactly `{ amount, provider, transactionId, receivedAt, label, note }`. The list omits it.
    - `label` is always `nhận sau hạn`. `note` is always "Studio hoàn tiền khoản này cho khách ngoài hệ thống. Khoản này không được tính vào cọc hay phần 70% đã thanh toán."
    - A new section says that no other gateway value reaches the client, that a late receipt is never counted as paid, and that it differs from a deposit kept after a clash (PO 38).
    - The GS-1022 example now shows `lateReceipt: null`. A new example `GET /api/admin/bookings/GS-1023` shows the PO 38 deposit `pay-9003` as `Đã thanh toán` with `lateReceipt: null`. The fresh seed has no late receipt, so the non-null shape is a plain JSON block that is not sent.
    - A line was added under `## Changes`.
  - New, **not committed**: `server/test/PO39-late-receipt-admin.test.js`, with six tests over real HTTP:
    - `R8 PO39 a late deposit shows its verified receipt on the Admin detail and is not counted`
    - `R8 PO39 an old late deposit keeps its receipt while only the new paid deposit counts`
    - `R8 PO39 a late remaining payment never makes the booking fully paid`
    - `R8 PO38 a deposit kept after a clash is paid, counted and has no late receipt`
    - `R8 PO39 the Admin payment exposes no other field of the stored gateway record`
    - `R8 PO39 only Admin reads a booking with a late receipt`
  - How the tests build their data: every late receipt comes from the real F7 VNPay flow (`useF7`, `signedReturn` with the test key, confirmed after moving the clock to the attempt's deadline), as in `R8-provider-policy.test.js`. The PO 38 clash also uses HTTP: Admin moves GS-1023 into GS-1024's slot, then the deposit confirms with `SLOT_CLASH`. The 70% case uses the existing helper `setBookingState`, as the R8 tests do. There is no direct SQL insert and no helper change.
- **Rejected:** `lateReceipt` at booking level. A receipt belongs to one attempt, a booking can have one for the deposit and one for the 70%, and A3 already lists the attempts. Putting it on the attempt shows which attempt was late, and needs no matching by ID.
- **Went wrong → caught by → corrected:** Nothing went wrong in this turn.
- **Checks:**

| Check | Real result |
| --- | --- |
| `contract-check --only bookings-admin.md` on 3101 freshly seeded, current code | 10/12. The 2 FAIL lines are only `payments[n].lateReceipt: in the example, missing from the answer` (GS-1022, GS-1023) |
| New file alone | 6 tests, 0 pass, 6 fail. Each fails at the first `lateReceipt` read after its setup checks passed: two `TypeError` on undefined, `undefined` vs `null`, the key list without `lateReceipt`, no payment with a receipt |
| Full `npm test` on `gradstudio_yen_bk_test` | 300 tests, 294 pass, 6 fail (the six above), 0 cancelled, skipped or todo, 163.6 s |
| Root `npm run check` | exit 0, including the new test file |

  The 3101 server was stopped; ports 3001, 3101, 3201 and 5173 are free.
- **Not checked yet:**
  - Code: it comes after the test review.
  - The CI mock step: it still runs `bookings-admin.md` on the PA#3 mock, which has no `lateReceipt`. With the overlay proposed to Vy on PR #77 it would use the `main` copy, so this change does not add failures there.
  - Points for Yến or Vy to confirm:
    - Leaving the field out of the list.
    - The wording of the note.
    - "Cọc đã trả" is checked as the sum of `Đã thanh toán` deposit attempts, because the Admin booking has no paid-amount field.
