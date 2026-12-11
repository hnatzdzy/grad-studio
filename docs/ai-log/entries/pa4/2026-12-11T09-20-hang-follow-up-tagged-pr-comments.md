### 2026-12-11 09:20 — Hằng — Follow up tagged PR comments and review requests

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-11T09-08-hang-follow-up-tagged-pr-comments.md`, committed in `2660b76`.
- **Targets (heads checked at the start and again right before each post):** #89 `8788605`, #90 `e63351b`, #77 `c0ce349`, #84 `7d945ff`, #86 `4d2495d`. Objects fetched by SHA; no checkout, worktree, reset, stash or local merge. Trial merges with `git merge-tree --write-tree` only.
- **Added (untracked, not staged):** `checks/tagged-pr-followup-20261211.md` and this entry. The two files modified by the earlier #90 turn were not touched.
- **Posted on GitHub (Vietnamese, as authorised; read back through the API, body equal to the prepared file, one new item per PR):**
  - #89 review COMMENT on `8788605`, tag @NhatVy177: https://github.com/NhatVy177/grad-studio/pull/89#pullrequestreview-6291826058
  - #90 review COMMENT on `e63351b`, tag @NhatVy177: https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6291827351
  - #77 review COMMENT on `c0ce349`, tag @liberosis121 @NhatVy177: https://github.com/NhatVy177/grad-studio/pull/77#pullrequestreview-6291827711
  - #84 comment, tag @NhatVy177: https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7607490632
  - #86 comment, tag @liberosis121: https://github.com/NhatVy177/grad-studio/pull/86#issuecomment-7607491095
  - No inline comment, approval, request for changes, thread resolution, PR edit, push or merge.
- **Findings:** #89, all four inline comments and review points 2–3 resolved. #90, all four earlier points resolved. #77 fix `8a4602e`: no blocking finding. One post-lock `realNow` drives both decision and UPDATE, shared helper unchanged, test unchanged after red `60f7b7b`. #86: already integrated by `47d75bc` on 10 December; only the reply was missing, now answered with the existing reports.
- **Checks run by the assistant:** `git diff`/`git log`/ancestry reads; `git merge-tree` confirming the merge commits `223c52f` and `83b01c3` equal their automatic trees; trial merges of #77, then #89, then #90 (and `main` `1ace55b`) into local HEAD, all without conflict; `git diff --check 7d945ff e63351b`; GitHub contents API for the #86 report URLs at `7d945ff`; CI logs read for runs `48606815527` (#89), `48695719227` (#90) and `48606320229` (#77). At handover: `npm run check` exit 0; the two new files have no whitespace errors and pass Prettier; `client/dist/` has the same 99 per-file SHA-256 values at the start and the end (same command); the two files modified by the #90 turn have unchanged SHA-256; HEAD still `2660b76`, nothing staged.
- **Read, not run by the assistant:** Vy's 308/308 (#89) and 57/57 replay; Yến's red 9/21, 41/41, 673/673 local and contracts; the 10 December Express guard 48/48 results for #86 (an earlier Claude turn). No server test, browser, smoke script, gateway or database was run: Docker Desktop was not running, and no finding needed a test.
- **Went wrong:** `jq` is not installed in Git Bash; the first summary command failed, and the comments were summarised with a small Node script instead. `TZ=Asia/Saigon date` in Git Bash printed UTC (02:19); the clock was read again in PowerShell with the `SE Asia Standard Time` zone (09:19) before naming files.
- **Rejected:** none.
