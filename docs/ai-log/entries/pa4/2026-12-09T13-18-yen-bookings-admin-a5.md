### 2026-12-09 13:18 — Yến — Admin late receipt display

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra).
- **Request:** [Brief of this turn](../../../brief/entries/pa4/2026-12-09T13-14-yen-bookings-admin-a5.md), commit `8bbf224`.
- **Changed:** Commit `0dc2a18` renders each late receipt inside its payment attempt in `BookingDetailPage.jsx`. It uses the existing currency and timestamp formatters and the API refund note. The A3 stylesheet supplies spacing, a border and a visible text badge. Payment status still drives the existing paid-deposit message.
- **Rejected:** None. Yến and the reviewer have given no new feedback on A5.
- **Went wrong → caught by → corrected:** The Python launcher used for the initial brief capture was unavailable. PowerShell captured the prompt instead. A shell command combining server startup and shutdown was blocked before execution. A Node parent then started and closed its own child for the contract check. The requested root build command reported a missing script. The client package provides the production build, which passed.
- **Checks:** Codex ran the following locally.

| Check | Result |
| --- | --- |
| Root `npm ci` and server `npm ci --ignore-scripts` | Both passed. Root audit reported one low and one critical vulnerability. Server audit reported zero. |
| Server `npm test` on `gradstudio_yen_bk_test` | 303 passed in 158.0 s, zero failed, cancelled, skipped or todo. |
| `npm run seed` on `gradstudio_yen_bk`, then contract-check on 3101 with `--only bookings-admin.md --strict-values` | 12/12 passed. |
| Root `npm run check` | Formatting and ESLint passed before the brief and UI commits. |
| Root `npm run build` | Exit 1. Root package has no build script. |
| `npm --prefix client run build -- --outDir ../node_modules/.cache/a5-dist` | Passed in 1.11 s. Vite reported the existing chunk-size threshold warning. |
| Real F7 flow after reseeding the demo DB | Linh signed in, created a GS-1024 deposit (201) and submitted a signed VNPay success one second after expiry on the injected clock (409 INVALID_STATUS). Thảo signed in through the Vite proxy. On direct navigation and reload, the booking showed the failed attempt's 540,000 VND receipt, API note, vnpay, transaction 14822011 and local receipt time. |
| Edge at 360, 768 and 1280 CSS px, at 100% and 200% root text size | At 360 and 768 the receipt followed the attempt in the stacked layout. At 1280 it appeared in the right payment card. Measured receipt widths were 279/247, 655/559 and 330/662 px respectively. All six fit without horizontal overflow. Text contrast measured 13.33:1 for the block and 5.48:1 for its badge. |
| PO 38 and PA#3 | Real GS-1023 showed its paid deposit and the warning that the booking was still unheld. The same direct route and reload on the PA#3 mock rendered payment details with the receipt field absent. Both had zero late receipt blocks. |
| Scope and cleanup | Changes since handoff cover only the brief, two A3 files and this log. Ports 3001, 3101, 5173 and the temporary browser debugging port were free after verification. |

- **Not checked yet:** Round seven review and remote CI. Yến requested local work only.

- **Update (2026-12-09):** Claude Code review, round 7, A-2 caught the raw provider code vnpay on A3. Codex reproduced it in Edge and added VNPay/ZaloPay display names in 909a618, preserving unknown codes. Direct navigation and reload passed at 360, 768 and 1280 px with a real signed F7 late receipt. Review A-4 also identified the existing Information card collapsing at 1280 with root text size 200%; Codex reproduced zero-width value cells. The previous text-size check covered the receipt block only. A-4 is deferred for a separate decision by Yen as requested by the review.
