### 2026-12-09 20:53 — Yến — F4 round-nine PA#3 mock correction

Tool: OpenAI Codex (GPT-6, as identified by the session instructions; exact runtime model ID unavailable)

- **Who / Tool:** Trần Kim Yến, OpenAI Codex. No exact runtime model identifier is claimed.
- **Request:** See the verbatim round-nine brief in commit `ac453ce`. Yến explicitly chose B-1 option (c), authorized deletion of the committed mock test from `d881c9f` as a separate commit, and prohibited changes to Hằng's customer test. This is a documented exception to the standing prohibition on changing committed tests. Yến also authorized work before #78 merges, while expressly prohibiting pushing, merging main or opening a PR. B-3 stays for P-B.
- **Reviewed head:** The review states `166b198`; the actual head before any write was exactly `166b198c3a0f0cd9361b8b294ae2e779e9e71bd0`. Its dirty mock projection contained exactly the two null PO36 fields, and client/dist was already untracked.
- **Changed:** `ac453ce` records the brief. `4e74523` archives the round-nine review pair after removing only their filename prefixes. Source and destination SHA-256 hashes match, and git blob IDs match the unfiltered original files. Restored mock/conversations-admin.mjs to its committed PA#3 projection, discarding only the two approved uncommitted lines. `920c976` separately removes mock/test/conversations-admin-po36.test.mjs, with an English message explaining that the mock retains the frozen PA#3 contract. No product implementation commit is needed. Appended the requested dated Update to the earlier round-eight FX entry.
- **Rejected:** The earlier proposal to add invalidationReason:null and invalidatedAt:null to the Admin mock is rejected by Yến's chosen option (c), supported by Hằng's agreement as relayed in the prompt and round-nine review. PO36 belongs to Express PA#4; the mock must retain PA#3. Neither option (a) nor (b) was implemented. No other review finding was rejected.
- **Went wrong:**
  - caught by Claude Code review, vòng 9, ý B-1: committed mock tests `d881c9f` incorrectly required PA#4 metadata from the frozen PA#3 mock. Reproduced 224/226 root tests with both new tests failing on undefined instead of null, and 157/162 from this branch's old mock runner. Applied the explicitly authorized exception: restored the mock and removed that test file in its own commit. Root tests now pass 224/224. Hằng's customer-summary equality test remains unchanged and passes.
  - A read-only PowerShell path preview used an if statement as a parenthesized command expression, producing "if is not recognized". No file was written by that preview. Used two explicit Copy-Item paths instead and checked file and git blob hashes.
- **Review decisions:**

| Item | Decision / evidence | Action |
| --- | --- | --- |
| B-1 | Accept option (c). Reproduced both red mock tests and the old runner's five metadata failures. | Restore the uncommitted mock fields; delete only the authorized test file in `920c976`. Root 224/224. |
| B-2 | Accept as a sequencing note. git diff --name-only 97b54a5..166b198 contains 34 paths, matching review. | No merge, fetch, PR change or push. Bring main containing #78 into the branch only in P-B, per Yến. |
| B-3 | Accept as a deferred note. Test adapter still receives only Thuê áo dài; its unclassified-extra case uses Thuê áo cử nhân at line 279. costume-extras.js is absent here. | Do not edit the committed server test or contract. Explain the adapter's test-owned list in the later P-B PR description when the shared source/hash is available. Review request item 3 is explicitly deferred. |
| B-4 | Accept as an existing dependency note. Repeated real GET /api/catalogue on Express 3102: 404 NOT_FOUND, Không tìm thấy nội dung này. | No catalogue, client or shared-service change. Mock UI works; the real planner still depends on Hằng's route. |
| B-5 | Accept the reviewer-confirmed serialization note. Service diff since reviewed head is empty; the full suite's deterministic F4 concurrent proposal snapshot test passes. | No new concurrency code or test required. Did not rerun the reviewer's two manual row-lock order probes in this correction-only turn. |

- **Checks and actual results:**

