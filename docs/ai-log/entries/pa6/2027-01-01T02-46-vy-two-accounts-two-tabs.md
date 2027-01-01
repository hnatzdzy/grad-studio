### 2027-01-01 02:46 — Vy — Hằng's second review of #122 answered: two accounts in two tabs

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.6.
- **Request:** the [brief](../../../brief/entries/pa6/2027-01-01T02-40-vy-two-accounts-two-tabs.md) (`942bff8f`), after Hằng's review of `2240f0eb` on [#122](https://github.com/hnatzdzy/grad-studio/pull/122). On `vy/pa6-two-faults`.
- **Changed:**
  - `e898a1a4` removes the leftover `?.` in `client/test/other-tab.test.mjs`, as the review asked. This is the only change to an existing test, and it makes it stricter.
  - `d6f7aa74` moves the session check of `AuthContext.jsx` to `checkedState` in `client/src/auth/sessionState.js`, without a change of behaviour.
  - `0d7ba8ce` adds 5 tests, 4 of them red. `314f3c52` is the fix: when another tab stores a token, this tab checks the session again; an answer about an older token decides nothing.
  - `cb841b83` adds a row to `BACKEND.md` §10.
- **Rejected:** none named by Vy.
- **Went wrong → caught by → told it:** the listener of `632b6137` ignored a token that was replaced instead of removed, so the tab kept showing the earlier user. Caught by Hằng's review; Vy asked for the fix.
- **Checks:**
  - By Claude Code, on Windows with Node 24:
    - Client tests: 31/35 before the fix, 35/35 after.
    - Headless Chrome with two tabs on the local demo, nothing clicked in the other tab. With Linh on `/lich-chup` and Thảo's token stored by the second tab, the first showed "Bạn không có quyền xem trang này". With both tabs at sign-in, signing in in one signed the other in with the same account. Đăng xuất and an expired session still reached the other tab.
    - The first run of that browser script stopped at its time limit, and one picture was taken while the check was still running. It was split in two and repeated with a wait for the check to end.
    - `npm run check` on the finished tree; Prettier and ESLint on the client before the test and fix commits.
  - **Vy checked:** on 2027-01-01, by hand on the local demo with four steps written by Claude Code: Linh in two tabs, Đăng xuất in tab 2, Thảo signing in in tab 2, then Linh again in tab 1. Vy reported that it works ("đã thử, ổn").
- **Not checked:** CI and Linux for these commits, and browsers other than Chrome. That `AuthContext.jsx` registers the listeners has no automated test. The server tests were not run again, because no server file changed.
