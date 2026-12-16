### 2026-12-16 09:57 — Vy — Record N3b as an accepted PA#4 limitation in the Calendar sync documents

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code, Claude Opus 5.5.
- **Request:** see [the brief](../../../brief/entries/pa4/2026-12-16T09-39-vy-n3b-accepted-docs.md) (`cd47d7fb`): after [Hằng's comment](https://github.com/hnatzdzy/grad-studio/pull/96#issuecomment-7740221042), write N3b as a limitation accepted for PA#4 by Vy and Hằng on 15 December 2026, name its exception to an earlier account's calendar no longer being updated or deleted, and add an Update line to the entry of the #102 merge. Documents only.
- **Changed:**
  - `docs/api/calendar-sync.md` `eb3c180c`: the "Open point, not yet accepted by the team" item now says accepted limitation for PA#4 (N3b), confirmed on 15 December 2026 by Vy and Hằng; it describes account A's calendar shared with B as owner, reused when B connects, later reschedules and cancellations updating or deleting A's events, status still `synced`; reproduced only with the fake Google of the tests, not checked with real Google (including the role `calendarList.get` returns under `calendar.app.created`), no scope added. The item on connecting a different account names N3b as the exception, for updates and deletions. One line under `## Changes`. No endpoint, field, status or rule changed.
  - `docs/team/google-calendar-sync.md` `5a5d2260`: the same two points in the *No duplicates* paragraph; "they stop being updated" becomes "they are no longer updated or deleted", followed by the N3b exception.
  - `docs/ai-log/entries/pa4/2026-12-15T21-53-vy-merge-pr102.md`: one dated Update line; the earlier text is unchanged.
- **Rejected:** nothing.
- **Went wrong → caught by → told it:** the contract commit `eb3c180c` was made in a step of the session that was cut off before its result was shown; the assistant's next attempt to commit the same change found nothing to commit → caught by `git log` and `git reflog` → the assistant checked that `eb3c180c` holds exactly the three contract edits, only `docs/api/calendar-sync.md`, and is not pushed, and kept it. No record shows `npm run check` before that commit; the check passed on the same tree right after (exit 0).
- **Checks:** run by the assistant:
  - the time of Hằng's comment from the API (15:31 UTC, 22:31 on 15 December in Vietnam);
  - the scope `calendar.app.created` in `server/src/services/calendar-google.js`;
  - no "not yet accepted", "open point" or "still open" left in either document;
  - `npm run check` before the guide and AI-LOG commits; `git diff --check`;
  - the course checker `docs/requires/contract-check.mjs --only calendar-sync.md` against Express on a clean `git archive` of the branch, `.env` made from `.env.example` with a random `JWT_SECRET` and a temporary PostgreSQL 17, seeded and started afresh for each run: 8/8 without `--strict-values` and 8/8 with it; the server stopped by PID and the database and copy removed afterwards. Docker Desktop was stopped when the task began and was started for this check; the V6 containers stay stopped.

  Vy checked: nothing yet.
- **Not checked yet:** CI and Hằng's review on the new head; real Google.
