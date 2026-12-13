# PR #86 integration: Admin PO36 on the API branch, 10 December 2026

Brief: `docs/brief/entries/pa4/2026-12-10T00-50-hang-integrate-admin-po36-pr86.md`, committed in `68b0eea`. Review before it: [checks/pr86-admin-po36-review-20261210.md](pr86-admin-po36-review-20261210.md). The assistant (Claude Code, Claude Opus 5.5) ran every check in this file on the real merge index plus the test change below. No commit or push was made.

## Git state

- **Before:** branch `hang/pa4-staff-gallery-api`, HEAD `68b0eea`, empty index, no `MERGE_HEAD`, only `client/dist/` untracked. The only other worktree is `review-pr73` (detached, unrelated).
- **Target:** `git fetch`; `refs/pull/86/head` is still `8e4314fcc78940738216f7922379c59c6c66af72`.
- **Merge:** `git merge --no-ff --no-commit 8e4314f…` had no conflicts.
  - `MERGE_HEAD` is `8e4314f`.
  - The index holds the same 30 files as the review, each blob identical to the target; there are no unmerged entries.
- **Staged whitespace check:** one inherited line, `docs/ai-log/entries/pa4/2026-12-09T20-53-yen-f4-round-nine-pa3-mock.md:43` (new blank line at EOF). It is Yến's file and was not edited.
- **Outside the index:**
  - Hằng's test change (below);
  - this report and `checks/pr86-integration/`;
  - the new AI-LOG entry;
  - `client/dist/`, untouched.

## Hằng's test change (outside the merge index)

`server/test/integration-po36-admin-customer.test.js`, in `after an invalidation a new Admin proposal, accepted again, can be booked`:

```diff
-      assert.equal(Object.hasOwn(fresh, 'invalidationReason'), false);
+      assert.equal(fresh.invalidationReason, null);
+      assert.equal(fresh.invalidatedAt, null);
```

This is the Admin response described by #86's committed contract (`e8ebdfb`). No customer DTO assertion or behaviour assertion was changed.

## Checks run by the assistant on the integrated tree

DB `127.0.0.1:55437/gradstudio_test`. Before each reset: no other DB session and nothing listening on 3001/4173. Everything ran sequentially, with random secrets, empty SMTP and ZaloPay, and no gateway or SMTP call. `UPLOAD_DIR` and the client build were in absolute temp folders outside the repo.

| Check | Result |
| --- | --- |
| `integration-po36-admin-customer.test.js` and `conversations-admin-po36.test.js` | 31/31 |
| Full server suite (`node --test --test-concurrency=1 "test/*.test.js"`) | **641/641**, 80 suites, 0 failed, skipped, cancelled or todo; 567 s |
| Full PA4 runner (`checks/run-server-contract.mjs`, fresh seed and Express per file, strict) | **13/14 files, exit 1**. The only failure is `gallery.md:442` (`GET /api/previews/ph-GS-1020-001`, binary body), the known checker limit. `conversations-admin.md` 8/8, `conversations-customer.md` 19/19, `bookings-admin.md` 12/12, `staff-jobs.md` 52/52. Not a pass |
| PA3 preserved runner on a fresh mock | 162/162, 45/45 endpoints; the mock was stopped afterwards |
| `vite build` to a temp folder | passed, with the existing chunk-size warning |
| Browser check (below) | 18/18, 0 page exceptions |

## Browser check

**Setup**
- Fresh reset and seed.
- Express on 3001 with `APP_NOW=2026-10-23T14:00`.
- `vite preview` of the temp build on 4173, with the normal `/api` proxy.
- Chrome 158 headless, driven over CDP by a temporary script outside the repo (not committed).
- Signed in as Thảo by putting her real login token in `localStorage`.
- **Fixture:** `conv-offer-accepted` (Hoa, accepted `prop-offer-accepted`, no booking). It is not used by the earlier F9 or GS-1020 checks.
- **"200 % text":** the root font size is set to 200 %. This is not the browser's zoom or text-size setting.

**Flow and results** (`checks/pr86-integration/results.json`):

1. **Invalidation through the real customer endpoint:**
   - Hoa sends `POST /api/conversations/messages` with her latest request moved one day (`2026-10-27T09:00+07:00`);
   - the answer is 201, and the proposal is `invalidated` with `Khách đã gửi yêu cầu đổi giờ`.
2. **A1 opened directly** (`/admin/hoi-thoai?conversationId=conv-offer-accepted`) at 360, 768 and 1280 px, at 100 % and 200 % text. In all six:
   - the chat card shows `Đề xuất đã vô hiệu` and the reason;
   - **Tạo booking** is disabled, with the reason in `#a1-booking-reason` and linked by `aria-describedby`;
   - there is no horizontal scroll (`scrollWidth` below the width, the difference being the scrollbar);
   - at 360 px the Booking tab was opened first.
   - The state survives a reload.
3. **Keyboard**, at 1280 and 360 px with 200 % text:
   - Tab reaches the chat log (`role="log"`, `tabindex="0"`) after 23 and 10 stops;
   - PageDown scrolls it to its end (1041 px and 1737 px);
   - the invalidated card is 599 px and 863 px high against a log of 720 px. At 360 px with 200 % text the card is taller than the log's view, so it is read by scrolling inside the log, not at once.
