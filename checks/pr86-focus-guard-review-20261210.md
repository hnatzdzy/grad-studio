# Review: #86 focus guard (4d2495d) on Hằng's branch with #77 merged

Brief: `docs/brief/entries/pa4/2026-12-10T22-18-hang-review-admin-focus-guard-pr86.md`, committed in `4867f11`. This was a review only. Nothing was merged, staged, committed or pushed, and no product source or PR was changed. It ran sequentially in the main workspace, with no other assistant. Evidence: [`pr86-focus-guard-review/`](pr86-focus-guard-review/README.md). Earlier review, where F1 was found: [`yen-legacy-extras-admin-focus-review-20261210.md`](yen-legacy-extras-admin-focus-review-20261210.md).

## Summary

- **F1 is fixed on Express.**
  - Before, a focus target set before the request took focus back after it. In the earlier review, the `extra` check for this was red (28/29 on tree `60906d6`).
  - With the guard it is green (`extra` 29/29). It also holds in the eight required cases (`guard` 48/48). In each case where the Admin moved focus, it stayed in **Tìm khách hàng** and the typing went on to "Linh". In each case where the Admin waited, focus went to the chat log or to **Xem booking**, on screen and not covered.
- **No regression:**
  - `main` 49/49 and `text-200` (Chrome font size 32 px) 49/49, the same counts as before;
  - the original Admin harness 335/335;
  - Nu 0 errors on 51 documents.
- **No new defect found.** F2, F3 and F4 from the earlier review are unchanged and remain open as minor items.
- **Recommendation:** #86 at `4d2495d` can be integrated with a merge commit, if Hằng approves. **Not merged in this turn.**

## Target and trial tree

| | Value |
| --- | --- |
| HEAD | `4867f1128d7aaa648cdca7f6ab6ad8c3cc4d7526`, tree `07a5c6a2…`; baseline `b6319e3` is its ancestor (differs by the brief only); #77 merged at `4c67cfd` |
| Working copy | tracked files and index clean, no `MERGE_HEAD`, only `client/dist/` untracked |
| Target #86 | `4d2495db7b72b5b0a3cfca48e34e0bd27dafc151` on `yen/f4-conversations-admin`, OPEN, Draft. `git ls-remote` and `gh pr view` both at this commit |
| Incoming commits (HEAD..target) | `c0a1364` (Move keyboard focus to the result…, 12:23) and `4d2495d` (Preserve deliberate focus changes while Admin conversation actions are pending, 22:01), both by Tran Kim Yen |
| merge-base | `8e4314fcc78940738216f7922379c59c6c66af72` |
| `git merge-tree --write-tree HEAD 4d2495d` | `91f37b7c03beccaa58af0f90232caddc2f35bad8`, exit 0, no conflict |
| `git diff --name-status HEAD 91f37b7` | M `client/src/pages/admin/BookingPanel.jsx` (blob `a8b65f4`, HEAD `7b76625`); M `client/src/pages/admin/ConversationsPage.jsx` (blob `913f21a`, HEAD `24bf5e5`). Both blobs equal the target's |

**What does not change:** only these two Admin client files differ from HEAD. Server, contracts, mock, seed, tests, customer UI (O1 and F5), the gallery/staff expiry fix, F9, #77 and every record are the same blobs as HEAD. For that reason, I did not rerun the full server, PA3 or PA4 suites. The #77 numbers from the integration turn apply to the server as it is: full server 652/652, PA3 162/162, PA4 strict exit 1 with 13/14 files and only the binary `gallery.md:443`.

The tree was exported with `git archive` outside the repo, with junctions to the repo's `node_modules`, and built there (`vite build` passed, with the existing chunk-size warning). No synthetic commit was needed.

## The guard (`ConversationsPage.jsx`, trial tree)

Incoming delta from `c0a1364`, as reviewed before:

- the success targets `historyRef` and `bookingLinkRef`;
- the effect at `:274–280` that focuses the target once `pending` is empty and the target has a layout box;
- `onBooked` and `bookingLinkRef` in `BookingPanel.jsx`.

`4d2495d` adds the guard:

- **`:287–288`:** `run()` records `initiator = document.activeElement`. It sets `waitingAtAction` true only for the actions `proposal` and `booking`.
- **`:289–294`:** a document `focusin` listener clears `waitingAtAction` when focus enters any element other than `body` or the initiator.
  - The disabled button dropping focus to `body` raises no `focusin`, so it does not count as a move.
  - A click or a Tab to another control does count.
