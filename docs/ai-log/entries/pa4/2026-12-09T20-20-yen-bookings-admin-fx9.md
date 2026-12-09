### 2026-12-09 20:20 — Yến — Bookings admin review round nine corrections

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** Brief commit `34108d2`. Yến approved a single contract commit covering A-1, A-2 and the costume wording. Items 1–6 of the review were authorized. A-3 item 7 explicitly waits for Hằng's costume-extras.js hash.
- **Changed:** `2a118d3` archives the original review pair, verified byte-for-byte by SHA-256. `387537e` removes three duplicated PO36 blocks, restores schedule/cancel/final-link sections exactly to 24d657f, records the approved costume-list source without assuming a pending filename/hash, and documents error precedence. `9506635` adds five regressions in R2-PO36-bookings-admin-order.test.js. The PO36 log at 14:23 receives an append-only Update covering the missed A-1/A-2/A-3 issues. No production code or committed test changed.
- **Rejected:** None of the requested corrections. A-3 remains deferred by Yến. A-6 remains a separately scoped layout issue; A-7 awaits the Admin conversations integration.
- **Went wrong → caught by → corrected:**
  - A-1, caught by Claude Code review, vòng 9, ý A-1. The unrestricted text replacement in the preceding contract edit inserted the creation block four times and broke paragraph placement. rg reproduced four occurrences. The contract correction keeps one, and assertions compare all three restored endpoint sections exactly to 24d657f.
  - A-2, caught by Claude Code review, vòng 9, ý A-2. The earlier self-review omitted the changed precedence introduced by the shared guard. Four direct HTTP calls reproduced the review table. The approved contract now states body validation first, then locked booking/agreement checks before assignee eligibility. Fresh tests lock that existing behavior.
  - A-3, caught by Claude Code review, vòng 9, ý A-3. The preceding report did not fully account for dependence on customer-side invalidation. Its dated Update and the PR description now state that this remains a merge blocker with #84. The defensive implementation is explicitly deferred pending Hằng's hash.
  - A-5, caught by Claude Code review, vòng 9, ý A-5. The no-bookingRequest extras fallback lacked coverage. The added HTTP test proposes for conv-first-reply, signs in as its seeded owner Bảo, accepts, then creates a booking with the proposal's empty extras. The four precedence cases and the fallback test all passed on the existing implementation; they are characterization/regression coverage, not test-first red cases.
  - An initial read command used the default workspace because the stored workdir was absent. Its reads failed and it changed no files. Subsequent commands explicitly target the assigned worktree.
- **Checks:** Codex performed these locally.

| Finding/check | Reproduction, decision and verification |
| --- | --- |
| Review SHA | 1960177 equals initial HEAD, clean status. |
| A-1 | Initial rg found four PO36 blocks; corrected count is one. Schedule, cancel and final-link sections compare exactly to 24d657f. |
| A-2 | Pending + ineligible shooter and pending + unknown shooter both return 409 NOT_AGREED. Booked + ineligible shooter returns 409 INVALID_STATUS with the existing-booking message. Accepted + ineligible shooter returns 400 VALIDATION_FAILED at assignments.shoot. All four tests assert the booking list stays unchanged, then include successful creation. |
| A-3 | Explicitly deferred. The approved contract names the customer service's server-owned costume list, exactly Thuê áo cử nhân and Thuê áo dài. No shared helper, classification source or defensive merge implementation is changed this turn. |
| A-4 | Fresh old-runner mock: 124/163, exit 1, 39 failures. JSON report confirms two in bookings-admin.md and 37 in subsequent files. Round-nine review reports the #84 runner at 162/162; that runner was not executed or imported into this branch this turn. |
| A-5 | New file passes 5/5 immediately, 3.83 s. Proposal/answer setup uses HTTP adapters around the shared core because conversation endpoints are absent. Creation/list/login use production routes. Bảo is the real seeded owner of conv-first-reply; no helper was expanded. |
| A-6 | Edge, real API on 3001, Thảo, GS-1024 at 1280 with root font 200%: Information values have measured width 0 and wrap into tall columns. Reproduced, deferred to a separate UI task. |
| A-7 | Real A1 page and GET /api/admin/conversations return NOT_FOUND/404. Full production creation-screen verification awaits #78. |
| Full server npm test, gradstudio_yen_bk_test | 341/341 passed, 175.6 s; zero fail/cancelled/skipped/todo. |
| Root npm test | 224/224 passed, 57.3 s. |
| Fresh seed, contract-check --only bookings-admin.md, then reseed and --strict-values | 12/12 each, server 3101. |
| Client production build with ignored outDir | Passed in 0.976 s; existing chunk-size warning. |
| Two demo seeds | Identical normalized contents across 24 tables, excluding salted password hashes and the migration ledger. |
| Root npm run check | Passed before brief, review archive, contract and test commits; final gate passed before this log, whose formatting is checked separately before commit. |
| Historical tests and code | Diff from 1960177 is empty for server/src, existing PO36 tests, seed and helpers. This turn adds only a new test file. |
| Review archive | Both copied file hashes match the originals. |
| PR communication | Updated draft PR #77 description and replied to Vy at https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7552302991. Both state the 39-failure cascade, cite the review's #84 runner result, disclose the approved 0d75e5e test replacement and keep A-3 open before merge. GitHub head remains 715b96c, draft true. No push or Ready action. |
| Cleanup | The Node API, mock, Vite and browser children started here were stopped. Docker remains running. |

- **Not checked yet:** Item 7 awaits Hằng's hash. Production conversation UI integration, W3C and offline preview remain pending; no UI code changed. The old mock runner remains red as described above. Remote CI was not rerun for the unpushed local commits. Historical red-checkout runs are not repeated for this documentation and characterization-test change.

- **Timing:** The brief file records creation at 20:12; its commit completed at 20:13 after the gate, so those minutes differ.
