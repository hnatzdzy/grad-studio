### 2026-12-07 13:56 — Vy — Compact bulk status icons

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6 family; exact deployment identifier not exposed.
- **Request:** Brief 2026-12-07T13-54-vy-admin-status-icons.md, committed first in 131f9ef: replace bulk status text buttons with icons and show names on hover.
- **Changed:** 8baf0e9 updates client/src/pages/superadmin/AdminAccountsPage.jsx and superadmin.css. Shared inline lock SVGs, accessible button names, hover/focus hints dismissible with Escape, 44px controls and existing disabled/API behavior preserved.
- **Rejected:** New dependencies, changes to API/contract/mock/seed/tests, PR or merge.
- **Checks:** Format/lint, root tests 224/224 and production build passed; build retains the existing bundle-size warning. Seven Chromium browser groups on real Express at localhost:4177 passed, including bulk/row lock/unlock at 360/768/1280, tooltip visibility/Escape, accessible names, disabled controls, no horizontal overflow, failed PATCH selection retention and injected loading/error/empty responses with retry. Inspected the hover screenshot. Human testing, full accessibility audit and W3C validation are not claimed.
