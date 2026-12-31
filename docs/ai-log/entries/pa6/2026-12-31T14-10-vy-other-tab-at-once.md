### 2026-12-31 14:10 — Vy — The other tabs go to sign-in at once after Đăng xuất

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.6.
- **Request:** the [brief](../../../brief/entries/pa6/2026-12-31T14-09-vy-other-tab-at-once.md) (`154ad640`). On `vy/pa6-two-faults`.
- **Changed:** `52a8cf2e` adds `client/test/other-tab.test.mjs` (4 tests, 2 red); `632b6137` is the fix: `tokenStore.js` listens to the `storage` event and `AuthContext.jsx` ends the session of the tab. `73e735a6` updates `BACKEND.md` §10.
- **Rejected:** Claude Code's advice to stop changing code before the demo (see the next line).
- **Went wrong → caught by → told it:** Claude Code first advised against this change, because the PA#6 rubric in `docs/requires/` (added on 21 November) says that fixes after the PA#5 deadline are not part of the demo. Vy remembered otherwise ("t nhớ cho sửa trc h vấn đaps"); the current PA#6 page says that the project may improve until the slot and that the version demoed is scored. The advice was withdrawn.
- **Checks:**
  - By Claude Code, on Windows with Node 24:
    - Client tests: 28/30 before the fix, 30/30 after.
    - Headless Chrome with two tabs on the local demo, nothing clicked in the other tab. Đăng xuất as Thảo in tab 2 on `/admin/booking` and as Linh in tab 1 on `/lich-chup`: the other tab went to `/dang-nhap` with "Bạn đã đăng xuất.". On the home page the other tab stayed there and its header no longer offered Đăng xuất. Session expired: once tab 1 had met the 401, tab 2 went to sign-in too, with the expiry message and its own `?next=`.
    - `npm run check` on the finished tree; Prettier and ESLint on the client before the test and fix commits.
  - **Vy checked:** Vy had the local demo and the two cases to try, then asked on 2026-12-31 to push and to answer the review, without reporting a separate result.
- **Not checked:** CI and Linux for these commits, and browsers other than Chrome. Text being typed in the other tab is lost when it goes to sign-in. The server tests were not run again, because no server file changed.
- **Update (2027-01-01):** Vy reported having tried the last version on the local demo and that it works ("đã thử, ổn").
