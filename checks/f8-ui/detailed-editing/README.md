# Approved detailed staff photo editing

This supersedes the functionality limitations described by the earlier `editor-layout` check. Earlier evidence remains historical; those earlier suites are not claimed rerun here. Vy approved the proposed extension and authorized telling Hằng/Yến before their contract/mock files were edited. The scope was announced on PR #43. Implementation remains local on `vy/f8-staff-ui`: no code push, new review request or merge in this round.

## Contract and implementation

- Brief `f11b7ba` precedes contract `7abc1da`; `8353f4a` corrects the existing full shoot example to include `editing: null`. Mock `71d6875` and tests `00fd27e` follow. The response-only detail is on the existing assigned-job route, with two new editing mutation endpoints.
- Shared booking jobs hold versioned per-photo status, internal notes, optional deadline and real completion-report metadata. Photo membership comes from the customer's saved selection; no second gallery, customer edit screen, dependency or token change was added.
- Saved choice plus paid remaining is required. Batch changes validate entirely before writing. Reporting is explicit after all photos are done, is idempotent, and feeds one computed Admin-bell notice. Reopening clears the report/notice. Final-link and cancellation locks apply to every mutation. Existing PO26 direct/backward whole-job transitions remain supported.
- Follow-up contract `d419da1`, mock `e738875` and test `ffd47ba` synchronize the existing booking `progress.editing` after mutations and test cancellation. Untouched legacy count snapshots are not rewritten by reads. API wrapper `83c4096` and workspace `a404a70` follow the contract/mock commits.
- The workspace follows `chinh_anh_figma.png`: filters, selected-photo cards, multi-select, status buttons, internal notes, progress and report summary. Counts, quota and shoot date come from the API. The optional deadline starts unset, not at the prototype's sample date. Notes/deadlines are the approved extension, not claimed new PO requirements. Actual IDs and selected-photo counts differ from sample Figma data.

## Verification

- `tests.txt`: **160/160** server tests passed, including seven in `mock/test/photo-editing.test.mjs`. These check selection/payment prerequisites, atomicity and validation, same-version concurrent writers, no-op/version behavior, report retries, one notification, reopening, shared Admin counts, legacy transitions, final-link/cancellation locks, roles/ownership, empty/error modes and legacy report timestamps. The old staff exact-schema assertion adds `editing` and explicitly checks `null` for a shoot; its other assertions remain.
- `browser.json`: **103/103** assertions on the production build using a fresh private mock and real role logins. The run creates/accepts/pays GS-1024 and a no-makeup CV booking through HTTP; for editing it saves a real customer choice and pays the remaining, opens N1's edit link, changes statuses/filters, validates and saves notes, retains a draft through a real stale-version conflict, changes/clears an overdue deadline, prevents duplicate batch/report requests, checks explicit reporting and notification removal on reopening, reads the actual Admin bell, exercises final-link lock after a stale page, and rejects foreign/wrong-role access. Customer gallery responses do not expose internal notes.
- The browser matrix uses 360/768/1280 CSS pixels and actual default font sizes 16/32px. It checks horizontal bounds, 44px targets, ordered headings, labels/alt, Chrome accessibility trees and note-dialog bounds. Each route is entered directly as well as through N1. Private images are decoded before captures; external resource origins are blocked. `slow`, `error` with Retry recovery, and `empty` are checked. No uncaught browser exceptions.
- `html-validation.json`: the official local Nu checker validates twelve rendered documents (page and note dialog at all six width/font combinations), exit 0 and zero messages. It records document hashes and the checker checksum. The checker is outside the repository; no dependency or error filter was added.
- `check.txt` and `build.txt`: formatting/lint and production build pass. The build retains its pre-existing bundle-size warning.
- `contract-normal.*`: **149/149**, endpoint table **41/41**, exit 0. `contract-strict.*`: **148/149**, exit 1 solely for the previously known binary-preview example `gallery.md:416`. Each uses an independent fresh normal mock. No checker edit or new failure; diagnostic NUL bytes are escaped in the retained text logs.
- `local-preview.json`: four smoke checks on the separate local preview at port 5175. GS-1022 supplies two real selected photos and can be explicitly reported; no test mutates this manual-preview data. Existing previews at 5173 and 5174 and their in-memory mocks are kept running.

Four current screenshots are under `screenshots/f8-detailed-*.png` and `screenshots/f8-editing-admin-notice.png`. Full temporary captures and rendered HTML are in the external `f8-complete-editor-final` scratch folder.

## Findings caught and corrected

- The first contract run caught an old full shoot example missing the new `editing: null` field; the contract correction was committed before proceeding.
- Existing exact-schema tests caught the new additive field; Hằng was told before the minimal schema expectation update.
- Lint caught a redundant boolean cast in the new JSX, removed before the final build.
- `focus-before.txt` records **102/103** before the focus correction: a real conflict reload replaced the note opener; closing the retained dialog lost focus. The workspace now resolves the current opener on close. The final run is 103/103, including this regression.
- `admin-counts-before.txt` records the missing shared count synchronization: Admin returned `null` after detailed completion. The new regression failed before the synchronization and passes after it, including reopening.
- The first added cancellation test sent `{}` to a no-body Admin endpoint and got 400. Correcting the test to send no body reached the intended cancellation/lock scenario; no application change was made for that mistaken request.

## Remaining human acceptance

Vy has not yet accepted the final local layout. No graphical Accessibility-pane/screen-reader, other-browser or operating-system picker run is claimed. Accessibility-tree inspection is automated, and the supplied Figma image is the visual reference; no new running-prototype side-by-side comparison is claimed. CI was not triggered because the changes are local only. The known strict binary-preview failure remains.
