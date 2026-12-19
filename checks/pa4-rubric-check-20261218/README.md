# Rubric check of the hand-in candidate (17–18 December 2026)

Run by Claude Code (Claude Opus 5.5) for Vy; Vy has not repeated any of it. The last run, on the final revision `dc46c1bb`, is at the end. Brief `docs/brief/entries/pa4/2026-12-17T23-14-vy-pre-v7.md` (step 3), after the request of 17 December to check rubric points 1–5 on a clean copy.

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

## `## Changes` since PA#3 (18 December 2026)

Rubric criterion 1: "Every change to the contract since PA#3 has its line in `## Changes`, committed before the code that implements it." `changes-audit.mjs` → `1-changes-audit.txt` lists every commit after `4d96fb5` (the PA#3 contract kept in `docs/api/mock/pa3/`) that changes a `docs/api/*.md` file outside its `## Changes`, and whether the same commit adds a line there: 64 such changes, 55 with a line in the same commit, 9 without.

| Commit | File | Now |
| --- | --- | --- |
| `2993d304` | `README.md` | Line of 2026-12-08 in another commit of that day |
| `e170d4ac` | `conversations-admin.md` | Line of 2026-12-08 in another commit of that day |
| `0e8bb8e9` | `bookings-admin.md` | Line of 2026-12-16 in another commit of that day |
| `1d35cec5` | `notifications-admin.md` | Added late, `6f9f5f3e` |
| `1d35cec5`, `339bee9d`, `69a5ec7c` | `README.md` (endpoint table) | Added late, one line, `6ac49363` |
| `c0ac8c71` | `bookings-customer.md` | Added late, `7304f297` |
| `2e585409` | `notifications-admin.md` | Added late, `7304f297` |

In each late case the change itself was committed before the code it describes; only its `## Changes` line is late, and says so. The same day, `2ebd08b3` added the two lines group (b) of the [not-weakened record](../pa4-not-weakened-20261217/README.md) needed.

## R9 case B (18 December 2026)

The check of R9 had case B start "on a fresh seed", but the markers seed again only before each check, not inside one. Case B now continues from case A (`314c4fe2`). `r9b.mjs` → `2-r9-case-b-after-a.txt` runs A then B twice on `HEAD`, once with A's `npm run reminders` commands and once with its HTTP pairs only: both give the 27 October move 200, a pending `rem-5`, the cancellation 200, only the GS-1022 reminder left, and no mail at the cancelled reminder's time. The course checker passes R9 9/9 by default; in strict mode only the read after A's `npm run reminders` differs, because the checker does not run `sh` blocks.

## Time of `npm test` (19 December 2026)

Rubric criterion 7 gives `npm test` five minutes on one CPU and 1 GB. The measures above (230.8 s, then 235 s) left little room, and a run during other work on the laptop took 300 s.

- **Where the time goes.** `perfile.sh` → `7-time-per-file-before.txt` runs each of the 80 test files alone, as `npm test` does: no file is out of line (the slowest, `R2-PO36-customer-endpoints.test.js`, takes 19.8 s; the next ones 15.7, 15.2 and 12.5 s). The cost is the reseed: the tests seed again before almost every test (797 tests), and one seed took a median of **186 ms** (`seedtime.mjs`), most of it round trips of one `INSERT` per row (`seedprof.mjs`: bookings 52 ms, conversations 44 ms, gallery 29 ms, catalogue 22 ms).
- **The change** (`1b7661dc`): the seed of bookings, conversations, catalogue and payments inserts each table with one multi-row, parameterised statement (`server/db/seed/bulk.js`); `gallery.js` and the others are unchanged. One seed now takes a median of **68 ms**.
- **Same data.** `seeddump.mjs` seeds an empty database and dumps every row of every table and every sequence, with the serial ids in their order: before and after the change the dumps are **identical** (34 tables, 195 rows, 65 782 bytes). The tests are unchanged: `seed.test.js` still checks that a seeded database seeded again ends in the state of an empty one.
- **Server tests after the change**, two runs one after the other in the rubric's setup, no other work on the laptop (`7-server-tests-batched-seed.txt`): **797/797** each time, 0 skipped, 0 todo, **203 s and 180 s** by wall clock (208.5 s and 187.3 s by Node); before: 232–235 s.

## Final revision `dc46c1bb` (19 December 2026)

`dc46c1bb` merges Hằng's GS-1019 gallery (`647ef7d6`, `570a12d9`, `6dcd0e97`, `9738d861`) into the branch with Vy's GS-1019 reminder and the faster seed. The same setup, a new clean copy of `dc46c1bb` with `client/`:

| Check | Log | Result |
| --- | --- | --- |
| Server tests, twice | `7-server-tests-final.txt` | **810/810** each time (797 + Hằng's 13), 0 skipped, 0 todo, **184 s and 184 s** by wall clock (189.9 s and 190.9 s by Node) |
| Every `docs/api/` file | `2-contract-backend-jwt-seed-final.txt` | **19/19** by default; strict 18/19, only `gallery.md:444` (the JPEG body; line 443 before Hằng's GS-1019 item) |
| BACKEND.md §5 | same | **14/14 checks, 80/80 examples** by default; strict 12/14, R9 (the read after `npm run reminders`) and S5 (the JPEG body), as on `5cc01140` |
| JWT | same | edited payloads 401, `role: "admin"` on sign-up 400 and nothing stored, as above |
| Seed twice | same | 35 tables, **225 rows** (22 of them the migration registry, excluded from the comparison), no difference; no plain-text password |
| `## Changes` since PA#3 | `1-changes-audit-final.txt` (run on the records commit after `dc46c1bb`) | 66 changes, 57 with a line in the same commit, the same 9 without as above; the two new ones (Hằng's `gallery.md` and `staff-jobs.md` in `647ef7d6`) have theirs |
| Not weakened | [`../pa4-not-weakened-20261217/replay-first-versions-on-dc46c1bb.txt`](../pa4-not-weakened-20261217/README.md) | the same 22 files and 68 failing tests as on `5cc01140`; no new failure |
