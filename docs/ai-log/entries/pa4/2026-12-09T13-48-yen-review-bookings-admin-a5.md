### 2026-12-09 13:48 — Yến — Review of bookings-admin A5 late receipt display and PO 39 code

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 7](../../../brief/entries/pa4/2026-12-09T13-48-yen-review-bookings-admin-a5.md): review every commit of `yen/bookings-admin` from `b987b52` to `b68374a` (round-six fixes, PO 39 code, the approved list contract change and test replacement `0d75e5e`, the A5 screen).
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-7\REVIEW.md`: 0 blocking, 2 should-fix, 3 notes). A-1: `bookingRows` runs `Promise.all` on the single snapshot client since `61d14b1`, so `pg` prints six deprecation warnings during `npm test`. A-2: the A3 screen shows the raw provider code `vnpay`.
- **Rejected:** Nothing was proposed for the repository.
- **Went wrong → caught by → told it:** The first DTO key check expected no `makeupRequired` and failed on every booking; the contract exposes that field, so the expected list was corrected and the check rerun on a fresh seed before any result was recorded.
- **Checks:**
  - **History:** only forward commits; brief → log → test → code → AI-LOG order; only `65717a2`, `021e788` (new files) and the approved `0d75e5e` touch `server/test`. PO 39 file red at `65717a2` (1 pass, 7 fail, missing `lateReceipt`) and at `0d75e5e` (only the new list test red).
  - **Tests:** `npm test` 303/303, 155.7 s; root `npm test` 224/224; `npm run check` and client build passed.
  - **Contract:** `contract-check --only bookings-admin.md` 12/12, `--strict-values` 12/12 on fresh seeds. CI mock step 39 FAIL as at `7ab3ca2` (38 at `715b96c`; the extra GS-1023 line was reported in round six). Seed twice: 429/429 identical rows apart from bcrypt salts.
  - **API on the real server:** late deposit, late 70%, and an old late receipt with a new paid deposit in both orders, all created through the real VNPay confirm with a 20 s gateway lifetime; DTO keys match the contract in list and detail, list elements equal details, no raw gateway field; booking status, paid sums, jobs, reminders and photo selection unchanged. S4 15/15 (403/401, no data); S1 12/12 return 400.
  - **Screen:** Thảo opened `/admin/booking/GS-1024` directly and reloaded at 360, 768 and 1280, page zoom 200 % and text-only 200 %; screenshots in `vong-7\anh\`. GS-1022 and GS-1023 show no receipt block; Linh sees the no-permission screen; the PA#3 mock renders the route without errors.
  - **Not done:** ZaloPay late receipt; screenshot of a late 70% block; GitHub CI.
  - **Cleanup:** servers on 3001, 3211 and 5173 stopped; review worktree back at `b68374a`, clean; Docker containers left running.
