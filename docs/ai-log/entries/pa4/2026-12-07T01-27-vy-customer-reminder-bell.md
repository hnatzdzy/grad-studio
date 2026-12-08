### 2026-12-07 01:27 — Vy — Add a bell for customer reminders

- **Who / Tool:** Nguyễn Nhật Vy · OpenAI Codex (GPT-6).
- **Request:** [Customer reminder bell brief](../../../brief/entries/pa4/2026-12-07T01-25-vy-customer-reminder-bell.md), committed before code in `3568cba`.
- **Changed:** `008fe65` uses the existing bell icon in `client/src/components/public/PublicHeader.jsx` beside the customer account. The icon link has the accessible name Thông báo and opens `/thong-bao`. The mobile drawer includes the existing text link. `client/src/components/public/public.css` styles the bell's current-page and hover states.
- **Rejected:** None.
- **Checks:** The assistant ran `npm run check`, the production client build and root `npm test` (224/224). Built Chromium with a fresh mock confirmed the 44 × 44 px desktop link, its accessible name, Enter navigation, the current-page state and a reminder API request at 1280 px. At 360 and 768 px it confirmed the text link, destination and drawer closure. The bell stayed out of the guest and Admin public headers. No human check is claimed.
