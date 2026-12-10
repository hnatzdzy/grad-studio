### 2026-12-10 12:47 — Yến — Preserve accepted non-costume extras and verify integrated PO36

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** [Brief](../../../brief/entries/pa4/2026-12-10T12-32-yen-bookings-admin-defensive-extras.md), commit a66ad3c. Apply reviewed A2 corrections, commit the red tests before A3 code, preserve accepted non-costume extras and verify the integrated production endpoints and gates.
- **Changed:** Test commit f9dbc33 applies A2-1/A2-2/A2-3. The SQL adapter remains solely for legacy request persistence. Customer answers use POST /api/conversations/{id}/proposal-answers with decision accepted and expect 201 plus body.conversation.status. Booking extras are compared after sorting. The file header describes the production endpoints and the legacy fixture. Code commit f5c34b2 imports COSTUME_EXTRAS and creates its name set. Inside the existing withBookableProposal callback, latest extras are read through lockedCtx.db. With no request, extras stay proposal.extras. Otherwise non-costume proposal extras are retained and only costumes are selected from the latest request, including an empty array. No other snapshot, shared helper, seed, checker or contract changes.
- **Rejected:** The review rejected the obsolete customer-answer adapter (A2-1), an extras-order expectation absent from the contract (A2-2) and the stale draft header (A2-3). Those were corrected before test commitment. The optional A2-4 fixture expansion was not requested.
- **Went wrong → caught by → corrected:** Claude Code review A2 caught the old answer adapter and order-sensitive assertion. Both are corrected in f9dbc33. Local default Node 24.16.0 completed every HTTP comparison in README/catalogue but the checker processes exited with Windows code 3221226505. A separately downloaded Node 22.24.0, verified against the official nodejs.org SHASUMS256, produced the expected 13/14 PA4 result with gallery as the sole failure. The first scratch baseline unit-test view omitted PA4 contract files and therefore caused an extra fixture failure. Extracting the complete baseline docs/api tree removed that diagnostic error. The real remaining Windows runner failure is identical before and after the patch.
- **Baseline:** Published #84 head a8f6a80, CI run 48463760866. The actual Ubuntu jobs show gates success, server 641/641 and backend failure only at the PA4 contract step for gallery.md:442. The shared checker and API examples remain unchanged in this patch.
- **Verification before this log commit:**

| Check | Actual result |
| --- | --- |
| Reviewed tests on old code | 0/2, exactly two extras assertions fail, 3.09 s. Every preceding HTTP/snapshot assertion passes. |
| Checkout f9dbc33 and rerun red tests | 0/2 for the same missing/unwanted Trang điểm values. Returned to yen/bookings-admin without edits. |
| Legacy tests plus integration-po36-admin-customer on patched code | 11/11 pass, 8.86 s on default Node |
| Request wins via two production endpoints | Customer request 201 invalidates the proposal. Concurrent booking returns 409 INVALID_STATUS with the PO36 reason. No booking is inserted. |
| Booking wins via two production endpoints | Booking 201. The competing request is routed to a new thread. Original booking, proposal, messages and agreed snapshot remain unchanged. |
| Replacement proposal flow | Request invalidates, Admin sends a replacement, customer accepts through the real endpoint and booking creation succeeds with the replacement times. |
| Costume cases in integration | Four add/remove cases pass and preserve agreed package, price, photo limit, headcount, makeupRequired and items. Two Trang điểm material changes invalidate and refuse creation. |
| Empty-array manual HTTP verification | A CV request with a costume is proposed and accepted. A later extras=[] request keeps agreement accepted. Creation returns 201 with extras=[], retaining price, photo count, makeupRequired and items. |
| Four PO36 files on Node 22.24.0, --test-concurrency=1 | 24/24 pass, 19.09 s |
| Full server npm ci --ignore-scripts then npm test on gradstudio_yen_bk_test | 643/643 pass, 343.58 s on Node 24.16.0. No failed/cancelled/skipped/todo tests. |
| Root npm test | 224/224 pass, 56.97 s |
| Client npm ci and build | Pass, 0.820 s build with existing chunk-size warning |
| PA3 as CI on a fresh mock | 162/162 pass |
| Additional PA3 --strict-values check | 160/162. Availability.md:249 has an old example value 20:00 versus mock 20:30. Gallery.md:420 is a binary response with no example body. An exact Git archive of baseline a8f6a80 reproduces the same two failures and notes. |
| Runner unit tests on Windows | 6/7. The signal assertion receives null instead of SIGTERM. The exact a8f6a80 baseline reproduces the same failure. Its Ubuntu CI has gates success. |
| PA4 strict on Node 22.24.0 | Fresh reset/seed and Express host for each of all 14 files. 174/175 examples, 13/14 files pass. Only gallery.md:442 fails, returning HTTP 200 image bytes. Same failure as #84 CI before this patch. |
| Scope and immutability | Compared with a8f6a80, executable changes are only the new reviewed test and bookings-admin.js. No committed test is edited after f9dbc33. |

- **Final-head checks:** After this documentation commit, repeat the complete suite and executable gates on Node 22 against the exact head to publish. Keep the known baseline failures visible and inspect actual CI after the authorized normal push to #77. The response will contain the final SHA, CI links and measurements.
- **Handoff:** Provide Yến a short Vietnamese message for Hằng to review and merge the pushed A head back into #84. No direct message or GitHub review comment is authorized here. Once Hằng pushes, verify that published #84 contains the fix SHA and inspect that head's CI before requesting Vy's merge decision. Until that push occurs, the #84 ancestry/CI follow-up remains externally dependent.
- **Gallery decision:** gallery.md:442 is left to Vy/Hằng's common decision. The response stays image data and the contract/checker/gate are preserved. No green backend result is claimed.
