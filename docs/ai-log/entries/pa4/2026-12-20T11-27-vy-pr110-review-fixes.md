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
- **Rejected:** _(Vy)_
- **Went wrong → caught by → told it:** _(Vy)_
- **Checks (by Claude Code):**
  - Read the database dump of the walk before changing the walk record: `pay-6` and the shoot job `Hoàn thành`.
  - `git branch -r --contains` for each undone commit: none on GitHub. `c46b48ce` and `078778be`, the redone ones, are on GitHub.
  - `git diff --stat dc46c1bb 1b1374c9 -- server client mock docs/api` plus the runners, the workflow and the package files: empty.
  - The CI log of run 50510875827: 810/810, "18/19 files passed; 1 failing example", `FAIL gallery.md:444`.
  - A temporary build of `AI-LOG.md` (thrown away) to find the new line of each explained id.
  - `npm run check` before each commit.
  - **Vy checked:** _(Vy)_
