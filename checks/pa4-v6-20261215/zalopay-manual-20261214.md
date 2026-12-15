# Vy's ZaloPay sandbox payment — checked by hand by Vy, data verified by the assistant

**Not part of the V6 run.** It was made on 14 December 2026 on the earlier 5173 demo, not on the V6 environment (`v6_ui` has no ZaloPay payment and no sign-in after the V6 server started). It is kept here as separate evidence and does not count as checked on the V6 SHA.

## Who did what

- **Vy (by hand):** paid a deposit with ZaloPay sandbox and reported it successful.
- **Assistant (16 December, read-only `SELECT` on the demo database, nothing changed):** looked for every ZaloPay payment in every local PostgreSQL database and compared the one found with its booking. No credential, full transaction id or gateway signature is copied here.

## Environment of the payment

- Launcher `%LOCALAPPDATA%\GradStudio\Preview-959698\Start.ps1` (outside Git), serving the worktree `vy-preview-959698-20261214` on `http://localhost:5173`, database `preview_959698_20261214_2130` in the container `gs-vy-b5-login-receipts`.
- That worktree is on branch `vy/preview-receipt-calendar-20261214` at **`20f4a70f`** (on `origin/vy/ui-polish`, not in `main`) **plus 96 uncommitted changes** (mostly the earlier calendar invitation work, migrations 014–016). **The exact code that ran cannot be named by one SHA.**
- The four payment files are byte-identical (same git blob) in that worktree, at `20f4a70f` and in the V6 tree `9446da8b`: `server/src/services/zalopay.js` `a94b8b92`, `server/src/services/payments.js` `44ad82f4`, `server/src/services/gateway.js` `44a383cf`, `server/src/repositories/payments.js` `e6dd3b3e`. This makes the result relevant to the V6 code; it does not replace a payment on the V6 run.

## What the data shows

| Item | Value |
| --- | --- |
| Payment | `pay-4`, provider `zalopay`, type `deposit` |
| Booking | `GS-1025`, customer `u-1` (a customer account created in that demo with a Gmail address, not one of the seeded demo accounts; address not copied), conversation `conv-1` |
| Amount stored | 540 000 đ; booking deposit 540 000 đ of 1 800 000 đ (30 %), remainder 1 260 000 đ |
| Created → settled | 14/12 22:13 → 14/12 22:19 (Vietnam time); attempt deadline 22:28 |
| Status | payment `Đã thanh toán`; booking `Đã đặt lịch` |
| Merchant reference (`app_trans_id`) | `261214_…0eee` (39 characters, masked) |
| Answer stored from the server's query to ZaloPay | `returnCode` 1 (success), `amount` 540000, `transactionId` `261…511` (15 characters, masked) |
| Reminders created for GS-1025 | `rem-4`, `rem-5`, both `Chưa gửi` |

The stored answer has the fields the server keeps after asking ZaloPay for the order's status (`services/zalopay.js`), and its amount equals the booking's deposit. When the booking changed status was not read here (its `booked_at` follows the business clock, `APP_NOW`). Only one ZaloPay payment exists across the local databases besides the seeded test row `pay-9002` of a test database.

## Not established

- The same payment on the V6 run (`http://localhost:4173`, `v6_ui`).
- The remainder (70 %) through ZaloPay; the refusal of a forged or replayed result in the browser flow (covered by tests in `server/test/R8-zalopay*.test.js`).
