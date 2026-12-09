# PR #86 review: Admin PO36 conversation metadata, 10 December 2026

Brief: `docs/brief/entries/pa4/2026-12-10T00-35-hang-review-admin-po36-pr86.md`, committed in `afcc9ef`. Review only: no source, merge, stage, commit or push. The assistant (Claude Code, Claude Opus 5.5) ran every check in this file. Results from Yến's records are marked as read, not rerun.

## Target and trees

| Item | Value |
| --- | --- |
| Working branch | `hang/pa4-staff-gallery-api`, HEAD `afcc9ef`; index empty; only `client/dist/` untracked, untouched |
| PR #86 head | `8e4314fcc78940738216f7922379c59c6c66af72` (`refs/pull/86/head` and `yen/f4-conversations-admin`), unchanged from the brief |
| Merge-base with HEAD | `4239197` (main with #78 and #79), already in HEAD |
| `yen/bookings-admin` (#77) | still `89a992c`; the legacy-extras fix is not pushed. #86 does not touch `server/src/services/bookings-admin.js` |
| Simulated merge | `git merge-tree --write-tree HEAD 8e4314f`: tree `f01b071`, **no conflicts**. No merge was made |
| Other worktrees | `review-pr73` (detached, unrelated). No other assistant writes this working copy |

## Incoming files (`4239197..8e4314f`, 30 files)

- **Contract:** `docs/api/conversations-admin.md`: `invalidated` status, `invalidationReason` and `invalidatedAt` on every proposal object (`null` otherwise), PO 36 rows of the transition table, null fields in the examples, two `## Changes` lines.
- **Server:** `server/src/repositories/conversations-admin.js` (adds the two fields in `proposalView`, removes the private `lock`), `server/src/services/conversations-admin.js` (`reply` and `propose` under Vy's `withConversationLock`; `list` reads in `REPEATABLE READ READ ONLY`, as `detail` already did).
- **Test:** `server/test/conversations-admin-po36.test.js` (22 tests, new).
- **Client:** `BookingPanel.jsx`, `ConversationsPage.jsx`, `Planner.jsx`, `conversations.css` in `client/src/pages/admin/`.
- **Records:** 8 brief and 8 AI-LOG entries of Yến, and `checks/f4-po36/` (README, results JSON, 4 screenshots).
- Not changed: mock, frozen `docs/api/mock/pa3/`, seed, migrations, shared helpers, packages, workflow, checker. HEAD has changed none of the incoming source files since the merge-base, so nothing of Hằng's branch is overwritten.

## Findings, most severe first

### 1. Integration: Hằng's integration test expects the old Admin DTO (blocks a green suite after the merge; owner Hằng)

- **Where:** `server/test/integration-po36-admin-customer.test.js:285`, `assert.equal(Object.hasOwn(fresh, 'invalidationReason'), false)` in `after an invalidation a new Admin proposal, accepted again, can be booked`.
- **Trigger:** the merged tree, where #86's contract makes both fields present and `null` on a fresh proposal.
- **Evidence:** on tree `f01b071` the file gives 8/9; this test fails `expected false, actual true`. The other 8 pass, including both race orders and the six costume and make-up cases.
- **Impact:** the full server suite and CI would be red after the merge for a test that encoded the pre-#86 shape. #86 is not at fault: its contract change came first (`e8ebdfb`).
- **Proposal:** after the merge, in its own commit, assert `invalidationReason === null` and `invalidatedAt === null` instead, citing the contract change. That follows a committed contract change; it is not changing a test to hide a failure.

### 2. Test coverage: the Admin PO36 tests use a test-only adapter (gap, not a defect; owner Yến)

- **Where:** `server/test/conversations-admin-po36.test.js:27-54`, routes `/api/_f4-po36/:id/request` and `/answer` mounted only in that test server, with the costume list `['Thuê áo dài']` (line 61).
- **What it does prove:** the Admin DTO fields on detail, list and history; replacement at the previous or another time; refusal of an answer to the invalidated proposal and fresh agreement; outside-hours and clash refusals that keep the invalidation; costume-only and make-up cases; shootType without a package; first request; declined proposals kept.
- **What it does not prove:**
  - production routing and the customer's advisory and thread locks (the adapter locks one row);
  - `Thuê áo cử nhân` as a costume (production `COSTUME_EXTRAS` has both; Yến's 22:28 entry says so);
  - concurrency: no test races `POST /api/admin/conversations/{id}/proposals` or the Admin reply against `POST /api/conversations/messages`.
- **Mitigation on the integrated tree:** Hằng's `integration-po36-admin-customer.test.js` covers the request against `POST /api/admin/bookings` in both orders, through production routes. The **Admin proposal against customer request** race stays untested by anyone.
- **By reading the code:** both paths lock the same conversation row (`withConversationLock` → `lockConversation`; the customer path locks all the customer's threads after an advisory lock). Admin holds a single row, so no lock cycle is visible. Nested `proposeTime`/`setConversationStatus` reuse the same client because `inTransaction` passes a client through. This is a reading, not a test.
- **Proposal:** not blocking. After integration, Yến may point the adapter tests at the real customer endpoint or add one race test for proposal against request.

### 3. Browser evidence: taken without the catalogue; the new-proposal flow after invalidation is not shown on Express (needs checking)

- **Source:** `checks/f4-po36/README.md` and `browser-results.json` (read), and the 4 screenshots (viewed by the assistant).
- **Seen:**
  - 768 px: invalidated badge and reason in the chat card, in the planner heading and in the booking panel; **Tạo booking** disabled with the reason; two columns.
  - 1280 px at 200 % text: columns stacked, no horizontal overflow.
- **Limits:**
  - the planner shows `Không tìm thấy nội dung này` because `/api/catalogue` was absent on Yến's branch, so no real-Express proposal was sent from the UI after an invalidation;
  - the invalidation fixture called the helper directly, not the customer endpoint;
  - at 200 % text the chat log shows only the head of the invalidated card; the rest is inside the log's scroll area. Whether that area is keyboard-reachable is not shown by a screenshot.
- **Proposal:** after integration (catalogue present), one browser pass by Yến or Hằng:
  - invalidate through the real customer endpoint;
  - send a new proposal from the A1 form;
  - check that **Tạo booking** stays disabled until Linh accepts;
  - reload;
  - repeat at 360/768/1280 with 200 % text, including keyboard scrolling of the chat log.

### 4. Nits (owner Yến, not blocking)

- `client/src/pages/admin/Planner.jsx`: `<p role="status">` is inserted together with its text. Screen readers often do not announce a live region that appears with its content, so this adds little. The reason is still visible here and in `BookingPanel`.
- `client/src/pages/admin/conversations.css`: the new `@container a1 (max-width: 47.99rem)` uses max-width. AGENTS.md §5 speaks of min-width media queries; the file already has a max-width container query (`16rem`). A team call, noted only.
- History badges: invalidated (`Đề xuất đã vô hiệu` plus the reason), current (`pending`/`accepted`/`declined`) and superseded (`Đề xuất đã được thay thế`) are distinct. A declined offer that was later replaced shows as superseded; this was already so before #86.

### No finding

- **Contract before code:** `e8ebdfb` (13:19, contract) and `926b0cc` (clarification) come before the tests `fd877cd` (13:52), the server change `4138881` (14:08) and the UI change `4f8f1f5` (14:11). The Admin DTO is separate from the customer DTO, as the brief allows.
- **Server mapping:** `proposalView` reads both fields from the proposal row. The history messages take them from the proposal of `m.proposal_id`, so an old offer keeps its own snapshot and metadata after replacement. Migration 009's check constraint makes `invalidated` imply a non-null reason and time, so the UI has no null-reason case for that status. Its `?? 'Khách đã gửi yêu cầu đổi giờ'` is only a fallback.
- **Mock and PA3:** the frozen PA3 view and the mock are unchanged. Yến's 157/162 on the old main runner (five known `conversations-admin.md` lines) does not apply to this tree, whose runner reads the frozen view (162/162 below).
- **Records:** Yến's entries name the tool as OpenAI Codex. The exact model is recorded through her later confirmation (GPT-6.1 Sol). Her counts are her own runs on her branch and databases.

## Checks run by the assistant (this turn)

Tree `f01b071` (simulated merge of HEAD `afcc9ef` and `8e4314f`), exported with `git archive` to a temp folder outside the repo, with junctions to the existing `node_modules` (no install; `package.json` and lockfiles identical). DB `127.0.0.1:55437/gradstudio_test`; no other session and nothing on port 3001 before the runs. Everything ran sequentially, with random secrets, SMTP and ZaloPay empty, no gateway call, and `UPLOAD_DIR` in a temp folder.

| Check | Result |
| --- | --- |
| `node --test` on `conversations-admin-po36`, `conversations-admin`, `conversations-admin-concurrency`, `integration-po36-admin-customer`, `integration-selection-payment-final-link`, `R2-PO36-customer-endpoints`, `S4-ownership` | 124 tests, 123 pass, 1 fail (finding 1), 0 skipped or cancelled |
| `integration-po36-admin-customer.test.js` alone | 8/9, the same failure |
| `conversations-admin-po36.test.js` alone | 22/22 |
| `checks/run-server-contract.mjs --only` (partial diagnostics, `--strict-values`, fresh seed and Express each) | `conversations-admin.md` 8/8, `conversations-customer.md` 19/19, `bookings-admin.md` 12/12 |
| `checks/run-mock-contract.mjs` on a fresh mock of that tree | 162/162 examples, 45/45 endpoints; the mock was stopped afterwards |
| Prettier `--check .` and `eslint . --max-warnings 0` on that tree | passed |
| After the runs | no listener on 3001, no other DB session, no leftover test trigger |

**Not run:** the full server suite and the full PA4 runner on the merged tree, a client build, any browser, Nu, and a GitHub run of #86 or of the merged tree. The GitHub runs `48359586354`/`48359586555` (gates success, server 619/619, PA4 13/14 with only `gallery.md:442`) are on the published #84 before #86 and were read from the brief only.

## Recommendation

#86 can be integrated. No blocking defect was found in its contract, server or UI. The one red test on the merged tree is Hằng's own, written for the earlier DTO. Proposed next steps, after approval:

1. `git merge --no-ff --no-commit 8e4314fcc78940738216f7922379c59c6c66af72` (expected clean, 30 files). Review the index, then `Merge Yến's Admin PO36 conversation metadata (#86) into the staff gallery branch`.
2. Separate commit: `Expect null invalidation metadata on a fresh Admin proposal` (finding 1, `server/test/integration-po36-admin-customer.test.js` only).
3. Full server suite, full PA4 runner, PA3 runner and the client build on the merged tree; then the browser pass of finding 3.
4. Records commit: report and AI-LOG.

Merge, commits and push each need Hằng's approval. Yến's legacy-extras fix (#77) is still separate and is not in #86.

## Message draft for Yến (for Hằng to send)

> Yến ơi, mình đã review #86 tại `8e4314f`. Merge mô phỏng vào nhánh tích hợp của Hằng không có conflict. Trên cây đó: contract PA4 `conversations-admin.md` 8/8, `conversations-customer.md` 19/19, `bookings-admin.md` 12/12, PA3 162/162, test PO36 Admin 22/22. Chưa thấy lỗi chặn. Mình gửi vài ý không chặn:
> 1. `conversations-admin-po36.test.js` dùng adapter `/api/_f4-po36` với danh sách trang phục chỉ có Thuê áo dài. Sau khi tích hợp, bạn xem có thể trỏ các ca đó sang `POST /api/conversations/messages` thật không. Hiện chưa có test race giữa Admin gửi đề xuất và khách gửi yêu cầu.
> 2. Ảnh trong `checks/f4-po36` chụp khi chưa có catalogue, nên luồng gửi đề xuất mới sau khi bị vô hiệu chưa thấy trên Express thật. Khi tích hợp xong, nhờ bạn (hoặc mình làm) chụp lại: vô hiệu qua endpoint khách, gửi đề xuất mới từ form A1, Tạo booking khóa tới khi khách đồng ý, reload, 360/768/1280 ở chữ 200%, và cuộn khung chat bằng bàn phím.
> 3. Nit: `role="status"` trong Planner hiện kèm chữ ngay khi chèn, thường không được đọc; `@container (max-width: 47.99rem)` là max-width, bạn xem có hợp quy tắc nhóm không.
> Bản sửa legacy extras của #77 vẫn chờ bạn đẩy; #86 không thay cho bản đó. Cảm ơn Yến đã chuẩn bị phần PO36 và bằng chứng kỹ nha, khi nào tiện bạn xem giúp Hằng các ý này với nhé.

## Review clarification — 10 December 2026, 00:50

Codex independently read the target server diff, test adapter, current integration assertion, shared transaction/locking code and browser README/JSON. The merge-base is `4239197`, the incoming diff has 30 files and the simulated tree object `f01b071` exists locally. None of the eight incoming contract/source/test paths changed on Hằng's branch since the merge-base. Codex did not rerun the DB, browser or contract checks above; their execution remains attributed to Claude.

The browser section's statement that all four screenshots were viewed is broader than the AI-LOG evidence. Only `invalidated-768.png` and `invalidated-1280-text-200.png` are recorded as viewed by Claude. Four image files are available; no review of the other two images is claimed here. Codex has read the browser README/JSON, not independently viewed those screenshots.

The two review records were untracked at handover. An ordinary `git diff --check` does not inspect them. Their whitespace must be checked explicitly or after staging, before the documentation commit; the earlier command must not be cited as verification of untracked contents.
