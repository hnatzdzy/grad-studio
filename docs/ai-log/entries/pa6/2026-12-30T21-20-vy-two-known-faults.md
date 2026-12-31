### 2026-12-30 21:20 — Vy — The two known faults of the PA#5 build fixed, test first

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.6.
- **Request:** the [brief](../../../brief/entries/pa6/2026-12-30T21-09-vy-two-known-faults.md) (`948b2f4e`). The work is on `vy/pa6-two-faults`, from `main` `5c8eb9b3` (tag `final`), local, not pushed.
- **Changed:** contract `8c1b6bae` (`docs/api/reminders.md`, Changes line), then for each fault a red test and its fix:

  | Fault | Red test | Fix |
  | --- | --- | --- |
  | A → B → A with both e-mails sent gave no new e-mail | `6d96e44f` | `27f741d2`: `scheduleReminders` looks at the latest reminder only, and adds one when it names another time |
  | A second tab kept Thử lại after the session ended | `4c9e2dc8` | `22669df7`: a 401 on a call without a token ends the session of that tab too, unless the visitor is not signed in |

  `8f279f68` updates the two rows of `BACKEND.md` §10. No existing test, seed, checker, migration or dependency changed.
- **Rejected:** none (Vy).
- **Went wrong → caught by → told it:** the first browser run on the old client was invalid: tab 1 reloaded while Express was restarting and never reached sign-in. Caught by reading its output; the run was repeated.
- **Checks:**
  - By Claude Code, on Windows with Node 24 and PostgreSQL 17:
    - Red before the fixes: reminders 1 of 9, session 1 of 8. Green after.
    - At `22669df7`: server 835/835 (four shards, each with its own database), client 19/19, root 224/224, client build passes. `npm run check` passed before the contract and test commits and on the finished tree; for the two fixes Prettier and ESLint ran on the changed folders.
    - PA#4 contracts **FAIL**: 215/216 examples, only `gallery.md:444`. The checker process also crashed on exit in three files after their examples had passed, as recorded before on Windows.
    - Headless Chrome, Linh in two tabs, Express restarted with another `JWT_SECRET`: with the old client the second tab showed Thử lại; with the new one both tabs went to sign-in with the message that the session has expired and with `?next=`.
  - **Vy checked:** on 2026-12-31, by hand on the local demo of this branch, with steps written by Claude Code: the A → B → A reschedule of GS-1024 with its reminder e-mails, and two tabs after the session ended. Vy reported both faults as fixed ("cả 2 lỗi đều ok").
- **Not checked:** CI, Linux, review by another member. When the user signs out by hand in one tab, the other also says that the session has expired.
