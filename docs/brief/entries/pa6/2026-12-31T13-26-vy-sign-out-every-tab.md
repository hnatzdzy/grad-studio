### 2026-12-31 13:26 — Vy — Đăng xuất in one tab signs out the tab where the user signed in

- **Tool:** Claude Code, Claude Opus 5.6.
- **Request:** after Claude Code had reported the limit it found while answering the review of #122 (`BACKEND.md` §10):

> sửa luôn lỗi đăng xuất ở tab 2 giúp mình

- **The fault:** the user signs in in tab 1 and presses Đăng xuất in tab 2. Tab 1 goes on with its own copy of the token until it is reloaded.
- **Limits:** a failing test first; no existing test changed. Browsers that block `localStorage` must still be able to sign in. Local only: Vy tries it before any push.
- **Done when:** the new and existing client tests pass, the case works in a browser with two tabs, and Vy has tried it.
