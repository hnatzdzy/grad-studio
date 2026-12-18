# Rubric check of the hand-in candidate (17–18 December 2026)

Run by Claude Code (Claude Opus 5.5) for Vy; Vy has not repeated any of it. Brief `docs/brief/entries/pa4/2026-12-17T23-14-vy-pre-v7.md` (step 3), after the request of 17 December to check rubric points 1–5 on a clean copy.

## Setup

`node:22-slim` with `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`, on a Docker network created with `--internal`, beside `postgres:17` and Mailpit; a new empty database for every check. The repository at the named commit through `git archive`, `npm ci --ignore-scripts`, a `server/.env` made for the run (a random `JWT_SECRET`; gateway keys from Vy's local file, never printed). `lib.mjs` seeds, starts and stops Express (`PORT=3101`) and signs in demo accounts.

Two revisions:

- **`686d4eb9`** (`main` after #107, 17 December): parts 1, 3, 4, 5 and the first pass of part 2.
- **`5cc01140`** (branch `vy/pa4-pre-v7`, 18 December): after the BACKEND.md §5 wording (`cb1f022f` … `2a7ae60c`) and the seed with GS-1019 (`ec13256c`, `9b726a02`, `5cc01140`). Parts 2, 3, 4 and the server tests again.

## Results

| Part | Rubric | Script → log | Result |
| --- | --- | --- | --- |
| 1. Validation of every endpoint | 1 | `p1.mjs` → `1-validation.txt` (`686d4eb9`) | For each endpoint of `docs/api/`, from its own example: a missing, wrong-type, too-long and huge value of each field, an unknown field, broken JSON, and a missing ID. **189 OK, 9 notes, 0 FAIL**: no 500, 27/27 missing IDs answer 404. The notes: a list far over its limit answers 400 "Nội dung gửi lên quá lớn." with empty `fields`; a few well-typed values reach a state check first (409/404). A first run stopped when the disk filled and gave one 500 on `POST /api/conversations/messages`; the second run, from the start, answered 400 there. |
| 2. BACKEND.md §5 with the course checker | 2, 6 | `p2.mjs` → `2-contract-backend-jwt-seed-on-head.txt` | On `686d4eb9`: 11/14 checks, the R6 70% refused for lack of its table request, S4 and S5 `curl` lines with no answer block. The requests the checker could not send, sent by `p2b.mjs` → `2-backend-manual-requests-686d4eb9.txt`: no difference. On `5cc01140`: **14/14 checks, 80/80 examples** by default; strict 12/14, R9 (two `GET /api/reminders` after `npm run reminders`, a `sh` block the checker does not run, and case B, which starts on a fresh seed the checker does not make mid-file) and S5 (the JPEG body, as `gallery.md:443`). |
| 2b. Every `docs/api/` file | 1 | `contract-all.mjs` → same log | `5cc01140`: **19/19 files** by default; strict 18/19, only `gallery.md:443` (the JPEG body). |
| 3. JWT | 5 | `p3-p4.mjs` → same log | A token whose payload is edited (role admin or superadmin, a later `exp`, Thảo's `sub`) with its signature kept: 401 on an Admin route and on `/api/auth/me`. `POST /api/auth/register` with `role: "admin"`: 400 `role` "Trường này không được hỗ trợ.", nothing stored. |
| 4. Seed twice | 4 | `p3-p4.mjs` → same log | Seed on an empty database, dump, seed again, dump: `686d4eb9` 35 tables, 196 rows; `5cc01140` 35 tables, **216 rows**; no difference either time (password hashes and the migration registry excluded); no plain-text password. |
| 5. Tests written first | 7 | `5-written-first.txt` (`686d4eb9`) | For R1–R9 and S1–S5, the tests of each id run at the commit that first added them, on that commit's own code: **14/14 ids have failing tests** there. No such commit changes `server/src/`. |
| 5. Not weakened | 7 | [`../pa4-not-weakened-20261217/`](../pa4-not-weakened-20261217/README.md) | No test weakened; every change matched to a contract `## Changes` line or AI-LOG entry. |
| 5. `.skip`, `.only`, `todo` | 7 | `git grep` | None in `server/test/`. |
| 7. Server tests | 7 | `7-server-tests-on-head.txt` | `5cc01140`: **795/795**, 0 skipped, 0 todo, 230.8 s by Node, 232 s wall. |

Also on `5cc01140`: root `npm test` 224/224 on Vy's laptop, and `npm run build` of the client in the same container (the usual chunk-size warning). The client has no `npm test` script.

The scripts are kept as they ran, with the `node:` imports, `console.info` and formatting `npm run check` asks for; they read `/c1` and `/app` paths of the container.
