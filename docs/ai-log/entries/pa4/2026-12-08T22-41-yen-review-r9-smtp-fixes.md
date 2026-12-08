### 2026-12-08 22:41 — Yến — Review of R9 SMTP review fixes

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 4 of WG-44](../../../brief/entries/pa4/2026-12-08T22-41-yen-review-r9-smtp-fixes.md): check the round-three fixes on `yen/r9-reminder-mail` at `cfa37c6`. That covers the main merge `5d2a15f`, the diagnostic `ae1ae46`, the `BACKEND.md` R9 check `47eae68` and the AI-LOG `cfa37c6`.
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-4\REVIEW.md`: C-7, C-8 and C-9 done; new C-14 should be fixed and C-15 is a note; no blocker, the pull request can be opened).
- **Rejected:** Nothing was proposed for the repository. Leaving C-10 to C-13 unfixed was agreed in round three.
- **Went wrong → caught by → told it:** With `SMTP_HOST=localhost`, which is the value in `.env.example`, the new diagnostic line prints no reason (`GS-1024 ESOCKET `). Caught by running the failure case with both `localhost` and `127.0.0.1`, then calling `nodemailer` directly: the error is an `AggregateError` with an empty `message` and the reasons in `error.errors`. Told Codex to fall back to those messages (C-14).
- **Checks:**
  - **History:** the first-parent order after `d2d25b9` is brief, review logs, merge, C-9, C-8, AI-LOG. The two archived review logs are byte-identical to the round-three files.
  - **Scope:** `git diff origin/main cfa37c6` lists only the lane's files. The R9 test is unchanged since `4b12534`. The shared config, scheduler, seed, migrations and contracts match `main`.
  - **CI steps:** run at `cfa37c6` in the review worktree. Root `npm ci`, format check and lint passed. The mock contract step answered 162/162 examples with 0 FAIL. Mock tests passed 224/224. The client build passed. Server `npm ci --ignore-scripts` reported 0 vulnerabilities.
  - **Server tests:** `npm test` on `gradstudio_yen_cr9_test` passed 212/212 in 116.3 s, with 0 failed, skipped, todo or cancelled. The R9 file passed 8/8 in 18.9 s.
  - **Mailpit run:** `APP_NOW=2026-10-23T14:00`. Right after seeding, the command sent 0. A temporary script outside the repository confirmed GS-1024 and scheduled its reminder. SMTP on port 1 recorded `Gửi lỗi`, also in `GET /api/reminders`, and exited 1 without a stack. Back on 1025 it sent one mail to `linh@gradstudio.test` whose subject and three body lines match the R9 block in `BACKEND.md`. `GET /api/reminders` as Linh then matched the documented pair field by field (`Đã gửi`); Thảo got 403. A second run sent nothing.
  - **Documents:** the BACKEND.md diff against `main` keeps Vy's F7 text, adds the R9 row after R1, the R9 check, `### Reminders` and `## Not done`, and drops the empty `## Tests` heading. The F7 anchor matches GitHub's slug. The brief and AI-LOG of the fix turn were read; the AI-LOG figures match this run.
  - **Not done:** a real VNPay sandbox deposit, cancelling through an API, and a one-CPU Node 22 container.
  - **Cleanup:** stopped the mock on port 3001; no server left running.
