### 2026-12-09 19:58 — Yến — Review of bookings Admin PO36 lane

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 9](../../../brief/entries/pa4/2026-12-09T19-58-yen-review-bookings-admin-po36.md): review all of lane A since round 7 (`b68374a..1960177`). The range covers the main merge with Vy's PO36 helper, the round-seven fixes, and A6-7 (contract `adad5f4`, test `04bf24c` committed without review, code `e01651c`). The review checks PO 36, `docs/design/po36-conversation-core.md` and `conversation-core.js` on `origin/main` `4427cc8`, Hằng's 9 December costume agreement and Vy's 9 December comment on PR #77. During the review Yến forwarded Hằng's later message: Vy asked Hằng to create `server/src/services/costume-extras.js` exporting `COSTUME_EXTRAS`, and Hằng agreed to integrate #77 into #84.
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-9\REVIEW-A.md`). Two blocking findings:
  - A-1: contract `adad5f4` repeats the PO36 block under schedule, cancel and final-link, and breaks two paragraphs.
  - A-2: booking creation now reports agreement and booking-link refusals before assignee validation, while the contract still says "after validating the payload".

  One merge blocker, A-3: copying all latest-request extras is only equivalent to the agreed rule while every bookingRequest passes through `invalidateProposalForRequest`. #84's `sendMessage` does not call it yet.

  Four notes (A-4 to A-7). Test `04bf24c` is correct and needs no replacement, only new regression tests. The contract sentence for the costume source and non-costume snapshot is written out for Codex.
- **Rejected:** Nothing was proposed for the repository.
- **Went wrong → caught by → told it:**
  - The first attempt to start the API with `node src/index.js` failed because `.env` is only loaded by `npm start` (`--env-file-if-exists`). The reviewer read the error and restarted with `npm start`.
  - The first S1 assignee probe ran after a concurrency case had already linked GS-1025 to `conv-offer-accepted`, so it returned 409 "already has a booking" instead of testing the assignee field. The reviewer noticed the response and reran both probes on a fresh seed: 404 for the unknown staff account.
  - The temporary Vite and API launch entries were added to the parent folder's `.claude/launch.json` and restored from a backup afterwards.
- **Checks:**

  | Command or check | Result |
  | --- | --- |
  | Reflog of the Codex branch and the review worktree | Forward only; review worktree detached at `1960177`. |
  | `npm test` in `server/` on `gradstudio_yen_cra_test` | 336/336 pass, 186 s, no `DeprecationWarning`. |
  | Red at the test commit: detached `04bf24c`, new file only | 3 pass / 5 fail for the intended codes and extras. |
  | Concurrency tests at the head, 20 runs | 20/20 pass. |
  | `contract-check --only bookings-admin.md`, plain and `--strict-values`, fresh seed | 12/12 and 12/12. |
  | PA#3 mock step, old runner | 124/163, 39 FAIL: 2 in `bookings-admin.md`, 37 cascading in later files. #77's CI at `715b96c` had 38 in the same files. |
  | PA#3 mock step, #84 runner (checked out temporarily, then restored) | 162/162. |
  | Root `npm run check`, root `npm test`, client build | Pass; 224/224; pass. |
  | HTTP error order at `b68374a` and `1960177` | 400/404 before, 409 now (A-2). |
  | HTTP extras cases through a helper-calling script (S1–S3) | Match the proposal snapshot. |
  | Same request appended without the helper (S4) | Mismatch: `extras: []` with `makeupRequired: true`. |
  | Both concurrency orders reproduced with a separate session holding the conversation row lock | Request first: 409 with the PO36 reason, no booking. Booking first: 201 GS-1025; the request sees the booking and changes nothing. |
  | S1 strings and `{"$ne":null}` on create and list | 400/404, no 500, database hash unchanged. |
  | S4: customer2, staff3 and linh on create and list | 403 each time. |
  | Browser: `/admin/booking/GS-1025` at 360/768/1280 and 200% text | Renders; the "Thông tin" card breaks at 200% text, as in round-seven A-4. |
  | Browser: `/admin/hoi-thoai` on this branch | 404 for Admin conversations (#78 not on main). |
  | PA#3 mock: `/admin/booking/GS-1023` and the A1 route | Load without new errors. |
  | `git merge-tree` against `origin/main` | Clean. |
  | `git merge-tree` against #84 and against lane B | Conflict only in `server/src/routes/index.js` imports; keep both sides. |

- **Not checked yet:** Creating a booking from the A1 screen against the real server needs F4 (#78) on main. Hằng's real customer endpoint with the PO36 lock is not wired, so S4 was simulated with the same insert `sendMessage` performs. CI was not run because nothing was pushed.
