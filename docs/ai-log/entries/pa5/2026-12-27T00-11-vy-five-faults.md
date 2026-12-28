### 2026-12-27 00:11 — Vy — Five faults of the final build fixed, test first

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.6.
- **Request:** the [brief](../../../brief/entries/pa5/2026-12-26T23-42-vy-five-faults.md) (`4158487c`): fix the five faults that Yến's check of `final` (`82d128b1`) and #116 left to Vy. The work is on `vy/pa5-fault-fixes`, from `main` `0e895924`; pushed on 2026-12-28, after Vy's check.
- **Changed:** contract `a3f3790c` (`docs/api/README.md`, `docs/api/reminders.md`), then for each fault a red test and its fix:

  | Fault | Red test | Fix |
  | --- | --- | --- |
  | A NUL character in a text answered 500 | `f88ccc36` | `2c8d76d6`: the error handler answers 400 to PostgreSQL's 22021 and 22P05, after the token, role and field checks |
  | A database connection lost while saving ended the server | `bf2371d0` | `b47327a0`: `createDb` listens for the error of every connection; `inTransaction` reports the first error and closes the lost connection |
  | A → B → A kept the unsent reminder of B | `1a9f3d5d` | `cd508249`: `scheduleReminders` replaces it when it finds the sent reminder of A |
  | A deposit confirmed during a booking creation deadlocked (500) | `1d160001` | `191a05ac`: `lockItems` takes `FOR NO KEY UPDATE`, as Yến's `lockResources` does; one comment in `repositories/bookings-admin.js` (Yến) follows |
  | An expired session only offered Thử lại | `beb4f795` | `e5ff30d4`: a 401 on any protected call ends the session, so the screen goes to sign-in and comes back after |

- **Rejected:** none.
- **Went wrong → caught by → told it:**
  - Two of the first tests for the lost connection passed on the old code, because the test runner survives the error that ends a server. Caught by the red run. The first test now starts the real `src/index.js` in its own process, and it failed on the old code with `Unhandled 'error' event`.
  - A contract run on Linux failed three more examples (`bookings-admin.md:396`, `notifications-admin.md:71` and `:118`) because the assistant's command did not set `APP_NOW`. Caught by comparing with `main`; with the clock of CI only `gallery.md:444` fails.
- **Checks:**
  - By Claude Code, at `e5ff30d4`:
    - Red before the fixes: NUL 6 of 7, lost connection 4 of 4, reminders 2 of 8, deposit 1 of 1, session 4 of 6. All green after.
    - Server 834/834 (820 before, 14 new) on Windows and on Linux with Node 22.24, in three shards, each with its own PostgreSQL 17 database. The deposit lock, lost connection and Yến's race tests: 9/9, ten times in a row on Linux.
    - Linux: PA#4 contracts **FAIL**, 18/19 files, only `gallery.md:444`; runner 7/7; client 17/17 (6 new). Windows: root 224/224; runner 6/7, the known `SIGTERM` case; the contract checker process crashed on exit in three files after their examples had passed.
    - Built client with Express in headless Chrome: Linh at 360 px, Tuấn at 768 px and Thảo at 1280 px, with a token the server refuses, each went to sign-in with "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." and returned to the page they had opened. No horizontal scroll.
    - `npm run check` before each test commit. For the five fixes, Prettier and ESLint passed once on the finished tree, before the first of them was committed.
  - **Vy checked:** read the changed files again and checked the website, then agreed to the push (2026-12-28).
- **Not checked:** CI and review by another member; a real payment; text being typed when the session ends, which is lost.
- **Seen and left alone:** when the reminders of both A and B were already sent and the booking goes back to A, no new e-mail goes out, although the customer's last one says B. PO 30 may ask for one.
