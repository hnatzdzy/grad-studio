# PA#2 — SELF_ASSESSMENT_REPORT

**Team:** 23120192 — Nguyễn Nhật Vy; 23120193 — Trần Kim Yến; 23120201 — Nguyễn Thị Trúc Hằng.

**Date:** 05/11/2026. **Proposed self-assessed total: 94/100** — to be revised after the team's manual checks (see `checks/README.md`). The assistant proposed it from the evidence; the team must read it and decide before submitting. It is not a lecturer mark.

The criteria below are those of the **updated PA#2 rubric** that Vy received on 05/11/2026 (design is the team's choice; static or React; criterion 1 = "Three linked screens that trace back to the GradStudio brief"). The Course-documents template was not available to the assistant, so the rows follow the rubric fields, not an official template.

| # | Rubric criterion | Maximum | Claimed | Evidence and reason |
| --- | --- | ---: | ---: | --- |
| 1 | Three linked screens that trace back to the GradStudio brief | 20 | 20 | [index.html](index.html), [studio.html](studio.html), [booking.html](booking.html); [docs/pa1](docs/pa1/README.md); [PROTOTYPE.md §3–4](PROTOTYPE.md) maps each page to its brief screen and lists all 11 "Fix these" items. [browser-results.json](checks/browser-results.json) clicks index → studio → booking at all three widths; every link target exists. Updated rubric: a difference from the brief's screens does not cost marks; the feature check against the brief is in PROTOTYPE.md §4 (all features of the three screens present, no "Fix these" problem left). |
| 2 | Responsive at 360, 768 and 1280 px | 25 | 25 | [screenshots/](screenshots/README.md) and [browser-results.json](checks/browser-results.json): viewport width matches, scroll-width check false, nothing past the right edge, no overflow masking, targets ≥ 44 px, text ≥ 16 px, long Vietnamese names wrap. The assistant looked at all nine final images; this found two flaws that the numeric checks had passed (footer brand squeezed at 768 px, clash table too narrow at 768 px) and both were fixed in `styles.css` (AI-LOG entry 08). Screens 1 and 3 go one → two/three columns; Screen 2 goes one column at 360/768 and three at 1280. |
| 3 | Semantic, valid HTML | 20 | 18 | [validator-*.txt](checks/README.md): official Nu local File upload, 0 errors, 0 warnings, hashes match the final files. [accessibility-*.json](checks/) and the browser report show landmarks, one h1, no skipped level, labels, alt. Vy uploaded all three pages to the public W3C checker on 05/11: 0 errors ([validator-*-public.png](checks/README.md)); `index.html` and `studio.html` changed afterwards and are being re-uploaded. Still held back until a person has opened the Accessibility pane. |
| 4 | Design you can check | 10 | 9 | [styles.css](styles.css): spacing tokens 4–64 px, plain CSS, no `!important`, body 16 px, one main action per page ([PROTOTYPE.md §6](PROTOTYPE.md)). [contrast-results.json](checks/contrast-results.json): every pair ≥ 4.5:1. The contrast script uses palette values, not DevTools colour-picker readings; the new illustrated hero was not re-measured pixel by pixel. |
| 5 | The brief and the rules file | 10 | 9 | [brief.md](brief.md) holds the real prompts and lecturer messages in order; [AGENTS.md](AGENTS.md) holds stack, spacing scale, breakpoints, semantic rules, never list, checks and now the brief's fix rules (commit `41c807e`). The first prompt of this round was short ("do everything"), and the detailed constraints came from the rules file rather than from the prompt. |
| 6 | AI-LOG.md | 10 | 8 | [AI-LOG.md](AI-LOG.md) entries 01–08 have tool, request, Changed, Rejected and checks. Entry 08 records four assistant mistakes with the check that caught each (screenshot of index-1280, screenshot of studio-1280, script timeout). All mistakes were found by the assistant; no student-caught mistake exists, so we do not claim the top band. |
| 7 | Commit history | 5 | 5 | `git log`: rules first (`41c807e`), then one commit per page, then the responsive fix, then evidence/docs. All commits use the existing identity `NhatVy177`; we do not attribute work to teammates who did not do it. Matches the 5-point band: rules file first, at least one commit per page, a responsive commit, messages say what changed. |
| | **Total** | **100** | **94** | **23120192-23120193-23120201_94.zip** |

## What we did not manage

- Public W3C upload of the final `index.html` and `studio.html` (the first public upload predates the Screen 1 restyle).
- Any check by a student: DevTools Accessibility pane, Console one-liners, keyboard walk-through, testing on a real phone, a classmate trying the pages.
- Keyboard-flow and Chrome/Edge link-click audit from the earlier draft were deleted with the old pages and **not** re-run for the new ones.
- Not wired (see [PROTOTYPE.md §5](PROTOTYPE.md)): chat, payment, booking creation, sign-in, reminders, 70% payment, gallery.
- No product-owner decision from the Facebook group is used; if the team relies on one it has to be cited.
- Not submitted. If a team member's checks disagree with the numbers here, change the score and the ZIP name must follow (`scripts/package_submission.py` takes the total from this table).
