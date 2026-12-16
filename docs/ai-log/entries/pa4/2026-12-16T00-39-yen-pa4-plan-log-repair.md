### 2026-12-16 00:39 — Yến — Record the missing PR #99 entries for Yến

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (gpt-6.3-astra).
- **Request:** [Yến’s request to correct the record](../../../brief/entries/pa4/2026-12-16T00-36-yen-pa4-plan-log-repair.md) (`123d3218`), committed before adding the retrospective pair.
- **Changed:** Started from `17bf0fc3` on `vy/pa4-fix-plan`. Added [the original requests](../../../brief/entries/pa4/2026-12-16T00-37-yen-pa4-plan-e8013d6c-backfill.md) in `196b8d0c` and [the retrospective AI-LOG](2026-12-16T00-38-yen-pa4-plan-e8013d6c-backfill.md) in `ea2bb06b`, followed by this record. The four new files belong to Yến. The original plan commit `e8013d6c` and the later deadline change `92cb1c96` remain intact.
- **Rejected:** None. Yến requested recording the actual times and retaining the original history.
- **Went wrong → caught by → told it:** Hằng’s [review](https://github.com/hnatzdzy/grad-studio/pull/99#pullrequestreview-6355138531) identified the missing pair for the 15 December edit. Yến requested a dated correction following the example of PR #101. The gap and the original instructions are recorded in the retrospective pair.
- **Checks:** The assistant read the PR discussion and Git history, compared all four quoted messages with the session text, checked the links and headings, and ran `git diff --check` and `npm run check` before the first three commits. On this branch `npm run logs:check` flagged the pre-existing BOM in Vy’s 11 December 23:57 entry. A trial merge tree at `ea2bb06b` with main `c95af54c` was clean. Its check reported only the two out-of-date root documents pending V7. No rebuild was run. No manual check by Yến is claimed.
- **Not checked yet:** CI and Hằng’s independent review of the pushed head.
