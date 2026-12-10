# Integration of #86 (Admin focus guard): uncommitted merge

Brief: `docs/brief/entries/pa4/2026-12-10T22-41-hang-integrate-admin-focus-guard-pr86.md`, committed in `e593282`. Hằng approved the local merge of #86 at `4d2495db7b72b5b0a3cfca48e34e0bd27dafc151`. The merge is in the index and working tree, **not committed**, and nothing was pushed or changed on GitHub. The work was sequential in the main workspace. Evidence: [`pr86-focus-guard-integration/`](pr86-focus-guard-integration/README.md). Review: [`pr86-focus-guard-review-20261210.md`](pr86-focus-guard-review-20261210.md).

## Before the merge

| | Value |
| --- | --- |
| Branch | `hang/pa4-staff-gallery-api` |
| HEAD | `e593282756a648e17689f1c92d54fe67da0b9ef4`, tree `84299cbd71844ecd0dcbe46d094dc43620f417f2`. Baseline `39125cb` is its ancestor, and so is the #77 merge `4c67cfd` |
| Working copy | tracked files and index clean, no `MERGE_HEAD`, only `client/dist/` untracked |
| Target | #86 `yen/f4-conversations-admin` = `4d2495d…`, OPEN, Draft. `git ls-remote` and `gh pr view` both at this commit |
| Other processes | nothing listened on 3001/4173/5199/9333; the DB container was stopped |
| `client/dist/` | 99 files, hash of their hashes `437f8c4e…` |
| `git merge-tree --write-tree HEAD 4d2495d` | `0d745504e5d6f7d5bd503ab86cea74c75278ffed`, no conflict; it differs from HEAD in `BookingPanel.jsx` and `ConversationsPage.jsx` only |

## The merge and the index

`git merge --no-ff --no-commit 4d2495db7b72b5b0a3cfca48e34e0bd27dafc151` printed "Automatic merge went well; stopped before committing as requested".

| Check | Result |
| --- | --- |
| `MERGE_HEAD` | `4d2495db7b72b5b0a3cfca48e34e0bd27dafc151` |
| Unmerged paths | none |
| `git write-tree` | `0d745504…`, equal to the merge-tree result |
| Staged | M `client/src/pages/admin/BookingPanel.jsx`, blob `a8b65f4`; M `client/src/pages/admin/ConversationsPage.jsx`, blob `913f21a`. Both equal to the target and to the review tree `91f37b7` |
| Every other path | the same as HEAD: 0 other staged paths. The subtrees `server`, `docs/api`, `mock`, `client/src/pages/customer` and `client/src/components` are the same tree objects as HEAD |
| Product equivalence with the review tree | the subtrees `server`, `docs/api`, `mock` and `client` of the index are the same tree objects as in `91f37b7`. The root trees differ only by the later records |
| `git diff --cached --check` | clean |

#77 (`4c67cfd`) is an ancestor of HEAD, and its server files are unchanged. O1, the catalogue refresh, F5, the expiry fix, F9 and every record are untouched. None of the new files of this turn are staged.

## Checks run by the assistant (Claude Code) on the merged working tree

| Check | Result |
| --- | --- |
| `npm run check` | passed |
| `vite build` of the working tree to a temp folder | passed. It is **byte-identical** to the build of the review tree, with the same 0 differing file hashes. `index.html` SHA-256 `b86b3aa8…` |
| `--run guard` of the review harness (SHA-256 `052c1ecf…b33`, unchanged); fresh seed; Express started from the merged working tree's `server/` | **48/48** |
| Nu (local 26.12.9, OpenJDK 21.0.8) on the 8 new rendered documents | 0 errors, 0 warnings |
| `client/dist/` | the same 99 file hashes at the start and the end |

The eight cases were measured again on this tree, not copied from the review. Every POST answer was held at the **response stage** with CDP Fetch: Express returned **201** each time, and the answer was released unchanged (`probes/*-hold.json`).

| Case | Express | Focus after the answer |
| --- | --- | --- |
| Gửi đề xuất, 360, wait | 201 | chat log (AX log "Nội dung hội thoại"), on screen, not covered |
| Gửi đề xuất, 360, moved ("Li" in Tìm khách hàng during the hold, then "nh") | 201 | `#a1-search`, value `Linh` |
| Gửi đề xuất, 1280, wait | 201 | chat log, on screen, not covered |
| Gửi đề xuất, 1280, moved | 201 | `#a1-search`, value `Linh` |
| Tạo booking, 360, wait | 201 | **Xem booking** of GS-1025, on screen, not covered |
| Tạo booking, 360, moved | 201 | `#a1-search`, value `Linh`; GS-1026 linked in the API |
| Tạo booking, 1280, wait | 201 | **Xem booking** of GS-1027, on screen, not covered |
| Tạo booking, 1280, moved | 201 | `#a1-search`, value `Linh`; GS-1028 linked in the API |

