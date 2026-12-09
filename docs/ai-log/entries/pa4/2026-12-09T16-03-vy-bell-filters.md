### 2026-12-09 16:03 — Vy — Filter and mark all Admin notifications

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.
- **Request:** See the brief and regression tests in `ee4abc0`.
- **Changed:** `client/src/components/AdminNotifications.jsx` adds All and Unread filters and an explicit mark-all action. `client/src/components/studio-chrome.css` styles the controls. `client/src/api/notifications.js` writes only unread IDs from the snapshot, sequentially, through the existing authenticated receipt endpoint. The client refreshes after success or failure.
- **Rejected:** Persisting reads on filter changes or adding a second server API for the same receipts.
- **Checks:** Regression test initially failed on the missing API helper. ESLint caught an unqualified Response in the test before its commit; switched to globalThis.Response. Both tests then passed after implementation, including partial failure and retry. Production build passed. Chrome verified that changing filters sent no writes, the checkmark cleared the unread list, All retained the messages, and reads persisted after navigation/reload at 360, 768 and 1280 px with no page overflow. Used and removed a temporary Admin in the demo database.
