# SAR rows 8, 9 and 10 by the PA#4 rubric (19 December 2026)

Brief `docs/brief/entries/pa4/2026-12-19T22-26-vy-sar-rows-8-10.md`.

**What was checked.** Branch `vy/pa4-final` after the V7 rebuild `f6a7c01f` and the brief `bdebd73b`. Rows 8 and 9 were checked on the root `brief.md` and `AI-LOG.md`, which are what the marker reads; row 10 on the history of every branch of `origin` (fetched on 19 December) plus `HEAD`, which was `bdebd73b` when both scripts first ran; on 20 December both were run again on a fresh clone of GitHub at `7f5d2680` (logs in this folder).

**Who did it.** Claude Code (Claude Opus 5.5) for Vy, with read-only commands. No code, test, contract, seed, rules file or entry was changed.

## Row 8 — the brief and the rules file (5)

Every point of the 5-point line, with where it is:

| Point of the rubric | Where |
| --- | --- |
| Hands over `docs/api/` | `brief.md:4839` ("It implements the contract in `docs/api/` exactly") |
| R1–R9 as constraints | `brief.md:4849–4861`, the rubric's table copied |
| The five flaws as constraints | `brief.md:4863–4871`, S1–S5 copied |
| Order: test first, red, committed; then the code | `brief.md:4841–4845` |
| Never change a test, the contract or the seed to pass — stop and say so | `brief.md:4847` |
| Names the database and the libraries | `brief.md:4873` (PostgreSQL 17 through `DATABASE_URL`, Express, `jsonwebtoken`, `bcryptjs`, Multer, SMTP, `node:test`) |
| The variables in `.env.example` | `brief.md:4875` |
| No package with an install script | `brief.md:4873` |
| How done is checked: `npm ci --ignore-scripts`, `npm test`, a fresh seed, the checks in `BACKEND.md` | `brief.md:4883` |
| Rules file: the server stack | `AGENTS.md:40`, `AGENTS.md:121` |
| Never commit `.env` | `AGENTS.md:173` |
| Never `cors()` with no options | `AGENTS.md:174` |
| Never a query built from strings | `AGENTS.md:127`, `AGENTS.md:175` |
| Never edit a test to pass | `AGENTS.md:176` |
| (also) Never a package with an install script | `AGENTS.md:177` |

**Not a summary written afterwards.** The standing brief (`brief.md:4835`, entry `2026-12-04T15-31-vy-server-standing-brief.md`) was added in `f234563c` at 15:32 on 4 December 2026. The rules file's server stack and never list came in `7c66a9d5` at 15:30. The first code in `server/src/` is `2893b74f` at 20:45 the same day. The standing brief says it is handed over with every server task, and 25 lines of the PA#4 part of `brief.md` name it.

## Row 9 — AI-LOG.md (10)

[`ai-log-check.mjs`](ai-log-check.mjs) reads the `## PA#4` part of the root `AI-LOG.md`. Output: [`ai-log-check.txt`](ai-log-check.txt). **Run it on a fresh clone of GitHub**, not on a working copy: a working copy keeps local objects (trees from `git merge-tree`, unpushed commits) that a fresh clone lacks. The first run, on 19 December, was on a working copy and missed `9446da8b`; Hằng's review of #110 caught it on a fresh clone. The numbers below are from a fresh clone of GitHub with this branch fetched in, at `22c91dfc` (20 December, after the rebuild).

| Count | Result |
| --- | --- |
| Entries | 257 (from `AI-LOG.md:4046`) |
| Without a Tool line / without a Request line | 0 / 0 |
| Changed only "none" | 0 |
| Rejected only "none" | 14 |
| Went wrong with a real item (not "nothing"/"none") | 108 |
| An unfilled placeholder and no Update line | 1, the entry of 20 December 11:27 for this review, until Vy fills its lines |
| Distinct ids named | 752: 709 commits that a fresh clone has, 24 blobs or trees that it has, and 19 absent from it |
| Ids absent from a fresh clone and not explained | **0** |