Customer steps in the run (Hoa's invalidating request; the acceptances of Hoa, Linh, Bảo and Phúc) and Thảo's two setup proposals went through the API, not the customer UI.

### Environment

- **DB:** `127.0.0.1:55437/gradstudio_test`. The container `gradstudio-hang-pg17-test` was *Exited* at the start. I started it for this run and stopped it at the end, with no other session. There was one fresh seed, with Express stopped before it.
- **Express:** random `JWT_SECRET`; gateway and SMTP empty; `APP_NOW=2026-10-23T14:00`; temp `UPLOAD_DIR`.
- **Software:** Chrome 158.0.8127.108 headless and Node v22.20.0.
- **Cleanup:** Express, preview and Chrome are stopped, and the ports are free. The build and uploads are in the session scratchpad.

## Not rerun, and why

- **The four other browser runs:** `main`, `text-200`, `extra` and the original 335-check harness. The two incoming blobs and the whole client tree equal the review tree, and the build is byte-identical. Those results (49/49, 49/49, 29/29, 335/335, and Nu 51 documents with 0 errors) are from my review run on `91f37b7`, not from this tree.
- **The full server, PA3 and PA4 suites:** no server, contract or mock path changed. The counts full server 652/652, PA3 162/162 and PA4 strict exit 1 (13/14 files, 174/175, only the binary `gallery.md:443`) are from my #77 integration turn on the same server tree.
- **GitHub CI:** it needs a push, which is not approved. The CI 650/650 on `aeffe7c` predates #77 and #86.
- **Other people's checks:** Codex compared source, trees, JSON, the eight 201 holds, hashes and `npm run check`, without rerunning Express. Yến's eight cases were on the mock.

## Known limits (unchanged)

- **F2:** after a send, the focus target is the whole log, and wide screens show no status text.
- **F3, pre-existing:** after a refused or failed action, focus is on `body`. The guard does not fix this.
- **F4:** `onBooked()` is called inside the `try`.

These are non-blocking. AX data from CDP is not a screen reader or a person reading DevTools.

## Handover (stopped before commit)

| State | Value |
| --- | --- |
| HEAD | `e593282…` |
| `MERGE_HEAD` | `4d2495d…` |
| Unmerged paths | none |
| Index | the 2 Admin paths (tree `0d745504…`) |
| Untracked, not staged | `client/dist/`, `checks/pr86-focus-guard-integration/`, this report, `docs/ai-log/entries/pa4/2026-12-10T22-48-hang-integrate-admin-focus-guard-pr86.md` |

Groups for Codex:

1. **Merge commit:** the index as it is, "Merge the Admin focus guard for conversation actions (#86)".
2. **Integration evidence and report:** for example "Add the integration checks and evidence for the Admin focus guard merge".
3. **AI-LOG:** for example "Record the Admin focus guard integration".

Pushing, updating PR #84 or #86, changing Draft states and merging on GitHub each need their own approval.

## Codex review and merge commit — 10 December 2026, 22:50

Codex verified the2 staged paths and each index blob against target4d2495d and review tree91f37b7, with no conflicts or unstaged source changes. Recomputed merge-tree matched the index root0d745504e5d6f7d5bd503ab86cea74c75278ffed. The server, docs/api, mock and client subtree objects equal the reviewed product tree. After npm run check and staged whitespace passed, Codex completed the authorised local merge with **47d75bcc6fa86e5b0386f70fe89c17fb3e7fcb22**, message Merge the Admin focus guard for conversation actions (#86). Both parents (e593282,4d2495d), the exact reviewed index tree and removal of MERGE_HEAD were verified.

Codex counted the recorded48/48 checks and inspected all8 hold records: response-stage POST201, released through Fetch.continueResponse. All8 rendered HTML hashes match the Nu manifest with no messages. The44 evidence files include8 valid PNG signatures; text files contain no CR bytes, trailing whitespace is confined to line12 of8 raw HTML files, and those8 raw HTML files lack a final newline. Preserve those exact bytes/manifests. The current committed review harness still has SHA-256052c1ecf2ca404d5eb40cb05edd771eaa561b7a833974bf8d3a920e402152b33; the saved build index hash matches the review run. The full historical build-file comparison remains Claude's recorded check, not independently repeated by Codex.

Codex ran Git/tree/JSON/hash checks and npm run check; it did not repeat Express/browser/DB/Nu/build/server/contract execution. The current48/48 is Claude's actual merged-working-tree run. The broader browser counts remain from the trial-tree review, and652/652server,PA3162/162,PA4174/175 with binary443FAIL remain the previous#77 integration run on identical server/contract/mock paths. None is new GitHub CI. F2/F3/F4 and manual acceptance limits remain as documented.

The earlier uncommitted handover above is retained as history. Integration records and Claude's AI-LOG are separate commits. Push, PR edits, Draft changes and GitHub merge were not performed.