| Command / check | Result |
| --- | --- |
| Root npm test after mock restore, before deletion | 226 tests, 224 passed, 2 failed, 57.494 s. The failures are F4 PO36 mock Admin list and detail include null invalidation metadata; F4 PO36 mock Admin reply and proposal responses include null invalidation metadata. Both fail because actual is undefined, expected null. |
| Root npm test after deletion | 224/224 passed, zero fail/skip/todo, 57.404 s. The existing customer/Admin equality test is green. |
| server/: npm ci --ignore-scripts, then npm test, DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_yen_f4_test | Install exit 0, zero vulnerabilities. 289/289 passed, zero fail/cancelled/skip/todo, 172.570 s. Includes all 22 PO36 cases and the snapshot regression. |
| server/: npm run seed twice on gradstudio_yen_f4 | Both exit 0. The full server suite also passes the seed test comparing every table and sequence across reseeding, excluding randomized bcrypt hashes. |
| Fresh-seed Express on 3102: node docs/requires/contract-check.mjs --base http://127.0.0.1:3102 --only conversations-admin.md --strict-values | 8/8, zero FAIL, exit 0. |
| Fresh mock 3104: node checks/run-mock-contract.mjs --base http://127.0.0.1:3104 | This branch still has the old runner: 157/162, five FAIL, exit 1, exactly as REVIEW-B predicts. The runner was not replaced or edited. |
| Root npm run check before each commit | Prettier and ESLint exit 0. |
| client/: npm run build | Exit 0, Vite 917 ms. Existing chunk-size warning remains. |
| Byte preservation | Both archived review files match original SHA-256 hashes and unfiltered git blob IDs. |
| Scope/history checks | git diff --check clean. No diff from 166b198 in server tests, server source, seed, migration, contracts, checks, mock implementation or Hằng's customer test. No merge commits since 166b198. The only test change is the approved deletion. |

- **Five expected old-runner failures:** conversations-admin.md:75 GET /api/admin/conversations/conv-linh-1024; :111 GET /api/admin/conversations/conv-linh-pending; :124 GET /api/admin/conversations/conv-reschedule-offer; :173 POST /api/admin/conversations/conv-reschedule-offer/proposals; :246 POST /api/admin/conversations/conv-offer-accepted/proposals. Every HTTP status matches. Every mismatch is the missing invalidationReason and invalidatedAt fields in the old runner's PA#4 examples. Do not add those fields to the frozen mock to mask this known runner limitation.
- **Actual UI smoke:** Used existing Python Playwright and installed Chrome, fresh PA#3 mock on 3001 and Vite 5173, Thảo. Opened /admin/hoi-thoai?conversationId=conv-linh-pending directly and reloaded at 360/768/1280 px, each with 100% and 200% text. No horizontal overflow, page errors or API failures. Submitted the actual availability/proposal form, received 201 and verified persisted pending proposal after reload. The mock has no PO36 metadata; the UI tolerates its absence. Evidence: D:/Temp/gs-f4-v9-browser.log and D:/Temp/gs-f4-b4-checks/mock-layout-results.json.
- **Evidence:** Command output is saved outside the repository in D:/Temp/gs-f4-v9-*.log. CI was not run or claimed, the #84 runner was not imported or tested here, and the old red PO36 server commit was not replayed again because retained server tests and implementation are unchanged in this turn.
- **Cleanup / next:** Stopped all owned Express 3102, mock 3001/3104 and Vite 5173 listeners. Docker remains running. client/dist remains untracked from the earlier build cleanup rejection and is not staged. No push, merge-main, PR creation or PR-description update. Remote-tracking lane head remains `97b54a5`. P-B handles main integration, the frozen-PA#3 runner and B-3 only after #78 merges.
- **Update (2026-12-09):** caught by Claude Code follow-up review, vòng 9 lại, ý B-7. Yến confirms in the P-B prompt that this FX 9-B turn ran in OpenAI Codex with GPT-6.1 Sol. This corrects the earlier uncertain model identification; the original entry is preserved.

