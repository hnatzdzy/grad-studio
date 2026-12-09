### 2026-12-08 23:02 — Yến — R9 SMTP error message

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** See the [round-four brief](../../../brief/entries/pa4/2026-12-08T22-58-yen-r9-smtp-error-message.md), commit 7c4012d.
- **Changed:** Archived both original Claude Code round-four entries in aeba3cc, verifying byte equality with the source files. Commit 6f29439 changes only the console.error argument in server/src/services/reminder-mail.js to use nested error messages when error.message is empty. Prettier wraps that call across lines.
- **Rejected:** None. Applied the sole C-14 request exactly.
- **Went wrong → caught by → told it:** Claude Code’s C-14 review caught the missing reason when nodemailer returns an AggregateError for localhost with both IPv6 and IPv4 connection failures. Reproduced the blank outer message, then used the requested fallback expression. No further errors occurred during this correction.
- **Checks:** Seeded gradstudio_yen_r9 and created a due GS-1024 reminder using the existing setBookingState and scheduleReminders from a temporary script outside the repository. Captured CLI stderr directly using Node spawnSync with SMTP_HOST=localhost and SMTP_PORT=1. Before and after both returned exit 1 and {"sent":0,"failed":1}. The actual stderr lines are below. Root npm run check passed before each commit. Full server npm test on gradstudio_yen_r9_test passed 212/212 in 115.026 s with zero failures, skipped, cancelled or todo. Git diff confirmed no changes to tests, seed, migrations, docs/api, config.js or reminder-schedule.js. No package or version change. Nodemailer approval pending in the pull request review.
- **Not checked yet:** PR review of this correction. No push in this round.

Before, the raw stderr line ended with a space after ESOCKET:

```text
GS-1024 ESOCKET 
```

After:

```text
GS-1024 ESOCKET connect ECONNREFUSED ::1:1; connect ECONNREFUSED 127.0.0.1:1
```