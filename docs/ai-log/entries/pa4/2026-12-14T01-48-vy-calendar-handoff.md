### 2026-12-14 01:48 — Vy — Calendar upgrade and recovery guide

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.
- **Request:** See [the brief](../../../brief/entries/pa4/2026-12-14T01-45-vy-calendar-handoff.md) and [Hằng's review on #96](https://github.com/hnatzdzy/grad-studio/pull/96#discussion_r4904912305).
- **Changed:** 569f6ba0 adds the brief and updates `docs/team/google-calendar-invitations.md` with migrations 014–016, the exact 403 retry policy, and steps for the studio when a legacy invitation requires attention.
- **Correction:** The previous guide still stopped at 015 after db7db97f. Hằng caught the missing upgrade warning and rate limits. Compared the text with the migrations, worker, provider, retry controller and `docs/api/calendar-invitations.md`.
- **Rejected:** No change to application behavior, automatic event recreation, manual database edits or branch merges. A missing event on an active legacy booking requires the studio to check the original calendar.
- **Checks:** `npm run check` and `git diff --check` passed. Node 22.23.5 with a temporary PostgreSQL 17 database, network isolated, `node --test test/calendar-invitations.test.js` passed 28/28 in 11.23 s with no skips. Google was simulated. No live email, manual acceptance or full server suite in this documentation pass.
- **Integration:** `git merge-tree` found no conflict with main 9e1db227. Adding #97 at 0bf70e41 to that tree conflicts in `client/src/pages/customer/BookingDetailPage.jsx`, `server/.env.example`, `server/src/config.js` and `server/src/routes/index.js`. Keep both components and routers, distinct OAuth clients and a single Calendar ID declaration when integrating. Migration 017 has a separate number. No combined build or merge performed.
