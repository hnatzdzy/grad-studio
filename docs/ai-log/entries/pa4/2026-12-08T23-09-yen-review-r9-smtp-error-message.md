### 2026-12-08 23:09 — Yến — Review of R9 SMTP error message fix

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 5 of WG-44](../../../brief/entries/pa4/2026-12-08T23-09-yen-review-r9-smtp-error-message.md): check the C-14 fix on `yen/r9-reminder-mail` at `9e879af` (code `6f29439`).
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-5\REVIEW.md`: C-14 done, no new finding, no fix request; the pull request can be opened).
- **Rejected:** Nothing was proposed for the repository.
- **Went wrong → caught by → told it:** None.
- **Checks:**
  - **History:** brief, archived round-four logs (byte-identical to the review files), code, AI-LOG.
  - **Diff:** `git diff cfa37c6 9e879af -- server` changes only the third `console.error` argument in `reminder-mail.js`. The R9 test is unchanged since `4b12534`.
  - **Root checks:** format check and lint passed.
  - **Server tests:** `npm ci --ignore-scripts` reported 0 vulnerabilities. `npm test` on `gradstudio_yen_cr9_test` passed 212/212 in 117.1 s, with R9 8/8 in 18.7 s.
  - **Failure diagnostics:** on a seeded demo database with a due GS-1024 reminder, `SMTP_HOST=localhost SMTP_PORT=1` printed `GS-1024 ESOCKET connect ECONNREFUSED ::1:1; connect ECONNREFUSED 127.0.0.1:1` and exited 1 without a stack. `GET /api/reminders` showed `Gửi lỗi`. `127.0.0.1:1` still printed the single reason.
  - **Delivery:** Mailpit on 1025 then received one mail to `linh@gradstudio.test`. A second run sent nothing.
  - **AI-LOG:** the fix turn's figures and stderr lines match this run.
  - **Not done:** a real VNPay sandbox deposit, cancelling through an API, and a one-CPU Node 22 container.
