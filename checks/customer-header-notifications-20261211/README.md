# Customer header and notification bell verification

Branch: `vy/customer-header-notifications`, separate worktree from #84 at `1a01e62873d93edc6ba41e574c43bf34fecf96f9`. PR #91 is untouched.

## Implementation

- `339bee9d`: brief and contract before code. `6daa6a80`: initial failing HTTP tests. `4b95fadb`: An uses the real login API, because tokenFor does not define An; assertions are unchanged. The corrected baseline is replayed against 339bee9d in server-red-corrected.tap (0/5). `e4d80bb4`: migration 013 and separate customer resource, leaving reminders/Admin endpoints and seed unchanged.
- The new table owns read timestamps per customer/reminder. Reads/listing do not write; single/batch writes validate visible ownership, lock rows and use ON CONFLICT DO NOTHING to keep the original timestamp. Batch invalid/foreign IDs cause no partial write. Existing email/reminder fields are untouched.
- The public header changes only the customer branch: native avatar/name details menu plus customer bell, all/unread filters and an explicit mark-all. The other public roles keep their existing account link/direct sign-out; StudioHeader/AdminNotifications are not edited. PublicLayout holds customer-scoped state and a dismissible warning outside the header, surviving booking navigation on a failed read receipt. The existing /thong-bao route and mobile drawer item remain.
- `29b90182`: additional failing regression for background clicks losing trigger focus. The source prevents the background pointer default from blurring the restored summary; outside interactive controls keep their own focus/action.
- `74d0a326`: correct only the batch example's token/data from undeclared checker alias An to declared Linh/rem-2, including its response. No endpoint rule or expected status changed; An isolation remains tested through actual login. The pre-correction report is retained separately, not treated as a passing contract run.

## Results

| Check | Result |
| --- | --- |
| Full server, Node 22.23.5 / PostgreSQL 17 | 685/685, fail/cancel/skip/todo 0, 210.997 seconds |
| New customer API regression | 5/5, including HTTP server restart, simultaneous reads, roles, foreign/hidden IDs, atomic batch and unchanged reminder rows |
| Root mock/log tests | 224/224, fail/cancel/skip/todo 0, 45.206 seconds |
| Original strict checker, fresh seed per file | 179/180, 14/15 files; customer notifications 5/5; only inherited gallery.md:443 FAIL |
| Browser against built UI and real Express/PostgreSQL | 48/48, no failure, 360/768/1280 |
| Production build | Pass, existing >500kB chunk warning |
| Nu 26.12.9, 3 rendered bell documents | Exit 0, messages [] |

The checker, runner, workflow, shared seed and dependencies are unchanged. The checker failure still receives HTTP 200 JPEG with a nonempty body where its example omits one. It is not counted as passing or bypassed.

Browser checks cover real keyboard Enter/Tab/Escape, background close and focus restoration, responsive layout/no horizontal scroll, named AX region/main, unchanged mobile notification navigation, unread/filter/count, no writes on opening, explicit read/all, failed-write navigation plus dismissible warning, reload/account isolation, empty/loading/error/Retry, sign-out, and existing Admin header/bell. Real list requests are held for the loading case; HTTP errors are injected only in the test browser. Screenshots at 360 and 1280 were also visually inspected. These are headless checks, not manual screen-reader/cross-browser/real-touch acceptance.

Intermediate browser reports are retained: missing Enter character in CDP, login fixture redirect when already signed in, and a newline escaping error in HTML capture. They are test orchestration failures, not product passes. Raw rendered documents use .html.txt so format checks do not rewrite captured evidence. No rule/ignore/checker change was made.

## Human demo

Built preview http://127.0.0.1:5210, Express 3040. Dedicated PostgreSQL `gradstudio_customer_bell_demo`; both An and Linh have real seeded reminders. Accounts: an@gradstudio.test and linh@gradstudio.test, password demo1234. After browser testing, only read receipts in this isolated demo were cleared so the human can test unread behaviour; no shared/human review database was reset. Host Docker port forwarding is unavailable in this session, so the API uses the temporary OS-temp TCP relay already established for test databases; this is not repository/deployment infrastructure.

Brief is the entry at 2026-12-11 23:34. AI-LOG is the entry at 2026-12-11 23:57. No PR or merge is authorised for this task.
