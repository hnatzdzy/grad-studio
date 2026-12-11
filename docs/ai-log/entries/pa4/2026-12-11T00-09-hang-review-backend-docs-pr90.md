### 2026-12-11 00:09 — Hằng — Review PR #90 and publish a Vietnamese comment for Vy

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-11T00-06-hang-review-backend-docs-pr90.md`, committed in `75cce91`.
- **Target:**
  - PR #90 head `8bfd59c` (checked at the start and before each post attempt), base `7d945ff`, commits `f2d6be2`, `a6bdb34` and `8bfd59c`.
  - Exactly 13 changed files, all read.
  - The objects were fetched and the tree was exported outside the repo. No checkout, merge, reset or stash.
- **Added (untracked, not staged):**
  - `checks/pr90-backend-docs-review-20261211.md`;
  - `checks/pr90-backend-docs-review-20261211/review.json` and `review-body.md`, the prepared review;
  - this entry.
- **Not changed:** product source, Vy's branch and files, the checker, runner and CI. Nothing was pushed, no PR was edited, and nothing was approved or merged.
- **Findings (no blocking issue in the documentation scope):**
  1. Low: `BACKEND.md:20` and `:611` say `gallery.md:442`, but the CI logs (runs `48585957060` and `48599046029`) report `gallery.md:443`.
  2. Low: `smoke.mjs:55` copies `.env.example` to a temp `.env` that npm never reads (`server/.env` is read instead). So the README's statement that the script does not read a private env file needs the condition "no `server/.env` in the copy".
  3. Nit: the reseed guard of `smoke.mjs:17` checks only the `_test` suffix, not the host.
  4. Nit: `root-tests.tap` is spec-reporter output, not TAP.
- **Checks run by the assistant:**
  - `git diff --check 7d945ff 8bfd59c`: clean.
  - Prettier `--check` on the changed non-TAP files: pass.
  - ESLint (stdin) and `node --check` on `smoke.mjs`: pass.
  - Ancestry of every cited SHA, the migration lists of main and integration, and the code at the head for each claim checked.
- **Read, not run by the assistant:**
  - Vy's/Codex's results: smoke 18/18, focused 89/89, clock 8/8, pr84-review 46/46, root 224/224, contract 174/175 (13/14 files);
  - #88 643/643 and #89 308/308;
  - GitHub CI run `48599046029`: gates SUCCESS; backend FAILURE at the PA4 contract step, with server 652/652 and only `gallery.md:443` failing.
  - `smoke.mjs`, the tests, the gateway, a browser and a database were not run.
- **Publication: not done.** Every attempt to create the review got a GitHub server error:
  - REST `POST …/pulls/90/reviews` answered HTTP 500 with an empty body. That includes the full payload, a pending review, and a minimal pending review with the body `probe`.
  - GraphQL `addPullRequestReview` answered *Something went wrong*.
  - After each attempt, PR #90 had 0 reviews and 0 comments. There is no review URL.
- **Went wrong:** gh's `unexpected end of JSON input` first looked like a local input problem. `--verbose` showed the server's 500, so retrying with other input paths was not the fix. The assistant stopped after six attempts.
- **Environment:** `client/dist/` had the same 99 hashes at the start and the end. No DB, Express or browser was started.
- **Update (2026-12-11 00:24):** "The assistant stopped after six attempts" is wrong, and so is the report's "sent four times".
  - Request of this correction: `docs/brief/entries/pa4/2026-12-11T00-20-hang-correct-pr90-review-record.md`, committed in `81e6426`.
  - Recount from the session transcript: 9 tool calls tried to create the review. 6 sent the full REST payload, 1 a pending review, 1 the `probe` review, and 1 was the GraphQL call.
  - A 500 was seen only for calls 5, 6, 7 and 9, plus the GraphQL error of call 8. Calls 1–4 showed only gh's `unexpected end of JSON input`.
  - The number of HTTP requests in calls 1–4 is not verified, so no total of HTTP requests is given.
  - The report's **Who** line also said "posted"; it now says the review was prepared but not posted. Nothing was posted, there is no review URL, and this turn did not try again.
- **Update (2026-12-11 00:32):** the review is now posted.
  - Request: Hằng's message in the session to continue the brief `docs/brief/entries/pa4/2026-12-11T00-06-hang-review-backend-docs-pr90.md` (committed in `75cce91`), after the record was committed in `545509a` and `0afecf3`.
  - Before posting, the assistant checked PR #90: head still `8bfd59c`, 0 reviews and 0 comments.
  - One `POST …/pulls/90/reviews` with the unchanged `review.json` at 00:31:54 answered HTTP 200.
  - Read back by the assistant: review `6284912483`, `COMMENTED`, by `TrucHang676` on `8bfd59c`, with the body and 3 inline comments equal to the payload.
  - URL: https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6284912483
  - No probe, no second post, no Approve or merge.
  - The statements above that say "not posted" and "no review URL" describe 00:13–00:24 and are kept unchanged.
