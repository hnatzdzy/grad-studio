### 2026-12-16 10:35 — Vy — Take the PA#3-only examples out of the PA#4 contract files

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code, Claude Opus 5.5.
- **Request:** see [the brief](../../../brief/entries/pa4/2026-12-16T10-09-vy-contract-pa3-scope.md) (`01736ccc`): option 2 of the V6 plan; the course checker reads every example of `docs/api/*.md` and does not know the `contract:pa3` markers, so the nine examples only the PA#3 mock answers are kept only in `docs/api/mock/pa3/`.
- **Changed:** `af038b09`, contract only, 4 files, +9 / −136:
  - `docs/api/bookings-customer.md`: the `contract:pa3` block of `GET /api/bookings/GS-1020?mode=error` → 500 replaced by a sentence pointing to `mock/pa3/bookings-customer.md`; the `contract:pa4` markers around the ordinary GS-1020 read removed (the read itself unchanged).
  - `docs/api/catalogue.md`: the two `?mode=empty` blocks (`GET /api/catalogue`, `GET /api/catalogue/packages/pkg-chan-dung-cv`) replaced by sentences pointing to `mock/pa3/catalogue.md`.
  - `docs/api/staff-jobs.md` (Hằng's file): the six-request block of the mock sequence on GS-1020 (`POST /api/payments`, `POST /api/payments/pay-3/result`, the editing `PATCH`, two reports, the Admin read) replaced by a sentence pointing to `mock/pa3/staff-jobs.md`.
  - `docs/api/README.md`: the sentence on milestone markers now says every example in the resource files is one Express answers and the PA#3-only ones are kept in `mock/pa3/`.
  - One `## Changes` line in each file with the reason. No endpoint, status, field or rule changed; `mock/pa3/`, tests, seed, checker, runner and workflow unchanged.
- **Rejected:** making Express answer `?mode=` or the mock's payment result route, which would fake behaviour on the real server (option 3 of the plan).
- **Went wrong → caught by → told it:**
  - The prepared diff (`pa3-move.diff`, `350630db`) gave the reason only in the `## Changes` lines of `README.md` and `bookings-customer.md` → caught by reading the four lines against the request ("Mỗi file thêm một dòng ## Changes nêu lý do") → the same reason added to `catalogue.md` and `staff-jobs.md` before the commit.
  - The first checker run showed `→ —` (no answer) for most examples → caught by the missing status codes and `docker logs`: the server, run from the Windows folder mounted into the container, needed about 35 s to listen, longer than the script's 20 s wait → the clean copy was moved into a Docker volume (`npm ci --ignore-scripts` inside Node 22) and every run waited for a 200 first; that first run was discarded.
  - The second run printed only passes, but two runs exited 127 → caught by the exit codes and the last output line `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` from the laptop's Node 24 on exit, after the result → the checker itself was run inside `node:22-slim` too, which gave exit 0 everywhere; that run is the one reported below.
- **Checks:** run by the assistant:
  - before editing, every ```` ```http ```` block inside the four `contract:pa3` blocks compared as exact text with `docs/api/mock/pa3/<file>`: 9 requests and 9 responses found, in order; `manifest.json`: 14/14 SHA-256 match;
  - after editing: no `<!-- contract:` marker and no `GS-1020?mode=error` left in `docs/api/*.md`; `git diff -- docs/api/mock` empty; `node --test checks/contract-targets.test.mjs` 4/4;
  - the course checker `docs/requires/contract-check.mjs --only <file>` against Express in `node:22-slim` (Node 22.23.5) with PostgreSQL 17.12 on a private Docker network, a clean `git archive` of the branch plus the four edited files (checksums compared), `.env` from `.env.example` with a random `JWT_SECRET`, the server seeded and started afresh before every file: without `--strict-values` `README.md` 2/2, `bookings-customer.md` 9/9, `catalogue.md` 4/4, `staff-jobs.md` 52/52; with `--strict-values` the same, all exit 0; the temporary database, network, volume and copy removed afterwards;
  - `npm run check` before both commits; `git diff --check` clean.

  Vy checked: nothing yet.
- **Not checked yet:** CI and the PA#3 mock job on the pushed head; Hằng's review of the `staff-jobs.md` part; the whole `docs/api/` with the course checker; the README's `## Changes` line names `checks/pa4-v6-20261215/`, which reaches `main` only with the V4 follow-up pull request.
