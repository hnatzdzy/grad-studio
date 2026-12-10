# HARNESS.md

The harness is everything that checks our work besides our own eyes: the rules file the assistants read, the automatic gates, and the human gates. This file is written **as the project goes**; its history is part of the evidence for PA#5.

## 1. The rules file and how it changed

`AGENTS.md` (imported by `CLAUDE.md`). Full history: `git log --follow -p -- AGENTS.md`.

| Date | Commit | Change | Why (what happened that made us change it) |
| --- | --- | --- | --- |
| 2026-11-04 | e5ff5e9 | PA#2 rules: static HTML + CSS, breakpoints, semantics, never list (history in `git log --follow -- AGENTS.md`) | Start of PA#2 |
| 2026-11-21 | 909518a | Rewritten for PA#3: React + Vite stack, mock on port 3001, contract first, mock modes, "call only contract endpoints, stop and say so", screen tasks never edit `docs/api/` or `mock/`, forms and routing rules, commit before each assistant request | PA#3 rubric received (19/11); the 18/11 draft said port 4000 and missed the rubric's rules for the assistant |
| 2026-11-22 | 3700976 | Stack row: SQLite replaced by PostgreSQL, reached only through `DATABASE_URL` | PA#4 rubric read on 22/11: PostgreSQL (or MongoDB), no database file in the repository, graders install with `npm ci --ignore-scripts` so a native SQLite package would not run |
| 2026-11-23 | 453cc83 | §5: never join pieces of text on one line with "·" or a similar separator; use two lines, "Label: value", chips or a sentence instead (Hằng) | Hằng already used this rule in the customer Figma Make guidelines, and added it so that assistants keep it when the screens are coded in React (AI-LOG entry 12) |
| 2026-11-25 | 1d2a970 | §7: the pull request reviewer is picked by whoever opens the pull request; the pointer moves from KE-HOACH §2 to §6 | The Review column was removed from the owner table in KE-HOACH on 25/11 (KE-HOACH §8, point 3), so §2 no longer named reviewers |
| 2026-11-26 | d0085a5 | §8: new AI-LOG entries are headed `### <YYYY-MM-DD> — <name> — <task>`, with no number; entries merged into `main` keep their numbers; an entry still only on an unmerged branch takes the new heading before the merge; entries are pointed to by date and task or by commit id | Yến's PR #9 (branch `yen/admin-api`) numbers its entries 23 to 28, and Vy's branch `vy/payments-contracts` already has an entry 23: two branches written at the same time took the same running number |
| 2026-11-27 | 551f123 | §1: the scored features F1–F11 point to the table *The features of GradStudio you must implement* in the course [milestones file](<docs/requires/Final project — milestones, features and rubrics (CQ2024-31).md>); `docs/team/YEU-CAU.md` §2 is named as a Vietnamese summary (README.md changed the same way in e8b6953) | The milestones page asks for the documents in English, and the English table from the course is the source of F1–F11; the rules file pointed only to the team's Vietnamese summary |
| 2026-12-04 | 2c63f55 | §7: every pull request is approved by a member other than its author, whatever it changes; Vy reviews and merges the pull requests of Hằng and Yến, and Hằng or Yến review those of Vy; a branch may start from an unmerged branch of a teammate (at most three levels), and the pull request into `main` is opened only after the earlier one is merged | PA#3 had 60 merged pull requests. The wait from opening to merging had a median of 0.7 h, but the slowest quarter waited over 8.1 h, 7 pull requests over 24 h and 4 over 48 h; the median was 0.2 h for the pull requests of Vy, 5.9 h for those of Hằng and 8.1 h for those of Yến. Members waited for a merge before they could continue. Review by another member is kept for every pull request; the reviewer for the pull requests of Hằng and Yến is now fixed, and stacked branches let the next part start without waiting Group decision: pull request #65, approved by Hằng and Yến on 2026-12-04 (https://github.com/NhatVy177/grad-studio/pull/65). |
| 2026-12-04 | dfaf237 | §8 and §10: from PA#4 every entry of `AI-LOG.md` and `brief.md` is a file of its own in `docs/ai-log/entries/` or `docs/brief/entries/`; the heading carries the time; the two files at the root are built from the entry files with `npm run logs:build` only when we hand in, and checked with `npm run logs:check`; build script and tests in `docs/ai-log/`, first commit 310a443, guide and markers in c05a59a | PA#3 needed 74 commits that only merged `main` into a branch, for 59 pull requests; 439 of 1,208 ordinary commits touched `brief.md` and 512 touched `AI-LOG.md`, because every branch adds its entry at the end of the same two files. On 2026-12-04 a test in a scratch repository showed that GitHub reports a conflict for a pull request with `merge=union` in `.gitattributes` exactly as without it (`CONFLICTING / DIRTY` in both cases); only a merge on the machine applies it. Union was dropped for one file per entry, which GitHub never reports as a conflict Group decision: pull request #65, approved by Hằng and Yến on 2026-12-04 (https://github.com/NhatVy177/grad-studio/pull/65). |
| 2026-12-04 | 392295c | §9: "never run two assistants on this repository at the same time" becomes "never two assistants in the same working copy"; each assistant has its own git worktree, branch, `npm ci`, port and `DATABASE_URL` (`docs/team/KE-HOACH.md` §6 aligned in 8a7cddb) | `AGENTS.md` §9 forbade two assistants anywhere in the project, while `KE-HOACH.md` §6 allowed one per member, so the two files disagreed. The case the rule is meant to prevent is two assistants in one folder: on 2026-11-29 an assistant of another tool wrote an AI-LOG entry into the working copy where the assistant of Vy was working (committed unchanged in b7b60cb) Group decision: pull request #65, approved by Hằng and Yến on 2026-12-04 (https://github.com/NhatVy177/grad-studio/pull/65). |
| 2026-12-04 | 9706268 | §7: a pull request of Vy, once another member has approved it and CI is green, may be merged by Hằng or Yến as well as by Vy (`docs/team/KE-HOACH.md` §6 and the human gate in §4 aligned) | Vy said on 2026-12-04, while pull request #65 was open, that Hằng and Yến may merge the pull requests of Vy; PR #65 was merged by Yến. The earlier wording ("Vy merges it") made an approved PR of Vy wait until Vy merged it, which is the wait this change set out to remove |
| 2026-12-04 | 7c66a9d | §6: the stack of `server/` (Express, PostgreSQL 17 through `DATABASE_URL` only, `jsonwebtoken`, `bcryptjs`, Multer, SMTP, a sandbox payment gateway chosen later), JWT expiry of 24 hours or less with the role from the token, `APP_NOW` for every comparison with today, uploads in `UPLOAD_DIR` outside `server/src/` checked by their first bytes, the shared functions of `docs/team/KE-HOACH.md` §10.2 changed only by Vy; "bcrypt" becomes `bcryptjs`. §9: never `cors()` with no options, never a query built from strings, never change a test, the contract or the seed to make something pass, never a package with an install script or native code, never commit the upload folder or the gateway credentials | The PA#4 rubric (criterion 8) asks for a rules file that records the server stack and a never list (never commit `.env`, never `cors()` with no options, never a query built from strings, never edit a test to pass), and its marking installs with `npm ci --ignore-scripts`. The work split of `docs/team/KE-HOACH.md` §10 (merged in #68) makes Vy the only one who changes the shared functions. Added before the first line of server code |

