# Cancelled booking actions — Issue #51

2 December 2026. Assistant: OpenAI Codex (GPT-6). Base main fc5d54c; screen change 89044e9. No contract, mock, dependency, token or shared-header changes.

## Behavior

Both customer list and detail keep the agreed price, deposit and remaining amounts. A cancelled booking with no paid remaining shows *Booking đã hủy* instead of *Trả sau khi chọn ảnh*. Actual paid badges take precedence; no refund is inferred. The detail hides photo-choice/receipt links, payment-start controls and continuation links for pending attempts. Pending attempt IDs, statuses, amounts and timestamps remain in history; settled attempts retain their result links. Unpaid remaining/receipt progress notes also stop suggesting further steps. Active and completed booking navigation remains unchanged.

The list already guarded its actions; its text is corrected through the shared Prices component, without changing MyBookingsPage.jsx. The detail's existing API data is sufficient.

## Reproduce with the real mock

1. Build client/ and serve its production build with the existing Vite preview proxy. Start a separate fresh mock; do not restart a live demo with user-entered data.
2. As Thảo, POST /api/admin/bookings with conversationId conv-linh-1024 and assignments makeup u-mai, shoot/edit u-tuan. As Linh, open /lich-chup/GS-1024 and verify the existing deposit action.
3. Cancel without creating any payment: POST /api/admin/bookings/GS-1024/cancel as Thảo. As Linh, open /lich-chup and /lich-chup/GS-1024 directly. No selection, receipt or payment continuation action; no later-payment instruction. Amounts remain 1.800.000đ, 540.000đ and 1.260.000đ. History remains empty.
4. On another fresh mock, repeat creation, create two deposit payments as Linh, settle the second successfully, and settle the first (409 already processed). Cancel as Thảo. This preserves a pending attempt alongside the paid deposit. Check both views again, and verify every attempt and the paid result link remain while the pending gateway link is absent.
5. On another fresh mock, use GS-1020: save ph-GS-1020-001 and ph-GS-1020-003 through PUT /api/bookings/GS-1020/selection, create and settle its remaining payment, then cancel as Thảo. Both paid badges and histories must remain, with no active booking actions.
6. Completed control: for GS-1020 after selection/remaining, mark its edit job complete as Tuấn, set finalFileUrl via the existing Admin final-link endpoint, and POST its receive endpoint as Linh. Choice/receipt navigation and paid receipts must still exist.
7. At each cancellation state inspect list/detail at 360, 768 and 1280 px, with actual browser default font sizes 16 and 32 px. Check overflow, one h1, usable actions and accessibility. Below the desktop breakpoint the customer PublicHeader uses a modal drawer: open Mở menu to inspect its navigation, then Escape must close it and return focus. Its closed drawer is correctly absent from the accessibility tree.
8. Repeat list/detail with slow (loading), error (Thử lại, then normal recovery) and empty (empty list or detail with empty payment history). Re-read booking payments afterwards: browsing must not mutate them.

## Recorded results

- Same real-API browser regression: 23/34 before, 34/34 after. The 11 failures before the change reproduce the misleading badges, active photo links and pending gateway continuation.
- Expanded final production-browser run: 518/518, including three financial cancellation states, active/completed controls, widths/text sizes, modes, keyboard, accessibility tree and unchanged financial history. External network requests were blocked; API calls used a separate local mock.
- npm test: 201/201. npm run check and client build pass (existing large-chunk advisory).
- Nu HTML validator 26.11.28 (a0cdb41): 12 rendered snapshots, zero messages. Inspected the final 360 px / 200% detail screenshot.
- Earlier expanded probes reported 30 false accessibility failures because the script tried the StudioHeader menu selector on PublicHeader routes. Corrected the script to open the actual customer modal menu and inspect its navigation separately from the inert page, then reran the complete matrix; application code did not change for this finding.

Compact evidence is in results.json. Raw local reports/scripts are under Windows Temp: issue51-before-20261202, issue51-after-quick-20261202, issue51-after-verified-20261202, issue51-browser-20261202.mjs, issue51-tests-20261202.log and issue51-build-20261202.log. These browser scripts are not a newly installed test runner and are not part of CI. CI, human acceptance, peer review and merge are separate checks; no approval is claimed here.
