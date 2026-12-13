### 2026-12-13 00:16 — Hằng — Review of PR #94 and PR #95, reply on PR #84

- **Who / Tool:** Nguyễn Thị Trúc Hằng / Claude Code, Claude Opus 5.5.
- **Request:** [brief](../../../brief/entries/pa4/2026-12-12T23-59-hang-handle-pr84-pr94-pr95-notifications.md), committed in `a21ea759055bdf57e8105b6e56e18471354eefa4`.
- **Changed:** These files are new and not committed:
  - `checks/pa4-review-pr84-pr94-pr95-20261213.md` (report and draft handoff reply);
  - `checks/pa4-review-pr84-pr94-pr95-20261213/`: `.gitattributes`, `GS-1020-af941c69-probe.ics`, `ci-contract-artifacts.json`, `ci-log-excerpts.txt`, `merge-tree.txt`, `pr84-jpeg-probe.json`, `pr95-booking-calendar.tap`, `pr95-http-probe.json`, `pr95-http-probe-run1-no-upload-dir.json`, `probe/jpeg-probe.mjs`, `probe/pr95-http-probe.mjs`, `posted/pr94-review.md`, `posted/pr95-review.md`, `posted/pr84-comment.md`;
  - this entry.

  No source, test, contract, seed, checker, runner, workflow, rules or `client/dist/` change.

  Posted under Hằng's account:
  - review COMMENT [6314274916](https://github.com/hnatzdzy/grad-studio/pull/94#pullrequestreview-6314274916) on #94 `16230b79`, inline at `docs/team/KE-HOACH.md:228` and `BACKEND.md:421`;
  - review COMMENT [6314279414](https://github.com/hnatzdzy/grad-studio/pull/95#pullrequestreview-6314279414) on #95 `af941c69`, inline at `server/src/services/calendar.js:46`, `docs/api/calendar.md:11` and `BookingCalendarExport.jsx:67`;
  - comment [7656301129](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7656301129) on #84.

  Not done: Approve, Request changes, merge, push, Draft/Ready, base or description edits, resolving threads, integrating #92, #94 or main. The branch handoff reply to Vy is a draft in the report, waiting for Hằng.
- **Result:**
  - **#94:** no blocking finding. The policy matches the team decision on #84. CI of #94 is green (gates only; main has no backend job). Two nits and conflict advice for `BACKEND.md` were posted. I recommend that Hằng approve and merge it with a merge commit; Hằng decides.
  - **#95:** the HTTP responses and ICS bytes match the contract and RFC 5545 in the scope I checked. One finding: the export accepts only 2 milestones (with makeup) or 1, and names events by position, while proposals allow 1–10 labelled milestones. Shown with SQL fixtures, not the Admin API. There are also documentation and UI nits. No real Google Calendar import has been done.
  - **#84:** confirmed Vy's CI and JPEG results on `8074641c`. The exception is not in effect until #94 lands. The #84 description still points to `7d945ff`.
- **Rejected:** none. Hằng did not reject anything in this turn.
- **Checks (run by Claude):**
  - Reads with `gh`: PR metadata, comments and reviews, before reviewing and again right before each post.
  - CI logs of runs `48737320667`, `48970972339`, `48970977636`, `48835518171`, `48993386144`, `48993391038`, and the `pa4-contract-results` artifacts of `48970972339` (174/175, only `gallery.md:443`) and `48835518171` (178/180, `calendar.md:35` and `gallery.md:443`). Every failure shows expected and actual 200, `problems: []` and one note.
  - `git merge-tree`, read-only: #84 + #94 conflict in `BACKEND.md`; #84 + #95 clean.
  - On `git archive` copies in the scratchpad: `npm run check` passed on `16230b79` and on `af941c69`.
  - On the test database `127.0.0.1:55437/gradstudio_test`, one run at a time:
    - `booking-calendar.test.js` **7/7**;
    - #95 HTTP probe: owner 200 with ICS byte-identical to `green/GS-1020-360.ics` (723 bytes, `d7af8581…`); 401 and 403 for the other callers; 409, 404 and 400 cases; JPEG;
    - JPEG probe on `8074641c`: Linh and Tuấn 200, 51139 bytes, `f4cace54…`, identical to `mock/data/previews/ph-GS-1020-001.jpg`; 401, 404 and 403 for the others.
  - RFC 5545 rules read from rfc-editor.org.
  - Not run: full server suite, browser suite, Nu, any merged tree, real Google Calendar import, screen reader, touch. The numbers 687/687, 680/680 (228.66 s), browser 30/30 and Nu are Vy's, checked only against committed files and CI. Hằng started Docker during the session.
- **Went wrong:**
  - The first #95 probe returned 500 for the JPEG: no upload folder was set. The second also returned 500: `UPLOAD_DIR` was set for the server, but `seed()` only copies preview files when it is given `uploadDir`. I found this by reading `db/seed/index.js` and fixed it in the probe. The first result is kept and not counted.
  - `gh api …/jobs/{id}/logs` refused to output logs that contain terminal escape sequences. I switched to `gh run view --log --job`.
  - ESLint failed on the two probes I saved (`no-undef` for Node globals and `fetch`, plus `no-console`). I added a `/* global */` header, switched to `console.info` and ran Prettier on the probes and JSON. The saved probes therefore differ from the executed ones only in those lines and formatting. Afterwards, `npm run check` exited 0. Markdown is Prettier-ignored, so it was checked only with `git diff --no-index --check`.
  - My first review drafts said "Hằng chạy…" for checks that I ran. I caught it while re-reading before posting and reworded them neutrally.
