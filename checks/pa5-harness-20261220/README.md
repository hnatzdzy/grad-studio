# PA#5 harness checks (20 December 2026)

Brief `docs/brief/entries/pa5/2026-12-20T00-26-vy-pa5-harness-dossier.md`.

**Who ran what.** Claude Code (Claude Opus 5.5) ran every check for Vy, on branch `vy/pa5`, after `git fetch origin`. The checks are read-only. Vy ran `harness-check.mjs` and `secret-scan.mjs` again herself at 00:58 on 20 December; she did not keep the output, so the logs here are Claude Code's runs.

**Second round, 20 December 16:19–17:00** (brief `docs/brief/entries/pa5/2026-12-20T16-19-vy-gates-red-runs.md`). Claude Code added [`red-commits.mjs`](red-commits.mjs), which runs the gates again at the red and green commits that `HARNESS.md` §2 names. Claude Code also ran `harness-check.mjs` again on a fresh clone of GitHub, with `vy/pa5` at `10b07e9d` fetched into it.

## Results

| Check | Script and log | Result |
| --- | --- | --- |
| Every commit named in `HARNESS.md` exists, and a fresh clone has it (reachable from a branch of `origin`, a tag or `HEAD`) | [`harness-check.mjs`](harness-check.mjs), [`harness-check.txt`](harness-check.txt) | 107 ids, 107 reachable commits, 0 not found, on a fresh clone with `vy/pa5` at `d144510d` fetched in (99 before the second round, 106 after it) |
| Each commit that `HARNESS.md` §2 names as red or green gives that result when it is checked out and its gate command is run | [`red-commits.mjs`](red-commits.mjs), [`red-commits.txt`](red-commits.txt) | 6 commits, 0 not as expected, on Windows (Node 24). `d64cf2a8` is expected red on Windows (the signal test) and green on Linux, where CI run 48109495238 at `0fa6d013`, with the same runner files, passed the step |
| The rules file timeline has a row for every commit that changed `AGENTS.md` (`git log --follow`) | the same | 22 commits, 21 rows (one row names `99752cb` and `000f799`, the same change on two branches), 0 without a row |
| No secret in any commit of any branch | [`secret-scan.mjs`](secret-scan.mjs), [`secret-scan.txt`](secret-scan.txt) | 2539 commits and 738 834 added lines read; see below |

**What the secret scan covers.**

- **Files.** Every file ever added on any branch, local or `origin`. No `.env`, `marking.env`, key or certificate file was ever committed (0).
- **Secret-looking lines.** Every added line, checked against seven kinds of pattern: private keys, Google client secrets and API keys, GitHub and OpenAI tokens, database URLs with a password, and the secret variables of `server/.env.example` with a real-looking value. 0 lines match.
- **The real values.** These are the values of the secret keys in four files that are never committed: `marking.env` beside the repository, and the `server/.env` of three local copies. 5 values were searched for, and 0 were found. The values were read into memory only; neither the log nor this folder contains one.

**One match was looked at and is not a secret.** The first run flagged a database URL in `checks/pa4-remaining-verification-20261211.md` (`be4b811f`, Hằng). It is a planned `docker run` command for a throwaway PostgreSQL container on an internal network, and its password is the literal placeholder `<random>`. The script now treats `<…>` as a placeholder, as it already did for `PASSWORD`, `…` and `$VAR`; the log is from the second run.

**`.env.example`.** `server/.env.example` lists every variable the server reads. A secret variable has a placeholder (`replace-with-…`) or is empty. The other variables have non-secret defaults: the port, `APP_NOW`, the sandbox URLs and Mailpit's local SMTP.

## Other checks behind the draft SAR

Each was run by Claude Code, read-only:

- **The PA#2 and PA#3 parts of `AI-LOG.md` are unchanged.** From `## PA#2` up to `## PA#4`, they are identical, character for character (279 810), to the `AI-LOG.md` handed in with PA#3 (the copy `pa3-submission-20261202`, commit `a061798`). That commit is only in the PA#3 zip: it is the head of its branch `vy/pa3-submission`, three commits on top of `6a8d3116` that were never pushed, so GitHub and a fresh clone do not have it. The PA#2 hand-in was not available to compare.
- **No gate was weakened.** No `eslint-disable` comment in `client/src`, `server`, `mock`, `checks` or `docs`, and no `test.skip`, `.only` or `todo` in any test folder.
- **The log grew during the semester.** `AI-LOG.md` has commits on 18 different days from 4 November 2026. Entry headings per member: Vy 206, Yến 169, Hằng 140.
- **CI reds, per step.** 267 red CI runs up to 19 December 2026, read step by step with `gh run view` ([`ci-red-runs.txt`](ci-red-runs.txt)):

  | Step that failed | Runs |
  | --- | --- |
  | PA#4 Express contracts | 194 |
  | Contract check | 50 |
  | Server tests and PA#4 contracts | 9 |
  | Server tests | 8 |
  | Mock tests with PA#4 contracts | 4 |
  | Client build | 2 |
  | Prettier, ESLint, contract runner tests | 0 |

  The formatter and the contract runner tests still have red **commits**. These commits were pushed together with the commit that fixed them, so no CI run stopped on them. The table above counts CI runs only. See `red-commits.txt`.

The draft PA#5 self-assessment is [`SAR-draft.md`](SAR-draft.md).