## 2. Gates

| Gate | Command | Runs where | Since | Fails when |
| --- | --- | --- | --- | --- |
| Formatter | `npm run format:check` (Prettier) | locally, CI | 2026-11-21 | any file is not formatted |
| Linter | `npm run lint` (ESLint) | locally, CI | 2026-11-21 | a lint error, e.g. unused variable, hooks rule |
| CI | `.github/workflows/ci.yml` job `gates` | GitHub Actions on every push and PR | Workflow committed 2026-11-21; first run pending | any step above fails |
| Contract check | `contract-check` (PA#3 assignment) | CI | 2026-11-26 | an example in `docs/api/` is malformed or the mock answers differently |
| Server tests | `npm test` (`node:test`) | CI | 2026-11-27 (the mock tests in `mock/test/`; the tests of `docs/ai-log/build.mjs` from 2026-12-04; the tests of `server/` are the next row) | a contract example or a rule's failure case fails |
| Server tests (PA#4) | `npm test` in `server/`, after `npm ci --ignore-scripts` | locally against your own PostgreSQL, CI step "Server tests" against a `postgres:17` service | 2026-12-04 (the service and `--ignore-scripts` came in 1bab153) | a test of the skeleton or of a rule fails, or PostgreSQL does not answer on `DATABASE_URL`. `npm test` erases that database |
| Client build | `npm run build` in `client/` | CI | <date added> | the build breaks |
| AI-LOG and brief build check | `npm run logs:check` | locally, before each hand-in (not in CI) | 2026-12-04 | `AI-LOG.md` or `brief.md` is behind the entry files, or an entry file has a wrong name or heading, a repeated heading or a conflict marker |

Contract targets: CI runs `node checks/run-mock-contract.mjs --base http://localhost:3001` on a freshly started PA#3 mock. It copies every current shared resource byte-for-byte and substitutes only the explicit PA#3 payment contract and endpoint table; the unchanged course checker still checks every example. PA#4 Express contracts stay in the flat `docs/api/` files and run per file on a fresh seed. Passing the mock gate does not claim that Express implements every resource. The retained customer booking `mode=error` example remains a separately reported Express failure.

Final run on the `final` tag: `checks/gates-final.txt`. CI history: `checks/ci-runs.png`.

## 3. What the harness caught

Add a row **the day it happens**: every red CI run, every time an assistant broke a rule in `AGENTS.md` and a gate or a reviewer noticed.

| Date | Gate / reviewer | What was wrong | How it was fixed (commit) | Link to run or PR |
| --- | --- | --- | --- | --- |
| 2026-11-21 | Prettier, local `npm run check` before the gates commit | 15 archived PA#2 files in `docs/pa2/` (HTML, CSS, `app.js`, check JSON) failed `prettier --check` after the move | Not reformatted (the PA#2 W3C receipts are tied to file hashes): `docs/pa1/`, `docs/pa2/`, `docs/requires/` added to `.prettierignore` and the ESLint ignores in efbda0f | local run, no CI yet |

F7 observations from 5–6 December 2026 (work on `vy/f7-real-payments`; no PR yet):

- Server test S2 caught literal public-URL fallbacks in config; they were made explicit named defaults, without changing the test. A later full run passed 166/166.
- A browser check caught an APP_NOW/wall-clock payment-page reload loop: 64 reads in about 2.5 s; after correcting the deadline timer, one read. Two live NCB sandbox payments and a real return replay were checked separately from offline signature tests.
- Contract gates remain red: the customer booking mock-mode example was retained by Vy's explicit decision, and removing PA#3 outcome examples in the payment contract leaves 22 failures in the full cross-file mock sequence. No teammate contract was changed. A PR is withheld. [Evidence and exact limitations](checks/f7-real-payments/README.md).

Update (6 December 2026): Vy approved the explicit PA#3 payment overlay and CI runner in the repair conversation before the shared files were changed. The mock sequence now passes 158/158 examples with the original checker; the other 12 resource files are copied byte-for-byte and only the payment-result row of the endpoint table is substituted. An unreachable API still makes the runner exit 1. Express checks remain separate: payments 5/5, reminders 3/3, customer bookings 8/9 with the retained `mode=error` failure. The two existing signed sandbox receipts were re-verified, not paid again. This repairs the F7-caused 22 mock failures without changing a teammate contract, a test, the seed or the checker. [Repair evidence](checks/payment-contract-transition/README.md).


## 4. Human gates

Update (8 December 2026): Vy explicitly authorized separating milestone contract checks. `docs/api/mock/pa3/` preserves all 14 files of the previously working PA#3 view, with checksums and source commit recorded in its manifest. The PA#3 runner still sends every preserved example to one freshly started mock. PA#4 runs the flat contracts through `checks/run-server-contract.mjs`, resetting/seeding a guarded test database and restarting Express for each file. It aggregates endpoint coverage across the per-file checker reports; missing routes remain failures. Only explicitly scoped examples differ by milestone; the course checker, mock implementation and seed are unchanged. CI has independent `gates` and `backend` jobs, and runs PA#4 contracts even when server tests fail. The booking mock-error example remains in PA#3; PA#4 checks a normal 200 read. Current commands and limitations: [BACKEND.md](BACKEND.md#contract-targets-8-december-2026). Earlier dated gate results above remain historical evidence.

| Gate | Rule | Evidence |
| --- | --- | --- |
| Pull-request review and merge | Every PR into `main` is approved by a member other than its author, whatever it changes. Vy reviews and merges the PRs of Hằng and Yến; Hằng or Yến review the PRs of Vy, and either of them may merge them after the approval. Nobody merges a PR that no other member approved (`AGENTS.md` §7, `docs/team/KE-HOACH.md` §6) | PR list on GitHub: the reviews, and the author of each merge commit |
| Branch protection | Not available on our plan: for the branch protection and the rulesets of this repository GitHub answers 403 "Upgrade to GitHub Pro or make this repository public" (checked on 2026-12-04). The rule above, a PR with an approval by another member and a green `gates` check, is kept by agreement and checked by the reviewer | The answer of `gh api repos/NhatVy177/grad-studio/branches/main/protection`; PR list |
| Rebuild of `AI-LOG.md` and `brief.md` | Done only when we hand in, in a pull request of its own that another member reviews; `npm run logs:check` passes (steps in `docs/ai-log/README.md`) | The pull request; the commit message "built from the entries, no new text" |
| Cross demo | End of each sprint, each member runs another member's part on their own machine (21/11, 29/11, 13/12) | Notes below |
| Figma review | Vy approves each screen's frames before it is coded | Figma comments |

### Cross-demo notes

<!-- ### <date> — demo <n>
- Ran: …
- Found: …
- Fixed in: … -->
