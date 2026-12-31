### 2026-12-31 14:09 — Vy — The other tabs go to sign-in at once after Đăng xuất

- **Tool:** Claude Code, Claude Opus 5.6.
- **Request:** Vy tried Đăng xuất in tab 2 as Thảo, went back to tab 1 and saw nothing change. Claude Code proposed that tab 1 goes to sign-in by itself:

> có, làm luôn rồi bật web cho mình thử

- **The fault:** the other tab notices only at its next call to the API, and until then shows what it had loaded.
- **Agreed way:** listen to the browser's own `storage` event; no new dependency.
- **Limits:** a failing test first; no existing test changed. Local only: Vy tries it before any push.
- **Done when:** the new and existing client tests pass, tab 1 goes to sign-in without a click in a browser, and Vy has tried it.
