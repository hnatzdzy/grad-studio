### 2026-12-20 11:27 — Vy — Act on Hằng's review of #110

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.5.
- **Request:** the [brief](../../../brief/entries/pa4/2026-12-20T11-16-vy-pr110-review-fixes.md) (`5de1fc57`). Act on [Hằng's review of #110](https://github.com/hnatzdzy/grad-studio/pull/110) at `1b1374c9` (four points) and her comment of 11:10, then test and push. The branch was first brought to her push `2c51b9e7`, which adds an Update line to her H1 entry.
- **Changed:**
  - **Point 3, the walk record.** `77a645e2` changes `checks/pa4-final-walk-20261219/README.md` to give GS-1024 at two moments: at 21:44 the shoot job was `Đang làm`; in the final read it is `Hoàn thành`, and the 70% attempt `pay-6` (VNPay, 21:45) is `Chờ thanh toán`. It also adds an Update line to the entry `2026-12-19T21-58-vy-pa4-final-walk.md`.
  - **Point 2, the history sentence.** `06e2f30e` limits "not split or rebuilt" in `checks/pa4-sar-final-20261219/README.md` to pushed history. It lists the three times commits were undone on a laptop before a push, each with its AI-LOG entry:
    - the late brief of 16 December;
    - the two fixes redone after their brief, on 16 December;
    - four commits on this branch on 20 December that removed a sentence from a brief entry, dropped with `git reset` when Vy said not to change committed entries. They were never pushed and are not named here by id.
  - **Point 1, the missing tree.** `0c887237` adds `9446da8b` to `explained-ids.json`: the V6 integration tree, local commit `b030bd37`, never pushed. It also moves five explained lines down by one, where Hằng's Update line puts them.
  - **Point 4, the SAR.** `22830179` brings `SELF_ASSESSMENT_REPORT.md` to the final head:
    - a new top paragraph: CI on `1b1374c9` (810/810, strict 18/19, `gallery.md:444`), and the code byte-identical to `dc46c1bb`, so its checks hold;
    - row 1 at 18/19 and line 444;
    - row 4 for the seed, row 5 for the token check on `dc46c1bb`;
    - every open item rewritten for the final walk and V7.

    Row 9 and its README numbers follow the rebuild below.
- **Rejected:** nothing.
- **Went wrong → caught by → told it:**
  - **A check run on a working copy.** On 19 December `ai-log-check.mjs` ran on a working copy, where the local tree `9446da8b` exists, so it missed that a fresh clone lacks it → caught by Hằng's review, run on a fresh clone → explained in `explained-ids.json`, and the README now says to run the script on a fresh clone of GitHub.
  - **An unpushed commit named in a new entry.** This entry names `b030bd37`, a commit never pushed → caught by the fresh-clone run of `ai-log-check.mjs` (1 unexplained id) → explained in `explained-ids.json` (`7f5d2680`).
  - **Only one moment of GS-1024.** The walk record gave GS-1024 only as it was at 21:44 → caught by Hằng comparing it with `db-after-walk.txt` → both moments given (`77a645e2`).
  - **A history sentence too broad.** "The history was not split or rebuilt" covered commits undone before a push → caught by Hằng's review → limited to pushed history, with the three local undos listed (`06e2f30e`).
  - **An out-of-date SAR.** The SAR still had the working version of 17 December, row 1 at 17/18 and line 443, and row 9 at 255 entries → caught by Hằng's review → brought to the final head (`22830179`, `7f5d2680`, `64d84f8a`).
- **Checks (by Claude Code):**
  - Read the database dump of the walk before changing the walk record: `pay-6` and the shoot job `Hoàn thành`.
  - `git branch -r --contains` for each undone commit: none on GitHub. `c46b48ce` and `078778be`, the redone ones, are on GitHub.
  - `git diff --stat dc46c1bb 1b1374c9 -- server client mock docs/api` plus the runners, the workflow and the package files: empty.
  - The CI log of run 50510875827: 810/810, "18/19 files passed; 1 failing example", `FAIL gallery.md:444`.
  - A temporary build of `AI-LOG.md` (thrown away) to find the new line of each explained id.
  - `npm run check` before each commit.
  - **Vy checked:** read the four changes (the walk record's two moments of GS-1024, the history sentence and its three local undos, `9446da8b` and `b030bd37` in `explained-ids.json`, the SAR updates) and agreed with them and with the proposed Rejected and Went wrong lines.
- **Update (2026-12-20 12:13):** after this entry was committed: `7f5d2680` explains `b030bd37` and gives row 9 the numbers of a fresh clone of GitHub with this branch fetched in (257 entries, 752 ids, 19 absent and explained, exit 0); `64d84f8a` gives row 10 the counts and both script logs of that run (1061 non-merge commits, 263 briefs). Checks: `npm run check`, `npm run logs:check`, root `npm test` 224/224; server tests not run again (no server, test, contract or seed file changed; CI runs them on push).
