### 2026-12-26 23:10 — Vy — Confirm the extension of the PA5 JPEG review decision and record it in KE-HOACH.md

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Sonnet 5.5.
- **Request:** the [brief](../../../brief/entries/pa5/2026-12-26T22-28-vy-jpeg-rule-extension.md) (`0856ebd1`). Vy asked the assistant to read the newest pull requests of Yến and Hằng and do what they ask of her. They are #116 and #117, each asking Vy to review; and Yến and Hằng ask Vy to confirm and record the extension of the JPEG decision. The assistant reviewed first and held back the team rule for Vy's own decision. Vy then gave the order of the steps (23:02).
- **Changed:**
  - No commit: Vy's confirmation on #116, [comment 8097283767](https://github.com/hnatzdzy/grad-studio/pull/116#issuecomment-8097283767), posted at 23:03:11 on 26 December 2026 (UTC+7), as the third confirmation after Yến and Hằng.
  - `36a594d7` — `docs/team/KE-HOACH.md`: a section *Extension of the PA5 JPEG review decision (26 December 2026)*, under the decision of 24 December. It widens the *Limits* to the pull requests that fix faults in the `final` build (#116, #117, one by Vy if there is one), the log rebuild that follows them and the final evidence PR after that. The cutoff of 22:00 on 30 December 2026, the only permitted mismatch (`gallery.md:444`), *Each PR, each HEAD* and "no approval, no permission to merge" are unchanged. The start is the later of the comment that links this commit and Vy's confirmation.
  - Not changed: code, tests, contract, seed, gate configuration, the earlier decision's text.
- **Rejected:** nothing.
- **Went wrong → caught by → told it:**
  - The first draft of the comment on #116 had two links to comments of Yến and Hằng with made-up ids. Caught by the assistant when it listed the real comment ids, before posting. The links in the posted comment are the real ones.
  - The first `gh pr comment` ran outside a repository and posted nothing. Caught by the assistant reading the empty output and listing the comments on #116, which showed none by Vy. It was run again with `-R hnatzdzy/grad-studio`.
- **Checks:**
  - By Claude Code:
    - The posted comment was read back and has all its lines.
    - `npm run check` exit 0 before each commit.
    - The scope in `KE-HOACH.md` is the one in Yến's proposal and Hằng's reply, with Vy's confirmation as the third.
  - **Vy checked:** Vy read the assistant's report on #116 and #117 and ordered the four steps. She has not yet read the section in `KE-HOACH.md`.
- **Update (2026-12-26 23:28), the rest of the ordered steps.**
  - **Start of the extension.** The comment on #116 that links `36a594d7` and names PR #118 is [comment 8097500589](https://github.com/hnatzdzy/grad-studio/pull/116#issuecomment-8097500589), created at 23:13:59 (UTC+7). That is the start, as it is later than Vy's confirmation of 23:03:11.
  - **Independent check.** Vy is not the author of #116 or #117. On the exact heads `a3611dd4c10a6f812982bf62b182797f35a94ed0` and `9322076b860068c1f67205d81bd7c037b4fd6f5c` the assistant checked, for Vy:
    - the four CI runs `51926298018`, `51926360274`, `51927219680` and `51927225387`: `gates` pass, `backend` FAIL, server 817/817 and 813/813, and the `pa4-contract-results` artifact of each (19 files, 216 examples, 215 pass, only `gallery.md:444`);
    - a rerun on Linux (Node 22.24, PostgreSQL 17): format, lint, build, root 224/224, runner 7/7, server 817/817 and 813/813, race tests 5/5 ten times in a row, `staff-jobs.test.js` 38/38;
    - the eight HTTP access cases on a server started from each head, with the image equal to the seed byte for byte (SHA-256 `f4cace54…c821f`).
  - **Approval and merge.** Vy approved #116 and #117 with these results written in the review, at 23:25 and 23:27. Merge commits: `2d90abc1` (#116) and `0e895924` (#117), at 23:27:05 and 23:27:13. Both are first-parent merge commits on `main`, in the order Vy gave.
  - **Not checked by anyone yet:** the ↻ button of the Conversations screen in a browser (#116 has no automated test for it) and the staff screen for the hand-off link.
  - **Left for Vy:** `main` is now ahead of tag `final` (`82d128b1`). The release steps in `HARNESS.md` (log rebuild, gates, a new `final`, the zip) must be done again, inside the cutoff of 22:00 on 30 December.
  - **Went wrong → caught by → told it.** The command that ran the eight HTTP cases was cut off while Claude Code was shutting down and left a PostgreSQL container running. Caught by the assistant listing containers when resuming. It was run again, and the containers and network of the review were removed.

