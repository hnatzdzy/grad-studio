### 2026-12-09 16:08 — Vy — Hand off inline payment conflicts to F9

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.
- **Request:** See the F9 payment conflict brief on this branch.
- **Changed:** `client/src/components/customer/bookings/usePaymentStart.js` adds the option `{ navigateOnConflict: false }`. Read the original API error from `payment.error` after the provider choice. A current attempt has an ID and expiry in its details. Default callers keep local continuation navigation.
- **Rejected:** Changing Hằng's page, changing the dialog or retrying payment creation.
- **Checks:** Verified the issue on PO37 and Hằng's published hook. A temporary Chromium/React harness used MemoryRouter and a simulated HTTP 409 through the real API client. Before the change both modes navigated. After the change the opt-in retained the draft route and exposed status, code, message, paymentId and expiresAt, while the default opened the existing payment route. Exactly one POST per attempt in each run. Client production build passed. No live gateway or integrated F9 UI was exercised.
