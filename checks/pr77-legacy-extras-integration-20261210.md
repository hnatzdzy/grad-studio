# Integration of #77 (legacy extras fix for Admin booking creation): uncommitted merge

Brief: `docs/brief/entries/pa4/2026-12-10T21-59-hang-integrate-admin-legacy-extras-pr77.md`, committed in `09ed9cf`. Hằng approved the local merge of #77 at `7503ebfa94cb0902bba904cffeb307304c8eef7e`. The merge is in the index and working tree, **not committed**, and nothing was pushed. #86 (`c0a1364`) is not merged. Evidence: [`pr77-legacy-integration/`](pr77-legacy-integration/README.md). Earlier review on a test tree that also had #86: [`yen-legacy-extras-admin-focus-review-20261210.md`](yen-legacy-extras-admin-focus-review-20261210.md).

## Before the merge

| | Value |
| --- | --- |
| Branch | `hang/pa4-staff-gallery-api` |
| HEAD | `09ed9cf408f99a2eec9397e04827d073c0d06609`, tree `0695247d94455c14fb63523e24338bf1d0e68386`; `be71c66` is its ancestor and differs by the brief only |
| Working copy | tracked files and index clean, no `MERGE_HEAD`, only `client/dist/` untracked |
| Target | #77 `yen/bookings-admin` = `7503ebf…`, OPEN, Draft (`git ls-remote` and `gh pr view` both at this commit) |
| Other processes | nothing listened on 3001/4173/5199/9333; the test DB container was stopped, then had no other session once started |
| `client/dist/` | 99 files, hash of their hashes `437f8c4e…` |

`git merge-tree --write-tree HEAD 7503ebf` gave tree `0084f3d740b3669442ecd1ae4d12de9333008d5d` with no conflict. The merge-base is `a8f6a80`. The incoming changes are the 6 paths reviewed before, and the merge `94d774d` inside #77 adds only a brief over `a8f6a80`.

## The merge and the index

`git merge --no-ff --no-commit 7503ebfa94cb0902bba904cffeb307304c8eef7e` printed "Automatic merge went well; stopped before committing as requested".

- `MERGE_HEAD` = `7503ebfa94cb0902bba904cffeb307304c8eef7e`; no unmerged paths.
- `git write-tree` = `0084f3d…`, the same as the merge-tree result.
- **Staged:** exactly the 6 paths below, each blob equal to `7503ebf`. `git diff --cached --check` is clean.
- **Not staged:** no file of #86, and none of the new evidence, report or AI-LOG files of this turn.

| Path | Status | Blob (index = `7503ebf`) |
| --- | --- | --- |
| `server/src/services/bookings-admin.js` | M | `eea92ad9345fe9fc006dbc4f86cf1fbd4a134fe9` |
| `server/test/R2-PO36-bookings-admin-legacy-extras.test.js` | A | `1b56245e56dd43b2a2d04eb297b282dd2e3fd10e` |
| `docs/brief/entries/pa4/2026-12-10T12-19-yen-bookings-admin-receive-integration.md` | A | as in target |
| `docs/brief/entries/pa4/2026-12-10T12-32-yen-bookings-admin-defensive-extras.md` | A | as in target |
| `docs/ai-log/entries/pa4/2026-12-10T12-23-yen-bookings-admin-receive-integration.md` | A | as in target |
| `docs/ai-log/entries/pa4/2026-12-10T12-47-yen-bookings-admin-defensive-extras.md` | A | as in target |

Nothing in Yến's four entry files needed attention, and none was edited. The merge root tree differs from the earlier test tree `60906d6`, as expected: that one had #86 and not the later record commits.

**The source in the merged tree** (`bookings-admin.js:267–274`):

- non-costume extras come from the accepted proposal;
- costume extras come from the latest stored request, using the shared `COSTUME_EXTRAS`;
- with no stored request, the proposal's extras are used;
- price, deposit, `makeupRequired`, headcount and milestones still come from the proposal.

## Checks run by the assistant (Claude Code) on the merged working tree

DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`.

- **Container:** it was *Exited* at the start. I started it for the checks and stopped it again at the end, with no other session.
- **Order:** everything ran one at a time, and Express or the mock was stopped before each reset.
- **Express:** random `JWT_SECRET` (and a random `VNP_HASH_SECRET` with `VNP_TMN_CODE=CONTRACTCHECK` for the PA4 runner, as CI does); gateway and SMTP empty; `APP_NOW=2026-10-23T14:00`; temp `UPLOAD_DIR`. No gateway or SMTP was contacted.
- **Software:** Chrome 158.0.8127.108 headless, Node v22.20.0, Nu 26.12.9 with OpenJDK 21.0.8 (already on disk).

| Check | Result |
| --- | --- |
| Targeted: `R2-PO36-bookings-admin-legacy-extras`, `R2-PO36-bookings-admin`, `integration-po36-admin-customer` | **19/19** TAP tests, exit 0 |
| Full server suite, `cd server && npm test` (sequential) | **652/652**, 84 suites, exit 0, 283 s. The 650 of before plus the 2 legacy tests |
| Full PA4 strict runner, `node --env-file-if-exists=server/.env checks/run-server-contract.mjs --output <temp>` | **exit 1: 13/14 files, 174/175 examples.** The one failure is `gallery.md:443` `GET /api/previews/ph-GS-1020-001`, the known binary-body example. It is not counted as a pass, and nothing was changed for it. `bookings-admin.md` 12/12, `conversations-admin.md` 8/8, `conversations-customer.md` 19/19, `staff-jobs.md` 52/52, `payments.md` 8/8 |
| PA3: one fresh mock on 3001, `node checks/run-mock-contract.mjs --base http://localhost:3001` | **162/162**, exit 0; mock stopped after |
| `vite build` to a temp folder | passed; the existing chunk-size warning |
| `o1-costume-booking.browser.mjs` (fresh seed, Express of this tree) | **13/13** (see below) |
| `npm run check` | passed |
| Whitespace | `git diff --cached --check` clean; no trailing whitespace in the new `.mjs`, `.json`, `.md`, `.txt` except the 3 rendered `.html.txt` files (line 12, the app's own markup), kept byte for byte to match `w3c.json` |
| `client/dist/` | the same 99 file hashes at the start and the end |

**About the PA4 count:** earlier reports wrote "175/176" for the same 13/14 result. This run's runner JSON has 175 examples in the 14 files, and 174 of them pass. I report the count of this run.

### Customer costume-only change through her UI, then Admin booking

What happened (`pr77-legacy-integration/results/`):

1. **Hoa's form:** she opened `/yeu-cau?conversationId=conv-offer-accepted`, signed in as Hoa. The form opened with the stored extras, `[Trang điểm]`.
2. **Her change, keys only:** she ticked **Thuê áo dài**, wrote a message, reached **Gửi yêu cầu** with Tab and pressed Enter. No other field was edited. The body her form sent is in `api/1-request-body.json`.
3. **Server state:** the stored request differs from the previous one only by `Thuê áo dài`. The same proposal stays `accepted`, and the conversation stays `Đã chốt lịch`.
4. **Thảo's booking:** at 1280 px, with keys, she chose Mai, Tuấn and Tuấn and pressed **Tạo booking**. GS-1025 was created with:
   - `extras` `[Trang điểm, Thuê áo dài]`, the accepted non-costume `Trang điểm` plus the latest costume;
   - price 1.800.000đ and deposit 540.000đ;
   - `makeupRequired` true, the milestones of the proposal and its headcount;
   - status `Chờ cọc 30%`.
5. **Other checks:** Nu found 0 errors in the 3 documents; there were no page exceptions and no other host.

**Limits of this path:**

- This path gives the same booking with or without the fix, because the production invalidation guarantees that the non-costume extras are unchanged. The fix itself is proven by the legacy regression, which builds historical rows. In the review it failed 0/2 without the fix, and now it passes in the targeted and full runs.
- The legacy fixtures are rebuilt data. Nothing here shows that a deployed database has such rows.
- The harness gives the first control of each sequence focus with `element.focus()`, then uses keys.

## Known limits on this tree

- **Admin focus is still lost:** after **Tạo booking** it is on `body`, recorded only. #86 is not merged, so the Admin focus results of the review do not apply here. That includes 335/335 on the test tree and the open F1, which Yến is fixing. I did not change Yến's source.
- **Not run:**
  - root `npm test`, and the client unit tests if any;
  - GitHub CI;
  - a screen reader, a person reading the Accessibility pane, other browsers.

## Not my checks

- **Codex:** verified the head and prepared the brief, and in the review turn checked source, blobs, JSON, hashes and `npm run check`.
- **Vy:** 11/11 in review #84 on `a8f6a80`.
- **GitHub CI on `aeffe7c`:** server 650/650, gates SUCCESS, PA4 13/14 with the binary gallery example. That is the old head, without O1 and without #77.
- **My earlier review counts** (19/19, 0/2 control, contracts 12/8/19, the O1 run on `60906d6`) belong to the test tree with #86. The counts above are new runs on this tree.

## Handover (stopped before commit)

| State | Value |
| --- | --- |
| HEAD | `09ed9cf…` |
| `MERGE_HEAD` | `7503ebf…` |
| Unmerged paths | none |
| Index | the 6 paths above (tree `0084f3d…`) |
| Untracked, not staged | `client/dist/`, `checks/pr77-legacy-integration/`, this report, the AI-LOG entry `docs/ai-log/entries/pa4/2026-12-10T22-11-hang-integrate-admin-legacy-extras-pr77.md` |

Proposed groups for Codex, after review:

1. **Merge commit:** the index as it is. `git commit -m "Merge the legacy extras fix for Admin booking creation (#77)"` (ASCII), with `npm run check` first.
2. **Integration evidence and report:** `checks/pr77-legacy-integration/` and `checks/pr77-legacy-extras-integration-20261210.md`, for example "Add the integration checks and evidence for the legacy extras merge".
3. **AI-LOG:** the entry above, for example "Record the legacy extras integration".

Pushing, PR updates and merging on GitHub are separate approvals and were not done.

## Codex review and merge commit — 10 December 2026, 22:15

Codex independently verified the6 staged paths, every index blob against target7503ebf, the absence of conflicts/unstaged source changes and the exact index tree0084f3d740b3669442ecd1ae4d12de9333008d5d. Recomputing merge-tree from09ed9cf and7503ebf returned that same tree. After npm run check and staged whitespace passed, Codex completed the authorised local merge with commit **4c67cfdc7daf1970aa6a1589cc0d381f1161ba99**, message Merge the legacy extras fix for Admin booking creation (#77). Both parents (09ed9cf,7503ebf), the unchanged reviewed root tree and removal of MERGE_HEAD were verified. No #86 source was included; its new target4d2495d still requires separate review/integration.

Codex parsed the retained full PA4 runner JSON: partial=false,14 runs,175 examples,174 passing and one failing gallery.md:443 GET preview with status200. The actual figure for this run is174/175, not the175/176 stated in older records. It counted the stored browser result13/13 and matched all3 HTML hashes to the local Nu manifest, whose messages array is empty. The18 evidence files include3 valid PNG signatures; all text is without CR bytes and trailing whitespace occurs only at line12 of3 rawHTML files. Those same3 HTML files lack final newlines: keep their exact bytes and manifests rather than normalising them. Current harness SHA-256 is7ccd544991de73d224a86ddeb1ca2e23a9f0e57409927e5a33706eca17a7aed7.

The server652/652, targeted19/19, PA3 execution, build and realUI executions above remain Claude's runs. Codex ran syntax/format/lint and Git checks and inspected the recorded artifacts; it did not rerun DB/browser/Nu/server/contract tests. The old CI650 onaeffe7c does not validate this merged head. The11/11 reported by Vy concerns the#77 target, in a review attached to the old#84 a8f6a80 head; it should not be read as11 tests of that old source tree itself. Admin focus remains a known limit because#86 is absent.

This dated update records the completed merge without rewriting the earlier uncommitted handover. Integration records and the Claude AI-LOG are separate commits. Push, PR updates, Draft changes and GitHub merge were not performed.