4. **New proposal from the A1 form**, with the real catalogue:
   - Hoa's request has no package (`packageId: null`), so Thảo chooses Gói Tốt nghiệp Premium in the package combobox; day and time stay prefilled from the request;
   - **Kiểm tra lịch** reports `Người và phòng đều trống ở giờ đã chọn.`;
   - **Gửi đề xuất vào chat** creates `prop-1`: `pending`, both invalidation fields `null`;
   - the history shows `Đề xuất đã vô hiệu` then `Đang chờ khách trả lời`;
   - **Tạo booking** stays disabled (`Khách chưa đồng ý giờ đề xuất.`), also after a reload.
5. **Agreement and booking:**
   - Hoa accepts through `POST /api/conversations/conv-offer-accepted/proposal-answers` (201);
   - after a reload, Thảo chooses Mai, Tuấn and Tuấn in the assignment comboboxes, and **Tạo booking** is enabled;
   - it creates `GS-1025`, which the Admin conversation API also returns;
   - the booking code survives a reload;
   - `GET /api/admin/bookings/GS-1025` has the new proposal's milestones (make-up 08:00, shoot 09:00 on 27/10/2026).

**Script corrections during the run** (the product was not changed):
- the first run did not choose a package and timed out at **Kiểm tra lịch**; the form had correctly shown `Chọn gói chụp.`;
- the second run set a native `<select>`, but the studio `Select` is a combobox button with a listbox;
- the script was corrected to open the combobox and click an option, and each correction was rerun from a fresh seed.

**Screenshots** in `checks/pr86-integration/`:
- `invalidated-{360,768,1280}-text-{100,200}.png`;
- `keyboard-log-{1280,360}-text-200.png`;
- `new-proposal-checked-1280.png`, `new-proposal-pending-1280.png`;
- `accepted-before-booking-1280.png`, `booked-1280.png`.

The assistant viewed `invalidated-360-text-200.png` and `new-proposal-pending-1280.png`, plus the failure screenshot of the first run (not kept).

**Not done:**
- No Nu HTML Checker run.
- No Accessibility pane or CDP AX tree. The labels and `aria-describedby` above come from DOM reads.
- No manual test by a person, and no gateway.
- The full Tab order was not audited beyond reaching the log.
- The browser's own text-size setting was not used.

## Findings

No new defect in #86 on the integrated tree. The non-blocking points of the review remain:

- Yến's adapter tests and the missing race between an Admin proposal and a customer request;
- `role="status"` in `Planner.jsx`;
- the max-width container query.

Still open outside #86:
- Yến's legacy extras in #77;
- `gallery.md:442` (waiting for the course side);
- no GitHub CI after #86.

## Proposed commits (after Codex review and Hằng's approval)

1. The merge index only: `Merge the Admin PO36 conversation changes into the API branch`.
2. Only `server/test/integration-po36-admin-customer.test.js`: `Expect null invalidation metadata on a fresh Admin proposal`.
3. This report, `checks/pr86-integration/` and the AI-LOG entry: `Record the Admin PO36 integration and browser checks`.

Push, the GitHub PR state and any GitHub merge need separate approval.

## Codex handover review — 10 December 2026, 10:13

Codex verified HEAD `68b0eea`, MERGE_HEAD `8e4314f`, no unmerged entries and exactly 30 staged paths. All 30 index blobs match the target. The unstaged integration test diff contains only the two Admin-null assertions shown above. The unrestricted staged whitespace check reports only the inherited EOF blank line in Yến's `2026-12-09T20-53-yen-f4-round-nine-pa3-mock.md:43`; a path-scoped check excluding that exact file passes, and the tracked unstaged whitespace check passes. The owner file remains unchanged.

Codex read `results.json`: all 18 recorded results have `ok: true`, with no page errors; 12 PNG files are present. Codex viewed `invalidated-360-text-200.png`, `new-proposal-pending-1280.png` and `booked-1280.png`. The mobile invalidation screenshot shows the Booking tab, its visible reason and disabled creation button; it does not show Chat and Booking simultaneously. The desktop screenshots show the pending-proposal lock and subsequent GS-1025 booking respectively.

No new integration blocker was found in this handover review. Codex did not rerun the server, DB, browser or contract suites; their reported counts remain Claude's local execution results. The temporary browser script is not included, so the JSON/screenshots are retained evidence rather than a runnable browser harness. Nu, browser text-size settings, manual accessibility acceptance and GitHub CI after this integration remain unverified as stated above.

## Approved local commits — 10 December 2026, 10:16

After Hằng approved the three commit groups, Codex ran `npm run check` before each of the first two commits and both runs passed. Merge commit `5d9a0020776b04a9070600d8429fb3badf791bf4` has parents `68b0eeabbf7d33bc94ae69fe02208c2d7fa14d3f` and `8e4314fcc78940738216f7922379c59c6c66af72`, containing only the 30 reviewed incoming paths. Their index blobs matched the target; the merge whitespace check excluded only the inherited Yến log file named above, without changing that file or Git configuration. Test commit `6796eaecdf3f6ca2468c77a23aa7710fcb00313f` contains only the two Admin-null assertions and passed the full staged whitespace check. The records and screenshots form the third, separately approved commit group. No push or GitHub merge has been performed in this commit turn.
