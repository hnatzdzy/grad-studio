# Review: Yến's legacy extras fix (#77) and Admin focus patch (#86) on a combined tree

Brief: `docs/brief/entries/pa4/2026-12-10T21-12-hang-review-yen-legacy-extras-admin-focus.md`, committed in `70afdbc`. Review only: no product source was changed, nothing was merged, staged, committed or pushed, and no PR state was changed. Evidence and harness: [`yen-legacy-focus-review/`](yen-legacy-focus-review/README.md).

## Summary

- **#77 (`f5c34b2`, test `f9dbc33`) is ready to integrate.** The fix matches `docs/api/bookings-admin.md` line 87. The new test fails without the fix (0/2, both on the exact extras) and passes with it. Contracts on Express: `bookings-admin.md` 12/12.
- **#86 (`c0a1364`) does what it set out to do,** and the two red focus checks of the earlier Admin harness are now green (335/335). After a successful send, focus lands on the chat log. After a successful create, it lands on the new booking's **Xem booking** link. Both are on screen and not covered at 360/768/1280 px, with Chrome text at 16 and 32 px.
- **One finding on #86 (F1):** a focus target set before the request is applied after it, even when the Admin has moved focus in the meantime. Reproduced: the Admin typed in **Tìm khách hàng** while the proposal was being sent, and focus jumped to the chat log. I recommend a small fix before #86 is merged (draft message below). Integrating #86 as it is would still be an improvement over the current branch, where focus is lost after both actions.
- **Combined tree:** no conflict. It is HEAD plus 8 files, with no file of HEAD overwritten.

## Targets and Git facts

