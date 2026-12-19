# SAR rows 8, 9 and 10 by the PA#4 rubric (19 December 2026)

Brief `docs/brief/entries/pa4/2026-12-19T22-26-vy-sar-rows-8-10.md`.

**What was checked.** Branch `vy/pa4-final` after the V7 rebuild `f6a7c01f` and the brief `bdebd73b`. Rows 8 and 9 were checked on the root `brief.md` and `AI-LOG.md`, which are what the marker reads; row 10 on the history of every branch of `origin` (fetched on 19 December) plus `HEAD`, which was `bdebd73b` when both scripts ran.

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

[`ai-log-check.mjs`](ai-log-check.mjs) reads the `## PA#4` part of the root `AI-LOG.md`. Output: [`ai-log-check.txt`](ai-log-check.txt).

| Count | Result |
| --- | --- |
| Entries | 255 (`AI-LOG.md:4046–10278`) |
| Without a Tool line / without a Request line | 0 / 0 |
| Changed only "none" | 0 |
| Rejected only "none" | 14 |
| Went wrong with a real item (not "nothing"/"none") | 107 |
| An unfilled placeholder and no Update line | 0 |
| Distinct ids named | 726: 684 commits that a fresh clone has, 25 blobs or trees, and 17 absent from a fresh clone |
| Ids absent from a fresh clone and not explained | **0** |

The 17 absent ids are listed in [`explained-ids.json`](explained-ids.json), each with its `AI-LOG.md` line and the sentence that says what it is:

- two are not git ids (a PNG CRC and the JPEG magic bytes);
- ten are temporary trees, blobs or a synthetic commit from `git merge-tree` trials;
- one is the made-up SHA that its own entry records as a mistake;
- four are local commits the entries say were never pushed.

The script fails if any of them stops being named on its line.

The 25 blobs and trees exist in this repository. Whether a fresh clone has each of them was not checked, because they are not commit ids.

**Mistakes of the assistant, with what caught them and what was said** (the 9–10 line asks for two):

1. **Tests that could not fail.** `AI-LOG.md:4510` (Yến, R9 tests): in review, Claude Code found that a reminder sender doing nothing would still pass the "not yet due" and "cancelled" cases of Codex's draft. Yến added a real delivery to each case before committing the eight tests in `4b12534`.
2. **An example the server did not give.** `AI-LOG.md:9377` (Vy, BACKEND.md V3): the R1 example showed one clash, but the request sent again on a fresh seed answered three. The example was replaced by the real answer in `d6c6cb6d`.
3. **A bug the tests caught.** `AI-LOG.md:4100`, Went wrong at `AI-LOG.md:4106` (Vy, V2 schema and seed): the existing test "leaves an empty schema" failed because `resetDb` ran migrations. The code was corrected in `93c7073`, and no test was changed.

**How we made sure no test was weakened.**

- The standing brief makes the human read `git diff -- server/test` after every request (`brief.md:4845`). 20 entries record such a diff check, for example `AI-LOG.md:4752`.
- Rejected test changes are recorded. For example, `AI-LOG.md:4284` rejects three test expectations of Codex's draft tests before they were committed.
- One entry records a committed test changed before telling Vy (`AI-LOG.md:4096`, `6010733`). The [not-weakened record](../pa4-not-weakened-20261217/README.md) classifies it under group (c).

## Row 10 — commit history (4)

[`history-check.mjs`](history-check.mjs) reads every branch of `origin` and `HEAD` since 3 December 2026. Output: [`history-check.txt`](history-check.txt).

| Point of the rubric | Result |
| --- | --- |
| Commit under the name of whoever did the work | Three authors, the three members: Nguyễn Nhật Vy 685; Hằng 234 (`Truc Hang` 220, `Nguyễn Thị Trúc Hằng` 14); Yến 213 (`Tran Kim Yen` 193, `Trần Kim Yến` 20). No assistant or bot author; 0 `Co-authored-by` trailers |
| Each message says what changed | 1038 non-merge commits, 0 that say only "update", "fix" or the like, and none shorter than three words |
| Merge commits only | `origin/main` since the start: 37 first-parent commits, 37 merges. No squash merge (the one subject ending in "(#86)" is an ordinary commit on a branch) |
| The contract before the code | 0 commits change `docs/api/*.md` and `server/src/` together. Later `## Changes` lines are covered in SAR row 1 |
| Each rule's tests before the code | For each of R1–R9 and S1–S5 the tests fail at the commit that first added them, 14/14 ([rubric check](../pa4-rubric-check-20261218/README.md)). But **5 commits change `server/test` and `server/src` together**: `6c19a32c`, `936ec533`, `215bb16f` (Vy; the last one adds ZaloPay to `R8-zalopay.test.js` with its code), `9940703e`, `7bd58609` (Hằng) |
| A commit before each request to the assistant | Of 262 PA#4 brief entries, **194** were added in a commit of their own and **29** together with only their own AI-LOG entry (reviews with no code). The other **40** were committed together with work files. One of those 40 first appears in a merge commit (`2026-12-13T09-38-vy-integrate84.md`), and `7de23406` adds two briefs with seven client files |

**Claimed 4, not 5.** The 5-point line asks for each rule's tests committed before their code and a commit before each request. The 5 mixed commits and the 40 briefs committed with their work are exceptions to both. They are few, and every message says what changed, but they match the rubric's 2–4 line ("tests arrive with the code"). The history was not split or rebuilt after the work.
