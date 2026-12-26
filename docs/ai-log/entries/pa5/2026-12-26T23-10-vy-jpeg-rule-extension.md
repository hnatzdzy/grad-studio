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