| | Value |
| --- | --- |
| HEAD of Hằng's branch | `70afdbc5b48c421f381f5cf99605c62558b45b28` (`hang/pa4-staff-gallery-api`), baseline `b3b279d` is its ancestor; index clean, no `MERGE_HEAD`, only `client/dist/` untracked |
| #77 `yen/bookings-admin` | `7503ebfa94cb0902bba904cffeb307304c8eef7e`, OPEN, Draft. Remote ref and PR head match the brief (`gh pr view`, `git ls-remote`, 10/12 ~21:25) |
| #86 `yen/f4-conversations-admin` | `c0a1364d4de2d3aa0376ac6f5784266c65d76494`, OPEN, Draft. Remote ref and PR head match the brief |
| merge-base(HEAD, #77) | `a8f6a806da03dff62ba7b2909d19d77fe9c2ae0c` (Hằng's "Record the Admin PO36 integration and browser checks") |
| merge-base(HEAD, #86) | `8e4314fcc78940738216f7922379c59c6c66af72` (already integrated) |
| Already in HEAD | `89a992c` (#77, earlier part) and `8e4314f` (#86, earlier part) |

### What is new in #77

7 commits are in #77 and not in HEAD, all by Tran Kim Yen, 10/12 12:20–12:48. The 161 commits counted from the old `89a992c` are main ancestry, and most of them are already in HEAD.

| Commit | Kind | Files |
| --- | --- | --- |
| `2168d84` | brief | `docs/brief/entries/pa4/2026-12-10T12-19-yen-bookings-admin-receive-integration.md` |
| `94d774d` | merge of `a8f6a80` (Hằng's published #84 state) into #77 | the merge result differs from `a8f6a80` by the brief above only |
| `5232d81` | AI-LOG | `…T12-23-yen-bookings-admin-receive-integration.md` |
| `a66ad3c` | brief | `…T12-32-yen-bookings-admin-defensive-extras.md` |
| `f9dbc33` | test | `server/test/R2-PO36-bookings-admin-legacy-extras.test.js` (+147) |
| `f5c34b2` | source | `server/src/services/bookings-admin.js` (+10 −1) |
| `7503ebf` | AI-LOG | `…T12-47-yen-bookings-admin-defensive-extras.md` |

The test commit comes before the source commit, so the regression was written first. The real change is one source file, one test and four entry files.

### What is new in #86

`c0a1364`, one commit: `client/src/pages/admin/BookingPanel.jsx` and `ConversationsPage.jsx`, +34 −7. HEAD changed neither file since `8e4314f`. HEAD's later Admin changes are in `BookingDetailPage.jsx`, `booking-detail.css` and `bookingFormat.js`.

### Combined tree (no merge in the repository)

```
git merge-tree --write-tree HEAD 7503ebf…            → ecef7c2975979ddeb1e5cbd971121f188caed011, exit 0
git commit-tree ecef7c2 -p HEAD -p 7503ebf…          → 5338dfb4d72846eb843977f7d3c21570a361b1af (synthetic, no ref)
git merge-tree --write-tree 5338dfb c0a1364…         → 60906d6b26d69b92d34578446375388cdf126998, exit 0
merge-base(5338dfb, c0a1364) = 8e4314f
```

- **No conflict path.** The synthetic commit has fixed author and date, and nothing points to it. It is an unreachable object that a later `git gc` removes.
- **`git diff --name-status HEAD 60906d6`:** M on `BookingPanel.jsx`, `ConversationsPage.jsx` and `bookings-admin.js`; A on the legacy test and the four entry files of Yến.
- **Each changed file is identical to its target:**
  - `BookingPanel.jsx` `a8b65f4`, `ConversationsPage.jsx` `2cf1f94` (#86);
  - `bookings-admin.js` `eea92ad`, the test `1b56245` (#77).
- **What HEAD has is kept as it is:** O1 and the catalogue refresh, F1–F5, the gallery/staff expiry fix, F9, contracts and every other local commit.
- The tree was exported with `git archive` to a temp folder outside the repo, with junctions to the repo's `node_modules`. The build has `client/node_modules/.vite` untouched (mtime 30/11).

## #77: legacy extras in booking creation

Code read: `bookings-admin.js` `create()` lines 238–300 of the combined tree; `repositories/bookings-admin.js` `latestRequestExtras`; `costume-extras.js` (Hằng's list); Vy's `invalidateProposalForRequest`, `requestChangesAgreement` and `withBookableProposal` in `conversation-core.js`; `proposeTime`, where the proposal's extras snapshot is the latest request's extras and `makeupRequired = includes_makeup || extras has Trang điểm`.

- **Rule:** the booking takes its non-costume extras from the accepted proposal and its costume extras from the latest stored request (`bookings-admin.js:267–274`). Without a stored request, it takes the proposal's extras. This is word for word `bookings-admin.md` line 87.
- **Production requests:** Vy's helper revokes the agreement on any non-costume change, `Trang điểm` included, before the request is stored. So the result equals the old `latest ?? proposal`. The fix changes the result only for rows that skipped that helper.
- **Legacy rows:** the new rule keeps the extras consistent with the proposal's `makeupRequired`, price, milestones and headcount, which the code already took from the proposal. Before, the booking could say `makeupRequired: true` without `Trang điểm`, or the reverse.
- **Shared list:** it imports the same `COSTUME_EXTRAS`. Nothing is read from the request body. The read uses the locked client `q` inside `withBookableProposal`.
- **Unchanged:** auth, role, ownership, NOT_AGREED/INVALID_STATUS order, assignee checks, clash recheck, the unique-link guard and rollback.

**Test (`f9dbc33`).**

- **Legacy rows:** a test-only route inserts the bookingRequest row with SQL and skips `invalidateProposalForRequest`. That stands for historical data.
- **Production calls:** the proposal, the customer's answer (`/api/conversations/:id/proposal-answers` with Linh's or Bảo's real login) and the booking creation all go through the production HTTP endpoints.
- **Cases:**
  - remove makeup and change the costume after an accepted makeup proposal;
  - add makeup and a costume after a shoot-only proposal.
- **Assertions:** price, `makeupRequired`, items and the exact extras.
- **Not deployed data:** these are rebuilt legacy rows. I have no evidence that a deployed database holds such rows, and I do not claim it does.

**Control (run by me).** The new test file, unchanged, on a copy of HEAD's `server/` and `mock/` without `f5c34b2`, fails **0/2**:

- the first test expected `[Thuê áo dài, Trang điểm]` and got `[Thuê áo dài]`;
- the second expected `[Thuê áo cử nhân]` and got `[Thuê áo cử nhân, Trang điểm]`.

My first control attempt had no `mock/data` in the copy and failed in the seed with ENOENT. That was my setup error, not a result; it is not counted.

**Observations (no change asked):**

- The booking's extras are now in the order "proposal non-costume, then latest costume". No contract fixes an order, and the contract examples pass.
- A legacy row whose `extras` is not an array would throw inside the transaction (500, rolled back). The validator and seed only write arrays.

## #86: focus after send and create

Code read: `ConversationsPage.jsx:270–310`, `BookingPanel.jsx:100–115` and `:194–203`, and the `ProposalForm.send` call site (`Planner.jsx:403–415`).

- `sent()` and `booked()` are called only after the API answered with success. A ref is set, and an effect on `[pending, thread, view]` focuses the target once `pending` is empty and the target has a layout box.
- `Workspace` is keyed by conversation (`Detail key={selected}`), so a target never crosses conversations.
- `Tạo booking` stays disabled until agreement (`BookingPanel.jsx:274`). The states invalidated, pending and accepted are shown as before; this was measured in the baseline harness, see below.

### Findings

**F1. A focus target from before the request takes focus back after it (moderate, introduced by #86).**

- **Trigger:**
  1. Thảo presses **Gửi đề xuất vào chat** at 1280 px.
  2. While the POST is out, she clicks **Tìm khách hàng** and types "Lin".
  3. When the 201 arrives, focus moves to the chat log, and the rest of her typing goes nowhere.
- **Code:** `ConversationsPage.jsx:273–279` and `:301` (combined tree).
- **Evidence:** `results/extra/probes/extra-moved-1280-after-release.json`. The check is `extra-moved-1280: focus the Admin moved to Tìm khách hàng during the request stays there`, and it fails. The request was held over CDP and released unchanged.
- **Same mechanism, not measured:** `booked()` (`:306–307`). A slower request makes it more likely.
- **Cause:** the trigger button is disabled while pending, so Chrome moves focus to `body` at once. Any later user focus is then overwritten.
- **Suggestion:** record the starting element (or accept only `document.body`/the trigger) and move focus only when `document.activeElement` is still `body` or that element. Otherwise drop the target.

**F2. The send target says where, not what (minor, #86).**

- **What happens:** after a send, the focused element is the whole log. Its AX name is "Nội dung hội thoại", not the new proposal. The new card is visible inside the log: 273–297 px shown at all widths and text sizes.
- **No status on wider screens:** at ≥ 48rem, `sent()` returns before `setNotice`, so there is no status text at all. Below 48rem there is "Đã gửi đề xuất vào chat."
- **Not tested:** what a screen reader announces. `role="status"` and AX data are not proof of that.
- **Option:** focus the new card (`tabIndex={-1}`, named by its heading), or set the notice at every width.

**F3. Focus is lost after a failed send or create (minor, pre-existing, not addressed by #86).**

- **Cases:**
  - `extra-fail-create-360`: Linh moved her request through the API while Booking was open. Tạo booking got the 409 "Khách đã gửi yêu cầu đổi giờ".
  - `extra-network-1280`: POST failed over CDP. The app showed "Không kết nối được máy chủ. Vui lòng thử lại."
- **Result:** in both cases the error is in `role="alert"` and `document.activeElement` is `body`, because the button was disabled while pending.
- **No stale target:** a later move to the Chat tab kept focus on that tab.
- **Option:** return focus to the trigger after a failure.

**F4. Nit.** `onBooked()` is called inside the `try` of `createBooking` (`BookingPanel.jsx:110`). If it ever threw, a created booking would be reported as an error. The only call site passes it, so nothing fails today.

## Checks I ran (Claude Code), on the combined tree

DB `127.0.0.1:55437/gradstudio_test` in container `gradstudio-hang-pg17-test`.

- **Container:** it was *Exited* when I started. I started it for the runs and stopped it at the end. Before stopping, it had no other session.
- **Resets:** one reset at a time, with Express stopped before each.
- **Express:** random `JWT_SECRET`; VNPay, ZaloPay and SMTP empty; `APP_NOW=2026-10-23T14:00`; temp `UPLOAD_DIR`. No gateway or SMTP was contacted.
- **Software:** Chrome 158.0.8127.108 headless and Node v22.20.0. Nu 26.12.9 (`e927f78`, jar SHA-256 `92b0cb70…`, already on disk) ran with OpenJDK 21.0.8 from Android Studio. Nothing was downloaded or installed.

| Check | Result |
| --- | --- |
| `node --test --test-concurrency=1` `R2-PO36-bookings-admin-legacy-extras`, `R2-PO36-bookings-admin`, `integration-po36-admin-customer` | **19/19** TAP tests (11 top-level: 2 + 8 + 1), 0 fail |
| Control: legacy test on HEAD without `f5c34b2` | **0/2**, exact extras assertions (above) |
| `checks/run-server-contract.mjs --only` (strict, fresh seed and Express each; random secrets, `VNP_TMN_CODE=CONTRACTCHECK`) | `bookings-admin.md` **12/12**, `conversations-admin.md` **8/8**, `conversations-customer.md` **19/19**. Partial diagnostics, not the full PA4 runner |
| `vite build` to a temp folder | passed; the existing chunk-size warning |
| Existing harness `pr86-accessibility/admin-po36-a11y.browser.mjs`, unchanged → `baseline-harness/` | **335/335** (the committed `pr86-accessibility/results/` of the earlier run show 333/335; I did not rerun that baseline. The 2 former failures are the two focus checks, now passing). Nu 25 documents, 0 errors, 0 warnings |
| Review harness `--run main` (16 px) | **49/49**. Send at 360/768/1280: focus on the log, on screen, not covered, new card visible. Create at 360/768/1280 (three conversations): focus on `Xem booking` with `href=/admin/booking/<code>`, on screen, not covered; after a reload Tab reaches it. Nu 6 documents, 0 errors |
| Review harness `--run text-200` (Chrome font size 32 px, root 32 px verified) | **49/49**; all widths use the tab layout at this size, the notice is shown after send. Nu 6, 0 errors |
| Review harness `--run extra` (16 px) | **28/29**. The one failure is F1. Nu 6, 0 errors |
| `extra-o1` inside `extra` | Hoa, keys only in her form: the form opens with the stored `Trang điểm`; she adds `Thuê áo dài` and a message and sends. The stored request differs only by that extra, and the proposal stays accepted. Thảo creates GS-1025 with keys: extras `[Trang điểm, Thuê áo dài]`, price 1.800.000đ, `makeupRequired` true, milestones and headcount equal to the accepted proposal |
| `npm run check` | passed after one ESLint fix in my harness (`eqeqeq`) |
| Syntax, whitespace | `node --check` on the harness: OK. No trailing whitespace in the new `.mjs`, `.json` and `.md`. The `.html.txt` documents keep the app's own trailing spaces on line 12, byte for byte, matching the Nu manifests |
| `client/dist/` | 99 files; the hash of their hashes is the same at the start and the end (`437f8c4e…`) |

My first `--run extra` stopped on a harness error: Linh's request body had both `packageId` and `shootType`, and the API answered 400. Because that left the proposal accepted, Tạo booking created GS-1026 and correctly focused **Xem booking**. Its output was replaced by the rerun on a new fresh seed. I fixed the body and added a guard that stops before Tạo booking unless the proposal is invalidated.

### Not checked by me

- **Vy's review #84** (id 6275189516, COMMENTED 10/12 13:54 on `a8f6a80`): two legacy/integration test files 11/11, focus read and build. That is Vy's run, not mine, on another commit.
- **GitHub CI on `aeffe7c`:** server 650/650, gates SUCCESS, PA4 13/14 with only the binary `gallery.md:443`. That was CI on Hằng's published head, not on this tree.
- **Codex** checked the heads when preparing the brief; that is not mine either.
- **Not run in this review:**
  - the full server suite, the full PA3/PA4 runners and GitHub CI on the combined tree;
  - a screen reader, the Accessibility pane by a person, other browsers, touch;
  - the focus-steal case for `booked()`;
  - customer invalidation or acceptance through the customer UI in the Admin harnesses (there they use the API, except `extra-o1`).
- **Customer UI coverage:** `extra-o1` covers one costume-only change from the customer form. It is not the whole customer acceptance flow.

## Recommendation

1. **#77:** integrate with a merge commit. Nothing blocks it.
2. **#86:** ask Yến for the F1 fix (and optionally F2/F3), then integrate. If Hằng wants it sooner, integrating `c0a1364` as it is is still better than today's lost focus, with F1 tracked.
3. **After integrating**, check that the tree equals `60906d6` (if #86 is taken as is). Then run the full server suite and the PA4 runner before any push. Those are not covered here.

Proposed commands. **Not executed.** Hằng or Codex runs them when approved; pushing and merging on GitHub are separate approvals.

```sh
git merge --no-ff 7503ebfa94cb0902bba904cffeb307304c8eef7e -m "Merge Yến's legacy extras fix for Admin booking creation (#77)"
git merge --no-ff c0a1364d4de2d3aa0376ac6f5784266c65d76494 -m "Merge Yến's Admin focus after proposal send and booking creation (#86)"
git rev-parse HEAD^{tree}   # expect 60906d6b26d69b92d34578446375388cdf126998
```

## Draft message for Yến (for Hằng to send; not posted anywhere)

> Chào Yến, cảm ơn Yến đã sửa nhanh hai phần này. Mình review trên cây ghép thử HEAD của mình + #77 `7503ebf` + #86 `c0a1364`:
>
> - #77: fix extras legacy khớp contract bookings-admin dòng 87; test mới fail 0/2 khi bỏ fix và pass khi có fix; contract bookings-admin 12/12 trên Express. Mình thấy ổn để ghép.
> - #86: focus sau Gửi đề xuất và Tạo booking đã đúng đích, hiện trên màn hình ở 360/768/1280, chữ 16 và 32px. Còn một trường hợp: nếu Admin bấm Gửi đề xuất rồi chuyển sang gõ ở "Tìm khách hàng" trong lúc request chưa xong, thì khi xong focus bị kéo về log chat (`ConversationsPage.jsx` effect `focusAfterSuccess`, dòng ~273–279). Tái hiện: giữ request POST proposals, click ô tìm, gõ, thả request. Đề xuất: chỉ chuyển focus khi `document.activeElement` vẫn là `body` hoặc nút đã bấm, còn không thì bỏ đích. Nếu tiện, Yến cân nhắc thêm: khi lỗi thì trả focus về nút vừa bấm, và có thông báo trạng thái ở màn rộng.
>
> Bằng chứng ở `checks/yen-legacy-focus-review/`. Cảm ơn Yến nhiều!

## Codex review — 10 December 2026, 21:53

Codex independently checked the local target source/test diffs, contract rule, merge bases and combined tree objects, and reread the two remote PR heads: they remain7503ebf andc0a1364, both OPEN/Draft. The combined tree60906d6 differs from HEAD in8 paths (3 modified,5 added); its4 incoming source/test blobs match the target commits. No other path differs, so Hằng's later product changes are preserved. The legacy test uses SQL only to construct historical request rows, with production proposal/answer/create endpoints; the fix takes non-costumes from the accepted proposal and costumes from the latest request as the contract specifies. No blocking source defect was found for #77 in this review.

The #86 focus-steal finding is supported by both source and saved runtime evidence: the request is held, a1-search receives focus and text, then after success the focused AX node is the log named Nội dung hội thoại. A wording clarification to F1: sent() sets focusAfterSuccess when the successful response is handled, not before the request starts; the effect then focuses the target without checking whether the user has moved focus meanwhile. booked() uses the same unguarded mechanism, but its corresponding moved-focus race was not measured. The other findings retain their stated severity and limits. Recommendation: #77 can be proposed for integration; hold #86 pending an owner fix for F1, rather than treating its present focus target behavior as complete.

Codex counted the stored browser checks:335/335,49/49,49/49,28/29; the only failed name is the moved-search-focus case. All43 rendered HTML hashes match the Nu manifests with zero errors/warnings. The251 artifact files contain83 valid PNG signatures and168 text files, all without CR bytes. Trailing whitespace is confined to line12 of43 raw HTML files. **An additional raw-byte exception:** all18 HTML files from the new review harness lack a final newline; the25 baseline-harness documents have one. These18 files were kept unchanged to preserve the exact documents submitted to Nu. Do not claim every artifact has a final newline or append bytes to make that claim.

The current review harness SHA-256 is141fef8b685c153acd9581a725c239ac75340beb95bc649efa705bd3442fd45d. Its documented post-run formatting/ESLint equivalence change is not a new browser run. Codex ran node --check, npm run check and tracked git diff --check; all passed. It viewed the saved moved-focus screenshot and inspected its JSON/AX evidence. Server19/19, the0/2 control, Express contract counts, browser executions, Nu execution and historical dist preservation remain Claude's reported runs; Codex did not rerun DB/browser/Nu/build/server checks. The11/11 attributed to Vy was reported for the #77 legacy-extras target in a review attached to #84's old a8f6a80 head; do not interpret that as11 tests of the a8f6a80 source tree itself.

No source was edited and nothing was staged, committed, pushed or merged. Two record commits may be proposed to Hằng before further task handoff: the review harness/evidence folder, then this report and Claude's21:50 AI-LOG. Local integration and push still require separate approval. Any merge performed after those record commits must compare the incoming product paths rather than expect the exact historical60906d6 root tree, because newly committed review records will also be present.
