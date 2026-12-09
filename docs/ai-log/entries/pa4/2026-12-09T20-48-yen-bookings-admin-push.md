### 2026-12-09 20:48 — Yến — Publish reviewed bookings admin work to draft PR

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** The brief of this turn, commit `ee320f4`. Yến authorized an ordinary push to existing draft PR #77, the old PA3 mock-runner exception, and one new Vietnamese comment inviting Vy to review.
- **Changed:** Initial HEAD was exactly 7ecfca6 and clean. Commit `9112d22` archives both follow-up round-nine review entries byte-for-byte. Merge commit `db3c4a8` brings in origin/main 4427cc8 without conflicts. The merge includes Vy's notifications code and old-runner notifications overlay. No merge of Hằng's branch and no costume-extras.js import occurred. This turn adds documentation and the authorized main merge.
- **Rejected:** None. Follow-up review has no required pre-push correction. A-8 needs no test change and A-9 is deferred to the next contract edit as the review specifies.
- **Went wrong → caught by → corrected:** None. The merged tree passed the local gates below. The old mock runner's 39 failures are the explicit exception granted by Yến and previously accepted by Vy.
- **Checks on merged tree db3c4a8:** These are actual local results before this log commit. All executable gates will be repeated on the exact final head before publication, and their final results and remote CI outcome will be reported in the turn response.

| Command or condition | Actual result |
| --- | --- |
| npm ci at root | Passed; audit reports one low and one critical vulnerability; dependencies unchanged |
| npm ci --ignore-scripts, then npm test in server with DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_yen_bk_test | 345/345 passed, 184.4 s; zero failed/cancelled/skipped/todo. Four tests arrive with main's Admin notifications. |
| Root npm run check | Formatting and ESLint pass |
| Root npm test | 224/224 pass, 55.9 s |
| npm ci and production build in client, output under ignored node_modules/.cache | Pass, 0.961 s build; existing chunk-size warning |
| Fresh seed, server 3101, contract-check --only bookings-admin.md | 12/12 pass |
| Reseed, same contract with --strict-values | 12/12 pass |
| Two demo seeds | Identical normalized data across 25 tables plus sequence values; salted password hashes and migration ledger excluded |
| Fresh mock on 3001, node checks/run-mock-contract.mjs --base http://localhost:3001 | 124/163 pass; exit 1; exactly 39 failures. The complete ordered where/request list matches the saved 7ecfca6 baseline. Two failures belong to bookings-admin.md and 37 propagate into later files. |
| Test immutability | Original three files match 5ddacdc, gateway tests match e6b5d13, PO39 matches approved replacement 0d75e5e, snapshot test matches 021e788, PO36 matches 04bf24c and order/fallback tests match 9506635. Only seven approved commits touch tests outside merges; 0d75e5e is explicitly approved. |
| Scope | Against origin/main, API/test/seed diff contains only bookings-admin.md and eight booking test files; no seed, shared core, db.js, time.js or helper change |
| Commit order | Original contract e141fe0 before tests 5ddacdc and code dfe85f3; PO39 contract 33a52d8 before tests 65717a2/021e788 and code 61d14b1; approved list change c3b18ce before 0d75e5e before dfeabd6; PO36 adad5f4 before 04bf24c before e01651c; FX9 387537e before characterization tests 9506635 |
| Review archive and log inventory | Hashes match the source review pair. All prior brief/log pairs exist, including review round one; this log closes the current turn's pair. No review requests remain mandatory before push. |
| Hằng integration | Read 260cad4's customer service source: invalidateProposalForRequest receives COSTUME_EXTRAS on client q before request insertion in the same transaction. This commit remains outside A. Merge #77 together with or after #84 at 260cad4 or later, as Vy's agreed plan requires. The real customer/Admin endpoint race still needs integration verification. |
| Integration rehearsal provenance | Read D:/Temp/gs-yen-review-out/vong-int/REVIEW.md. Claude Code's rehearsal of #84 + main + #78 + #79 reports all 27 examples dependent on Yến passing. The exact sentence requested by Yến will be included in the single new comment to Vy and attributed to that rehearsal. |