- **`:303`:** the listener is removed in `finally`, on success, on error and after unmount alike.
- **`:310–318`:** `sent()` and `booked()` set the target only when `waitingAtAction` is still true. They still switch the view and set the notice as before.

Read for edge cases:

- A refused or failed action never calls `sent()` or `booked()`, so no stale target is left.
- `busy` keeps one run at a time, so the shared ref is not raced.
- `Workspace` is keyed by conversation, so a new conversation has new refs.
- A click on non-focusable text during the request leaves focus on `body`. The target is then still applied, which I take as intended: the user did not choose another control.

## Checks I ran (Claude Code), on the trial tree `91f37b7`

DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`.

- **Container:** it was *Exited* at the start. I started it and stopped it at the end, with no other session.
- **Seeding:** a fresh seed for each of the five runs. Express was stopped before each reset; nothing ran in parallel.
- **Express:** random `JWT_SECRET`; gateway and SMTP empty; `APP_NOW=2026-10-23T14:00`; temp `UPLOAD_DIR`.
- **Software:** Chrome 158.0.8127.108 headless and Node v22.20.0. Nu 26.12.9 (jar SHA-256 `92b0cb70…`) ran with OpenJDK 21.0.8, already on disk.
- **Harness:** `checks/pr86-focus-guard-review/focus-guard-review.browser.mjs`, SHA-256 `052c1ecf…b33`. It was formatted and linted before the runs and not edited after.

### The eight required cases (`--run guard`): 48/48

Each POST answer was held at the **response stage** with CDP `Fetch` and released unchanged with `Fetch.continueResponse`. During every hold, focus was on `body`, because the button was disabled. The setup used the customer API (Hoa invalidates; Hoa, Linh, Bảo and Phúc accept) and Thảo's API proposals on `conv-first-reply` and `conv-reschedule-offer`.

| Case | Express | Result |
| --- | --- | --- |
| Gửi đề xuất, 360, wait | 201 | focus on the chat log (AX log "Nội dung hội thoại"), on screen, not covered; API proposal pending |
| Gửi đề xuất, 360, moved | 201 | **Chọn hội thoại**, then a click in Tìm khách hàng, "Li", release, then "nh": focus in `#a1-search`, value `Linh`; API proposal pending |
| Gửi đề xuất, 1280, wait | 201 | focus on the chat log, on screen, not covered; pending |
| Gửi đề xuất, 1280, moved | 201 | focus in `#a1-search`, value `Linh`; pending |
| Tạo booking, 360, wait (`conv-offer-accepted`) | 201 | focus on **Xem booking** `href=/admin/booking/GS-1025`, on screen, not covered; API linked GS-1025 |
| Tạo booking, 360, moved (`conv-linh-pending`) | 201 | focus in `#a1-search`, value `Linh`; API linked GS-1026 |
| Tạo booking, 1280, wait (`conv-first-reply`) | 201 | focus on **Xem booking** GS-1027, on screen, not covered |
| Tạo booking, 1280, moved (`conv-reschedule-offer`) | 201 | focus in `#a1-search`, value `Linh`; API linked GS-1028 |

The booking case where the Admin moves focus during the request is new. The earlier review measured only the proposal.

### The earlier runs, again, on this tree

| Run | Before (tree `60906d6`, `c0a1364`) | Now (`91f37b7`, `4d2495d`) |
| --- | --- | --- |
| `main` (16 px; send and create at 360/768/1280, reload reachability) | 49/49 | **49/49** |
| `text-200` (Chrome font size 32 px, root 32 px verified) | 49/49 | **49/49** |
| `extra` (refused create at 360, focus moved during a held request at 1280 (request stage), network failure, conversation switch) | 28/29, F1 red | **29/29**, F1 green |
| Original harness `pr86-accessibility/admin-po36-a11y.browser.mjs`, unchanged | 335/335 | **335/335** |

Nu: 51 rendered documents in the five runs (guard 8, main 6, text-200 6, extra 6, baseline 25), 0 errors and 0 warnings.

The edge cases of the brief, all in `extra`:

- **Conversation switch:** another conversation selected during a held request keeps focus on its inbox button.
- **Network failure:** no proposal is added, and focus is not moved to the log.
- **Refused create (409):** no booking link appears. A later move to the Chat tab keeps focus there, so no stale target is left.

Other checks:

