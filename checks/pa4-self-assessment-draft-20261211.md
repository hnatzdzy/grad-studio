# PA#4 self-assessment: working draft (11 December 2026)

**Draft only.** Prepared by Claude Code (Claude Opus 5.5) for Hằng under the brief `docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md` (commit `01944cf`), §6. It does **not** replace the root `SELF_ASSESSMENT_REPORT.md` (still the PA#3 template), claims no marks for the team and has no total. The team fills the *Claimed* column and the total when the release tree, CI and the manual and sandbox checks are known. The rubric is `docs/requires/PA4-rubric-express-back-end.md`.

Legend for *Evidence today*: **local** = run on Hằng's machine on the integrated tree (not CI); **CI** = GitHub Actions on the named SHA; **human** = a team member's own report; **pending** = not yet established.

| # | Criterion | Max | Rubric band the evidence supports today (provisional) | Evidence today | What keeps it provisional |
| --- | --- | --- | --- | --- | --- |
| 1 | The contract, served | 15 | Between 9–13 and 14–15: every example but one answers as written; 400/404/broken JSON cases are in the contract and pass | local strict 174/175, 13/14 files (`checks/pa4-integration-20261211/pa4-contract.txt`); CI `7d945ff` same; the only failure is `gallery.md:443`, see `checks/pa4-binary-checker-decision-20261211.md` | the binary decision (course answer); CI on the final head; whether markers use `--strict-values` |
| 2 | The rules R1–R9 | 15 | 14–15 *if* R8 sandbox and R9 delivery hold in the marking run | tests `server/test/R1…R9-*.test.js` in the full local run (all R-tests pass except one R7 Admin case, see row 7); offline HTTP walk of R1–R7 on Express (`checks/pa4-remaining-verification-20261211/walkthrough/`, 80/80) | R8 needs a working `marking.env` and a recorded sandbox run (pending, human); R9 SMTP delivery to Mailpit not run (owner Yến); the R7 Admin failure is unexplained |
| 3 | The whole flow on the real API | 10 | not established | API-level walk G1–G11 offline (above) and restart without seed 6/6; F9/customer/Admin browser checks on Express (`checks/pa4-remaining-verification-20261211/`, F9 80/38/40, guard 49/49/29, customer 70/38) | no walk of G1–G11 **in the browser** from a fresh `client/dist/` with a real sandbox payment; the JWT-secret-change 401 walk; new keyboard findings in the shell matrix (report §2) |
| 4 | Structure, database and seed | 5 | 5 | modules `server/src/{routes,controllers,services,repositories}`, one env module `server/src/config.js`, 13 migrations in `server/db/migrations/`, `seed` test in the full run; seed twice on Linux at `7d945ff` (`checks/backend-docs-20261210/smoke.json`); seed/migrations unchanged since `7d945ff` | seed-twice was not repeated on the final tree in this turn |
| 5 | Sign-in, JWT and roles | 10 | 9–10 | `server/test/auth.test.js`, `require-auth.test.js`, `S4-*.test.js` (full run); `BACKEND.md` *Sign-in*; sign-out clears the token (shell matrix flow checks, both headers) | the 401-after-secret-change walk in the browser (row 3) |
| 6 | The five security flaws S1–S5 | 15 | 15 on the API evidence | `S1-injection`, `S1-url-decoding`, `S2-secret`, `S3-cors`, `S4-ownership`, `S4-rubric-gaps`, `S5-upload` in the full run; S4/S5 spot checks in the walk-through | S2 history search over every branch at release time; CI on the final head |
| 7 | Tests | 10 | 5–8 until the full suite is green in CI within 5 min; 9–10 needs both | full local suite **FAIL 679/680** (`server-full.tap`); one CPU/1 GiB benchmark only for `7503ebf` (643 tests, 265.770 s, #88); test-first history: 30 commit subjects on `server/test` mention red/failing/first | the R7 Admin failure (owner Yến); a benchmark of the final tree; a “written first / not weakened” replay was not done in this turn |
| 8 | The brief and the rules file | 5 | 5 on the files | `AGENTS.md` §6 and §9 (server stack and never list); `docs/brief/entries/pa4/2026-12-04T15-28-vy-v0-server-rules.md`, `…15-31-vy-server-standing-brief.md` (constraints, order, `npm ci --ignore-scripts`) | root `brief.md` must be rebuilt at hand-in (`logs:build`/`logs:check`) |
| 9 | AI-LOG.md | 10 | 9–10 on the entry files | 168 entry files in `docs/ai-log/entries/pa4/`; 124 with a *Rejected* line; entries record caught mistakes with the check that caught them (e.g. the integration report correction of 10:16) | root `AI-LOG.md` rebuild at hand-in |
| 10 | Commit history | 5 | 5 on the history read so far | contract-before-code and tests-before-code commits per resource; merge commits only; real authors | the release tree's history check by Vy |

## Not managed yet (to copy into the real report when true at hand-in)

- Strict contract check red on one binary example; course answer pending.
- Full server suite FAIL 679/680 locally; one R7 Admin case, cause not proven.
- No recorded sandbox payment with IDs, SHA and final statuses; no Mailpit delivery run.
- No browser walk of G1–G11 from a fresh `client/dist/`.
- Keyboard findings of this turn: focus hidden under the K11 bottom bar, native date/time inputs without a measured focus ring, one hero dot outside the viewport at text 200 % / 360 px.