The 19 absent ids are listed in [`explained-ids.json`](explained-ids.json), each with its `AI-LOG.md` line and the sentence that says what it is:

- two are not git ids (a PNG CRC and the JPEG magic bytes);
- eleven are temporary trees, blobs or a synthetic commit from `git merge-tree` trials and the V6 integration tree `9446da8b`;
- one is the made-up SHA that its own entry records as a mistake;
- five are local commits the entries say were never pushed (`b030bd37` is the V6 integration commit).

The script fails if any of them stops being named on its line.

The 24 blobs and trees counted above exist in the fresh clone.

**Mistakes of the assistant, with what caught them and what was said** (the 9–10 line asks for two):

1. **Tests that could not fail.** `AI-LOG.md:4510` (Yến, R9 tests): in review, Claude Code found that a reminder sender doing nothing would still pass the "not yet due" and "cancelled" cases of Codex's draft. Yến added a real delivery to each case before committing the eight tests in `4b12534`.
2. **An example the server did not give.** `AI-LOG.md:9377` (Vy, BACKEND.md V3): the R1 example showed one clash, but the request sent again on a fresh seed answered three. The example was replaced by the real answer in `d6c6cb6d`.
3. **A bug the tests caught.** `AI-LOG.md:4100`, Went wrong at `AI-LOG.md:4106` (Vy, V2 schema and seed): the existing test "leaves an empty schema" failed because `resetDb` ran migrations. The code was corrected in `93c7073`, and no test was changed.

**How we made sure no test was weakened.**

- The standing brief makes the human read `git diff -- server/test` after every request (`brief.md:4845`). 20 entries record such a diff check, for example `AI-LOG.md:4752`.
- Rejected test changes are recorded. For example, `AI-LOG.md:4284` rejects three test expectations of Codex's draft tests before they were committed.
- One entry records a committed test changed before telling Vy (`AI-LOG.md:4096`, `6010733`). The [not-weakened record](../pa4-not-weakened-20261217/README.md) classifies it under group (c).

## Row 10 — commit history (5)

First scored 4 at 22:57; scored 5 at 23:18 after the recount below. The table keeps the script's raw counts.

[`history-check.mjs`](history-check.mjs) reads every branch of `origin` and `HEAD` since 3 December 2026. Output: [`history-check.txt`](history-check.txt). The output is from a fresh clone of GitHub with this branch fetched in, at `7f5d2680` (20 December); the first run, on 19 December at `bdebd73b`, counted 1038 commits and 262 briefs, the same exceptions.

| Point of the rubric | Result |
| --- | --- |
| Commit under the name of whoever did the work | Three authors, the three members: Nguyễn Nhật Vy 707; Hằng 235 (`Truc Hang` 221, `Nguyễn Thị Trúc Hằng` 14); Yến 213 (`Tran Kim Yen` 193, `Trần Kim Yến` 20). No assistant or bot author; 0 `Co-authored-by` trailers |
| Each message says what changed | 1061 non-merge commits, 0 that say only "update", "fix" or the like, and none shorter than three words |
| Merge commits only | `origin/main` since the start: 37 first-parent commits, 37 merges. No squash merge (the one subject ending in "(#86)" is an ordinary commit on a branch) |
| The contract before the code | 0 commits change `docs/api/*.md` and `server/src/` together. Later `## Changes` lines are covered in SAR row 1 |
| Each rule's tests before the code | For each of R1–R9 and S1–S5 the tests fail at the commit that first added them, 14/14 ([rubric check](../pa4-rubric-check-20261218/README.md)). But **5 commits change `server/test` and `server/src` together**: `6c19a32c`, `936ec533`, `215bb16f` (Vy; the last one adds ZaloPay to `R8-zalopay.test.js` with its code), `9940703e`, `7bd58609` (Hằng) |
| A commit before each request to the assistant | Of 263 PA#4 brief entries, **195** were added in a commit of their own and **29** together with only their own AI-LOG entry (reviews with no code). The other **40** were committed together with work files. One of those 40 first appears in a merge commit (`2026-12-13T09-38-vy-integrate84.md`), and `7de23406` adds two briefs with seven client files |