- `npm run check`: passed.
- Syntax of the harness: OK.
- No trailing whitespace in the new `.mjs`, `.json` or `.md`. The `.html.txt` documents keep the app's own trailing spaces on line 12 only, byte for byte, matching the Nu manifests.
- `client/dist/`: the same 99 file hashes at the start and the end (`437f8c4e…`).

## Findings still open (unchanged, minor, not part of this guard)

- **F2:** after a send, the focus goes to the whole log, whose AX name is "Nội dung hội thoại". At ≥ 48rem, no status text is shown.
- **F3, pre-existing:** after a refused or failed action, focus is on `body`. Measured again here: `extra-fail-create-360` and `extra-network-1280` show focus on `body` with the error in `role="alert"`. The guard does not change this, and I do not claim it does.
- **F4:** `onBooked()` is called inside the `try` of `createBooking` (`BookingPanel.jsx:110`). Nothing fails today.

## Not checked

- **Not run by me in this turn:**
  - a screen reader or a person reading the Accessibility pane;
  - other browsers or touch;
  - 768 px and 32 px for the eight cases. Those were run at 360 and 1280 px with 16 px, as the brief requires; `main` and `text-200` cover 768 and 32 px for the plain focus and visibility;
  - the full server, PA3 and PA4 suites, because the incoming change is client only;
  - GitHub CI.
- **Yến:** 8 cases with mock, Chrome or Playwright at 360 and 1280, plus check and build PASS. That is Yến's report on the mock, not this Express evidence.
- **Codex:** a first read of the diff.
- **GitHub CI 650/650 on `aeffe7c`:** that predates #77 and #86.

## Handover

Untracked, not staged:

- `checks/pr86-focus-guard-review/`;
- this report;
- `docs/ai-log/entries/pa4/2026-12-10T22-35-hang-review-admin-focus-guard-pr86.md`.

Proposed groups, ASCII messages:

1. "Add a focus guard review harness and Express evidence for PR #86" for `checks/pr86-focus-guard-review/`.
2. "Record the review of the Admin focus guard (#86)" for the report and the AI-LOG entry.

If approved later, the merge, which was **not** done here:

```sh
git merge --no-ff 4d2495db7b72b5b0a3cfca48e34e0bd27dafc151 -m "Merge the Admin focus guard for conversation actions (#86)"
git rev-parse HEAD^{tree}   # equals 91f37b7 only if HEAD is still 4867f11; the record commits above change it
```

Local merge, push and GitHub merge each need their own approval.

## Codex review — 10 December 2026, 22:39

Codex verified that remote#86 remains4d2495d OPEN/Draft and recomputed the trial tree from4867f11:91f37b7c03beccaa58af0f90232caddc2f35bad8. Its only changed paths are BookingPanel.jsx and ConversationsPage.jsx, and both blobs equal the target. The server and all other paths match HEAD with#77 already integrated. No additional blocking defect was found in the source/harness/evidence review; the guard can be proposed for local integration after Hằng approves.

Codex independently counted the recorded checks: guard48/48, main49/49, text-20049/49, extra29/29 and baseline335/335. All8 hold records show stage=response, POST status201 and release=Fetch.continueResponse; all4 moved-focus cases record a1-search during the hold. The harness types nh after release without clicking again and checks activeElement plus valueLinh. Comparing the copied harness with its predecessor shows that only header/usage/run-list lines were replaced; the existing scenario bodies and assertion purposes remain. Current harness SHA-256 matches the recorded final-run hash052c1ecf2ca404d5eb40cb05edd771eaa561b7a833974bf8d3a920e402152b33.

All51 HTML hashes match their Nu manifests, with no error/warning messages. The294 artifact files contain91 valid PNG signatures and203 text files without CR bytes. Trailing whitespace occurs only at line12 of51 raw HTML files. **26 raw HTML documents lack a final newline**; the25 documents from the baseline harness have one. Preserve all exact bytes/manifests, including those newline exceptions.

Two wording clarifications: the previous F1 target was set when success was handled, rather than before the request began; and the new listener is removed in finally when the action settles, including if its request completes after unmount. This is not evidence of a separate synchronous unmount cleanup. The measured conversation-switch and failure cases have no stale focus jump, as the report states.

Codex ran syntax checking, npm run check and Git/format checks and inspected JSON, hashes and the actual hold/release code. It did not repeat browser, Express, DB, Nu, build or server tests; execution counts above remain Claude's local results, distinct from Yến's mock checks and the old GitHub CI. F2/F3/F4 and manual/screenreader limits remain open as documented. No product source or index was changed by this review. Record commits and any later local#86 merge/push/GitHub merge remain separate operations.
