### 2026-12-07 12:16 — Vy — Use red for payment failure notices

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.1.
- **Request:** Brief `docs/brief/entries/pa4/2026-12-07T12-13-vy-payment-error-color.md`, committed before the change in `a393fb0`.
- **Changed:** `df06876` adds the existing `is-danger` class to PaymentRetryNotice in `client/src/components/customer/bookings/BookingParts.jsx`. Expired/failed notices now use the existing red text and border with pale red background on both appointment list and detail views. No payment behavior changed.
- **Rejected:** None.
- **Checks:** `npm run check` and production client build passed. Headless Chromium checked the built 1280 px single-booking fixture: computed notice color rgb(150, 60, 44), background rgb(250, 238, 232). Updated the existing localhost:4176 preview build. No new automated test file or dependency added; server and full regression suites were not rerun for this class-only change. No human check claimed.
