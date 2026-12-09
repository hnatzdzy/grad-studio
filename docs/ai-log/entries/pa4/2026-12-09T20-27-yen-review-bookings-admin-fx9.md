### 2026-12-09 20:27 — Yến — Review of bookings Admin round-nine corrections

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Re-review prompt](../../../brief/entries/pa4/2026-12-09T20-27-yen-review-bookings-admin-fx9.md): check every item of Codex's FX9 turn on lane A (`1960177..7ecfca6`). That means checking that each fix is real by rerunning the cases, that the reasons for anything not done are right, and that nothing else broke (full server suite, contract check of `bookings-admin.md`). The verdict says whether the lane is ready for PR #77.
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-9-lai\REVIEW-A.md`).
  - Every round-nine fix is real: A-1 (one PO36 block, the other three sections identical to `24d657f`), A-2 (approved error-order sentence, HTTP matches), the approved costume sentence, five regression tests in a new file, the Update line on the 14:23 entry, and the corrected PR #77 description and reply to Vy. Codex rejected nothing.
  - A-3 is downgraded from merge blocker to a condition. Hằng's `260cad4` on #84 adds `server/src/services/costume-extras.js` and calls `invalidateProposalForRequest` with `COSTUME_EXTRAS` in `sendMessage` before the request is appended, so #77 is correct once it merges with or after #84 at that commit. The defensive item 7 becomes optional.
  - Two new notes. A-8: the no-request fallback test cannot detect `?? []`, but that mutant is equivalent in every state reachable through the API. A-9: the round-nine template sentence left `409 SLOT_CLASH` attached to the precedence sentence at `bookings-admin.md:91`; a corrected paragraph is given for the next contract commit.
  - Verdict: ready to push to draft #77; no required fix before push.
- **Rejected:** Nothing was proposed for the repository.
- **Went wrong → caught by → told it:**
  - The round-nine fallback specification (item 4) asked for a case whose expected value is `[]`, which cannot distinguish the fallback from an empty default. A mutation run in this review caught it, and the review records it as the reviewer's own weak specification, not Codex's error (A-8).
  - The round-nine replacement sentence for A-2 replaced only half of the old error list, leaving `409 SLOT_CLASH` after the new precedence sentence. Reading the committed line caught it; the review gives a full replacement paragraph (A-9).
  - A first `git rev-parse` of two refs in one call failed with "Needed a single revision"; the reviewer resolved each ref separately and found #84 had moved to `9a251cf`, which led to the A-3 change.
- **Checks:**

  | Command or check | Result |
  | --- | --- |
  | Reflog of the Codex branch | Forward only from `1960177` to `7ecfca6` (five commits); clean status. |
  | `git diff --stat 1960177 7ecfca6` on `server/src`, `server/db`, `client`, `mock`, `checks` | Empty. `server/test` adds only `R2-PO36-bookings-admin-order.test.js`. |
  | `cmp` of the committed review pair against `vong-9\A\` | Identical. |
  | PO36 block count and section comparison with `24d657f` | One block; schedule, cancel and final-link sections identical. |
  | `npm test` in `server/` on `gradstudio_yen_cra_test`, detached `7ecfca6` | 341/341 pass, 177 s, no `DeprecationWarning`. |
  | Root `npm run check` and root `npm test` | Pass; 224/224. |
  | `contract-check --only bookings-admin.md`, fresh seed, then reseed and `--strict-values` | 12/12 and 12/12. |
  | PA#3 mock step, old runner | 124/163, 39 FAIL, the same FAIL lines as at `1960177`. The contract diff touches no HTTP block. |
  | HTTP error order on a fresh seed (nine cases) | Matches the new contract sentence; the booking list stays at five. |
  | Mutation of the new test file in the review worktree, restored afterwards | Pre-PO36 creation order: the three order cases fail. `?? proposal.extras` to `?? []`: all five pass (A-8). |
  | Seeded proposals and their requests | All eight non-empty proposal snapshots have exactly one `bookingRequest`. |
  | `gh pr view 77` and comment `7552302991` | Description and reply state 39 FAIL with the cascade and keep A-3 open; head `715b96c`, draft. |
  | `git show 260cad4` / `9a251cf` on #84 | `COSTUME_EXTRAS` exported; `sendMessage` invalidates through Vy's helper on the same client before appending. |
  | `git merge-tree` against `origin/main` `4427cc8` and #84 `9a251cf` | Clean; conflict only in `server/src/routes/index.js` imports. |

- **Not checked yet:** The real #84 customer endpoint together with lane A booking creation (integration step). The A1 creation screen against the real server needs #78. S1, S4, the concurrency orders, the client build and screenshots were not repeated because no file under `server/src` or `client` changed. The #84 runner was not rerun because the mock and the HTTP examples are unchanged since its 162/162 result. No CI because nothing was pushed.
