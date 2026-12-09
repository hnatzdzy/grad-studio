### 2026-12-09 23:48 — Hằng — Document the integrated customer and staff APIs in BACKEND.md

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** carry out `docs/brief/entries/pa4/2026-12-09T23-39-hang-backend-documentation.md`, committed in `6c63ec9`. Documentation only; no DB or browser rerun; no change to Vy's or Yến's source; stop before stage, commit and push.
- **Git state:** branch `hang/pa4-staff-gallery-api`, HEAD `6c63ec9`. Only `BACKEND.md` and this entry changed; `client/dist/` (untracked) untouched. Not staged, committed or pushed.
- **Changed (`BACKEND.md`, uncommitted):**
  - New section *Integrated status of the customer and staff APIs (tree `6c63ec9`)*: what the tree contains (`975f73c`, `4a73a50`, `b004b5f`, `f5f8762`, `1a152f8`; #84 remote still `9a251cf`) and a table of historical results with who ran them (Claude: 619/619, PA3 162/162, PA4 13/14, browser 40/40, migrations 13 then 0; Codex: check and 60/60, hash comparison). Says plainly that nothing was rerun and that PA#4/#84 is not ready to merge.
  - A dated update under *Contract targets (8 December)*: the customer chat API is now in the branch; the 8 December paragraph is kept.
  - *How to run*: Docker and test examples on `127.0.0.1:55437` (`gradstudio_test` for tests); the command table now marks which commands erase data, replaces the old seed row ("written in V2") and adds `npm run migrate` and `npm run reminders`; a *Seed or migrate* paragraph.
  - Variables: `UPLOAD_DIR` needed by seed, preview read and upload, absolute and outside the repo (`.env.example`'s relative `uploads` is resolved from the working folder); `APP_NOW` is the business clock, not every clock; removed the stale "(read in the F7 branch)"; added the TTL and ZaloPay variables that `config.js` reads.
  - Data model: 13 migrations `000`–`011` plus `100`, with what 008–011 and 100 add; `invalidated` proposals, `provider`/`gateway_expires_at`, report and hand-off columns, `admin_notification_reads`.
  - Filled the empty *Structure* and *Database and seed* headings.
  - New *Customer and staff APIs (Hằng)*: F1, F3/F6, F9, F8 endpoints with contract links and route → service → repository; `COSTUME_EXTRAS`; the gallery clock (persisted gateway deadline against the DB clock) versus the payment clock (Node clock, legacy URL deadlines), stated as not unified.
  - Rules table: rows R2/PO 36 (customer side), R5 and R6/PO 34–37 with real test names; a section on locks and failure cases; the two integration tests from `b004b5f`, separated from the older guard/SQL race tests; a table of the F9 setup stages saying which steps are helper/SQL setup and which are real API.
  - Security table: S4 and S5 rows; a paragraph on the editing report's version and provenance.
  - *Not done* rewritten: Yến's legacy extras, Vy's CI `UPLOAD_DIR`, the `gallery.md:442` checker limit, the clock follow-up, no real gateway payment or manual acceptance. The old line "cancel waits for Yến's endpoint" now points to the existing cancel endpoint.
- **Not changed:** source, tests, contracts, workflow, checker, `.env.example`, root `AI-LOG.md` and `brief.md`; no `logs:build`.
- **Checks run by the assistant in this turn:**
  - Read the paths, scripts, migrations, config, routes and the services named above, and matched each cited test name with `grep` in its file.
  - `npm run check`: passed (exit 0).
  - `git diff --check`: no output.
  - Every repository path and in-file anchor in the added lines was checked to exist (a small shell loop); all present.
  - Not run (as the brief says): server suite, DB reset/seed, PA3/PA4 contracts, browser, Nu, SMTP or any gateway.
- **Historical results quoted, not rerun:** Claude's and Codex's results come from `checks/admin-booking-integration-20261209.md` and the entry `2026-12-09T23-22-hang-admin-booking-integration.md`; no GitHub CI result covers this tree.
- **Corrections during the turn:** a first draft named Vy as author of `server/test/R6-PO37-remaining-checkout.test.js`; `git log` shows Hằng wrote it (`0ae7c45`), fixed before hand-over. A first draft of the clock follow-up claimed a specific direction of disagreement for legacy attempts that no test shows; reworded to what the code allows.
- **Open, owned by others:** legacy extras (Yến), CI `UPLOAD_DIR` (Vy). Not fixed here.

- **Update (2026-12-09 23:52 Asia/Saigon, Codex review):** Source review corrected the customer regression count from 17 to 47, distinguished production customer-route races from the shared-helper HTTP adapters, updated the existing R2 row to withBookableProposal and the actual latest-request extras source/error precedence, and narrowed the clock equivalence claim. The new Not done wording is scoped to the integrated F9 evidence and links the existing F7 VNPay sandbox record instead of making a project-wide absence claim. Codex reviewed scripts/config/migrations and source paths; no source, DB or browser checks were changed or run for these prose corrections.

- **Update (2026-12-09 23:53 Asia/Saigon, Codex review):** After user approval to commit, Codex verified the GitHub branch vy/ci-pa4-uploads at 2f6631a112d0393ed54eb250e3a0831ffecb1e81. Its configuration commit 6eb01ff sets step UPLOAD_DIR to runner.temp/gradstudio-pa4-uploads and creates the directory before the runner. Updated the current CI follow-up in BACKEND.md to say the fix is prepared but not integrated here. No branch merge, push or claim of integrated CI success was made.
