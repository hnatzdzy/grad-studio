### 2026-12-09 19:58 — Yến — Review of F4 PO36 lane

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 9](../../../brief/entries/pa4/2026-12-09T19-58-yen-review-f4-po36-lane.md): review all of lane B since round 8-B (`0d6e730..166b198`) and the uncommitted two-line Admin mock change. The range covers the round-eight fixes (contract `926b0cc`, server test `fd877cd`, mock test `d881c9f`) and B4 (`4138881` server, `4f8f1f5` screen). The review checks PO 36, `docs/design/po36-conversation-core.md` and `conversation-core.js` on `origin/main` `4427cc8`. During the review Yến forwarded Hằng's message:
  - the customer DTO carries `invalidationReason` only when a proposal is invalidated, and has no `invalidatedAt`;
  - Hằng will update `conversations-customer.md`, then normalise the summary comparison in `mock/test/conversations-customer.test.mjs:213`.
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-9\REVIEW-B.md`). One blocking finding, B-1: the root "Mock tests" step fails at the head because committed mock test `d881c9f` expects fields the committed mock lacks. The two PA#3 mock runners also demand opposite things:
  - the old runner needs the two null fields (157 → 162/162);
  - #84's frozen-PA#3 runner rejects them (162 → 160/162 at `conversations-admin.md:67` and `:165`).

  The review recommends keeping the mock at PA#3 and replacing `d881c9f` with Yến's approval. It also lays out the alternative Hằng proposed and its later cleanup. Four notes (B-2 to B-5). Server code, contract, tests and screen pass.
- **Rejected:** Nothing was proposed for the repository.
- **Went wrong → caught by → told it:**
  - The review worktree still held the reviewer's untracked round-eight copy of the server test, which blocked the checkout of `166b198`. The reviewer moved it to `vong-9/B/logs/round8-uncommitted-copy.test.js.txt` and then checked out.
  - The first API start used `node src/index.js` without the env file. The reviewer read the error and restarted with `npm start`.
  - The #84 runner files and the two-line mock change were applied only temporarily in the review worktree. Both were restored before any other check (`git status` clean).
- **Checks:**

  | Command or check | Result |
  | --- | --- |
  | Reflog of the Codex branch and the review worktree | Forward only; review worktree detached at `166b198`. |
  | `npm test` in `server/` on `gradstudio_yen_crb_test` | 289/289 pass, 164 s. |
  | Red at the test commit `fd877cd` | 1 pass / 21 fail for the missing `invalidationReason` only; 22/22 at the head. |
  | `contract-check --only conversations-admin.md`, plain and `--strict-values`, fresh seed | 8/8 and 8/8. |
  | Root `npm run check` | Pass. |
  | Root `npm test` at the head | 224/226: both failures are the new mock tests. |
  | Root `npm test` with the two lines | 225/226: `conversations-customer.test.mjs:213` fails. |
  | PA#3 mock step, old runner | 157/162 at the head; 162/162 with the two lines. |
  | PA#3 mock step, #84 runner | 162/162 at the head; 160/162 with the two lines. |
  | Client `npm ci` and build | Pass. |
  | Both orders reproduced with a separate session holding the conversation row lock (Admin proposal over HTTP, customer request through the helper) | Both serialize. Request first: the old proposal is invalidated and the new one stays pending. Proposal first: the new proposal is invalidated. |
  | S1 strings and `{"$ne":null}` on detail, list query, reply and proposal | 400/404, no 500, database hash unchanged. |
  | S4: customer2, staff3 and linh on detail, reply and proposal | 403 each time. |
  | Simulated merge of `97b54a5` into `origin/main`, then `166b198` | Clean; the new PR diff has 17 files, all lane B. |
  | `git merge-tree` against `origin/main` | Clean. |
  | `git merge-tree` against #84 and against lane A | Conflict only in `server/src/routes/index.js` imports; keep both sides. |
  | Browser on the real server: `/admin/hoi-thoai?conversationId=conv-offer-accepted` after a helper invalidation, reloaded at 360/768/1280 and 200% text | Invalidation label and reason shown; **Tạo booking** disabled with the reason; no horizontal overflow. |
  | Same route on the PA#3 mock without the two fields | Loads, no new errors. |

- **Not checked yet:** Hằng's real customer endpoint is not wired to the PO36 helper, so customer request changes ran through a helper-calling script. On the real server the planner shows an error because `/api/catalogue` (Hằng, #84) is missing. CI was not run because nothing was pushed (#78 must merge first).