- **Authorized publication:** Once the repeated gates on this entry's exact commit pass, push normally to origin/yen/bookings-admin, retain draft PR #77, inspect its actual CI job/failed step and failure list, then update the English description and post one Vietnamese comment to Vy. The existing 7552302991 comment will stay intact. These publication/CI results will appear in the turn response; they have not happened at the time this entry is committed.
- **Remaining integration work:** The Admin conversation screen requires #78. The customer request race requires the combined #84 tree. The known A3 Information-card text-enlargement issue remains a separately scoped note. These follow-up integration checks were accepted by the reviews and are not new pre-push gates.

The old-runner exception comprises the following 39 examples, captured before merging and verified again after merging.

| Example | Request |
| --- | --- |
| bookings-admin.md:239 | GET /api/admin/bookings/GS-1022 |
| bookings-admin.md:259 | GET /api/admin/bookings/GS-1023 |
| bookings-customer.md:117 | GET /api/bookings/GS-1024 |
| conversations-admin.md:238 | POST /api/admin/conversations/conv-offer-accepted/proposals |
| conversations-customer.md:332 | POST /api/conversations/messages |
| conversations-customer.md:354 | POST /api/conversations/messages |
| conversations-customer.md:445 | POST /api/conversations/conv-linh-pending/proposal-answers |
| gallery.md:290 | GET /api/bookings/GS-1024/gallery |
| gallery.md:304 | PUT /api/bookings/GS-1024/selection |
| payments.md:85 | POST /api/payments |
| payments.md:136 | POST /api/payments |
| payments.md:176 | GET /api/payments/pay-1 |
| payments.md:250 | POST /api/payments/pay-1/result |
| payments.md:267 | POST /api/payments |
| payments.md:284 | POST /api/payments/pay-2/result |
| payments.md:318 | POST /api/payments/pay-2/result |
| payments.md:335 | POST /api/payments |
| staff-jobs.md:268 | GET /api/staff/jobs/job-GS-1024-shoot |
| staff-jobs.md:282 | GET /api/staff/jobs/job-GS-1024-makeup |
| staff-jobs.md:378 | PATCH /api/staff/jobs/job-GS-1024-edit |
| staff-jobs.md:412 | PATCH /api/staff/jobs/job-GS-1024-shoot |
| staff-jobs.md:429 | PATCH /api/staff/jobs/job-GS-1024-shoot |
| staff-jobs.md:444 | PATCH /api/staff/jobs/job-GS-1024-shoot |
| staff-jobs.md:461 | PATCH /api/staff/jobs/job-GS-1024-shoot |
| staff-jobs.md:495 | PATCH /api/staff/jobs/job-GS-1024-makeup |
| staff-jobs.md:512 | POST /api/staff/jobs/job-GS-1024-shoot/photos |
| staff-jobs.md:527 | POST /api/staff/jobs/job-GS-1024-shoot/photos |
| staff-jobs.md:542 | POST /api/staff/jobs/job-GS-1024-shoot/photos |
| staff-jobs.md:557 | POST /api/staff/jobs/job-GS-1024-shoot/photos |
| staff-jobs.md:572 | POST /api/staff/jobs/job-GS-1024-shoot/photos |
| staff-jobs.md:587 | POST /api/staff/jobs/job-GS-1024-shoot/photos |
| staff-jobs.md:602 | POST /api/staff/jobs/job-GS-1024-edit/photos |
| staff-jobs.md:632 | GET /api/staff/jobs/job-GS-1024-shoot |
| staff-jobs.md:649 | GET /api/staff/jobs/job-GS-1024-edit |
| staff-jobs.md:750 | POST /api/payments/pay-3/result |
| staff-jobs.md:765 | PATCH /api/staff/jobs/job-GS-1020-edit/editing |
| staff-jobs.md:780 | POST /api/staff/jobs/job-GS-1020-edit/editing/report |
| staff-jobs.md:795 | POST /api/staff/jobs/job-GS-1020-edit/editing/report |
| staff-jobs.md:812 | GET /api/admin/bookings/GS-1020 |
