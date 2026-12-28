### 2026-12-28 23:45 — Vy — PA#5 final evidence after #120

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Sonnet 5.6.
- **Request:** the [brief](../../../brief/entries/pa5/2026-12-28T23-24-vy-final-evidence-2.md) (`51ab43a5`): do the work that remains after #120 was merged. The work is on `vy/pa5-evidence-b`, from `main` `b51a254f`.
- **Changed:**
  - `14403892`, `BACKEND.md` §10: the two checks of #119 were run by Claude Code for Yến, not by Yến by hand. Hằng asked for this in the review of #120; #120 was merged without it.
  - `60318b91`, `HARNESS.md` §6: the row about #63 names Hằng instead of a pronoun.
  - `13282bd8`, `checks/`: the candidate A run on `b51a254f`, in `checks/history/` and `checks/gates-final.txt`.
  - `3bf91256`, `HARNESS.md` §3 and `SELF_ASSESSMENT_REPORT.md`: they point at the new candidate A.
- **Rejected:** none.
- **Went wrong → caught by → told it:** Claude Code wrote in `BACKEND.md` §10 that Yến had tried the two cases of #119 by hand (in fact Claude Code ran them for Yến) → caught by Hằng in the review of #120 → Hằng's inline comment on `BACKEND.md`; corrected in `14403892`.
- **Checks:**
  - By Claude Code, on 28 December, the commands of `HARNESS.md` §3 on a fresh clone of `b51a254f` (Docker `node:22`, PostgreSQL 17): format, lint, root 224/224, runner 7/7, mock contracts 162/162, client build, server 834/834, log check, harness check, secret scan and `git fsck` pass. PA#4 Express contracts **FAIL**: 215/216, only the JPEG body of `gallery.md:444`.
  - `npm run check` before the commits up to `60318b91`; the two commits after it ran the formatter only, and the full `npm run check` passed afterwards on the same files.
  - **Vy checked:** Vy agreed to the two proposed lines above and to the push; Vy reported no other check.
- **Not checked:** release B, the merge of this pull request; the review by another member; the eight HTTP cases on the head of this pull request.
- **Update (2026-12-29), which commits ran the formatter only:** the line in *Checks* that says "the two commits after it" is wrong. Three commits after `60318b91` ran the formatter only: `13282bd8`, `3bf91256` and `d9fb97dc`. The full `npm run check` ran before `22df9581` and passed on the same files. Claude Code wrote the wrong count; Hằng asked in the review of #121 for the two to be named, and Claude Code found the third while naming them.
