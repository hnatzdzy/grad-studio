### 2026-12-31 13:29 — Vy — Đăng xuất in one tab signs out the tab where the user signed in

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.6.
- **Request:** the [brief](../../../brief/entries/pa6/2026-12-31T13-26-vy-sign-out-every-tab.md) (`e6682663`). On `vy/pa6-two-faults`.
- **Changed:**
  - `8d6f440c` red test, `9c88b327` fix: `client/src/api/tokenStore.js` keeps the token in the memory of the tab only when `localStorage` cannot store it.
  - `7170091a` red test, `472cb58b` fix: Đăng xuất removes the token even when the browser cannot store the mark of `61ac0fcb`.
  - `e121d41b` updates the row in `BACKEND.md` §10.
- **Rejected:** none named by Vy.
- **Went wrong → caught by → told it:** `61ac0fcb` wrote the mark and removed the token in one `try`, so a failed write would have left the token stored after Đăng xuất. Caught by Claude Code reading the file again during this task; fixed in `472cb58b`.
- **Checks:**
  - By Claude Code, on Windows with Node 24:
    - Client tests: 24/25 with the first red test and 25/25 after its fix; 25/26 with the second and 26/26 after.
    - Headless Chrome with two tabs on the local demo, Linh signed in in tab 1. Đăng xuất in tab 2, then a link in tab 1: `/dang-nhap` with "Bạn đã đăng xuất." (at `61ac0fcb` it still opened `/chat`). Đăng xuất in tab 1 and an expired session still behave as in the entry before this one.
    - `npm run check` on the finished tree; Prettier and ESLint on the changed folders before the test and fix commits.
  - **Vy checked:** on 2026-12-31 on the local demo, as Thảo: after Đăng xuất in tab 2, Vy went back to tab 1 and saw nothing change. Claude Code repeated it: tab 1 went to sign-in only after a click. This led to the [next entry](2026-12-31T14-10-vy-other-tab-at-once.md).
- **Not checked:** CI and Linux for these commits; a real browser that blocks `localStorage` (only a test with a storage that refuses to write). The server tests were not run again, because no server file changed.
