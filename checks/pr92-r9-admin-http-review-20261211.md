# PR #92 R9 Admin HTTP reminder coverage review — 11 December 2026

- **Brief:** `docs/brief/entries/pa4/2026-12-11T18-06-hang-review-r9-admin-http-pr92.md`, committed in `359558e9b6d15a1b20561a693faf407dedd1f717`.
- **PR:** [NhatVy177/grad-studio#92](https://github.com/NhatVy177/grad-studio/pull/92), *Add HTTP reminder coverage for Admin cancellation and rescheduling*, by `liberosis121` (Yến). OPEN, **Draft**.
- **Who:** reviewed by the assistant (Claude Code, Claude Opus 5.5) on Hằng's machine, 18:06–18:30 (Asia/Saigon). Nothing was posted to GitHub. The draft reply is in [pr92-r9-admin-http-review-20261211/reply-draft.md](pr92-r9-admin-http-review-20261211/reply-draft.md), waiting for Hằng.

## Target

- **Head:** `d2b300784afcca776de32928e439c11d7c8dc30e` (`yen/r9-admin-http`). Checked at the start and again at 18:20; unchanged, still Draft, last update 11:07Z.
- **Base:** `hang/pa4-staff-gallery-api` at `1a01e62873d93edc6ba41e574c43bf34fecf96f9`. `origin/hang/pa4-staff-gallery-api` is still `1a01e62`.
- **Compare (API):** ahead 3, behind 0, merge base `1a01e62`. So #92 already contains the published #84 tree. The #91 finding "51 base commits missing, no CI on the combined tree" does **not** apply here.
- **Commits:** `a6fc8e2` (brief), `c614acb` (test), `d2b3007` (AI-LOG), all by Tran Kim Yen.
- **Files:** exactly three, 184 additions, 0 deletions:
  - `server/test/R9-reminder-mail.test.js` (+126, appended after the last existing test);
  - `docs/brief/entries/pa4/2026-12-11T17-46-yen-r9-admin-http.md` (+12);
  - `docs/ai-log/entries/pa4/2026-12-11T17-59-yen-r9-admin-http.md` (+46).
- **Unchanged (checked with `git diff --quiet 1a01e62 d2b3007`):** `server/src`, `server/db` (seed, migrations), `server/test/helpers`, `server/package.json`, `server/package-lock.json`, `.github`, `docs/api`.
- **How it was read:** `d2b3007` was already present locally; read with `git show`/`git diff` on objects. No checkout, merge, reset, stash or worktree. The working tree of `hang/pa4-staff-gallery-api` was not changed.
- **Comments/reviews (paginated):** one issue comment `7618289645` by Yến (created 11:00Z, edited 11:07Z) tagging Vy to review and Hằng to integrate; no reviews; no inline threads. The comment's edited version already reports the finished CI run, so no "stale CI" correction is needed.

## Files read

- The three PR files in full, and the whole `R9-reminder-mail.test.js` at head (mailbox, MIME decoder, `runReminders`, `before`/`beforeEach`/`after`, the 8 existing tests).
- `server/src/services/reminder-mail.js` (CLI entry, SQL selection, nodemailer transport), `server/src/config.js` (SMTP/APP_NOW variables), `server/src/app.js:27` and `controllers/bookings-admin.js:16` (per-request `req.app.locals.now`), `services/reminder-schedule.js` (replace on change), `services/bookings-admin.js` calls to `scheduleReminders`.
- `server/test/helpers/states.js` `setBookingState`, `helpers/server.js` `startTestServer`.
- `server/db/migrations/004-bookings.sql` and `002-schedule.sql`: times live only in `booking_items` (jobs and assignments have no times; `busy_blocks` is staff unavailability). So the fixture's SQL shift of GS-1023's items is consistent.
- Contracts: `docs/api/reminders.md` (earliest milestone, 24 h lead, 07:00–21:00 window, both channels), `docs/api/bookings-admin.md:278` (move: replace unsent reminder, recompute from earliest milestone) and `:380` (cancel: remove pending reminders, 200 `Đã hủy`).
- Rubric `docs/requires/PA4-rubric-express-back-end.md`: R9 row (line 57), grading run steps 1–7 (Mailpit, 5-minute `npm test`), criterion 7 "Tests", band 9–10 (written first, not weakened).

## Yến's requests, checked

| Request | Evidence in the test | Verdict |
| --- | --- | --- |
| Cancel through HTTP, success before mail | `POST /api/admin/bookings/GS-1024/cancel` with Thảo's token; asserts 200 and `booking.status === 'Đã hủy'` before any CLI run (`:291–295`) | Met |
| Pending reminder replaced, zero at old deadline | `replaced_at` set, `sent_at` null; CLI at 23/10 13:00 → 0 messages | Met |
| Independent booking still delivers | CLI at 24/10 13:00 → exactly 1 message, envelope `[an]`, decoded text has GS-1023 and not GS-1024, An's reminder `Đã gửi`; replay → still 1. At that run Linh's reminder is also overdue, so this also proves no late send for the cancelled booking | Met |
| Reschedule is `PATCH schedule`, not SQL | `PATCH /api/admin/bookings/GS-1023/schedule` with Thảo's token; asserts 200, `Đã đặt lịch` and the returned items equal the requested items before mail checks | Met |
| Old reminder replaced, new from earliest makeup | exactly one live reminder, new id, `milestone_at` 26/10 10:00 +07, `send_at` 25/10 10:00 +07 (comment: "not the later shoot"), `Chưa gửi`, old one `replaced_at` | Met |
| Zero at old/premature times, one at new time | CLI at 23/10 13:00, 24/10 13:00 (old An deadline), 25/10 09:59 → 0, status stays `Chưa gửi`; 25/10 10:00 → 1 | Met |
| Recipient and content | envelope `[an]` (from the seed), decoded `Trang điểm 10:00–11:00 ngày 26/10/2026`, `Chụp ảnh 11:00–13:00 ngày 26/10/2026 tại Phòng B`; no GS-1024, no `25/10/2026`, no old `Trang điểm 13:00`/`Chụp ảnh 14:00` | Met |
| Status, `sent_at`, idempotency | `Đã gửi`, `sent_at` 25/10 10:00 +07; replay → still 1 and the stored row is `deepEqual` to the sent row; old and cancelled reminders `sent_at` null | Met |
| Real CLI and SMTP | `runReminders` spawns `npm run reminders` (`cmd.exe /d /c npm.cmd run reminders` on Windows) as a new process with `APP_NOW`, `SMTP_HOST=127.0.0.1`, an ephemeral port, empty user/pass. The CLI uses nodemailer against the in-file TCP receiver, which records `RCPT TO` and the DATA body; `mailText` decodes subject (RFC 2047), base64/quoted-printable and multipart | Met (local SMTP integration, see limits) |
| Isolation | `beforeEach` reseeds; new setup is per test; `app.app.locals.now` is set and restored in `t.after` (runs on failure too); mailbox server and sockets closed in `t.after`; CLI `timeout: 15000`; DB pool closed in `after`. Env given to the CLI overrides `.env` (Node keeps existing variables), SMTP user empty → no auth; no external host. No shared helper changed, no machine clock change | Met |
| Scope | 2 tests appended, 0 deletions, no skip/only/todo/retry, no existing assertion touched | Met |

## Findings

No blocking finding in the test content. Three non-blocking items (corrected 11 December 18:53, see [Correction](#correction-11-december-2026-1853)):

1. **Note, traceability (optional suggestion, not a defect): supplementary coverage vs. R9 test-first, rubric criterion 7 "Tests".**
   - *Where:* commit `c614acb`, `server/test/R9-reminder-mail.test.js:288` and `:318`.
   - *What it is:* two integration tests added on top of an existing implementation, with no new source fix. Yến records that both were green on the first run. That is the correct classification and is not a violation.
   - *History of R9 (read from Git, not replayed):* the R9 test file was added in `4b12534` (8 December), an ancestor of the implementation commit `530fed3` ("Send due booking reminders through configured SMTP", 21:21 the same day). `server/src/services/reminder-mail.js` does not exist at `4b12534` and exists at `530fed3`. Nobody, the assistant included, has checked out `4b12534` and run it; this is historical evidence only.
   - *Suggestion:* the R9 row of `BACKEND.md` could cite both `4b12534` (original test) and `c614acb` (later coverage) so a reviewer can follow them. This is traceability only. Citing two SHAs does not by itself guarantee the test-first points: criterion 7 also asks for real HTTP requests with a success control and a replay that fails for the right reason.
   - *Open question, not a finding:* if the team is unsure how the marker treats tests added after the code, ask Vy to confirm. Do not make a test fail on purpose, loosen or remove an assertion, rename tests to avoid the rule id, or rewrite history.
2. **Low, readability: why the reschedule test cancels GS-1024 first.**
   - *Where:* `server/test/R9-reminder-mail.test.js:321–325`.
   - *Trigger:* someone reading only the test may think the reschedule depends on the cancellation. It is there so Linh's reminder does not send at 23/10 13:00 and 24/10 13:00, keeping the "0 messages" checks about An only. This is explained in the AI-LOG, not in the test.
   - *Suggestion:* a one-line comment above the cancel call. Optional.
3. **Low, optional coverage: the account channel after the move.**
   - *Where:* `:348–364`.
   - *Trigger:* R9 says "the same reminder is listed in the customer's account". The new reminder's `channels` is not asserted, and An's `GET` reminder list is not read after the move.
   - *Suggestion:* optional `assert.deepEqual(next.channels.sort(), ['account', 'email'])` or one `GET` as An. Not required for the cancel/move mail check; existing tests already cover the account view for GS-1024.

Rejected (not findings): the SQL shift of `booking_items` in the fixture (times live only there; the action under test is HTTP); the trailing blank line in Yến's brief flagged by `git diff --check` (Markdown is in `.prettierignore` and four earlier PA4 briefs end the same way); "CI comment is stale" (already edited at 11:07Z with the finished run).

## Checks

### Run by the assistant

| Check | Result |
| --- | --- |
| `node --check` on the head test file (exported from Git to the scratchpad) | OK |
| Prettier `--check` on the head test file via `--stdin-filepath` | OK (Markdown files are prettier-ignored, so not meaningful for them) |
| `git diff --check 1a01e62 d2b3007` | only "new blank line at EOF" in Yến's brief (see Rejected) |
| `git diff --quiet 1a01e62 d2b3007 -- server/src server/db server/test/helpers server/package*.json .github docs/api` | no change |
| `git merge-tree --write-tree --name-only HEAD d2b3007` (HEAD `359558e`) | clean, tree `70d783fd06acb8ff2baedf39cc0eb5c569c03de2`, no conflict. Writes a tree object only; no ref, no commit. Delta against HEAD = exactly the three PR files |
| `npm run check` at the root (after writing this report) | see the AI-LOG entry |

### Not run

- The R9 tests, the R9 group and the server suite: Docker Desktop was not running (`dockerDesktopLinuxEngine` pipe missing), so `127.0.0.1:55437/gradstudio_test` was not available. The assistant did not start Docker, and did not use Yến's `localhost:5432/gradstudio_yen_r9_http_test`. No real SMTP, Mailpit or gateway.

### Read only (Yến's numbers, not reproduced)

- New tests 2/2 three times (18.311 s, 11.806 s, 13.495 s); R9/scheduling/regression group 23/23 in 70.202 s; full server 682/682 in 435.728 s with `--test-concurrency=1`; root 224/224; `npm run check` passed. Node 22.24.0, PostgreSQL 17.11, Windows. These are in the PR body, the comment and the AI-LOG only; **no raw transcript is committed**.

### CI (logs read, not run)

- **Run [48768809571](https://github.com/NhatVy177/grad-studio/actions/runs/48768809571)**, event `push`, branch `yen/r9-admin-http`, head `d2b3007`, completed 11:04:48Z, conclusion failure:
  - `gates` (job `149927359916`): SUCCESS; contract runner tests 7/7, mock tests 224/224.
  - `backend` (job `149927359320`): server tests `# tests 682`, `# pass 682`, `# fail 0`, cancelled/skipped/todo 0, `duration_ms 197030.47`. The two new tests are `ok 142` (1165 ms) and `ok 143` (1757 ms).
  - Step *PA4 Express contracts with fresh seed and server per file*: FAILURE. Only `FAIL gallery.md:443 GET /api/previews/ph-GS-1020-001 → 200`; `PA#4 ALL FILES: 13/14 files passed; 1 failing example(s)`. Summing the per-file lines gives **174/175 examples**; `reminders.md` 3/3, `bookings-admin.md` 12/12.
- **Base run [48737320667](https://github.com/NhatVy177/grad-studio/actions/runs/48737320667)** (`pull_request`, head `1a01e62`): server 680/680 in 189.711 s; the same single `FAIL gallery.md:443`, 13/14. So #92 adds +2 tests and no new failure.
- `pull_request` CI only runs for base `main`; #92 targets #84's branch, so the push run on the branch is the right CI, and its tree is base + the three files.

## Binary and timing (kept separate from the test content)

- **Strict PA4 contract:** still red at `gallery.md:443`, inherited unchanged from the base. #92 neither causes nor fixes it. No exemption is assumed.
- **Timing:** Yến's local full run, 435.728 s, is over the 5-minute limit and is not presented as a pass. CI ran 197.030 s on a GitHub runner, which is not the marker's 1-CPU container; this report does not claim the timing target is met.
- **Combined with #91:** not checked. 682 is the count for `1a01e62` + #92, not for a tree that also contains #91 (`ff3bdf2`, 692 on its own run).

## Integration into #84 (information for Hằng; nothing decided or done)

- **Review:** Vy is the main reviewer Yến asked. Hằng may post the reply in [reply-draft.md](pr92-r9-admin-http-review-20261211/reply-draft.md) after editing.
- **Not conditions:** the three items above are non-blocking. None of them is a condition for accepting the coverage.
- **Separate decisions, not taken in this turn:**
  - moving #92 out of Draft (the author's call, under the team process);
  - local integration, push and GitHub merge (Hằng and the team);
  - how to handle the `gallery.md:443` binary case (the team).
- **Facts that may help those decisions:**
  - `git merge-tree` with local HEAD is clean (tree `70d783f`).
  - Local `93e0ff3`, `359558e` and `cc4b81c` (records only) are not pushed.
  - The backend CI job on `d2b3007` is FAILURE because of `gallery.md:443`. That is a real red CI, not a green one, and no exception has been granted.
  - If #91 also lands, the server count and the PA4 step have to be read again on the tree with both.

## Left untouched

- `client/dist/` (99 files) and the 360 untracked PNG under `checks/pa4-r7-sync-customer-focus-20261211/`: SHA-256 of all 459 files taken at the start and compared at the end (see the AI-LOG entry).
- No source, test, helper, checker, contract, seed or CI change. No stage, commit, push, comment, review, Approve or merge.

## Correction (11 December 2026 18:53)

At Hằng's request (brief `docs/brief/entries/pa4/2026-12-11T18-27-hang-correct-pr92-review-wording.md`, commit `cc4b81c0765950de185be0c832c8bfabefd74e79`). Only the wording is corrected. Head `d2b3007` and base `1a01e62` were rechecked at 18:53 and are unchanged. No test, DB or CI was rerun. The results for the two tests, CI 682/682 and `gallery.md:443` are unchanged.

- **Rubric number.** Replaced: "rubric criterion 6 'Written first'" (Findings 1) and "criterion 6 band 9–10" (Files read). Now: criterion 7 "Tests". Criterion 6 is the flaws S1–S5.
- **Finding 1.**
  - Replaced: "Medium, process (needs a team decision)", "`4b12534`… which is the red-first commit for R9" and "Before merging into #84, Vy decides whether…".
  - Now: a non-blocking traceability note. `c614acb` is supplementary integration coverage with no source fix. The history `4b12534` → `530fed3` is read from Git, not replayed. Citing both SHAs in `BACKEND.md` is a suggestion, not a guarantee of the test-first points. Any doubt about marking is a question for Vy, not a proven defect of Yến's.
- **Integration.**
  - Replaced: steps 1–5 of "Integration into #84 (proposal, Hằng decides)", in particular "Decide on finding 1", "Yến marks #92 Ready when the team accepts the known `gallery.md:443` red; then merge…" and "After the merge: the branch push CI must show…".
  - Those were conditions the assistant set itself. Now: the review is Vy's; Ready, integration, push, merge and the binary case are separate decisions, not taken. The backend CI stays a real FAILURE.
- **Unchanged:** findings 2–3 stay non-blocking. No change to the committed test is requested in this turn. The CLI/SMTP receiver tests are local integration, not Mailpit or human delivery.
