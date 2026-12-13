### 2026-12-11 18:21 — Hằng — Review PR #92 Admin HTTP reminder coverage

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** [the brief](../../../brief/entries/pa4/2026-12-11T18-06-hang-review-r9-admin-http-pr92.md), committed in `359558e9b6d15a1b20561a693faf407dedd1f717`.
- **State at start:** branch `hang/pa4-staff-gallery-api`, HEAD `359558e` (2 commits ahead of `origin`, which is `1a01e62`), tracked tree and index clean. Untracked: `client/dist/` (99 files) and 360 PNG under `checks/pa4-r7-sync-customer-focus-20261211/`. SHA-256 of all 459 taken at the start.
- **Target:** #92 head `d2b300784afcca776de32928e439c11d7c8dc30e`, base `1a01e62`, OPEN/Draft; API compare ahead 3, behind 0, merge base `1a01e62`; three files (+184/−0). Rechecked at 18:20, unchanged. One issue comment (Yến, `7618289645`, edited 11:07Z with the finished CI); no reviews, no inline threads.
- **Changed (not staged or committed):**
  - `checks/pr92-r9-admin-http-review-20261211.md`: the report (target, files read, Yến's requests, findings, checks, CI, integration proposal).
  - `checks/pr92-r9-admin-http-review-20261211/reply-draft.md`: the Vietnamese reply for Hằng to edit, tagging @liberosis121 and @NhatVy177. **Not posted.**
  - this entry.
- **Findings (none blocking):**
  1. Medium, process: rubric criterion 6 "written first". At `c614acb`, all R9 tests pass, and the R9 red-first commit is `4b12534`. Vy should decide whether the R9 row in `BACKEND.md` cites both commits. No test change.
  2. Low: the reschedule test cancels GS-1024 first (`R9-reminder-mail.test.js:321–325`) with no comment explaining why.
  3. Low, optional: the new reminder's `channels`/account view is not asserted after the move.
- **Checks run by the assistant:**
  - `node --check` and Prettier `--check` on the head test file: OK.
  - `git diff --check 1a01e62 d2b3007`: only a trailing blank line in Yến's brief (same as four earlier briefs; Markdown is prettier-ignored).
  - No diff in `server/src`, `server/db`, `server/test/helpers`, `server/package*.json`, `.github`, `docs/api`.
  - `git merge-tree --write-tree HEAD d2b3007`: clean, tree `70d783f` (a tree object only, no ref or commit).
  - `npm run check` at the root: exit 0, twice (before and after writing this entry).
  - `git diff --no-index --check` on the three new files: no whitespace error.
  - SHA-256 of the 459 untracked files at the end: identical to the start.
- **Read, not run:**
  - CI push run `48768809571` on `d2b3007`: gates SUCCESS (7/7, 224/224); server 682/682 in 197.030 s, new tests `ok 142`/`ok 143`; PA4 strict FAILURE only `gallery.md:443`, 13/14 files, 174/175 examples (summed from the per-file lines).
  - Base run `48737320667` on `1a01e62`: server 680/680, the same single `gallery.md:443` failure.
  - Yến's local numbers (2/2 ×3, 23/23, 682/682 in 435.728 s, root 224/224): in the PR, comment and AI-LOG only; no raw transcript committed.
- **Not run:** the R9 tests and the server suite. Docker Desktop was not running, so `127.0.0.1:55437/gradstudio_test` was unavailable; the assistant did not start it and did not use Yến's `localhost:5432` database. No SMTP, Mailpit or gateway. The timing target is not claimed as met. The tree combined with #91 is not checked.
- **Went wrong → caught by → corrected:**
  - `TZ=Asia/Saigon date` in Git Bash printed UTC (11:20). Caught because it did not match the brief's 18:06 and the CI times. Read the clock with PowerShell `Get-Date` (+07:00) instead.
  - The first draft of the report cited approximate test line numbers. Caught by grepping the head file. Corrected to 288, 291–295, 318, 321–325, 348–364.
- **Rejected:** treating the fixture's SQL shift of `booking_items` as a finding (times live only in that table; the actions under test are HTTP); asking Yến to update the CI comment (already updated); carrying #91's "missing base / no combined CI" finding over to #92 (ancestry differs).
- **Not done:** no stage, commit, push, comment, review, Approve, Request changes, merge or PR edit. No source, test, helper, checker, contract, seed, CI, `client/dist/` or evidence change.
- **Update (2026-12-11 18:54):**
  - *Request:* [the correction brief](../../../brief/entries/pa4/2026-12-11T18-27-hang-correct-pr92-review-wording.md), committed in `cc4b81c0765950de185be0c832c8bfabefd74e79`. Claude Code, Claude Opus 5.5.
  - *What was wrong:* the report and the draft reply cited "rubric criterion 6" for written-first; the right one is criterion 7 "Tests" (criterion 6 is S1–S5). Finding 1 was rated "Medium" and treated `c614acb` being green as a risk Vy had to settle before merging. The integration section set conditions of its own for Ready, merge and acceptance of `gallery.md:443`.
  - *Caught by:* Hằng's review of the handover.
  - *Corrected:*
    - Finding 1 is now a non-blocking traceability note. `c614acb` is supplementary coverage with no source fix. R9's test `4b12534` is an ancestor of implementation `530fed3`, and `reminder-mail.js` is absent at `4b12534`; the assistant checked this with `git merge-base --is-ancestor` and `git cat-file -e`, read-only, without replaying the old commit.
    - Citing both SHAs in `BACKEND.md` is only a suggestion. Any doubt about marking is a question for Vy.
    - The integration section now leaves Ready, integration, push, merge and the binary case as separate decisions, not taken. The backend CI is still FAILURE.
    - A dated *Correction* section in the report lists the replaced statements. The draft reply was rewritten; still not posted.
  - *Unchanged:* the review conclusions on the two tests, CI 682/682 and `gallery.md:443`. Head `d2b3007` and base `1a01e62` were rechecked. No DB, test or full suite was rerun.
  - *Checks run by the assistant:* `npm run check` exit 0. Note that `*.md` is in `.prettierignore`, so this does not validate Markdown formatting. A one-off `prettier --ignore-path= --check` on the three files flags the report and this entry: only `*x*` → `_x_` and table column padding. They were left as they are, because the repo does not format Markdown. `git diff --no-index --check` on the three untracked files: no whitespace errors. The 459 untracked `client/dist/` and evidence files have the same SHA-256 as at the start.
  - No stage, commit, push or GitHub action.
