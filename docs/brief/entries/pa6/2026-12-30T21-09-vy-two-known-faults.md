### 2026-12-30 21:09 — Vy — Fix the two known faults left in the PA#5 build

- **Tool:** Claude Code, Claude Opus 5.6.
- **Request:**

> thực hiện sửa 2 lỗi ở trên giúp mình

- **The two faults**, from `BACKEND.md` §10 (*Known limit, not fixed*):
  1. A booking moved from time A to B and back to A, with both reminder e-mails already sent, gets no new e-mail, so the customer's last e-mail names B (PO 30).
  2. After the session ends with two tabs open, the second tab keeps its screen, and Thử lại does nothing useful until the page is reloaded.
- **Limits (`AGENTS.md`):** contract before code; a failing test first; no existing test, seed or checker changed; no new dependency or migration. Local only: Vy checks before any push.
- **Done when:** the new tests and the whole server, client and root tests pass, and the two-tab case works in a browser.