### Recount of the raw numbers

At 23:13 Vy asked why row 10 lost a point when the team always followed the process. Claude Code then read each case. The first count of 4 had mixed up two things.

**The 40 briefs are not exceptions.** The rubric asks for "a commit before each request to the assistant, so each of its changes is its own diff". A brief committed in the same commit as the work of **that same** request still leaves that request's changes in a diff of their own. Committing the brief first is the team's own rule in `AGENTS.md`, not the rubric's.

**3 of the 5 test-and-code commits are not tests arriving with the code:**

- `215bb16f` (ZaloPay). Its failing tests were committed first, in `0f8a65bd` "Add failing HTTP tests for ZaloPay settlement". The code commit renames `ZALOPAY_KEY1` to `ZALOPAY_KEY_ONE` in the test and adjusts one fixture.
- `7bd58609` (PO 36). Its failing regressions came first, in `0cfa5ea0`. The code commit changes only comments in the test.
- `9940703e` (expiry clock). The contract came first, in `41376d08`. The test now passes the actual time to the new function signature, and its comment says "the assertions are unchanged".

**What remains: three exceptions.**

| Commit | What | Why it is an exception |
| --- | --- | --- |
| `6c19a32c` (Vy, 16/12 23:30) | After the V6 walk: `GET /api/catalogue` returns the saved opening hours for the footer | Contract `1beaba69` first, but the new test "V6 openingHours are the saved settings…" is in the same commit as the code, with no red-test commit before it |
| `936ec533` (Vy, 16/12 23:17) | After the V6 walk: the Admin booking progress counts the edited photos | Contract `4a3a7d80` and `0e8bb8e9` first, but the new test "V6 Admin detail and list count the edited photos…" came with the code |
| `7de23406` (Vy, 14/12 13:39) | Two interface requests: the Google actions below the password forms (13:30) and invalid fields in red (13:36) | Both requests are in one commit, so their changes are not two diffs |

**Why 5 is claimed anyway (Vy's decision, 23:18).**

- **Three among more than a thousand.** There are 3 exceptions among 1061 non-merge commits.
- **None touches a rule or the flow.**
  - The two server commits add a read-only `SELECT` that returns one field for a screen to show: the opening hours in the footer, and the count of edited photos in the Admin progress.
  - `7de23406` changes only `client/` layout and colour; it has no server file.
  - None changes R1–R9, S1–S5, a status change of the booking flow or a main function.
- **Every rule's tests came first.** For R1–R9 and S1–S5, the tests fail at the commit that first added them (14/14).
- **The rest of the 5-point line holds.**
  - The contract is never in the same commit as the code.
  - Every message says what changed.
  - `main` has merge commits only.
  - The authors are the three members.
- **What the 2–4 line describes is different.** "Commits mix several rules, tests arrive with the code" describes a history; these are three isolated cases.

**Risk.** A marker who counts these three can give 4. That is 1 point under the claim, inside the ±10 of the honesty adjustment.

**Cannot be fixed now.** Splitting or rewriting these commits would rewrite pushed history (`AGENTS.md` §9). The rubric also says that "a history split or rebuilt after the work was finished does not count". They are recorded here instead.

**What was pushed was not split or rebuilt after the work.** Three times, commits were undone on a laptop before any push. Each case is recorded:

- **16 December.** A late brief (`5c391460`), written after a task that needed none, was dropped before the push (AI-LOG entry *2026-12-16 01:21 — Vy — Retarget, check and merge PR #101; review PR #104*, Update 01:33).
- **16 December.** Two fixes committed before their brief (`b47d80b2`, `97a2d278`) were undone with `git reset --mixed` and committed again after the brief, with the same changes (`c46b48ce`, `078778be`; AI-LOG entry *2026-12-16 16:27 — Vy — Audit the PR #106 documents*).
- **20 December.** Four commits on `vy/pa4-final` that removed a sentence from a brief entry were dropped with `git reset` when Vy said not to change entries that were already committed (AI-LOG entry *2026-12-20 — Vy — Act on Hằng's review of #110*).

None of these commits is on GitHub.
