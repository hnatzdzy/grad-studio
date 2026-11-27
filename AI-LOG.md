# AI-LOG

One file for the whole project. Each milestone has its own `## PA#n` heading. Add an entry **the same day** the work is done, in the same branch as the code (rules: `AGENTS.md` §8).

## Entry template

```markdown
### <YYYY-MM-DD> — <name> — <task>

- **Who / Tool:** <member> · <tool and model, e.g. Claude Code (Claude Opus 5.5)> — or `Tool: none`
- **Request:** "<what was asked, verbatim>" — or see brief.md § <section>
- **Changed:** <files> · commit <short id>
- **Rejected:** <what the assistant proposed that we did not keep, and why> — or "nothing"
- **Went wrong → caught by → told it:** <the mistake> → <the check: a width, W3C, Accessibility pane, test name, mock mode, curl> → <what we asked it to do instead> — or "nothing went wrong"
- **Checks:** assistant ran <…>; <member> checked <…>
- **Not checked yet:** <…>
```

## PA#2 — Responsive prototype

Entries 01–07 were written for the earlier draft; see entry 08 for the re-base on the GradStudio brief. Dates use Asia/Ho_Chi_Minh. Tool: OpenAI Codex in the existing local repository. Entries are written during work. Assistant checks below are not represented as checks personally performed by the students.

### 01 — Read brief, preserve PA#1, establish rules (04/11/2026)

- Request: the original user request in `brief.md`; read the revised PA#1 folder and rubric, then implement PA#2.
- Inputs: rubric PDF, all existing Markdown, three main screenshots and supplemental admin screenshots.
- Changed: added team rules and the verbatim brief before page implementation; copied the current PA#1 screens for traceability. Chose a static post-agreement admin state to preserve the prerequisite for creating a booking without JavaScript.
- Rejected: no user rejection at this point. Do not invent lecturer comments, classmate tests or student edits.
- Check: read all seven rubric criteria. Initial PDF extraction failed because Windows used cp1252; reran Python with UTF-8 successfully. No website validation claimed at this stage.
- Authorship: retain the repository's existing Git identity (`NhatVy177`, `vynhat2k5@gmail.com`). Code and documentation in this milestone are assistant-authored under the user's task; no work is attributed to the other two members without evidence.

### 02 — Screen 1: services and customer chat (04/11/2026)

- Tool/request: Codex; implement the first PA#1 screen as `index.html` under the original brief and team rules.
- Changed: local stock photos from the PA#1 source list; cream/brown visual system; hero, package cards, sample conversation and relative link to `scheduling.html`. Added a deliberately long Vietnamese package title to test wrapping. Replaced runtime chat composition with a readable sample and explicit role transition.
- Rejected: no student rejection received. Removed no existing PA#1 files.
- Check at this point: image downloads completed, page markup and headings reviewed by the assistant. Browser evidence and W3C results will be recorded after all destination pages exist.

### 03 — Screen 2: resource conflict and booking (04/11/2026)

- Tool/request: Codex; implement PA#1 admin screen and the supplemental approved-time form.
- Changed: `scheduling.html` uses the already-agreed 14:00 state, preserves the 09:00 conflict and Linh's actual agreement, and submits a native GET form to `appointment.html`. Read-only sample fields avoid suggesting edits are saved. A semantic resource table replaces the dense timeline; other sample conversations remain available in a native details disclosure.
- Rejected: the JavaScript state machine, auto-redirect and fixed-height nested scroll areas were intentionally not carried over; these are assistant implementation choices, not claimed user corrections.
- Check at this point: source review confirms visible labels, native form action and no scripts. The booking stays pending deposit. Full browser checks follow the third page.

### 04 — Screen 3: appointment and deposit (04/11/2026)

- Tool/request: Codex; implement PA#1 customer's appointment screen in static HTML.
- Changed: `appointment.html` preserves the week, crossed-out initial hour, separate makeup/shoot times, booking ID and cost breakdown. A native details control reveals deposit information. Payment is explicitly unavailable in this static milestone, and the booking never falsely becomes confirmed. The status counts are readable text; the decorative map is replaced by studio information.
- Rejected: no student correction received so far. The simulated successful charge and fake directions link are excluded and will be listed in PROTOTYPE.md.
- Check at this point: source review of totals and state consistency; all three flow destinations now exist. Starting browser and W3C checks next.

### 05 — Responsive and visual review, real corrections (04/11/2026)

- Tool/request: Codex + Python Playwright + installed Chrome; run the rubric's checks with JavaScript disabled at all three widths. User follow-up authorizes the assistant's CSS choice and supplies the lecturer's exact feedback, now preserved in `brief.md`.
- First measured result: nine runs had matching viewport widths, no horizontal scroll, no elements past the right edge and no targets below 44 px. Main-flow anchor/form/disclosure clicks worked at all widths. The initial audit's overall result was a failure because the test incorrectly counted Chrome's default overflow on replaced images/inputs as layout masking; see `checks/first-browser-audit.json`. The CSS itself contained no overflow masking.
- Changed after assistant visual review: `checks/before-index-768.png` shows the long package heading squeezed into a three-column tablet card. Changed tablet services to two columns, with the third card across the row, and kept three columns for desktop. `checks/before-scheduling-1280.png` shows uneven Vietnamese accented glyph spacing in the system serif fallback. Replaced heading fonts with local, licensed Playfair Display and slightly increased heading line-height. Restored desktop header order to brand → navigation → account.
- Changed in test tooling: a shrinking `details:not([open])` locator list timed out after the first disclosure opened; changed to the stable `details > summary` list. Excluded native replaced controls/images from the wrapper-overflow heuristic, while retaining the actual edge checks and CSS inspection. Blur the focused input before screenshots and wait for local fonts. These are assistant test bugs, not website bugs or student corrections.
- Rejected: assistant's first tablet card layout and system-serif choice, on screenshot evidence. No claim that the user personally performed these checks or requested these exact fixes.
- Validation in progress: public W3C Nu returned HTTP 403/Cloudflare. The official standalone Nu release `26.11.3 (93ef029)` reported an empty message list for all three pages before the responsive refinement. Save new results against the final files; do not call the public W3C upload successful.

### 06 — Final validation and submission preparation (04/11/2026)

- Tool/request: Codex, Chrome/Playwright, official Nu 26.11.3, Python; complete the checks and hand-in contents requested in the original brief.
- Changed: regenerated the nine screenshots after the CSS/font correction. All nine browser runs pass; relative main-flow clicks and native disclosures work without JavaScript. Read actual accessibility trees and checked visual screenshots. Saved genuine local Nu File upload UI screenshots/text plus JSON receipts tied to final file hashes: 0 errors and 0 warnings on all three pages. Contrast calculations pass all text pairs.
- Rejected: treating HTTP 403 as a validation result; treating an older public mirror's result as the current official checker; treating an automated test as student review; reporting a successful deposit without a payment system. All limits are explicit in `checks/README.md`.
- Changed: completed six PROTOTYPE sections, recorded lecturer feedback and scope priorities, preserved PA#1 sources, and drafted seven evidence-based self-assessment rows totaling 94/100. The official Classroom template was not supplied, so the report follows the rubric fields without claiming to reproduce it.
- Check: `checks/browser-results.json`, `checks/accessibility-*.json`, `checks/contrast-results.json`, `checks/validator-*.txt/.png/.json`; source hash checks prevent packaging stale evidence. ZIP packaging checks the seven scores, all required files, screenshot widths, PA#1 byte equality, `.git` inclusion, archive CRC and every archived file's hash.
- Human review: user supplied real lecturer feedback and delegated the CSS choice. No further student browser test, rejection or personal correction has been reported; do not infer one. Submission and remote push have not been performed.

### 07 — User requests a closer audit and explanation of 94/100 (04/11/2026)

- Tool/request: Codex; user asks to continue, explain the proposed 94/100 and check carefully. Exact follow-up is in `brief.md`.
- Reassessment question: the first proposed total included conservative deductions that may not correspond to an explicit rubric requirement (independent Classroom-baseline verification and the assistant selecting CSS after user delegation). Re-read the rubric and score only the stated criteria; do not raise marks merely because the user asks why.
- Checks now being added: actual keyboard-only main flow, native disclosures, clicking every page link in Chrome and Edge, offline asset loading without DOM changes, computed text/focus contrast and disabled-payment appearance. Preserve before-fix evidence for any actual issue found.
- Actual issues found in the deeper audit: the hero CTA uses the generic brown focus outline, whose contrast against the conservative brightest hero background is only 1.27:1; the disabled payment button still matches `.button:hover` and adopts active-button colors. Both are presentation/state feedback defects, not a real charge or broken main-flow navigation. Their measured before state is retained in `checks/interaction-before.json` and `checks/focus-interaction-before.png`.
- Test-tool correction: reveal the skip link with Tab before clicking it; explicitly wait for native navigation after keyboard Enter. A test that clicks an offscreen skip link or reads a page during navigation is invalid evidence. Completed reports have `completed: true`.
- Changed in commit `bc1ec36`: scope a gold focus outline to the hero-copy controls and exclude disabled buttons from hover rules. Actual completed after-check: `checks/interaction-results.json`, 18 page runs, 186 actual link clicks, six keyboard flows, zero failures in Chrome/Edge at all three widths. Focus contrast rises to 4.57:1; disabled payment styling is stable. The original nine-width screenshot/geometry runs also pass again. HTML bytes are unchanged, so earlier Nu receipts remain valid against their hashes.
- Reassessed total: 98/100, with the old 94 preserved in history. Criterion 1: 19→20 (no extra Classroom-access requirement); criterion 3: 18→19 (no observed semantic defect, retain a point for missing public W3C result); criterion 5: 9→10 (full real brief/rules and delegated CSS choice); criterion 6: 8→9 (specific before/fix/after evidence following the real user audit request). Remaining limits and the fact that this is an assistant estimate are explicit. No student-performed test or lecturer mark is fabricated.
- Packaging follow-up: the packager now refuses incomplete/stale Chrome/Edge interaction evidence. Added a separate ZIP extraction audit that checks Git integrity/HEAD and the main flow from the extracted files at all three widths.


### 08 — Re-base on the GradStudio brief (05/11/2026)

Entries 01–07 above were written for the earlier draft (files `scheduling.html`, `appointment.html`; tool OpenAI Codex). From here the tool is **Claude Code** (Claude Sonnet 5.5) in the same repository.

- Request: user pasted the lecturer's message (GradStudio is the final project; pages are `index.html`, `studio.html`, `booking.html`; brief lists fixes; deadline 11/11/2026 22:00) and asked to do everything needed for PA#2. Exact text in `brief.md`.
- Inputs: `GradStudio-final-project-brief.pdf` (text extracted with pypdf; the four screen images from pages 4–6 extracted and viewed), the old rubric PDF, all pages, CSS, scripts and docs.
- Changed: renamed the two pages with `git mv`; replaced the stock photos of real people with four own SVG illustrations and deleted the JPGs; added a disabled chat composer with a note on Screens 1 and 2; replaced the deposit `details` by a disabled *Thanh toán cọc 30%* button with a visible note; standard status names; role handoff in words; resource calendar now a table with the words Trùng lịch / Không trùng; service names and prices from the brief; reworded the process step that promised to hold the slot. Copied the brief's four screen images into `docs/pa1/` without touching the existing PA#1 files.
- Rejected: keeping the earlier deposit disclosure (the brief asks for a disabled button); keeping the stock photos with a source note (the brief lists them as a defect and rights of the people pictured are unchecked); keeping a footer labelled "Ba màn của luồng đặt lịch" (reads as demo navigation) — replaced by role-labelled links. No rejection by a student is claimed.
- Mistakes the assistant made and how they were caught:
  1. A heredoc Python edit failed with a shell quoting error; the edits were redone from a script file. Check: the command's error output.
  2. First 1280 px screenshot of `index.html`: the second button inside the chat card (*Mở cuộc trò chuyện của Linh*) was white text on a white background because `.hero .button-secondary` styles apply inside the chat card. Caught by looking at `screenshots/index-1280.png`; fixed with `.hero .chat .button-secondary` in `styles.css`.
  3. Same screenshot of `studio.html`: the new three-column clash table was squeezed into a narrow column. Changed the 1100 px grid to .8fr / 1.5fr / 1.3fr. Caught by looking at the screenshot, not by the numeric checks, which passed.
  4. `scripts/check_browser.py` timed out clicking the label of a disabled textarea; the test now only clicks labels of enabled fields (disabled fields cannot take focus by design).
  5. Looking at the six remaining screenshots: at 768 px the footer brand was squeezed into a narrow column ("G St raud d io") and the clash table at 768 px broke "Makeup" mid-word. The numeric checks had passed. Fixed in `styles.css`: the two-column footer starts at 1100 px, and Screen 2 stays one column at 768 px with a two-column form. Re-ran `check_browser.py` (9/9) and looked at studio-768 again.
- Checks run after the changes (assistant, not students): `scripts/check_browser.py` — 9/9 page runs pass, flow index → studio → booking and the disabled payment note pass; `scripts/check_contrast.py` — all pairs ≥ 4.5:1; official Nu 26.11.3 local File upload — 0 errors, 0 warnings on all three pages.
- Removed because they no longer describe the pages: the Chrome/Edge interaction audit, the old public-W3C attempt records, and the old per-page validator and accessibility files for the previous file names. They remain in Git history. Their claims (186 link clicks, keyboard flows, disabled-hover fix) are **not** repeated for the new pages.
- Not done: no student testing, no public W3C upload, no keyboard-flow re-run, no submission. The updated rubric for PA#2 was not provided to the assistant; the criteria in the self-assessment are those of the rubric PDF in the repository.


### 09 — Student review of Screen 1, public W3C upload, restyle (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Requests from Vy, verbatim in `brief.md`.
- Student checks (done by Vy, not the assistant): uploaded `index.html`, `studio.html` and `booking.html` to the public https://validator.w3.org/nu/ by File upload and sent the three screenshots: "Document checking completed. No errors or warnings to show." on all three (`checks/validator-*-public.png`, vnu 26.11.4/26.11.5).
- Student review that found a problem: Vy opened `index.html` and wrote "ê sao cái index.html xấu z, đâu giống cái t làm đâu m … cái t làm cái đoạn chat đó hiện lên mà, rồi khung ảnh này kia cũng k hợp lí nữa" (the page does not look like the team's design; the chat should look like the PA#1 widget; the image frames do not make sense). The assistant's SVG illustrations and plain chat card from entry 08 were the cause.
- What Vy decided (answers to the assistant's questions): licensed photos with no visible faces, shown before use; chat restyled like the PA#1 widget; message boxes `readonly` and Makeup as text so labels focus their fields.
- Rejected: going back to the floating chat and the photos of people from PA#1 — both are on the brief's "Fix these" list, which the lecturer, not the product owners, decides. Rejected also Unsplash search (API now needs a key) and Openverse (rate-limited); used the Wikimedia Commons API instead and looked at every candidate before choosing (two contact sheets, 38 photos; several had clear faces and were dropped).
- Changed: `index.html` (dark header, photo hero, chat widget, photo cards, credit line), `styles.css`, four JPEGs in `assets/` with source table in `assets/README.md`, SVGs deleted; `studio.html` readonly textarea, Makeup as text.
- Mistakes caught after the change, and by which check:
  1. `screenshots/index-768.png`: the *Chat với studio* button showed dark brown text on a dark background. Cause: `.hero .button-secondary:not(:disabled):hover` set only the background, so the generic hover colour applied; the screenshot caught it because the test's mouse was resting on the button. This defect already existed in the earlier draft. Fixed by adding `color: #fff`.
  2. `screenshots/studio-360.png`: the new *Makeup: đã chọn* line kept the old flex class and split into two columns. Fixed by using a plain paragraph.
- Checks re-run (assistant): `check_browser.py` 9/9 pass; local Nu 0 errors on all three pages; contrast script pass. The public W3C screenshots for `index.html` and `studio.html` are now out of date until Vy uploads them again.


### 10 — Collapsible chat, questions about PA#1 photos and Figma export (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Request from Vy, verbatim in `brief.md`: reuse the exact PA#1 photos with sources in PROTOTYPE.md, make the chat box open/close like the PA#1 popup, and whether a Figma HTML export would help.
- Not changed (advice given, Vy to decide): reusing the PA#1 Unsplash photos of people. The brief says the lecturer read our own source list and still listed the photos as a defect, so a source line alone would probably not count as fixed; suggested asking the lecturer if Vy wants them. Figma HTML export not needed: such exports usually depend on JavaScript, which this milestone forbids, and the brief says the screens are a design to improve, not to copy.
- Changed: chat on `index.html` wrapped in `<details open>` with a summary header showing *Thu nhỏ* / *Mở chat*; handoff link kept outside so it never disappears; CSS fade-in with a reduced-motion guard.
- Mistake caught: the local Nu checker gave a warning "Section lacks heading" because the chat title moved from an `h2` into the summary (a heading inside a summary would lose its heading role). Changed the chat `section` to `div role="region" aria-labelledby="chat-title"`; Nu then 0 errors, 0 warnings.
- Checks (assistant): `check_browser.py` 9/9 pass (it also clicks the summary, i.e. measures the closed state); extra screenshots of the open and closed chat at 1280 and 360 px with JavaScript off; local Nu 0/0 on all pages. `index.html` needs a fresh public W3C upload by Vy.


### 11 — Screen 1 rebuilt to match the PA#1 prototype (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Student review by Vy, verbatim in `brief.md`: the hero photo is too dark; the type, position and size of the chat box are completely different from the team's prototype (screenshot of the Figma prototype attached).
- What the assistant did: downloaded the prototype's public CSS/JS bundle and read the real values (Be Vietnam Pro + Playfair Display, colours `#2b2118/#faf6f0/#f1e8dc/#c9a46a/#8e6126`, h1 84 px, chat 380×520 px fixed at right/bottom 32 px, beige header, 18 px name, topic pill, overlay `from #2b2118 via 75% to 5%`). Rebuilt the header (transparent over the photo), hero, trust line, scroll cue and chat card with those values. Chose a brighter CC0 studio photo without people after another contact sheet (77 Commons photos looked at).
- Kept different on purpose (rules, not taste): chat in its own grid column instead of `position: fixed` over the page; natural height instead of fixed 520 px with inner scroll; text ≥ 16 px instead of 12–14 px; visible label inside the message box instead of a placeholder.
- Mistakes caught and fixed:
  1. Screenshot `index-1280.png` was 1394 px wide: real horizontal overflow from a visually hidden span ("Thu nhỏ khung chat") whose text overflowed its 1 px box. `check_browser.py` had passed because it measured before the 0.6 s chat animation ended. Removed the hidden spans (summary got an `aria-label`) and made the test wait 1 s.
  2. `check_contrast.py`: the prototype's caramel `#8e6126` on beige `#f1e8dc` is 4.45:1. Kept `#83551f`.
  3. New `check_hero_contrast.py` (real pixels behind each text): 2 failures at 1280 px (4.0:1, 4.37:1). Darkened the overlay behind the text column; all 34 pass, lowest 5.06:1. First version of this script hung because `add_style_tag` needs JavaScript; it now appends the test rule when `styles.css` is loaded.
- Checks (assistant): browser 9/9, palette contrast pass, hero pixel contrast pass, local Nu 0/0 on all pages. `index.html` needs a new public W3C upload by Vy.


### 12 — Sections below the hero follow the PA#1 prototype (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Vy: "mình chưa thấy giao diện oke, có mấy mục hiển thị bị dư thừa, k thể làm như prototype được ạ". The assistant listed which extra items are required by the brief (role handoff, disabled-action note) and which are optional, and asked; Vy chose only "Làm phần dưới hero giống prototype".
- Changed: read the prototype bundle's section components (services card, process, yearbook, CTA) and rebuilt them in static HTML/CSS in `index.html`/`styles.css`. Not carried over: gallery and faces grid (identifiable people, JavaScript physics/hover effects). Reworded the prototype's step "Chốt lịch … giữ lịch cho bạn", which is exactly the brief's "promises too early" defect.
- Mistake caught: `check_browser.py` flagged `overflowMasking` on the four process icons — browsers give inline `svg` `overflow: hidden` by default. Set `overflow: visible` on `.process-icon`; 9/9 pass.
- Checks (assistant): browser 9/9, palette contrast, hero pixel contrast (34/34, lowest 5.06:1), local Nu 0/0 on all three pages. The items Vy did not select (handoff box, timestamps, footer role links, credit line) are unchanged.


### 13 — Hero and chat matched to the prototype frame (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Vy put a prototype screenshot next to ours: type, sizes and the chat position differ; "form mình là góc phải như vậy". (Vy labelled the two images the other way round; the one with Màn 1/2/3 and photos of people is the prototype.)
- Asked Vy one question: small labels at prototype sizes (12–14 px) or ≥16 px. Vy chose "Giữ tối thiểu 16 px".
- Changed: index header and hero use the prototype frame (1440 px, 64 px gutter); chat sits 32 px from the right and bottom of the first screen like the prototype's widget, but scrolls with the page; chat body min-height so the input sits at the bottom (no fixed height, no inner scroll); timestamps show only the time; the separate handoff box became one link line inside the chat card ("Nhân viên studio: mở chat này"); heading letter-spacing -0.025em as in the prototype so "theo cách của bạn" stays on one line.
- Mistakes caught: Vy saw "Cuộn xuống" overlapping the trust line in our page — fixed with bottom space under the hero text. Assistant screenshots at 1536×790 and 1100×800 showed the heading wrapping "bạn" alone and the handoff link wrapping — fixed. `check_hero_contrast.py` then failed the gold eyebrow at 1280 px (3.4:1, over the bright softbox); overlay kept at 92% to 55% of the width; now lowest 4.99:1.
- Checks (assistant): browser 9/9, hero pixel contrast 34/34, palette contrast, local Nu 0/0. `check_browser.py` now clicks the new handoff link name.


### 14 — Updated rubric and assignment (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Vy pasted the lecturer's announcement and the updated assignment, and attached the updated rubric PDF.
- Read: the rubric now lets the team choose design and file names, allows React (with `dist/`), renames PROTOTYPE.md §4 to "Your design choices", and makes criterion 1 a feature check against the brief plus "no Fix these problem". Static pages are marked as before; deadline unchanged (11/11/2026 22:00); `docs/pa1/` is no longer in the hand-in list (kept anyway).
- Decided (assistant recommendation, Vy had already said to keep going static): stay with static HTML + plain CSS; no React.
- Changed: PROTOTYPE.md intro and §4 heading with a feature check per screen; SELF_ASSESSMENT criterion names and two rows re-read against the new bands (criterion 1: 19 → 20 because a difference from the brief no longer costs marks; criterion 7: 4 → 5, the history matches the 5-point band); AGENTS.md first paragraph; brief.md holds both lecturer texts verbatim.
- Not done: the updated rubric PDF is only in the chat, not in the repository; Vy should save it next to the old one. Criterion 3/4/6 rows still wait for Vy's public W3C re-upload, Accessibility pane and colour-picker checks.


### 15 — Gallery and customer sections from the prototype (05/11/2026)

- Tool: Claude Code (Claude Opus 5.5). Vy: "làm luôn đi m, làm sao mà nó giống với prototype nhất có thể, nma k được vi phạm các mức bên rubic. Và nói rõ t những thứ mà m k thể làm giống prototype chỉ do k thỏa rubic".
- Changed: read the prototype's gallery data (12 photos, 6 categories, 380 px active slice, dark #1E1712) and customer section. Built *Thư viện ảnh* (six licensed photos, CSS-only hover expansion on desktop, grid with captions on phone/tablet) and *Khách hàng* (three sample reviews, initials, long Vietnamese class name as a wrap test) before the existing *Ngày ra trường chỉ có một lần* band. Added two CC0 photos (bouquet held in hands, campus with one distant person) after looking at them at full size.
- Rejected: the category filter pills (would be buttons that do nothing without JavaScript), auto-play and the faces grid (identifiable people, JavaScript). Rejected the heading "đã chụp tại GradStudio" for stock photos — misleading.
- Mistakes caught: (1) `screenshots/index-1280.png` showed every gallery caption half visible: the screenshot was taken during the CSS opacity/filter transition. Removed those two transitions (kept the width transition) and made `check_browser.py` move the mouse away and wait before screenshots. (2) `screenshots/index-768.png`: captions of the first row were drawn over the second row because images were forced to 100% height outside the desktop strip; the 100% height now applies only at 1100 px and up. (3) A big empty band between the reviews and the CTA; removed the reviews section's bottom padding.
- Checks (assistant): browser 9/9, hover measured (hovered slice 580 px, others 116 px), palette and hero pixel contrast pass, local Nu 0/0 on all three pages.


### 16 — Hover effects and faces grid like the prototype (08/11/2026)

- Tool: Claude Code (Claude Sonnet 5.5). Vy: the hover effects differ from the prototype, and the customer section in the prototype is a photo grid, not reviews; asked whether effects affect the score and to fix them if not.
- Read: the prototype bundle (ServiceCard and faces components). Service card: hover lifts 6 px with a shadow, image zooms 1.05, arrow shifts. Faces: 8×5 tiles of 56 px, dimmed (opacity .6, grayscale, sepia), tile under the cursor scales 3× with a push-away effect computed in JavaScript, click opens a viewer.
- Changed: removed the three invented reviews. Added the card hover effects and a 40-tile grid in CSS only (hovered tile 2.6×, its neighbours 1.6×, per-tile crops with object-view-box, edge tiles grow inward). Effects apply only to hover-capable pointers and not under prefers-reduced-motion. Rejected: push-away physics and the click viewer (JavaScript); the section heading (no faces, and the photos are stock).
- Mistakes caught by the checks: (1) overflow:hidden on the zoomed card image was flagged as overflow masking, replaced by clip-path; (2) first version cropped tiles by scaling the images, which pushed them past the left edge at 360 px; replaced by object-view-box, no scaling at rest.
- Checks (assistant): browser 9/9 with no failures, hovered tile measured at scale 2.6 (neighbours 1.6), palette and hero pixel contrast pass, local Nu 0/0 on all three pages.


### 17 — Polaroid pile, footer, chat link (08/11/2026)

- Tool: Claude Code (Claude Sonnet 5.5). Vy asked: why the yearbook photos do not fall like the prototype, choose photos that satisfy the lecturer, fix the odd footer, drop the "Nhân viên studio: mở chat này" link under the chat.
- Changed: the three polaroids became a pile of 12 tilted polaroids (6 licensed photos whole, 6 crops of them) in a 3-column grid (4 from 768 px) that drop into place as the section scrolls into view (CSS scroll-driven animation, only where supported and motion is allowed; otherwise they simply sit there). The prototype's drag-and-drop needs JavaScript and is not carried over. The students' photos in the prototype are identifiable people, so they stay out (brief "Fix these"). Footer: brand and the three role links on one row, the photo credits in a full-width row under a rule, no gap between the dark call-to-action and the footer. Removed the chat link; the studio page is reached from the footer link "Admin: Tư vấn & xếp lịch", and check_browser.py follows that link.
- Checks (assistant): browser 9/9 with no failures, local Nu 0/0, palette and hero contrast pass.


### 18 — Chat bubble, polaroid physics, footer, booking page (08/11/2026)

- Tool: Claude Code (Claude Sonnet 5.5). Vy asked: collapsed chat like the prototype's round bubble but without covering content; remove the extra chat link and the cramped note; polaroids should fall and be draggable; footer like the prototype; why the booking page differs (fonts, right-hand card) and what is due to the lecturer.
- Read: the rubric says static pages may add "a little" JavaScript if every page still shows all content with it off. Decided (assistant): add one small `app.js` that only drops the polaroids in and lets a mouse drag them; AGENTS.md rule changed from "no JavaScript" to "nothing depends on JavaScript". Rejected: scroll-driven CSS only (Vy saw no falling), a floating bubble (brief), the prototype's student photos (identifiable), footer links with no page.
- Changed: `index.html` (bubble icon in the chat summary, hint line, polaroids, footer, removed two lines), `app.js` (new), `styles.css`, `booking.html` (right-hand card rows as in the prototype, shorter payment note, map drawing), `scripts/check_browser.py` (allows only `app.js`, flow uses the footer link), `scripts/check_enhancement.py` (new, JavaScript on), PROTOTYPE.md §4 rows, AGENTS.md.
- Mistakes caught by the checks: the bubble's SVG had default `overflow: hidden` (flagged as masking), the script counter in `check_browser.py` rejected the first allowed script, my edit script did not match CRLF text in `booking.html`, and the first payment-note rewrite dropped the words the flow test looks for.
- Checks (assistant): browser 9/9 with JavaScript off, JavaScript-on run (drop, drag moved a photo and kept it inside the window, no sideways scroll at 360/768/1280), local Nu 0/0, palette and hero contrast pass.


### 19 — Booking page closer to the prototype (08/11/2026)

- Tool: Claude Code (Claude Haiku 5.5). Vy sent a screenshot of our booking page next to the prototype and asked: why the extra intro line, why the tab says "Chờ cọc 30%" when it should say "Chờ cọc", and why the text is bigger.
- Changed: removed the eyebrow "Một ngày dành riêng cho bạn" and the words "và khoản cọc để giữ lịch" (the deposit does not hold the slot). Heading 34 px on phones and 44 px from 768 px, as the prototype (it was up to 56 px). Timeline and price wording set back to the prototype's, except where the brief needs ours.
- Not changed, for Vy to decide: the tab label. The brief's status name is "Chờ cọc 30%", so "Chờ cọc" alone would break the status-name rule. Recorded as a decision in PROTOTYPE.md §4.
- Not changed: body text is still 16 px (Vy's decision on 05/11); the prototype uses 13–15 px there, which is the reason the page looks bigger.
- Checks (assistant): browser run with JavaScript off, local Nu, palette contrast (see checks/).


### 20 — Booking calendar and tabs: muted until selected (08/11/2026)

- Tool: Claude Code (Claude Sonnet 5.5). Vy sent our calendar and tabs beside the prototype's: in the prototype the days and tabs are faded and only the selected one is dark; the writing style also differed.
- Changed: unselected week days and weekday names and unselected tabs use a lighter brown (#7a6d60, 4.66:1 on the page, 4.94:1 on the card, still above 4.5:1); the selected day stays dark with a gold dot; numbers in the calendar heading, the week and the timeline times use lining figures like the prototype (they were old-style); "Tuần 43" is upper case with wide letter spacing.
- Not changed: text stays 16 px or more (Vy's decision), so it is still larger than the prototype's 11–14 px.
- Checks (assistant): browser run with JavaScript off, palette contrast, local Nu 0/0 on all three pages; looked at a 1280 px screenshot.


### 21 — Booking page copied from the prototype (08/11/2026)

- Tool: Claude Code (Claude Sonnet 5.5). Vy: copy the prototype exactly except where Fix these requires otherwise, make the struck-out time muted and the × bigger, and make the map card like the prototype.
- Read: the prototype's component for *Lịch chụp của tôi* (structure, sizes, colours, icons, map drawing, texts) and the Fix these list again. The brief's section 3 fixes "Phòng B", the package "Gói Tốt nghiệp Premium (2 giờ, 30 ảnh chỉnh)" and the code GS-1024, so those stay.
- Changed: `booking.html` main rebuilt (new class names `booking-*`), the old booking-only rules in `styles.css` removed and replaced; the timeline has a dotted connector after the struck-out time, a 16 px × icon, a make-up icon and a camera icon; the map card has the pin, the "Bản đồ minh họa" tag and the address line from the prototype; the dashed note is back. Restored the prototype's intro line (the deposit holds the slot is accurate; it does not promise a hold before the deposit). Removed what the prototype does not have: the "Không còn trống" text, the notice box and two extra links. Removed my earlier `.page-intro h1` size rule, which also changed the h1 of studio.html.
- Rejected: the active payment button and the working "Xem đường đi" link (Fix these: no demo, nothing that leads nowhere), the prototype's very light greys (contrast 4.5:1).
- Mistake caught: the first script run failed at the shell because of a heredoc, and the new SVG icons were flagged for default `overflow: hidden` by `check_browser.py`; fixed with `overflow: visible`.
- Checks (assistant): browser run with JavaScript off at 360, 768 and 1280, local Nu 0/0, palette contrast; looked at 1280 and 360 px screenshots.


### 22 — Booking colours as close to the prototype as the rubric allows (08/11/2026)

- Tool: Claude Code (Claude Sonnet 5.5). Vy: colours and type on the timeline are not the same as the prototype, "đâu vi phạm đâu mà không sửa được".
- Measured (assistant, WCAG on the card #fffdf9): the prototype's muted greys are espresso at 35%, 40%, 45%, 55% = 2.12, 2.41, 2.74, 3.64:1 and its gold text #c9a46a is 2.30:1; its caramel #8e6126 is 5.32:1. The rubric (criterion 4) asks that body text and buttons pass 4.5:1 in the DevTools colour picker and names "a grey that fails contrast" as a deduction.
- Changed: every muted text is now espresso at the lowest alpha that passes (63%, #79726b), the caramel is the prototype's exact #8e6126 (it replaced our #83551f on this page), gold text is #8b7149 (the prototype's gold darkened until it passes); the make-up icon, the × icon, borders, connectors, the top bar and the dot use the prototype's exact colours because they are not text. `scripts/check_contrast.py` now also checks these text colours.
- Not changed: text stays 16 px or more (rubric and Vy's earlier decision).
- Checks (assistant): palette contrast (all pairs pass), browser run with JavaScript off, local Nu 0/0; looked at the 1280 px screenshot.


### 23 — Fade the rejected 09:00 slot and unselected weekdays (08/11/2026)

- Tool/request: Codex. Vy pointed at the Screen 3 calendar and asked to make the crossed-out 09:00 block and the unselected weekday/date labels more faded, while checking `docs/HANDOFF-CODEX.md` before every change.
- Read before editing: `docs/HANDOFF-CODEX.md`, `AGENTS.md`, both assignment PDFs, `brief.md`, `PROTOTYPE.md`, `AI-LOG.md`, the PA#1/prototype references and the contrast guide. The handoff keeps text at least 16 px and contrast at least 4.5:1, so the prototype's 35–55% greys still cannot be copied.
- Changed: `styles.css` now uses `#7b746d` for unselected weekdays/dates and all text in the rejected 09:00 event, the lightest tested solid colour that still passes on the white calendar card (4.53:1). The 09:00 event title drops from medium to regular weight so that the whole rejected event recedes. Muted text outside the card uses `#756e67`, because the former `#79726b` only measured 4.40:1 on the cream page background.
- Changed evidence/docs: added both actual background pairs to `scripts/check_contrast.py`, updated `docs/buoc-C-do-tuong-phan.md` and the Screen 3 difference in `PROTOTYPE.md`.
- Rejected: lowering opacity or copying the prototype's lighter greys; they would violate the rubric's 4.5:1 body-text contrast rule.
- Checks (assistant): `check_browser.py` passed 9/9 runs with JavaScript off and `failures: []`; `check_contrast.py` passed every palette pair (new faint text 4.53:1); local Nu returned 0 errors and 0 warnings on all three HTML files. `check_hero_contrast.py` checked 34 rendered hero text elements with no failure; `check_enhancement.py` passed the polaroid drop/drag and sideways-scroll checks at all three widths. Regenerated and visually inspected `screenshots/booking-360.png`, `booking-768.png` and `booking-1280.png`; the rejected 09:00 event and unselected days recede while T7/24 remains prominent. These are assistant checks, not student review.

### 24 — Keep date numbers clear while weekday names recede (08/11/2026)

- Tool/request: Codex. Vy clarified with a screenshot that the weekday labels should be faded but the date numbers should stay visibly brown. This corrects my previous change, which had faded both.
- Changed: in `styles.css`, unselected calendar dates now use the existing caramel `#8e6126`; weekday labels still use `#7b746d`. Selected date 24 remains white on a dark background. Updated `PROTOTYPE.md`, the contrast guide and `docs/HANDOFF-CODEX.md` to record the distinction.
- Checks (assistant): `check_browser.py` passed all 9 page/width runs with JavaScript off and `failures: []`, regenerating the screenshots; `check_contrast.py` passed all palette pairs, including caramel `#8e6126` on the calendar card at 5.32:1. Visually inspected `screenshots/booking-1280.png`: the weekday labels recede, numbers 19–25 are brown and 24 remains selected. No HTML changed, so no new validator result is claimed for this correction. This is assistant review, not a student check.

### 25 — Bold title inside the faded 09:00 event (08/11/2026)

- Tool/request: Codex. Vy compared two images of the rejected 09:00 event and asked to make the text bold, then fade the event like the second image.
- Changed: `styles.css` makes “Giờ bạn yêu cầu ban đầu” semibold and lightens the × icon and 09:00 strikethrough. The 09:00 text stays at `#7b746d` on the white card (4.53:1), since lowering its opacity would fail the rubric's 4.5:1 requirement. Updated `PROTOTYPE.md` and `docs/HANDOFF-CODEX.md` to record that difference.
- Checks (assistant): `check_browser.py` passed all 9 runs with JavaScript off and `failures: []`; `check_contrast.py` passed all measured palette pairs, with the rejected event's text at 4.53:1. Regenerated the three `screenshots/booking-*.png` files and visually inspected the 1280 px image. Only CSS and docs changed, so no new HTML validator result is claimed. This is an assistant check, not student review.

### 26 — Booking code and status on one desktop row (08/11/2026)

- Tool/request: Codex. Vy compared the booking card with the prototype and asked whether GS-1024 and its status could share one row without breaking the handoff's text-size rule.
- Measurement before: at 1280 px the card header had about 359 px of inner space, while the code (94 px), status (297 px) and gap (12 px) needed about 403 px. At 1100 px the header was narrower still.
- Changed: `styles.css` gives the desktop booking card 45% of the fluid grid and reduces only the status pill's horizontal padding and header gap from 12 to 8 px. Text remains 16 px or larger; the full status name remains unchanged. At 360 px the header wraps naturally.
- Check (assistant): in Chrome with JavaScript off, measured code/status on the same row at 768, 1100, 1280 and 1440 px; at 360 px they wrap without clipping. `check_browser.py` passed all 9 page/width runs with `failures: []` and regenerated screenshots. Visually inspected `screenshots/booking-1280.png` and `screenshots/booking-360.png`. No HTML changed; no new validator result is claimed. No student check is claimed.

### 27 — Compact the booking status instead of widening the card (08/11/2026)

- Tool/request: Codex. Vy corrected my previous interpretation: the full right-hand card looked too wide; the intent was to make the “Đã thống nhất…” status area compact like the prototype.
- Changed: restored the 65/35 desktop grid in `styles.css`. I first shortened the visible badge to *Chờ cọc 30%*, but on visual review this removed “Đã thống nhất lịch”, which Vy had specifically wanted to retain. I restored the full phrase in `booking.html` and instead tightened code/status letter spacing, header gap and pill spacing; both texts remain 16 px. Updated `PROTOTYPE.md` and the handoff note.
- Measurement (assistant): with JavaScript off, GS-1024 and the full badge share a row at 1280 px (82.7 + 266.8 + 8 px within a 358.8 px header). They wrap at 360/1100 px, where the narrower card cannot fit both at 16 px; 768 px is one row.
- Checks (assistant): `check_browser.py` passed 9/9 page/width runs with JavaScript off and `failures: []` after the final CSS change; it regenerated screenshots. The local Nu checker returned 0 errors / 0 warnings for all three final HTML files, and `capture_validator.py` refreshed the genuine local File upload screenshots and text receipts. The 1280 px screenshot was visually inspected before widening the header gap from 4 to 8 px; the final 8 px spacing was measured in Chrome, not claimed as a second visual review. These are assistant checks, not student review or public W3C uploads.

### 28 — Recede the rejected 09:00 event further (08/11/2026)

- Tool/request: Codex. Vy sent a close-up of the rejected 09:00 event and asked to fade it further.
- Changed: in `styles.css`, lowered the title weight from 600 to 500 (still heavier than the regular note) and faded the decorative ×, circle, strike and dashed connector. The event text stays #7b746d at 4.53:1, the lightest tested colour that passes the handoff's 4.5:1 rule. Updated `PROTOTYPE.md` and `docs/HANDOFF-CODEX.md`.
- Rejected: lowering text opacity below 4.5:1; this would conflict with the rubric and Vy's existing 16 px/contrast decision.
- Checks (assistant): `check_browser.py` passed 9/9 page/width runs with JavaScript off and `failures: []`; `check_contrast.py` produced 31 palette pairs with 0 failures. Regenerated the three booking screenshots and visually inspected `booking-1280.png`: the rejected-event title and decorations recede, while text stays legible. No HTML changed, so no new Nu result is claimed. These are assistant checks, not student review.
- Student decision: Vy chose “Giữ chuẩn 4.5:1 (khuyên dùng)” when asked whether to make the 09:00 text lighter than the required contrast. No below-threshold text colour was introduced.

### 29 — Widen the GS-1024 card slightly (08/11/2026)

- Tool/request: Codex. Vy asked to widen a section a little; when asked which one, chose the GS-1024 card on the right.
- Changed: `styles.css` desktop grid from 65/35 to 63/37. At 1280 px the card measures about 432 px instead of 409 px, while the calendar measures about 736 px instead of 759 px. This keeps the full status and 16 px type. Updated `PROTOTYPE.md` and `docs/HANDOFF-CODEX.md`.
- Check note: first read-only layout measurement failed from quoting in an inline query; reran with direct DOM traversal and measured both ratios successfully. `check_browser.py` passed 9/9 page/width runs with JavaScript off and `failures: []`, regenerating screenshots. Visually inspected `screenshots/booking-1280.png`: the wider right card still reads as a separate column and the code/status share a row. At 1100 px, measured the header wrapping naturally and `scrollWidth > clientWidth` as false. No HTML or colours changed; no new Nu or contrast result is claimed. These are assistant checks, not student review.

### 30 — Studio conversation list like the prototype (08/11/2026)

- Tool/request: Claude. Vy sent a screenshot of the prototype's "Khách đang chờ" panel and asked for the same on `studio.html`.
- Changed: `studio.html` queue replaced by search field (disabled, with note), count chips, five rows (initials avatar, name, time, last message, status pill; Linh's row marked as current); `styles.css` new `.queue-*` rules, old `.contact*` rules removed. Left out of the copy on purpose: photos, the prototype's demo controls (Màn 1/2/3, Đặt lại demo) and its "Đã xác nhận" status. Full reasons in `PROTOTYPE.md` §4.
- Checks (assistant): `check_browser.py` `failures: []` with JavaScript off; local Nu 0 errors, 0 warnings on all three pages; panel viewed at 1280 and 360 px. Text/background pairs used are already in `check_contrast.py` (white on #544f4a, #83551f and #365b3c on their backgrounds, #6d6054 on #f1e8dc).
- Not done: public W3C screenshots and the manual Steps B, C, D for `studio.html` are still Vy's.

### 31 — Studio page laid out like the prototype (08/11/2026)

- Tool/request: Claude. Vy sent a 1280 px screenshot of `studio.html` and said the whole page looked bad: "chuyển thành font chữ, màu chữ, bố cục như bên prototype".
- Changed: `studio.html` main rebuilt as three columns (queue, chat with the Booking mới form, resource calendar) with a full-width header like the prototype; `styles.css` old `.admin-grid`, `.queue`, `.resource-*`, `.notice*`, `.booking-form` rules removed and a new `studio.html` block added (restored the `summary`/`details` rules that `index.html` still uses after a first over-broad clean-up); `scripts/check_contrast.py` has eight new studio pairs. Deviations and reasons are in `PROTOTYPE.md` §4.
- Mistakes found while working (assistant): first `.sr-only` and SVG icons were flagged by `check_browser.py` (`pastLeftEdge`, `overflowMasking`), fixed with `left: 0; margin: 0` and `svg { overflow: visible }`. In the 768 px and 360 px screenshots the package and date inputs cut their text ("…30 ảnh chỉnl"); the check did not catch it, so the package field became a textarea and the form is one column below 1280 px.
- Checks (assistant): `check_browser.py` `failures: []` with JavaScript off; local Nu 0 errors, 0 warnings on all three pages; `check_contrast.py` 0 failures; 1280, 768 and 360 px screenshots viewed. The prototype's grey and gold text colours were not copied where they fail 4.5:1.
- Not done: public W3C screenshot and manual Steps B, C, D for `studio.html` are still Vy's; Vy has not yet confirmed the new look.

### 32 — Codex checks the unfinished studio work (08/11/2026)

- Request: Vy asked Codex to read `docs/HANDOFF-CODEX.md`, finish the studio review, and state the changed files.
- Checked (assistant, JavaScript off): re-ran `scripts/check_browser.py` at 360/768/1280 px (`failures: []`, all three role-handoff flows passed); re-ran `scripts/check_html.py` against the local Nu server (0 errors, 0 warnings for each of the three HTML files); re-ran `scripts/check_contrast.py` (all recorded solid-colour pairs at least 4.5:1). Viewed the new `screenshots/studio-360.png`, `studio-768.png`, and `studio-1280.png` against `prototype/02-admin-scheduling.png` and `reference/02c-admin-booking-ready.png`.
- Checked the form separately because the earlier screenshot review caught clipped values: at 360, 768 and 1280 px, the customer, session type, package, date, time and price fields all had `scrollWidth == clientWidth` in Chrome. No further code change was needed in this pass. `PROTOTYPE.md` §4 and entry 31 were already present in the unfinished worktree and were kept.
- Remaining human review: Vy has not compared the new studio page herself. Public W3C uploads, browser Accessibility pane, DevTools contrast picker, Console/keyboard check, and live polaroid review are still pending Vy's actual results; the proposed score in `SELF_ASSESSMENT_REPORT.md` was not changed.

### 33 — Compact spacing, text kept at 16 px (08/11/2026)

- Request/decision: Vy chose the compact-spacing approach on 08/11: make all three pages, especially `studio.html`, look less enlarged than the prototype comparison while keeping every body/control text at least 16 px and text contrast at least 4.5:1. The previously rebuilt studio code, `PROTOTYPE.md` §4 and entry 31 had already been committed before this pass; no duplicate entry was added for that work.
- Changed (assistant): `styles.css` body line-height 1.65 → 1.5; reduced heading, chat, queue, badge, form, resource, service-section and booking-card spacing using existing spacing tokens; narrowed eyebrow tracking; kept controls at least 44 px tall. Restored the desktop booking grid from 63/37 to 65/35 and compacted the GS-1024 code/status lettering and card padding. `PROTOTYPE.md` §4 records the spacing choice and corrected grid ratio. No HTML, story facts, statuses or source photos changed.
- Mistake found and fixed (assistant): the first rendered hero contrast check passed its WCAG large-text threshold of 3:1 but measured the highlighted "ra trường" at only 4.42:1 at 360 px. Vy's chosen rule is at least 4.5:1 for text, so the highlight was changed from `#c9a46a` to the already recorded `#e6bc7c`. A second rendered check found every one of its 34 hero text samples at or above 4.5:1; the lowest was 5.06:1.
- Checks (assistant): `scripts/check_browser.py` with JavaScript off passed all nine page/width combinations (360/768/1280), flow checks and `failures: []`; local `scripts/check_html.py` returned 0 errors and 0 warnings for each page; `scripts/check_contrast.py` had no failed recorded colour pairs; JavaScript-on enhancement check had `failures: []`. Full-page screenshots for all three pages at all three widths were regenerated and viewed, with closer crops of the mobile chat, form and calendar. No visible overlap or clipped text was found. Separate Chrome measurements found no horizontal or vertical overflow in the six studio form fields at 360/768/1280 px; booking code/status share a row at 768 and 1280 px and wrap on 360 px.
- Still pending Vy's own review: public W3C upload screenshots, Accessibility pane (Step B), DevTools contrast picker (Step C), Console/keyboard (Step D), live polaroid observation and visual approval. No student check or new self-assessment score is claimed.

### 34 — Resource calendar rebuilt on a time axis (08/11/2026)

- Request: Vy compared the prototype's time chart with the current studio resource panel and said the calendar looked ugly. The old panel placed a 09:00 text block beside an agreed-plan text block for each resource, losing the horizontal time relationship.
- Changed (assistant): `studio.html` now has an 08:00–18:00 chart with three rows (Makeup · Mai, Thợ chụp · Tuấn, Phòng B). `styles.css` positions Mai's existing 08:00–12:00 booking, the striped 09:00 clash, the unverified 09:00 requests, makeup 13:00–14:00 and shoot/room 14:00–16:00 on the same hourly grid; the desktop right column is wider and the conversation list is fluid. Hour ticks show `08h`–`18h` at 16 px because full labels overlapped in the narrower desktop panel; full times remain in the visible alert and suggestion card and in each chart row's accessible name. `PROTOTYPE.md` §4 records these differences and replaces its now-outdated table description.
- Mistake and fix (assistant): the first version put a long explanation in a visually hidden `figcaption`. It caused `horizontalScroll: True` at 360/768/1280 even though the text was clipped visually. Replaced it with a short `aria-label` on the figure and descriptive names on the three chart tracks; the final browser check passed.
- Checks (assistant): `scripts/check_browser.py` with JavaScript off passed all nine page/width runs and flow checks with `failures: []`; local `scripts/check_html.py` returned 0 errors and 0 warnings for each HTML file; all 39 recorded palette pairs passed `scripts/check_contrast.py`. Viewed `screenshots/studio-360.png`, `studio-768.png`, `studio-1280.png` and close views of the resource panel. Chrome measurements at 360/768/1100/1280 px found no horizontal page overflow, no overlapping hour labels and no cut-off studio form values. The automated accessibility tree includes the figure name and all three resource-track descriptions. This is assistant self-check, not Vy's visual approval.
- Still pending: Vy's visual comparison and her public W3C, B/C/D and live polaroid checks. No report score or submission ZIP was changed.

### 35 — Studio conversation eyebrow made less prominent (08/11/2026)

- Request: Vy showed the "HỘI THOẠI" label above "Khách đang chờ" and asked for smaller text.
- Changed (assistant): in `styles.css`, only the queue eyebrow changed to regular weight, zero extra letter spacing and 1.2 line-height. The computed font size stays 16 px, Vy's previously chosen minimum. `PROTOTYPE.md` §4 records why it remains larger than the prototype label. The heading "Khách đang chờ" and other page text were not changed.
- Checks (assistant): inspected the rendered heading at 360 and 1280 px; Chrome computed 16 px, weight 400 and no added tracking at 360/768/1280. Re-ran `scripts/check_browser.py` with JavaScript off: nine page/width checks and all three flow checks passed with `failures: []`. No colour or HTML changed, so the earlier local Nu and contrast results still describe the same markup and palette. This is assistant self-check, not Vy's review.

### 36 — Smaller search field; eyebrows kept at 16 px (08/11/2026)

- Tool/request: Claude. Vy asked to make the "HỘI THOẠI" / "LỊCH TÀI NGUYÊN" labels smaller and the search box smaller like the prototype, and to check the rubric first.
- Changed: `studio.html` search field is now one pill like the prototype, with a search icon and the visible label "Tìm khách hàng…" inside it (a real `<label for>`, not a placeholder); the input stays disabled and the note "Chưa tìm được trong bản mẫu." stays. `styles.css` `.queue-search-box` rules; all studio eyebrows share one rule (weight 500, letter-spacing .12em).
- Tried and reverted (assistant): eyebrows at 14 px. `check_browser.py` reported `smallText` on the four eyebrows, and the input inside the pill measured 42 px (`undersizedTargets`). Eyebrows went back to 16 px (rubric criterion 4 "Body text 16 px or larger" and Vy's earlier 16 px decision); the input was given `min-height: 44px`.
- Checks (assistant): `check_browser.py` `failures: []`; local Nu 0 errors, 0 warnings on all three pages; studio viewed at 1280 and 360 px.

### 37 — Resource calendar like the prototype chart (09/11/2026)

- Tool/request: Claude. Vy showed the prototype calendar next to ours and asked why they differed.
- Changed: `studio.html` chart rebuilt as five rows with the brief's other bookings, "Nghỉ" band, 14:00 marker and dashed blocks for Linh's agreed times, legend renamed; `styles.css` chart rules rewritten (20 half-hour columns, classes `c-1-5` … `c-19-21`). Differences and reasons in `PROTOTYPE.md` §4.
- Mistakes found (assistant): first version made the page scroll sideways (`horizontalScroll: True`) because the screen-reader-only time text in the last block ran past the right edge; fixed by letting that text wrap inside its block. At 360 px a 1-hour block split "Linh" into "Li / nh", so that block keeps its text for screen readers only. Axis labels "08:00 10:00" overlapped, so the axis uses "08h".
- Checks (assistant): `check_browser.py` `failures: []`; local Nu 0 errors, 0 warnings on all three pages; `check_contrast.py` 0 failures (block text is ink on #e2d3bf and brand brown on the page colour); chart viewed at 1280 and 360 px.

### 38 — Conversation time marker and one-row counts (09/11/2026)

- Request: Vy asked why Hồ Gia Bảo had no visible time marker and whether the Tất cả / Chưa trả lời / Đang tư vấn count chips could stay on one row.
- Changed (assistant): `studio.html` keeps the existing "Hôm qua" marker as a semantic `time` beside the shorter name "Hồ Gia Bảo". His "12A3" class remains visible in the avatar and available to assistive technology. No exact hour was invented. In `styles.css`, the three summary chips have 4 px padding/gaps and no extra count margin; the queue column expands fluidly at tablet/desktop widths. Every label stays at 16 px.
- Checks (assistant): Chrome layout measurements at 360, 420, 768, 1100 and 1280 px found all three chips on the same row, Bảo's marker beside his name, and no horizontal page overflow. Viewed the refreshed 360, 768 and 1280 px studio screenshots. `scripts/check_browser.py` with JavaScript off passed all nine page/width runs and the three flows (`failures: []`). `scripts/check_contrast.py` passed all recorded colour pairs. The first local `scripts/check_html.py` attempt failed because the local Nu server was stopped; after starting the existing `.pa2-tools/vnu.jar`, the real file-upload check returned 0 errors and 0 warnings for each of the three HTML pages. These are assistant checks, not student review.

### 39 — Calendar legend uses the brief's booking status names (09/11/2026)

- Tool/request: Claude. Vy asked why the legend names differed from the prototype; after the explanation Vy chose the brief's names.
- Changed: `studio.html` legend "Đã đặt lịch / Chờ cọc 30% / Nghỉ" (was "Lịch đã có / Đã thống nhất · chờ cọc / Nghỉ"), screen-reader text of the 17:00 block; `PROTOTYPE.md` §4 row updated. The brief's "Status names do not match" item names conversation and booking statuses only; the prototype's legend labels were not on the Fix list, so this is a choice for consistency, not a requirement.
- Kept as designed: the suggestions list shows 14:00 marked "Linh đã chọn" first, then 15:00 and 25/10 · 09:00 as the other options, because the page is one static state (the prototype's after-agreement list drops 14:00 and starts at 15:00, which hides what was chosen).
- Checks (assistant): `check_browser.py` `failures: []`, local Nu 0 errors, 0 warnings on all three pages.

### 40 — Clash block drawn on the calendar (09/11/2026)

- Tool/request: Claude. Vy said "vẽ thử" for the striped Trùng lịch block.
- Changed: `studio.html` striped block at 09:00–10:00 in Mai's row, legend entry "Trùng lịch", Mai's "Kỷ yếu" block shortened to 08:00–09:00; `styles.css` `.chart-clash`, `.c-3-5`, `.c-1-3`; `PROTOTYPE.md` §4 row updated.
- Mistake found (assistant): the first version laid the stripe over "Kỷ yếu" and cut the label ("Kỷ yế"); fixed by moving the label block out from under the stripe. The stripe carries no visible text (its meaning is also stated in the warning below and in screen-reader text), so no new contrast pair was needed.
- Checks (assistant): `check_browser.py` `failures: []`, local Nu 0 errors, 0 warnings on all three pages, calendar viewed at 1280 and 360 px.

### 41 — Close the gap under Linh's name (09/11/2026)

- Request: Vy showed that the sender name and last message in Linh's selected conversation were too far apart.
- Cause and change (assistant): `a.queue-name` had a 44 px minimum height, with its 16 px text centred inside, creating visual space below the name. In `studio.html`, the link now wraps Linh's entire row; `styles.css` gives that row link the 44 px minimum target and keeps the name, preview and status in their natural text flow. No font size, colour, status or message changed.
- Checks (assistant): Chrome measurements at 360/768/1280 px found about 6 px of visible space from the name text to the preview, a 105 px row-link target and no horizontal overflow. Viewed the selected row screenshot at 360 px. `scripts/check_browser.py` with JavaScript off passed all nine runs and flows (`failures: []`); local Nu returned 0 errors and 0 warnings for each page; `scripts/check_contrast.py` had 0 failed pairs out of 39. These are assistant checks, not student review.

### 42 — Physics drop for "Cả lớp, một khung hình" (09/11/2026)

- Tool/request: Claude. Vy pasted a spec for a "Physics-based Gravity Drop" section (React + Matter.js) and asked to try improving the polaroid drop in that section.
- Decision (assistant): React and Matter.js are not used because `AGENTS.md` forbids React and any new runtime dependency; the behaviours in the spec were written by hand in `app.js` instead (see `PROTOTYPE.md` §4). Vy has not been asked whether the team wants to relax that rule.
- Changed: `app.js` rewritten (staggered fall, bounce, circle collisions, spring drag, replay, 300 ms resize rebuild, runs only while the section is on screen and stops when everything is calm, nothing runs with reduced motion); `index.html` heading split into two `mask-line` spans and a hidden-until-JS "Thả lại" button; `styles.css` mask reveal with `clip-path`, fade-up, `.polaroids.physics` stage, `.button[hidden]`; `scripts/check_enhancement.py` rewritten for the new behaviour; `AGENTS.md` wording of the `app.js` rule; `PROTOTYPE.md` row.
- Mistakes found (assistant): the first version showed the "Thả lại" button with JavaScript off because `.button { display: inline-flex }` beat the `hidden` attribute; fixed with `.button[hidden] { display: none }` and a JavaScript-off check in `check_enhancement.py`. The first version also ran 12 idle animation loops for drag; the spring now lives in the single simulation loop.
- Checks (assistant): `check_enhancement.py` `failures: []` at 360, 768, 1280 px (copy revealed, cards inside the stage, dragged card follows the pointer, replay restarts, no script errors, no sideways scroll); `check_browser.py` `failures: []` and local Nu 0/0 with JavaScript off; reduced motion gives the static grid with all text visible. Not checked: how it feels to Vy's mouse, and touch screens.

### 43 — Polaroids as rotating rigid rectangles (09/11/2026)

- Tool/request: Claude. Vy pasted a second spec, now about the Z-axis rotation: cards must not have a locked angle, collisions should turn them, the mouse should grab and throw them.
- Changed: `app.js` physics replaced. The first version (entry 42) treated each card as a circle and only faked the tilt with a spring; it is now real rigid rectangles (box-box separating axis test, up to two contact points, impulses with friction 0.6 and restitution 0.35, 2 sub-steps and 8 iterations per frame), so a card turns when another card or a wall hits it off-centre. The mouse grabs a card by the point that was clicked and pulls it with stiffness 0.2, so it swings and turns about that point and can be thrown. Cards are slightly smaller and the stage slightly taller (`styles.css`) so the pile fits.
- Mistakes found (assistant): dragging the pointer outside the stage pulled a card through the left wall and left it outside the stage (`stillInsideAfterDrag: false` in `check_enhancement.py`); the pointer target is now kept inside the stage. In the first run some cards at the top of the pile were clipped, so the cards were reduced and the stage made taller.
- Checks (assistant): `check_enhancement.py` `failures: []` at 360, 768, 1280 px; `check_browser.py` `failures: []` and local Nu 0/0 with JavaScript off; stage viewed at 1280 and 360 px. Not checked: how the throw feels with a real mouse, and long idle runs (a hard limit of 720 frames stops the loop).

### 44 — Final check, footer, score and ZIP (09/11/2026)

- Tool/request: Claude. Vy asked whether the "bản mẫu" notes and the photo credits must stay, then: "làm cái mà bạn nghĩ là đúng … chốt lại r chấm lại gửi file zip cho t nhen / nếu còn bị trừ điểm đâu thì nhắn".
- Changed: kept every note next to a disabled control (brief: disabled buttons with a short visible note). Footers now say "© 2026 GradStudio · Dữ liệu minh họa" / "Dữ liệu minh họa" instead of "Bản mẫu PA#2 …"; the credit line on `index.html` is shortened to Wikimedia Commons plus the one CC BY-SA 4.0 author (the licence asks for attribution where the photo is shown; full table stays in `PROTOTYPE.md` and `assets/README.md`). Four spacing values were moved onto the token scale. Old screenshots `scheduling-*` and `appointment-*` (file names from the first draft) were removed so `screenshots/` holds exactly the nine required files. `PROTOTYPE.md` §1–5 corrected where it no longer matched the pages (Screen 1 handoff is the footer role link, not a link under the chat; Screen 2/3 link lists; the resource chart; *Xem đường đi* is a disabled button, not removed). `AI-LOG.md` entries renumbered (two pairs had the same number because Claude and Codex wrote in parallel). `brief.md` gained Vy's 08–09/11 messages verbatim. `SELF_ASSESSMENT_REPORT.md` rewritten: 95/100.
- Rejected: claiming 20/20 for criterion 3 while the public W3C screenshots are stale and no person has opened the Accessibility pane.
- Checks (assistant): `check_browser.py` 9/9 `failures: []` (JavaScript off); local Nu 26.11.3 0 errors / 0 warnings on all three files, File upload screenshots refreshed by `capture_validator.py`; `check_contrast.py` 39 pairs, 0 failures; `check_hero_contrast.py` 0 failures; `check_enhancement.py` 0 failures; no `!important`, no `overflow-x` in `styles.css`; every link and form action listed with JavaScript off and compared with `PROTOTYPE.md` §3.

### 45 — Public W3C upload of the final files (09/11/2026)

- Tool/request: none for the check — Vy uploaded `index.html`, `studio.html` and `booking.html` to https://validator.w3.org/nu/ by File upload and sent the three result screenshots ("1. xong"). Claude saved them unchanged as `checks/validator-*-public.png` and updated `checks/README.md`.
- Result (student check): vnu 26.11.4, "Document checking completed. No errors or warnings to show." on all three pages.
- Changed: nothing in the pages.

### 46 — Manual checks by Vy: W3C public upload, Accessibility pane, colour picker (09/11/2026)

- Tool/request: none — Vy did the checks herself in Chrome and on validator.w3.org and sent screenshots. Claude only saved them (`checks/validator-*-public.png`, `checks/manual-a11y-*.png`), listed them in `checks/README.md`, and updated the self-assessment.
- Manual result: public W3C File upload of the final three pages, 0 errors and 0 warnings (vnu 26.11.4). Accessibility tree: landmarks, one level-1 heading and the names of regions on all three pages (see `checks/README.md`). Colour picker: four body-text pairs measured between 4.53 and 5.65.
- Checked by the assistant: the screenshots show what the script already reported (landmarks, heading level, contrast values). Where a value was slightly off, the screenshot was used as the figure.
- Changed: `SELF_ASSESSMENT_REPORT.md` raised criterion 3 from 18 to 20 and criterion 4 from 9 to 10, total 98. Not changed: the pages.
- Rejected: claiming the remaining points for "all DevTools checks done" — keyboard walk-through and the Console lines have not been run by anyone.

### 47 — Self-assessment 99 (09/11/2026)

- Tool/request: Claude. Vy asked why the score was not 99 after the assistant had said criterion 6 could go to 10.
- Changed: `SELF_ASSESSMENT_REPORT.md` criterion 6 from 9 to 10, total 99; ZIP renamed to `…_99.zip`. The reason for the missing point (duplicate entry numbers) was fixed in entry 44.
- Rejected: raising criterion 5. Its missing point stays: most constraints live in `AGENTS.md`, not in each prompt, and the prompts cannot be rewritten.

### 48 — Independent grading, then studio calendar and form fixes (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). First request: grade the submission against the rubric (`brief.md`, 09/11). Second request: fix the faults found, align the docs with the code and grade again.
- Mistakes found, and the check that caught them:
  - Resource calendar axis on `studio.html` shifted right at 768 and 1280 px: "08h" was drawn at x = 953 while the track starts at x = 817 (1280 px), so "Gia đình 09:00–11:30" looked as if it started before 08h and the 14h dot was not on the 14:00 line. Caught by reading the 1280/768 px screenshots, then measured with `getBoundingClientRect` on `.chart-axis span` vs `.chart-track`. Cause: `.chart-axis { margin-left: calc(8rem + …) }` left in the 48rem media query from the old layout with labels beside the track (the labels moved above the track in entry 37). At 360 px it was correct, which is why `check_browser.py` (overflow, sizes) never noticed.
  - Two bookings had no visible text, only screen-reader text: Linh's makeup 13:00–14:00 (Mai) and Tuấn's 17:00–18:00 booking. Brief, Fix these: "Every booking must be readable at every width". Caught by the 1280 px screenshot.
  - The "Ngày chụp" field showed "24/10/2026 (Thứ Bả" at 1280 px (two-column form): `scrollWidth 193 > clientWidth 182`. Caught in the 1280 px screenshot, confirmed by a script listing every input whose scrollWidth exceeds clientWidth.
  - The search field and the makeup checkbox were `disabled`, so clicking their label did not put the cursor in them (rubric criterion 3). `PROTOTYPE.md` also said the makeup was text, not a checkbox (doc contradicted the code).
- Changed: `styles.css` — the stray `margin-left` removed; the calendar is mobile first: below 48rem each resource is a list of its bookings in time order with time and status written out (clash and rest written in words, solid colours instead of hatching), from 48rem the 20-column time chart with stripes, the 14:00 line and the axis. `studio.html` — each block has `bar-name` (always visible: Kỷ yếu, Tốt nghiệp, Linh, CV, Gia đình, Cặp đôi) and `bar-time` (time + status; visible on phones, screen-reader only on the chart); Mai's row reordered by time; Tuấn's 17:00–18:00 booking named "CV" (chân dung); date value "T7, 24/10/2026"; makeup shown as text under "Dịch vụ thêm"; search field `readonly` instead of `disabled` (note kept). Docs: `PROTOTYPE.md` §3–5 and "Verification", `checks/README.md`, `SELF_ASSESSMENT_REPORT.md`.
- Rejected: a sideways-scrolling wrapper for the chart at 360 px (the rubric's marking script only exempts tables) and keeping the 1-hour blocks empty with screen-reader text (fails "readable at every width"). Turning the date field into a two-line textarea — the shorter value fits at every width.
- Checks (assistant): `scripts/check_browser.py` 9/9 `failures: []` with JavaScript off, screenshots regenerated (only the three `studio-*.png` changed); the two Console lines of the rubric, run through Playwright at 360/768/1280 on all pages: `false` and `[]`; axis measured again (1280 px: 08h at 817, 14h centred on 1085 = the 14:00 line); no input clipped at any width; public W3C checker (validator.w3.org/nu, vnu 26.11.9), File upload through the web UI and `out=json`: 0 errors, 0 warnings on all three pages (`checks/validator-*`). Not checked by a person yet: the new studio calendar on a real phone; Vy's own public upload of the new `studio.html`.

### 49 — Criteria 1–4 to full marks: hand-off link, visible labels, spacing tokens (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). "làm sao cho tiêu chí 1,2,3,4 lên điểm tối đa dùm t" (`brief.md`, 09/11).
- Changed:
  - `index.html`: link *Nhân viên studio: mở cuộc trò chuyện này →* (`studio.html#hoi-thoai`) back under the chat note — the brief asks to say who continues where the flow changes role, and the footer link alone was easy to miss. Message box label "Tin nhắn của bạn" moved above the box (`.composer` is now label + `.composer-row`).
  - `studio.html`: search label "Tìm khách hàng" moved above the pill.
  - `styles.css`: `.process-list::before` top = `calc(var(--space-8) + var(--space-6) + var(--step-size) / 2)` instead of `5.125rem`; timeline connector uses `--dot-size` and `var(--space-1)` instead of `2.25rem / 1.0625rem / .25rem`; pin `margin-top: -2px` dropped; chart dot and 14:00 line centred with `translateX(-50%)` instead of negative margins.
- Mistake found, and the check that caught it: with the label now in normal flow, collapsing the chat to its 4 rem bubble left the hidden label, input row and send button laid out 4 rem wide, sticking out past the right edge. `check_browser.py` caught it in its "expanded" pass (it clicks every `summary`): `index@360 expanded: pastRightEdge: ['label.composer-label', 'div.composer-row', 'button.send-button', …]`. Fix: `.chat-box:not([open]) > :not(summary) { display: none; }`.
- Rejected: making the visually hidden h1 on `studio.html` visible (the rubric asks for one h1, not a visible one, and the page follows the prototype, which has no page title).
- Checks (assistant): `check_browser.py` 9/9 `failures: []` (screenshots regenerated); independent run of the rubric's Console lines at 360/768/1280: `false` and `[]`, no tap target under 44 px, no text under 16 px; public W3C (vnu 26.11.9) File upload and `out=json`: 0 errors, 0 warnings on all three pages; crops of the chat at 360/1280, studio queue at 360, process line at 1280 and booking timeline at 360 looked at — the lines still meet the circle and dot centres. Only off-scale offsets left in `styles.css`: 1 px hairline (`bottom: -1px`) and the 90 rem page width.

### 50 — Resource calendar: Mai's clash drawn like the prototype (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy sent the prototype's resource calendar and asked: "điều chỉnh lại trang studio giúp mình, có lẻ lúc làm khác so với prototype rồi, trong prototype thể hiện rõ sự trùng lịch mà, thiết kế lại, ngoài ra chỉnh kích thước to vừa phải, nhưng cỡ chữ vẫn phải 16".
- Mistakes found, and the check that caught them:
  - Mai's row contradicted the story: Kỷ yếu 08:00–09:00, the clash stripe 09:00–10:00, Tốt nghiệp 10:00–12:00, so Mai was free at 09:00–10:00 while the warning said she is busy 08:00–12:00 (brief, "One story"). Caught when the assistant graded the pages against the brief's section 3.
  - The first redesign put the clash in a second line under Mai's bookings, with a sentence beside it. Vy compared it with the prototype screenshot: "nó bị lệch như thế này, khác so với prototype". Changed to the prototype's layout: the hatched block sits on top of the Kỷ yếu booking at 08:00–09:00 in the same row, and the Kỷ yếu label starts after it.
  - The next version wrote "Trùng lịch 08:00–09:00" in the row label. Vy: "bạn chỉ thể hiện vạch trùng lịch, khi hover vào mới thấy rõ nội dung trùng ntn chớ k có phải làm cái dòng trùng lịch chắn giữa màn lịch". Changed: only the hatched block shows; hovering or keyboard-focusing it opens a CSS-only tooltip (works with JavaScript off).
- Changed: `studio.html` — Kỷ yếu 08:00–10:00, so Mai is busy 08:00–12:00 without a gap; the clash item says "Trùng lịch 08:00–09:00 · makeup cho giờ chụp 09:00 của Linh, nhưng Mai đã có lịch Kỷ yếu 08:00–10:00" (a visible list item on phones, the tooltip from 768 px, `tabindex="0"`); warning text "Chụp lúc 09:00 cần makeup 08:00–09:00, nhưng Mai (makeup) bận 08:00–12:00…". `styles.css` — clash block 2 px dashed red with hatching on `c-1-3`, `.under-clash` label offset, tooltip on `:hover`/`:focus-visible`, chart rows at least 3.5 rem, resource column `clamp(30rem, 40vw, 36rem)` at 1100 px and above; text stays 16 px. `PROTOTYPE.md` §4 rows 6 and the calendar row; screenshots and browser checks regenerated. Commits `4149f38`, `f78da36`, `525e015`.
- Rejected: text inside the clash block (one hour is 45–48 px wide at 1100–1280 px, too narrow for 16 px words); removing the warning under the chart (the clash would then be shown by hatching alone, which the brief's "Fix these" forbids).
- Checks (assistant): browser script with JavaScript off at 360/768/1280 on all three pages: no horizontal scroll, nothing past the right edge, no target under 44 px, no text under 16 px, no clipped input, labels focus their fields; `check_browser.py` `failures: []`; with the tooltip open at 768 and 1280 px it stays inside the page and adds no horizontal scroll; Mai's row looked at in crops at 1280, 1100, 768 and 360 px ("Kỷ yếu" wraps to two lines at 1100–1280 px, not clipped). Checks by a person: Vy compared the calendar with the prototype twice (the two corrections above) and uploaded the new `studio.html` to the public W3C checker: 0 errors, 0 warnings (`checks/validator-studio.png`).

### 51 — Review pass against the brief: calendar overflow, legend, image credits, 80rem rule (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy asked for a full pass over the three pages against the brief, the rubric and `AGENTS.md`: keep what works, fix what does not, check at 360/768/1280 with JavaScript off, W3C, Accessibility pane, and report what could not be checked (prompt in `brief.md`, last section).
- Mistakes found, and the check that caught them:
  - `studio.html` at 768 px: the full-page screenshot had about 430 px of empty page below the footer. The assistant compared `document.documentElement.scrollHeight` (3602) with the footer's bottom (3169). Cause: the screen-reader-only times in the calendar (`.bar-time`, `.clash-text`) were 1 px wide with `overflow-wrap: anywhere`, so each word broke one letter per line into an invisible column that made the page taller. `getBoundingClientRect` still reported 1 px, which is why `check_browser.py` passed. This came from our own entry 50 (commit `4149f38`).
  - The 14h line in the calendar marks Linh's agreed time, but nothing on the page said so (brief: show the clash reason and the agreed time). Caught by reading the 768/1280 screenshots against the brief.
  - `PROTOTYPE.md` §4 row 1 still credited the first hero photo (Faustin Tuyambaze, "graduates seen from above"), replaced on 05/11 by Alexander Dummer's empty studio. The `index.html` footer says each image's author and licence are in `PROTOTYPE.md`, but only `assets/README.md` had them. Caught by comparing `PROTOTYPE.md` with `assets/README.md`.
  - `PROTOTYPE.md` says the booking timeline names "Mai 08:00–12:00", but the 09:00 row said only "Thợ makeup đã kín lịch". Caught by reading the HTML against `PROTOTYPE.md`.
  - The desktop gallery's `flex-grow` transition ran even with `prefers-reduced-motion: reduce`. Caught by grepping `styles.css` for every `transition`/`animation`.
  - The `80rem` (1280 px) rule for the Booking mới form was in `styles.css` but not listed with the breakpoints in `PROTOTYPE.md` §6 or `AGENTS.md`.
- Changed: `styles.css` — the hidden times use the width of their row's track and the clash text uses the tooltip's 16 rem width (still hidden with `clip-path`, no `overflow`); `.chart-bar` is no longer positioned, so the times are measured from the track, and `.chart-clash` keeps `position: relative` for its tooltip; legend swatch for the 14h line, shown only from 768 px where the chart is drawn; `.gallery-strip li` added to the reduced-motion rule. `studio.html` — legend item "Vạch 14h: giờ Linh đã đồng ý". `booking.html` — "Thợ makeup Mai đã kín lịch 08:00–12:00". `PROTOTYPE.md` — corrected row 1, new *Image sources* table, calendar legend, 80rem rule and its reason, reduced-motion list. `AGENTS.md` — the 80rem rule is allowed only for that form. Commits `22f14b2`, `02b0b4c`, `7e60a07`.
- Rejected: writing text inside the clash block or a "Trùng lịch" line across the calendar. Vy turned that down in entry 50, and the warning under the chart already states the reason at every width. Also rejected: hiding the screen-reader text with `overflow: hidden` (team rule and `check_browser.py` forbid overflow masking).
- Checks (assistant, Playwright + installed Chrome, `file://`, JavaScript off): `check_browser.py` 9/9 runs `failures: []` (width matches, `scrollWidth > clientWidth` false, nothing past either edge, no target under 44 px, no text under 16 px, every input labelled, one h1, no skipped level, flow index → studio → *Tạo booking* → booking clicked at each width, disabled payment button with its note); page height equals the footer's bottom on all 9 runs; clash tooltip at 768/1280 opens inside the viewport with no sideways scroll; `check_contrast.py` 39 pairs, lowest 4.53:1; `check_hero_contrast.py` 34 items, lowest 5.06:1; `check_enhancement.py` (JS on) `failures: []`; the nine screenshots were regenerated and the assistant looked at studio-768. **Not done:** W3C for the changed `studio.html` and `booking.html`. The public checker answered every scripted request (headless browser upload and `out=json`) with a Cloudflare "Just a moment…" challenge, and running a downloaded `vnu.jar` was refused by the session's permission check. The receipts `checks/validator-studio.*` and `checks/validator-booking.*` therefore show the previous versions. `index.html` has not changed since its receipt. Checks by a person: none yet in this pass.

### 52 — Compact resource calendar rows (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy sent a screenshot of the studio calendar: the blocks were too tall and pushed *Gợi ý giờ trống* below the fold, while the prototype shows it higher; asked for blocks that fit their 16 px text with a small padding.
- Mistake found, and the check that caught it: from 768 px every track had a minimum height of 3.5 rem (set in entry 50), so each block was 56 px tall around a 19 px line and each row 101 px. Caught by Vy looking at the page; the assistant then measured the rows with `getBoundingClientRect`.
- Changed: `styles.css`, from 768 px only — track row height `auto` instead of `minmax(3.5rem, auto)`, row padding 4 px (`--space-1`), label line-height 1.3; blocks keep 16 px text and 4 px padding, so a block is about 27–29 px tall. The phone list is unchanged.
- Result (assistant measurement): chart 530 → 353 px at 1100–1440 px and 530 → 336 px at 768 px; *Gợi ý giờ trống* starts 177 px higher at 1280 px (y 1022 → 845). Mai's row stays two lines at 1100 px and above (80 px) because "Kỷ yếu" has only about 40 px beside the clash block; no name sticks out of its block at 768/1100/1280/1440 px.
- Rejected: text smaller than 16 px to keep "Kỷ yếu" on one line (Vy's 16 px minimum).
- Checks (assistant): `check_browser.py` 9/9 `failures: []` (no sideways scroll, nothing past the edges, targets ≥ 44 px, text ≥ 16 px); page height equals the footer's bottom on all 9 runs; studio screenshots at 768 and 1280 regenerated and looked at. W3C: `studio.html` is unchanged by this entry (CSS only); its receipt is still the stale one noted in entry 51. Checks by a person: Vy's screenshot that started this entry.

### 53 — Shorter clash warning on studio.html (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy asked whether the red warning under the calendar is required; the assistant answered that the brief requires a visible note that 09:00 clashed because Mai is busy 08:00–12:00 (the clash may not be shown by hatching alone), but not its length. Vy chose the one-line wording.
- Changed: `studio.html` — the two-paragraph warning became one line: "**09:00 trùng lịch:** Mai (makeup) bận 08:00–12:00. Linh đã đồng ý 14:00." (warning icon kept, as a `p` like the green note below it).
- Rejected: removing the warning (brief, Fix these).
- Checks (assistant): `check_browser.py` 9/9 `failures: []`; *Gợi ý giờ trống* starts 48 px higher at 1100–1440 px (y 845 → 797); calendar column at 1280 px looked at. W3C: `studio.html` changed again, so its receipt is still stale (entry 51). Checks by a person: none.

### 54 — Studio search field and eyebrows (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy asked to make the code match `PROTOTYPE.md` for the "HỘI THOẠI" eyebrow, then to put "Tìm khách hàng" inside the search box as faded text and make the box smaller, then chose to keep the eyebrow like "LỊCH TÀI NGUYÊN", then asked to remove the note under the search box (prompts in `brief.md`).
- Mistakes found, and the check that caught them:
  - `PROTOTYPE.md` said the "HỘI THOẠI" eyebrow had regular weight and no tracking; the page showed weight 500 and 0.12em because `.studio-app .eyebrow` overrides it. Caught by the assistant measuring computed styles. The assistant first changed the code to match the description; Vy then chose the other way, so the code is back and the description now says all four studio eyebrows share one style.
  - The first "smaller box" was narrower (16 rem); Vy meant lower, not narrower ("thu nhỏ độ rộng chớ k phải thu về bề ngang"). Reverted to full width.
  - Clicking the search label showed a rectangular focus ring around the bare input, offset from the rounded box. Caught in the assistant's 1280 px crop of the queue.
- Changed: `styles.css` — `.queue-search-box` full width, border drawn as an inset shadow so the pill is exactly 44 px (input 44 px), focus ring on the pill (`:focus-within`) instead of the input; eyebrows unchanged in the end. `studio.html` — removed "Chưa tìm được trong bản mẫu." `PROTOTYPE.md` §3, §4 (rows 3, label row, conversation list, admin screen, eyebrow row) and §5; `SELF_ASSESSMENT_REPORT.md` criterion 1. Commit `34a5f1c`.
- Rejected: a placeholder-only label inside the box (rubric criterion 3, `AGENTS.md`), offered to Vy with the trade-off; a pill lower than 44 px (would need the team's check narrowed to buttons and links; Vy kept 44 px).
- Checks (assistant): label click focuses the field and the pill is 44 px at 360/768/1280; `check_browser.py` 9/9 `failures: []`. W3C: `studio.html` changed again; its receipt is still stale (entry 51). Checks by a person: Vy's review of the box size and the note.

### 55 — Lining figures on all pages (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy: the numbers in the dates on `studio.html` look different from `booking.html`; check that the three pages use the same fonts.
- Mistake found, and the check that caught it: the fonts were the same (Playfair Display, Be Vietnam Pro), but Playfair's default old-style figures were used on `studio.html` ("Thứ Bảy, 24/10") and in 14 places on `index.html` (service numbers 01–03, gallery counts, process steps 01–04, "Ví dụ GS-1024"), while `booking.html` used lining figures. Seen by Vy; the assistant then listed every element with digits and its computed `font-variant-numeric`.
- Changed: `styles.css` — `font-variant-numeric: lining-nums proportional-nums` on `body`, repeated on `.service-no` and `.step-number` because a `font:` shorthand resets it; the now redundant declaration on `.booking-main` removed; the calendar axis keeps tabular figures. `PROTOTYPE.md` §6. Commit `dfb905d`.
- Checks (assistant): the same element scan on all three pages shows no Playfair digits without lining figures; crops of "Thứ Bảy, 24/10" and the process steps looked at; `check_browser.py` 9/9 `failures: []`. Checks by a person: Vy noticed the difference.

### 56 — Final W3C uploads by Vy (09/11/2026)

- Tool: none for the check (Vy, a person); Claude Code (Claude Opus 5.5) saved the files. Vy uploaded the final `index.html`, `studio.html` and `booking.html` to https://validator.w3.org/nu/ (vnu 26.11.9) by File upload after the last HTML change (commit `34a5f1c`) and sent the three screenshots: "Document checking completed. No errors or warnings to show." on each.
- Changed: `checks/validator-index.png`, `validator-studio.png`, `validator-booking.png` replaced by Vy's screenshots (unchanged); each `.txt` records who uploaded, the checker version and the SHA-256 of the file in the repository at that time; `checks/README.md`, `PROTOTYPE.md` and `SELF_ASSESSMENT_REPORT.md` no longer say the studio and booking receipts are stale.
- Rejected: none.
- Checks: W3C by a person (Vy), 0 errors and 0 warnings on all three pages. The screenshots do not show a file hash; they arrived at 18:22, after the last HTML commit at 17:12.

### 57 — Console, keyboard and accessibility checks by Vy (09/11/2026)

- Tool: none for the checks (Vy, a person, in Chrome DevTools); Claude Code (Claude Opus 5.5) explained the steps and saved the files.
- Checks by a person (Vy), on the final pages: at 360, 768 and 1280 px she typed the three Console lines on index, studio and booking — width 360/768/1280, `scrollWidth > clientWidth` `false`, right-edge filter `[]`, 9 of 9 (`checks/manual-console-*.png`). She opened the full accessibility tree of `studio.html` (skip link, banner, navigation "Điều hướng studio", main with the level-1 heading, two complementary landmarks and a region, contentinfo; `checks/manual-a11y-studio-tree.png`). She pressed Tab through the pages and answered "có" when asked whether the brown focus outline shows around every link and button.
- JavaScript: asked afterwards, Vy said it was disabled for all of these checks ("mình tắt hết ròi á"); the screenshots themselves do not show it. The keyboard check has no screenshot.
- Mistakes found: none.
- Changed: `checks/README.md` (new section, to-do items 1–2), `SELF_ASSESSMENT_REPORT.md` (the "Not checked by a person" line), four screenshots added unchanged.

### 58 — Criterion 5 re-scored (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy asked where the last 2 points were lost.
- Mistake found, and the check that caught it: the reason for holding back 2 points on criterion 5 ("the framework, spacing scale and breakpoints were chosen by the assistant and live in the rules file, not in what we typed") no longer matched `brief.md`, which since this session contains Vy's prompt stating every constraint in the rubric's 9–10 row. Caught by the assistant comparing the rubric text with `brief.md` line by line.
- The assistant offered 9 (the complete prompt came late) or 10; Vy chose 10.
- Changed: `SELF_ASSESSMENT_REPORT.md` — criterion 5 8 → 10 with the new reason and the accepted limit; total 98 → 100; ZIP name `23120192-23120193-23120201_100.zip`. Not changed: the pages.
- Checks (assistant): the rubric text extracted from `PA2-rubric-responsive-prototype.pdf` and compared with `brief.md`. This is a self-assessment, not a lecturer mark.
- Correction the same day (assistant's mistake, caught by the assistant re-reading `brief.md` before answering Vy): the new criterion 5 reason said the two prompts Vy pasted into Codex on 08/11 "state the same constraints", and the assistant had told Vy that `brief.md` lines 30 and 82 did too. Lines 30 and 82 are assistant text ("not user quotations", "written by the assistant"), and the two Codex prompts were written by Claude Code at Vy's request. The reason now says so and cites what Vy herself sent before 09/11: the lecturer's assignment on 04/11 and her answer leaving the CSS choice to the assistant (commit `91ffb9a` and the next one).

### 59 — Clash icon on the calendar and one long sample name (10/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy brought a second review of the submission (made in another assistant session) and asked to fix what it found, if the faults are real.
- Mistakes found, and the check that caught them (the second review):
  - From 768 px the clash block on `studio.html` was marked only by hatching and a dashed red border; its words appeared only on hover or focus. The warning under the chart states the clash in words, but on the chart itself the block relied on hatching, which the brief's "Fix these" ("a clash must not be shown by colour or hatching alone") can be read to forbid. It also looked like the empty, screen-reader-only block rejected in entry 48.
  - No sample item was really long, while the rubric asks for at least one long item (a long Vietnamese name or title) to show the layout survives it.
- Changed: `studio.html` — the warning icon of the clash note now sits in the middle of the hatched block (and before the text of the clash item on phones); "Lê Ngọc Hân" in the conversation list became "Tôn Nữ Hoàng Phương Bảo Ngọc" (avatar N). `styles.css` — `.clash-icon`, block content centred. `PROTOTYPE.md` §4 (calendar row, conversation list row); `SELF_ASSESSMENT_REPORT.md` — criterion 5 claimed as 9 instead of 10 (Vy's choice: the complete prompt came on 09/11, after the pages existed), total 99. Commits `0d8d686`, `18c9792`.
- Not changed, after checking against the brief and the rubric: the booking times hidden on the chart (they are read from the time axis, the names are visible, phones show the times in words); the crowd photo on the *Kỷ yếu lớp* card (licensed CC BY-SA 4.0, source named, which the brief allows); the visually hidden h1 on `studio.html` (the rubric asks for one h1).
- Rejected: a line of text across the calendar or inside the clash block (Vy turned it down in entry 50; one hour is 45–48 px wide at 1100–1280 px).
- Checks (assistant): browser script with JavaScript off at 360/768/1280 on all three pages — no horizontal scroll, nothing past the right edge, no target under 44 px, no text under 16 px, no clipped input, labels focus their fields, flow index → studio → booking; `check_browser.py` `failures: []`, screenshots regenerated; Mai's row measured and looked at in crops at 1280/1100/768/360 px (icon inside the block, "Kỷ yếu" starts after it); the long name wraps at 360 and 1280 px. Check by a person: Vy uploaded the new `studio.html` to the public W3C checker, vnu 26.11.10: 0 errors, 0 warnings (`checks/validator-studio.png`).

### 60 — Strict grading: clash warning, visible studio title, shorter index (10/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy asked for the strictest possible grading of the whole submission and then to fix what it found.
- Mistakes found, and the check that caught them (the strict grading, reading the pages against the brief and the rubric):
  - `studio.html` from 768 px: the time of each booking was only in screen-reader text, and the clash was explained in words only in a hover tooltip and in the warning, which did not say which block it meant.
  - The clash block had `tabindex="0"` on a list item with no role.
  - The page's only h1 was visually hidden.
  - `index.html`: the grid of 40 crops of the same six photos made the page long and drew attention away from its main action.
- Changed: first a list *Chi tiết từng tài nguyên* under the chart with every booking in words (`2af7fb7`). Vy found it odd that it repeated the chart and asked for only the clash sentence; the list was reverted (`b218c71`), and the warning under the chart now names the hatched block: "Trùng lịch 08:00–09:00 (ô sọc ở hàng Makeup · Mai): chụp lúc 09:00 cần makeup 08:00–09:00, nhưng Mai bận 08:00–12:00. Linh đã đồng ý 14:00." The clash block is no longer focusable (the tooltip stays on hover). The studio h1 "Tư vấn & xếp lịch" is a visible title row above the three columns (`15026e2`). The 40-tile grid is removed from `index.html` (`d644966`); unused CSS removed (`948fe9b`). `PROTOTYPE.md` and `checks/README.md` updated (`96f9819`).
- Rejected: the detail list (Vy, above); changing the "Kỷ yếu" block, whose label wraps to two lines beside the clash block (the overlap is what shows the clash, and the label is not covered).
- Checks (assistant): browser script with JavaScript off at 360/768/1280 on all three pages — no horizontal scroll, nothing past the right edge, no target under 44 px, no text under 16 px, no clipped input, labels focus their fields, one h1 and no skipped level; `check_browser.py` `failures: []`, screenshots regenerated; contrast scan of rendered text with no pair under 4.5:1; crops of the calendar and the studio title at 360/768/1280 and of the end of `index.html` looked at. Checks by a person: Vy uploaded the new `index.html` and `studio.html` to the public W3C checker, vnu 26.11.10: 0 errors, 0 warnings (`checks/validator-index.png`, `checks/validator-studio.png`).

### 61 — Commit messages without Co-Authored-By; the team repository starts at PA#2 (09/11/2026)

- Tool/request: Claude Code (Claude Opus 5.5). Vy asked (a) to remove the "Co-Authored-By: Claude" lines from the commit messages, and (b) to start the team repository at the first PA#2 commit before pushing it to the new private team repository github.com/NhatVy177/gradstudio-pa2.
- Changed: the Git history, not the files. (a) `git filter-branch --msg-filter` removed the trailer from 53 commits, and later from 22 and then 3 more commits before they were pushed. (b) The first PA#2 commit (`e5ff5e9`: `AGENTS.md`, the brief and the PA#1 baseline) became the first commit of the repository; the eight PA#1 commits (30/10, up to `7a0ec9a`) stay in the class repository github.com/NhatVy177/gradstudio. Commit references in `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md`, `assets/README.md` and the W3C receipts were updated to the new hashes. Authors and dates are unchanged. `brief.md` still quotes the 08/11 prompt that asked Codex to add the trailer; the trailers were removed afterwards as described here.
- Rule: `AGENTS.md` says "Never rewrite existing Git history". The team chose to rewrite these commits anyway and records it here. Only commits that had not been pushed to the team repository were rewritten.
- Checks (assistant): the file tree of the last commit is identical before and after each rewrite (`git rev-parse HEAD^{tree}`); no Co-Authored-By line is left; every commit hash cited in the docs exists in the repository, except `7a0ec9a`, which is in the class repository; backup bundles were kept outside the repository.

## PA#3 — Front end in React, on a written API contract and a mock

### 1. Repository scaffold, rules file and team plan — 2026-11-18

- **Who / Tool:** Nguyễn Nhật Vy · Claude (claude.ai, Claude Opus 5.5)
- **Request:** "Restructure the repo so it is convenient to use; write a Vietnamese file listing what the lecturer requires; write AGENTS.md / CLAUDE.md constraining the AI-LOG, how code is written and how it is pushed; split the work into sprints and adjust the assignment" — inputs: the milestones-and-rubrics page, the GradStudio brief, the PA#2 rubric, and the team's earlier assignment doc of 16/11.
- **Changed:** `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/team/{YEU-CAU,KE-HOACH,HUONG-DAN,PO-DECISIONS}.md`, `docs/api/README.md`, milestone templates at the root, `package.json`, `.prettierrc.json`, `eslint.config.js`, `.github/workflows/ci.yml`, `.github/pull_request_template.md` · committed on 2026-11-21 in this repository, see entry 2
- **Rejected:** the assistant proposed moving the 21/11 milestone to "contract + mock first, lighter Figma, back end after 2/12"; Vy kept the team's plan (full Figma + back-end foundation by 21/11) and the contract sprint was added after it instead. Accepted its proposal of SQLite. Items dropped from the team's 16/11 plan at the same time, because no rubric scores them: public deployment (PA#6 runs on a laptop), Google sign-in / e-mail activation / password reset (F2 only needs demo accounts), Socket.IO in PA#3 (the mock may use Node built-ins only), Passport.js (plain `jsonwebtoken` is enough for PA#4).
- **Went wrong → caught by → told it:** <fill in after review — e.g. anything in AGENTS.md that does not match the rubric>
- **Checks:** assistant ran `npm run check` (Prettier + ESLint) on the scaffold; Vy <fill in: read AGENTS.md against the PA#3 rubric, first CI run on GitHub>
- **Not checked yet:** `contract-check` (not received yet); definitions of R1–R9 and S1–S5 (in the PA#4 assignment).

### 2. Move the PA#2 repository to the PA#3 layout — 2026-11-21

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Opus 5.5)
- **Request:** "đọc PA#3 và xem thử mình nên cấu trúc lại như thế nào ở bên git của pa2 và tiếp tục thực hiện" (brief.md § PA#3 task prompts, 2026-11-21)
- **Decision:** continue in the PA#2 repository instead of a new empty one (the plan in the 18/11 setup guide), because the PA#3 rubric wants the PA#2 `brief.md` "in the history" and the PA#2 log entries kept above `## PA#3`.
- **Changed:** branch `vy/pa3-repo-layout`: dcb0e74 PA#1 material → `docs/pa1/`; bf337f2 PA#2 pages and evidence → `docs/pa2/` (`git mv` only); ef523cc links in `docs/pa2/PROTOTYPE.md`; 1b23feb `docs/requires/`; 909518a `AGENTS.md` rewritten for PA#3; 6ca190e layout READMEs, `.gitignore`, `.editorconfig`, `.gitattributes`; 877432f `docs/team/` (HUONG-DAN §1 rewritten for the PA#2 repository); efbda0f gates; 4e3fbad `brief.md`, `AI-LOG.md` (PA#2 entries under `## PA#2`, headings one level down, text unchanged), `SELF_ASSESSMENT_REPORT.md`, `HARNESS.md`, `FRONTEND.md`, `BACKEND.md`; 5945922 `docs/api/README.md`.
- **Rejected:** the 18/11 scaffold's plan of a new, empty repository (HUONG-DAN.md §1 of that draft), because the PA#2 history has to stay; reformatting the archived PA#2 files to satisfy Prettier, because that would change the old evidence — the archives are ignored by the gates instead.
- **Went wrong → caught by → told it:** (1) the 18/11 scaffold (entry 1) put the mock and Express on port 4000; the PA#3 rubric says `PORT`, 3001 by default, proxied in both `server.proxy` and `preview.proxy` → caught by the assistant reading `docs/requires/PA3-rubric-react-front-end.md` → changed in `AGENTS.md`, READMEs, `brief.md`, `docs/api/README.md`, `docs/team/KE-HOACH.md`. (2) After the move, `npm run check` failed on 15 archived files in `docs/pa2/` → caught by Prettier locally → not reformatted, because the PA#2 W3C receipts are tied to the file hashes; the archives are ignored by Prettier and ESLint (HARNESS.md §3).
- **Checks:** assistant ran `npm ci` and `npm run check` (passes); checked that the AI-LOG merge deletes only the 62 heading lines; checked that commit e5ff5e9 exists before quoting it in HARNESS.md. Vy (2026-11-22) checked that the two move commits only change paths and keep every file's content; that the 61 PA#2 entries are unchanged apart from the heading level; ran `npm run check` (passes); opened the three PA#2 pages from `docs/pa2/` at 360, 768 and 1280 px: no horizontal scroll, no broken images, one `h1` per page, every field has a label; the flow index → studio → booking works.
- **Not checked yet:** CI on GitHub (branch not pushed); review by Hằng or Yến; `contract-check` (file from the assignment not in the repository yet).

### 3. Review and publish the PA#3 layout branch — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · OpenAI Codex (GPT-6).
- **Request:** excerpts of the user's handoff in `brief.md`, “2026-11-22 · Vy · review and publish the layout branch”.
- **Changed:** local repository configuration `user.name` set to `Nguyễn Nhật Vy` for future commits; existing history kept. `59df466`: `docs/api/README.md`, added the missing request before the failed sign-in response and a Changes line; `brief.md`, recorded the handoff excerpts; this review entry. Follow-up documentation correction: `README.md`, demo-account anchor; `HARNESS.md`, CI workflow date corrected to its first commit on 2026-11-21, with the first run still pending.
- **Rejected:** no human rejection received in this session. Auth, mock and React implementation and deletion of the old scaffold were not part of this review.
- **Checks (assistant):** `npm run check` passed before corrections. Verified 11 commits above `main`, a clean initial worktree and no `Co-Authored-By` trailers in those commits. `dcb0e74` contains 9 unchanged renames; `bf337f2` contains 72 unchanged renames. Compared all 61 PA#2 entries with `main:AI-LOG.md`: identical apart from heading levels. Opened `docs/pa2/index.html` in headless installed Chrome through Python Playwright, JavaScript disabled, 1280 px: title and h1 present, 22 images, none broken. This was an assistant check, not a check by Vy.
- **Evidence limitation:** W3C receipt hashes match CRLF working-tree bytes for index/studio and LF Git blob bytes for booking. The corresponding Git blobs are unchanged from `main`; a fresh LF checkout will not match every historical receipt hash. No archive files or receipts were edited.
- **Went wrong → caught by → correction:** review found an unpaired `401` example in `docs/api/README.md`; added its request. README used `#demo-accounts` instead of the numbered heading `#3-demo-accounts`; corrected the anchor. HARNESS listed CI since 18/11 although its workflow was first committed on 21/11; corrected the date against Git history. An initial one-off log comparison script assumed unpadded entry numbers and failed; reran it using the actual `01` heading and confirmed the content comparison.
- **Human checks:** not supplied in this session; the placeholders in entries 1–2 remain for Vy to complete.
- **Pending at this point:** post-correction gates, push, PR and first CI run; Hằng/Yến review; `contract-check` (assignment script absent); React standing brief still marked draft. The collaborators API currently lists only the repository owner; no reviewer username has been inferred.

### 4. Rebalance the feature owners and plan the days up to PA#6 — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** see brief.md § PA#3 task prompts, 2026-11-22 (in Vietnamese; recorded after the session)
- **Changed:** `docs/team/KE-HOACH.md` · commit c0c467a. F7 moved to Vy and R9 (reminder e-mails) to Yến; the contract files for bookings and conversations split into an admin file and a customer file; a day-by-day plan for sprints 1–2 with PA#3 finished and submitted on 1/12 and 2/12 as the buffer; owners for PA#4–PA#6 written from the three rubrics in `docs/requires/`; a section 7 listing the decisions of 22/11; SQLite replaced by PostgreSQL. As the prompt asked, the assistant stopped before editing and asked about two contradictions (the database; "submit on 1/12" against the 2/12 milestone), and Vy decided both.
- **Rejected:** (1) the assistant leaned towards freezing on 1/12 and submitting before 20:00 on 2/12; Vy chose to submit on 1/12 and keep 2/12 as the buffer. (2) The assistant proposed to wait for the PA#4 assignment and re-split the owners after 2/12; Vy asked to divide everything up to PA#6 now, because the three rubrics are already in `docs/requires/`. (3) The assistant assumed Figma would end on 23/11; Vy set the deadline to 22/11.
- **Went wrong → caught by → told it:** (1) The plan and `AGENTS.md` (entry 1) said SQLite → caught by reading `docs/requires/PA4-rubric-express-back-end.md` (PostgreSQL or MongoDB, `DATABASE_URL` only, `npm ci --ignore-scripts`) → Vy chose PostgreSQL; `AGENTS.md`, `README.md` and `docs/team/YEU-CAU.md` still say SQLite and will change in their own commit. (2) The assistant wrote "Thứ Hai 1/12" in a heading, but 1/12/2026 is a Tuesday → found when it re-read the file before the commit; fixed in the same commit.
- **Checks:** assistant ran `npm run check` (passes) and compared the number of ticked boxes before and after (2 and 2). Vy read the PA#4, PA#5 and PA#6 parts of the plan and agreed with them.

### 5. Replace SQLite with PostgreSQL in the docs — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "sửa luôn cả 3 file để đồng nhất việc dùng PostgreSQL" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session)
- **Changed:** `AGENTS.md`, `README.md`, `docs/team/YEU-CAU.md` · commit 3700976; `HARNESS.md` rules file timeline row · commit b7c9044
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `npm run check` (passes) and searched the repository for other mentions of SQLite (only `.gitignore` patterns remain, on purpose).

### 6. Auth contract — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: viết contract đăng nhập…" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session)
- **Changed:** `docs/api/README.md` (owners table, Endpoints table) · commits 6edfa80, ee59349; `docs/api/auth.md` (new) · commit ee59349
- **Rejected:** nothing; Vy kept all six choices the assistant made (e-mail pattern, unknown fields → 400, broken JSON → 400, `/api/auth/me` answers 500 in mock `error` mode, two identical 401 answers, `u-linh` as Linh's id).
- **For the mock (Vy):** `/api/auth/me` failing with 500 must keep the token and offer Retry; give every demo account a stable id.
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran a script that checks the http blocks alternate request and response, that every response body is valid JSON and that every error code is in the README table; and `npm run check` (passes)

### 7. Availability contract — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: viết contract kiểm tra trùng lịch và contract nhắc lịch…" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session). Only the availability part was done; the reminders part waits for `payments.md`.
- **Changed:** `docs/api/availability.md` (new), `docs/api/README.md` (Endpoints table) · commit e9eadc2; `brief.md` · commit 04c0c0d; fixes to `docs/api/availability.md` after review · commits e890402 (items of one request are checked against each other, new `otherItemIndex` field and example), 2f3232a (wording on the data the examples need, suggestions and unknown fields).
- **Rejected:** (1) the first draft's rule that the items of one request are not checked against each other; (2) the first draft's statement that the mock already has the data, and that Tuấn and Phòng B are free all day with no other booking (replaced by the exact free ranges the examples need); (3) the first draft's wording about unknown fields, where the description promised a message naming the field but the table gave a fixed message (now the field name is the key in `details.fields` and the message is fixed).
- **Went wrong → caught by → told it:** the first draft explicitly excluded overlap checks between items of the same request, so two overlapping jobs for the same person could get `available: true` when no stored booking clashed → caught by a review of the draft → told it to check items against each other and describe the response clearly.
- **Checks:** assistant ran a script that checks the http blocks alternate request and response, that every response body is valid JSON and that every error code is in the README table (rerun after the fixes: 12 blocks); and `npm run check` (passes). The examples were not sent to a mock (none exists yet).

### 8. README: how to run and how to find your tasks — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "cập nhật file readme, cách chạy dự án (nếu có), cách các thành viên đọc để biết phân công của mình" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session)
- **Changed:** `README.md` · commit aa6463b; `brief.md` · commit c10c002
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `npm run check` (passes) and compared the owner table with KE-HOACH.md §2 row by row. The links to the headings in KE-HOACH.md and docs/api/README.md were not opened in a browser.

### 9. Align the unknown-field wording in the auth contract — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** follow-up to entry 7: the review note that `availability.md` said the message names the unknown field while its table gave a fixed message. The assistant checked `auth.md` for the same wording and proposed the fix; Vy answered "làm tiếp". No separate prompt, so nothing was added to `brief.md`.
- **Changed:** `docs/api/auth.md` · commit a8256d4
- **Rejected:** nothing
- **Went wrong → caught by → told it:** the same inconsistency was in `auth.md` since entry 6 (the description said the message names the field, the table gave a fixed message) → found when the assistant applied the review note to `availability.md` and searched `auth.md` for the same sentence → the sentence now says the field name is the key in `details.fields` and the message is fixed.
- **Checks:** assistant ran `npm run check` (passes) and Prettier on the file; it did not send the examples to a mock (none exists yet).

### 10. Follow-ups: costume wording, PO decisions, B5 timing — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "1,2,3,4 làm đi" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session); the four items were proposed by the assistant in the message before it and are listed in brief.md
- **Changed:** `docs/api/README.md` · commit 7eaf958; `docs/team/PO-DECISIONS.md` · commit 7587688; `docs/team/KE-HOACH.md` · commit e733e82; `AI-LOG.md` entry 9 · commit b1fb492; `brief.md` · commit 1fb9c52
- **Rejected:** nothing
- **Went wrong → caught by → told it:** the assistant told Vy that a stopped command "had not run", but the merge commit cadea05 existed → caught when Vy asked what had been committed and the assistant read `git reflog` → the assistant now checks git before reporting what a stopped command did
- **Checks:** assistant ran `npm run check` after each commit (passes). The link column in PO-DECISIONS.md is "chưa đăng" until Vy posts the answers.

### 11. Link the product owners' post in PO-DECISIONS.md — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: điền link bài đăng vào docs/team/PO-DECISIONS.md…" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session)
- **Changed:** `docs/team/PO-DECISIONS.md` · commits fcf98f2 (post link in all ten rows), e439658 (each row linked to its question comment and answer comment); `brief.md` · commits afa6116, 044e73b
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `npm run check` (passes), checked the form of the URLs and that all ten rows were replaced. The links were not opened in a browser. Vy said the answers were posted unchanged from the text in the file.

### 12. Add the no-middle-dot text rule to AGENTS.md — 2026-11-23

- **Who / Tool:** Nguyễn Thị Trúc Hằng · Claude Code (Claude Opus 5.5)
- **Request:** add to `AGENTS.md` the text rule Hằng already uses in the customer Figma Make `guidelines/Guidelines.md`: never join pieces of text on one line with "·" (or "•", "|", "/", "–"), use two lines, "Label: value", chips or a comma sentence instead, so assistants keep the rule when the screens are coded in React.
- **Changed:** `AGENTS.md` §5 Front-end rules, one new bullet with the four alternatives and the exception for time ranges and dates · commit 453cc83
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `git diff --stat` (7 insertions) and pushed `df55450..453cc83` to `origin/main`; `npm run check` could not run because the repository's packages are not installed (`npx` refused to download Prettier)

### 13. Mock server skeleton, demo accounts, sign-in and clash check — 2026-11-22

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: viết khung mock. CHỈ sửa trong mock/. …" (brief.md § PA#3 task prompts, 2026-11-22; recorded after the session)
- **Changed:** `mock/server.mjs`, `mock/README.md` · commit f66f9b4; `mock/data/users.json`, `mock/server.mjs` · commit bb02167; `mock/data/busy.json`, `mock/data/suggestions.json`, `mock/server.mjs` · commit 66fbb22; `brief.md` · commit 3906786
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing
- **Checks:** assistant ran `npm run check` before each commit (passes). It sent the 15 examples of docs/api (README 2, auth 7, availability 6) in order to a freshly started mock with a temporary script outside the repo: all 15 matched. It tried the four modes (normal, slow, error, empty) on one path and some edge cases (broken JSON body, unknown path, unknown resource, two items clashing with each other). The code commits were made between 23:56 and 23:59 on 22/11; the brief.md entry was committed at 02:40 on 23/11 and this entry at 02:41, about 2 hours 40 minutes after the last code commit.
- **Not checked yet:** the mock was not tried from a browser through the Vite proxy (no client yet); the script that sends the examples is not in the repo, so CI does not run it.

### 14. Plan split and owner sync after the Jira assignment — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** two prompts, both in brief.md § PA#3 task prompts, 2026-11-25: "bạn chỉnh lại file kế hoạch giúp mình sao cho theo ý này …" (with Vy's Jira list) and "sửa README.md (dòng 45–60) còn bảng chủ tính năng có cột Review, F8 ở Hằng, F11 ở Yến. …". Both were committed to brief.md before the work.
- **Changed:** `docs/team/KE-HOACH.md` · commit 2a2d614 (F8 screens and F11 to Vy, Review column dropped, contract/mock/screen dates, new section 8); `docs/api/README.md` · commit 79e22ae; `README.md` · commit bdd861e; `AGENTS.md` · commit 1d2a970; `brief.md` · commits c058481, f816fae
- **Rejected:** nothing
- **Went wrong → caught by → told it:** the first two runs of the script that edits KE-HOACH.md failed (a shell syntax error from the heredoc, then a wrong script path) → the shell error and `git diff --stat` showing no change to the file → the assistant wrote the script as a file in its scratchpad and ran it again. The file was not changed by the failed runs.
- **Checks:** assistant ran `npm run check` and Prettier after each edit (passes), and `grep` for the old dates and the word Review in KE-HOACH.md; it compared the new dates and owners with the Jira list Vy pasted. The Jira board itself and the Figma site were not opened by the assistant (the Figma page returned only its title). Vy has not yet read the diffs.
- **Not checked yet:** the dates for contract-check (28/11), the review of docs/api (27/11) and the standing brief (27/11) are the assistant's choice, Jira has none; B5 keeps "before 25/11"; HARNESS.md section 1 has no row yet for the AGENTS.md change in 1d2a970; entry numbers 12 here and on origin/main will collide at the next merge.
- **Correction 2026-11-25:** the entry numbers named in the last line above collided with entry 12 of origin/main. When origin/main was merged into this branch, this entry became 14 and the mock skeleton entry became 13; the commit ids quoted in them are unchanged.

### 15. Fix the duplicate AI-LOG entry numbers before the pull request — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Bạn giúp minh sửa số entry AI-LOG trùng nhen bằng cách … merge main vào nhánh rồi đánh số lại entry của bạn thành 13 và 14 …" (brief.md § PA#3 task prompts, 2026-11-25; committed before the work)
- **Changed:** `AI-LOG.md` · merge commit 89ea74e (origin/main merged into vy/mock-skeleton; the mock skeleton entry 12 became 13 and the plan entry 13 became 14; Hằng's entry 12 kept; a dated correction line added to entry 14); `brief.md` · commit b805c94
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `git fetch`, `git merge origin/main` (one conflict, in AI-LOG.md only; AGENTS.md merged without conflict and holds both the middle-dot rule and the reviewer rule), `grep` for leftover conflict markers (none), `grep` of the entry headings (12, 13, 14 in order), Prettier and `npm run check` (pass). It searched brief.md, README.md, HARNESS.md and docs/team for references to entry numbers and found none to update.
- **Not checked yet:** the branch was not pushed after the merge; the pull request has not been opened or reviewed.

### 16. Payments, reminders and admin contracts — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: viết ba contract payments.md, reminders.md, admin.md. …" (brief.md § PA#3 task prompts, 2026-11-25; committed before the work). Vy then chose the way to handle the missing `bookings-admin.md`: write the payment examples on the assumption that its example creates GS-1024 for linh.
- **Changed:** `docs/api/payments.md` · commit c8c8bb0; `docs/api/reminders.md` · commit 1cf71c4; `docs/api/admin.md` · commit 2ea7fe0; `docs/api/README.md` (Endpoints table, 8 rows, in the same three commits); `brief.md` · commit bae02d8
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `npm run check` and Prettier before each commit (pass), counted the `http` blocks in each file (payments 12 pairs, reminders 3, admin 9), and compared the layout, the error shape, the field-message style and the error codes with `auth.md`, `availability.md` and the code table of `docs/api/README.md` (no new code was needed, `PAYMENT_FAILED` was already there). It read the R3, R4, R6, R8 and R9 text of the PA#4 rubric for the payment and reminder rules. Vy chose the approach to the dependency on `bookings-admin.md` and answered "nothing" for Rejected and Went wrong.
- **Not checked yet:** no example was sent to the mock, which has none of these endpoints yet; `contract-check` is not in the repo. The payment examples need the example of `bookings-admin.md` (Yến) that creates GS-1024 for linh in `Chờ cọc 30%`, and that file does not exist yet. Paying the remaining 70% has no success example, because it needs previews and a photo choice from `gallery.md`. The payment status names (`Chờ thanh toán`, `Đã thanh toán`, `Thất bại`) and the weekday and weekend opening hours of `admin.md` still have to be compared with `bookings-admin.md` and with Figma screen S2.

### 17. Finalise the standing brief — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Mình chọn cách thêm danh sách G1–G11 ngắn, các quyết định PO, mục "Fix these" và ghi chú trang thanh toán thử, khoảng 15 dòng, rồi mới chốt. …" (brief.md § PA#3 task prompts, 2026-11-25; committed before the work). Vy first asked what was needed for criterion 7 and chose option B of three the assistant listed; Vy then approved the assistant's draft of the text unchanged and gave the Figma link.
- **Changed:** `brief.md` · commit 774aa4b (standing brief: Status line, the steps G1–G11, product owner decisions, the test payment page, the Fix these list); `docs/design/README.md` · commit 77c9711 (Figma prototype link); `brief.md` prompt entries · commits 9375553, c4e2736
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing went wrong
- **Checks:** assistant ran `npm run check` and Prettier before each commit (pass). It compared the standing brief with the nine points of criterion 7 in the PA#3 rubric before proposing the changes, and wrote the eleven steps from the G1–G11 table of that rubric and the decisions from `docs/team/PO-DECISIONS.md`. Vy read the draft in the chat and approved it.
- **Not checked yet:** a teammate has not read the brief yet, and it has not been pasted into the assistant; the dates of both are to be added to its Status line as they happen. The assistant could not read the Figma site (it only returned the title "GradStudio – Quản trị"), so the link is as Vy gave it and the frame names were not compared with the site.

### 18. Client skeleton: package, Vite, API client, auth, role guard, sign-in — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Opus 5.5)
- **Request:** "Việc cần làm: dựng khung client/. …" (brief.md § PA#3 task prompts, 2026-11-25; committed before the work). Vy pasted the whole standing brief into the same message, above the task; its Status line records that date.
- **Changed:** `client/package.json`, `client/package-lock.json` · commit 9641f17; `client/vite.config.js`, `client/index.html`, `client/src/main.jsx`, `client/src/App.jsx`, `client/src/styles/tokens.css`, `client/src/styles/base.css`, `client/src/assets/fonts/` · commit 22f473e; `client/src/api/`, `client/src/auth/`, `client/src/components/AsyncView.jsx`, `client/src/pages/NoAccess.jsx`, `client/src/styles/components.css` · commit ce9fcc2; router, layout, sign-in screen, role homes, not-found screen, `client/src/styles/layout.css`, and the sign-out fix in `AuthContext.jsx` and `RequireRole.jsx` · commit 2ae3b78; `brief.md` · commit 9a03e5a
- **Rejected:** nothing
- **Went wrong → caught by → told it:** pressing Đăng xuất on a guarded screen sent the user to `/dang-nhap?next=%2Fkhach-hang`, so the next person to sign in with another role would land on the no-access screen → caught by the check "sign out clears the token and goes to sign-in" of the assistant's temporary headless Chrome script (44/45 on the first run) → the assistant changed sign-out to go to `/dang-nhap` without `next`, added a check that thao signs in right after linh signs out and lands on `/quan-tri`, and reran the script (46/46) before the commit
- **Checks:** assistant ran `npm run check` and `vite build` before each commit, `git diff -- docs/api mock` (empty), and a temporary script outside the repo that starts the mock and `vite preview` and drives headless Chrome: the preview proxy reaches the mock; a guarded route sends a signed-out user to sign-in with `next` and back; empty submit shows one message per field tied with `aria-describedby`; a wrong password shows the API message and keeps the e-mail; the five demo accounts land on their homes; a wrong role sees the no-access screen; an unknown path shows not-found; a reload keeps the session and sends `GET /api/auth/me` once; at 360, 768 and 1280 px no sideways scroll, one `h1`, the four landmarks, labelled inputs and tap targets of at least 44 px; mock `slow` shows the checking state, `error` shows the message with Thử lại and keeps the token, Thử lại works once the mock is back in `normal`, `empty` still signs in. Vy has not tried the app in a browser yet.
- **Not checked yet:** the W3C checker (it sends the HTML to an outside service); the colours and fonts against the Figma frames (they come from the PA#2 palette, because the assistant could not read the Figma site); no teammate has read the standing brief yet. The role home routes (`/khach-hang`, `/quan-tri`, `/nhan-vien`, `/he-thong`) still have to go into `FRONTEND.md` §4.

### 19. Fix the client lock file that failed CI — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Opus 5.5)
- **Request:** "hãy sửa lại những lỗi này: …" (brief.md § PA#3 task prompts, 2026-11-25; committed before the work). The steps were the assistant's proposal after Vy asked what the red CI check on the pull request meant.
- **Changed:** `client/package-lock.json` · commit 69c2bc8 (adds the missing `@emnapi/core` and `@emnapi/runtime` entries; `client/package.json` and the package versions are unchanged); `brief.md` · commit 952187c
- **Rejected:** nothing
- **Went wrong → caught by → told it:** the lock file the assistant generated on Windows in commit 9641f17 named `@emnapi/core` and `@emnapi/runtime` (optional packages of Vite's build tool on other systems) without their entries; the assistant had only run `vite build` on Windows, not `npm ci` as CI runs it → caught by CI, step Client build of `CI / gates` on commit 095a8cf: `npm ci` refused the lock file ("Missing: @emnapi/core@2.0.0-beta.2 from lock file") → Vy told it to regenerate the lock file without changing `package.json`, check with npm 10 (the version CI uses with Node 22), then commit and push
- **Checks:** assistant ran `npm install --package-lock-only` with npm 10.9, `npm ci --dry-run --os=linux --cpu=x64` with npm 10.9 (passes and installs `@emnapi/core`), `npm ci` and `vite build` on Windows, `npm run check` (pass), and read the GitHub Actions result for commit 69c2bc8: `CI / gates` succeeded for both the push and the pull_request runs.
- **Not checked yet:** the pull request has not been reviewed by Hằng or Yến.

### 20. Mock for admin, payments and reminders — 2026-11-25

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: viết mock cho admin, payments và reminders. …" (brief.md § PA#3 task prompts, 2026-11-25; committed before the work).
- **Changed:** `mock/server.mjs`, `mock/data/users.json` (adds `createdAt`), `mock/data/settings.json` · commit 6614499 (Admin accounts and settings); `mock/server.mjs` (routes with `:id` segments, payments), `mock/data/bookings.json` (GS-1024 in `Chờ cọc 30%`) · commit 5439b9a; `mock/server.mjs` (reminder list) · commit 354c94f; `brief.md` · commit 9c4b2c2
- **Rejected:** nothing
- **Went wrong → caught by → told it:** nothing in the mock was caught by a check. Two mistakes were in the assistant's own temporary check scripts, not in the mock or the repo: one expected 3 Admin accounts where the data has 2 (caught on its first run), and one write over an older script file failed because the file had not been read first.
- **Checks:** assistant ran, with temporary scripts outside the repo, every example pair of `admin.md`, `payments.md` and `reminders.md` against a fresh mock in that order (24 of 24 match on status and body); cases the examples do not show (a new Admin can sign in, an e-mail used in another letter case, `role` refused, bad hours and `reminderLeadHours`, another customer's booking and payment give 403, a second payment for the same part is refused, `sendAt` follows `reminderLeadHours` at the time of the deposit, each customer sees only their own reminders); on a scratch copy of the mock with extra bookings, the `SLOT_CLASH` answer after a deposit and the payment of the remaining; the four modes on each endpoint; `npm run check` before each commit. Vy has not run the mock by hand.
- **Not checked yet:** the contracts are not merged into `main` (they are in the same pull request); GS-1024 sits in `mock/data/bookings.json`, so Yến's mock for `bookings-admin.md` must not create it a second time; `POST /api/availability/check` does not yet see the slot of a booking held by a deposit.

### 21. Five PO decisions of 26/11 in PO-DECISIONS.md — 2026-11-26

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Bạn giúp mình commit file PO-DECISIONS.md nhen. …" (brief.md § PA#3 task prompts, 2026-11-26; committed before the work). Before it, Vy asked in a question-and-answer talk how to answer five questions from another team, and the assistant drafted answers; those drafts are not in the brief.
- **Changed:** `docs/team/PO-DECISIONS.md` rows 11 to 15 · commit 6bd7e20 (the text Vy posted in the course group, with the link to the question and to Vy's reply); `brief.md` · commit 779674a
- **Rejected:** (1) the assistant's first answer to the question on Kỷ yếu lớp fixed the booking price as the price per person times the number of people and said the photo limit is that of the whole booking, not per person; Vy asked the assistant to check the brief, which has nothing on this (it only shows "từ 350.000đ/người" and says one representative manages the booking), so the posted answer lets each team choose the way to price it and leaves the sentence on the photo limit out. (2) The assistant's draft answer to the question on paying the 70% also said that the server refuses a payment made too early with 409 `INVALID_STATUS`; Vy left that sentence out of the posted answer, because Vy answers the idea and how the error is enforced is for each team to decide.
- **Went wrong → caught by → told it:** nothing was caught by a check. One slip in the conversation: the assistant first proposed "nothing" for Rejected here, although it had proposed the two things above; Vy asked it to look again, and it found them.
- **Checks:** assistant read `docs/requires/` (the brief, the milestones page and the PA#2 to PA#6 rubrics) for anything on Kỷ yếu lớp, pricing by person, photo limits and the 70% payment, and found only the two mentions above and R3, R5 and R6; compared the five posted answers with its drafts (one difference, the sentence in (2)); ran `npm run check` (pass) before the commit.
- **Not checked yet:** the assistant did not open the two links Vy gave; `gallery.md` and `catalogue.md` (Hằng) do not exist yet and must follow answers 1 and 4; the posted answer to the 70% question leaves out the 409, and R6 of the PA#4 rubric still requires the server to refuse a step taken in the wrong order.

### 22. The teacher's contract-check in CI — 2026-11-26

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5)
- **Request:** "Việc cần làm: đưa contract-check của thầy vào CI. …" and "bạn sửa AGENTS.md cho khớp cổng 3001 giúp mình nhé" (brief.md § PA#3 task prompts, 2026-11-26; both committed before the work). The first prompt is the text the assistant proposed in the previous reply; Vy sent it.
- **Changed:** `docs/requires/contract-check.mjs`, `docs/requires/contract-check-README.md` · commit 84b9c79 (as the teacher sent them; git changed the line endings of the script from CRLF to LF); `.github/workflows/ci.yml` · commit ef23058 (step Contract check between Lint and Client build: starts `mock/server.mjs` on port 3001, waits for it, runs the tool, stops the mock, keeps the tool's exit code); `HARNESS.md` · commit 36a9dc2 (the date 2026-11-26 in the Contract check row); `brief.md` · commits 24340c8 and af81fb5. `AGENTS.md` was not changed.
- **Rejected:** the assistant proposed to change `AGENTS.md` so that it says port 3001, and Vy agreed; it was not done, because the proposal rested on a wrong statement of the assistant: the file of the repository already says 3001 (since commit 909518a, 2026-11-21).
- **Went wrong → caught by → told it:** (1) before the commit, in `HARNESS.md` the assistant changed the whole command cell of the Contract check row, while the prompt only asked for the date → caught by the assistant reading its own diff before committing → it put the cell back, so commit 36a9dc2 changes the date only. (2) The assistant wrote that `AGENTS.md` says the API port is 4000; it had read the `AGENTS.md` that Claude Code loads at the start, which belongs to the old scaffold folder, not to the repository → caught when the assistant searched the repository's `AGENTS.md` (`grep`) to make the change Vy asked for: line 44 already says 3001 → it told Vy, changed nothing in `AGENTS.md`, and Vy agreed to log it here.
- **Checks:** assistant ran the commands of the CI step on the machine against a freshly started mock (39 of 39 examples answered as written, exit 0, and the table of `docs/api/README.md`: 11 of 11 endpoints have an example); the same tool on a temporary copy of `docs/api/` in which one field name of an example was changed (`status` to `state` in `payments.md`, line 127): FAIL, 38 of 39, exit 1; the copy was not committed; `npm run check` (pass); read the GitHub Actions run 45749345190 on commit 36a9dc2: Format, Lint, Contract check and Client build passed (Server tests skipped, no `server/` yet). Vy has not read the tool's output by hand.
- **Not checked yet:** the contracts of Hằng and Yến are not in `docs/api/` yet, so the check can turn red when one of them adds a contract before its mock (contract and mock should go in the same pull request); `client/package-lock.json` is still modified in the working tree and was never staged; no pull request is open for the 12 commits of this branch since PR #7.

### 23. PO decisions 16 to 31 and the work that follows from them — 2026-11-26

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Sonnet 5.5 for the first drafts of the answers; Claude Opus 5.5 from the talk about answer 1 of the 13 questions on, and for the commits)
- **Request:** "Việc cần làm: ghi các câu trả lời PO mới vào docs/team/PO-DECISIONS.md và thêm việc phát sinh vào docs/team/KE-HOACH.md. …" (brief.md § PA#3 task prompts, 2026-11-26; committed before the work). Before it, Vy drafted the answers to two sets of questions from other teams (3 questions, then 13) with the assistant in a question-and-answer talk, which has no brief entry, and posted them in the course group.
- **Changed:** `docs/team/PO-DECISIONS.md` · commit 2e66031 (the asker's name in the question cell of rows 1–15, nothing else) and commit 0decabc (rows 16–31, and the sentences "Xem dòng 23." in row 4 and "Xem dòng 19." in row 8); `docs/team/KE-HOACH.md` · commit f4026f5 (section 9, the contract and mock work that follows, by person, with the row numbers); `brief.md` · commit 018c018
- **Rejected** (what the assistant proposed while drafting the answers and Vy did not keep): (1) answer 1: cancelling the booking and creating a new one, with a new deposit, as the rule when the slot is taken after the deposit; Vy asked what studios really do, and the answer became keeping the deposit for the new time. (2) answer 2: a fixed time limit of 15 minutes for a payment; it became a limit each team sets equal to the one it sends to its gateway, 15 minutes as a suggestion. (3) answer 3: letting the Admin change the time while the customer is paying; Vy found it odd, and the answer became a lock while a payment is pending. (4) answer 4: a warning "Giờ này đã qua" for past times; Vy removed it, because the marking uses GS-1024, whose date is in the past. (5) several items left to each team ("nhóm tự chọn") became decisions, because Vy said the product owners should decide.
- **Went wrong → caught by → told it:** (1) the assistant gave answer 10 of the first set (costumes are not counted in the clash check) as the reason not to refuse times outside the opening hours; that answer is about costumes only → caught by Vy's question "ngoài giờ mở cửa rồi thì sao làm được" → the answer now refuses times outside the opening hours. (2) the first draft of answer 8 locked a finished editing job for good once the 70% was paid, although editing only starts after that payment, and the first draft of answer 6 did not agree with answer 2 of the 3-question set ("the latest conversation" by newest message) → caught by the assistant when Vy asked it to check the other answers → the lock of the editing job moved to the moment the final file link is added, and answer 6 now says which conversation comes first. (3) the assistant told Vy that sending the reminder e-mails in PA#4 (R9, `npm run reminders`) was Vy's work; `KE-HOACH.md` section 7, point 7 gives R9 to Yến → caught when the assistant read `KE-HOACH.md` for this task → section 9 says so, and the assistant told Vy.
- **Checks:** assistant ran a word diff of `PO-DECISIONS.md` (rows 1–15: only the 15 names and the 2 pointer sentences added), counted the cells of all 31 rows (6 each), compared each new row with the posted text and reported to Vy the places it worded differently, and ran `npm run check` (pass) before each commit. Vy has not compared the rows with the posts.
- **Not checked yet:** the assistant did not open the Facebook links. Which of the 3 question comments holds which questions is read from the breaks in the text Vy pasted (1–4, 5–10, 11–13); which reply comment holds which answer is not known, so each of rows 19–31 links all three. Rows 16 and 22 are worded a little differently from the post ("(dòng 6)" without "Admin không tự sửa giá"; "nhóm PO" for "nhóm mình"); Vy has not decided whether to change them. The contract and mock work in `KE-HOACH.md` section 9 is not done yet.
- **Correction, 2026-11-26:** on Vy's request rows 16 and 22 now use the posted words: "(theo câu trả lời 6: Admin không tự sửa giá)" and "quy ước nhóm mình chọn" (commit f396e8a; prompt in `brief.md`, commit eb56300). The point about them under *Not checked yet* no longer holds.

### 2026-11-26 — Vy — AI-LOG headings without shared numbers

- **Who / Tool:** Nguyễn Nhật Vy · Claude Code (Claude Opus 5.5)
- **Request:** "Việc cần làm: đổi cách đặt tiêu đề entry AI-LOG để ba người không trùng số. …" and "Làm tiếp phần quy định entry AI-LOG: …" (brief.md § PA#3 task prompts, 2026-11-26; both committed before the work). Both prompts are texts the assistant proposed; Vy sent them unchanged. The question came up while the assistant read Yến's pull request #9, whose entries are numbered 23 to 28 while this branch already has an entry 23.
- **Changed:** `AGENTS.md` §8 · commit d0085a5 (new entries are headed `### <YYYY-MM-DD> — <name> — <task>`, with no number; entries merged into `main` keep their numbers; an entry still only on an unmerged branch takes the new heading before the merge; entries are pointed to by date and task or by commit id); `AI-LOG.md` · commit 3ab8251 (the heading line of the entry template only); `HARNESS.md` §1 · commit 2d208e0 (the row for d0085a5) and commit 63ba596 (the missing rows for 453cc83 and 1d2a970, in date order); `brief.md` · commits f336856 and a764b7d
- **Rejected:** the assistant first proposed that Yến renumber her entries to 24–29 in the merge commit; Vy chose to change the heading rule instead. The assistant also named one running number per person (V-1, Y-1) as another way, said it did not recommend it, and it was not chosen.
- **Went wrong → caught by → told it:** the first wording of the rule said that entries already written keep their numbers and are not retitled; that would have forbidden Yến to retitle her unmerged entries, so the two entries 23 would still clash → caught by the assistant reading the sentence again before the commit → it changed "already written" to "already merged into `main`" and told Vy, who kept that wording; commit d0085a5 holds only the corrected sentence.
- **Checks:** assistant read the course template `docs/requires/AI-LOG_template.md` (its entry heading is a date and a task, with no number), ran `git diff` on `AI-LOG.md` (one line changed, no entry touched), checked that the rows of `HARNESS.md` §1 are in date order, and ran `npm run check` (pass) before each commit.
- **Not checked yet:** the rule is not on `main` yet; it works if this branch is merged before Yến's pull request, after which Yến retitles her entries 23 to 28 and the words "entry 28" in her pull request text and in `docs/team/WG-14-CHO-DUYET.md`. Hằng and Yến have not read the rule yet.

### 2026-11-26 — Yến — Yen starts the official PA#3 record and reviews the current project

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (GPT-6; the runtime identifies the agent as GPT-6, but does not expose a more specific model identifier). Date: 2026-11-26, Asia/Ho_Chi_Minh. Branch: `yen/admin-api`.
- **Request:** see [brief.md, 2026-11-26 · Yến · start the official PA#3 record and review the project](brief.md#2026-11-26--yến--start-the-official-pa3-record-and-review-the-project). The four paragraphs are copied verbatim. This is Yến's first official PA#3 prompt; earlier conversations and personal planning files are excluded. Future official prompts are to be copied verbatim, in order, on their task branch before work starts.
- **Changed:** `brief.md` · commit `1601c65` (the prompt, member, date, tool, model visibility and branch, committed after a passing `npm run check` and before project analysis). `AI-LOG.md` · this entry, added afterwards on the same branch. `git fetch origin` and `git pull --ff-only origin main` confirmed the starting main at `d98c51f` (PR #8); `git switch -c yen/admin-api` created the branch. Git identity was checked: `Tran Kim Yen`, `trankimyen7335@gmail.com`. No feature, contract, mock or dependency manifest/lockfile was changed.
- **Compared:** the current `AGENTS.md`, standing brief and existing task/log examples; root `README.md`, `FRONTEND.md`, `BACKEND.md`, `HARNESS.md`, `SELF_ASSESSMENT_REPORT.md`; `docs/team/YEU-CAU.md`, `KE-HOACH.md` (including the 25/11 changes), `PO-DECISIONS.md` (including decisions 11–15 of 26/11), `HUONG-DAN.md`; course brief and milestone/rubric documents in `docs/requires/`, and the contract-check instructions; the API conventions and all five existing resource contracts (`admin`, `auth`, `availability`, `payments`, `reminders`); `mock/server.mjs` and all five data JSON files; the client router, auth/context/guard, API helpers, shared components, public pages, CSS, Vite config and package scripts; the CI workflow and folder READMEs. Archived PA#1 proposal and PA#2 prototype/handoff were read as historical context, not as the PA#3 implementation or current instructions. No personal planning file was read or imported into this record.
- **Findings:** the current React app has the public introduction, sign-in, auth/role guards, four role-home greetings and not-found/no-access handling; the role homes are placeholders. Catalogue, conversations, agreement, booking creation/management, staff jobs, previews, photo choice, final-link delivery and receiving photos have no current feature screens. There are 11 contracted/mock endpoints, including payment and reminders, but no conversation, booking, gallery or staff-job endpoints. GS-1024 already exists in `mock/data/bookings.json` waiting for its deposit; it was not created through the app. The remaining-payment handler exists but its readiness flags cannot yet be reached through the missing jobs/gallery APIs. The mock does not assign jobs or send real e-mail, and `server/` contains only its README. Thus the complete G1–G11 flow is not runnable yet.
- **Findings at integration boundaries:** after the contract examples paid GS-1024's deposit, an actual `GET /api/payments/pay-2` returned booking status `Đã đặt lịch`, but `POST /api/availability/check` for its make-up/shoot items still returned `available: true`. `findClashes` reads only `data.busy.blocks`, whereas the deposit's `recheck` also reads other booked bookings. The suggestion is a fixed matching entry in `suggestions.json`, not a general free-slot search. `payments.md` says its GS-1024 is created by the not-yet-existing `bookings-admin.md`; future examples must resolve this dependency without duplicating the existing seeded code. `FRONTEND.md` still has the old ownership split and an empty routes table; `README.md` still says only gates run; plan checkboxes and some harness dates are also stale. The 25/11 plan is the ownership reference: Yến owns F4, the F5 admin screen, F6 admin booking creation, F10 and PA#4 reminder e-mails (R9); Vy owns F11 and the F8 screens; Hằng owns F8's contract/mock/endpoint and F9.
- **Rejected:** nothing; no feature implementation proposal was accepted or discarded in this task. Fixes for the findings are deferred as requested, not represented as completed work.
- **Went wrong → caught by → told it:** the first client `npm run build` failed because the client dependencies had not been installed (`vite` was not found) → the command's exit 1 exposed the local setup gap → the assistant ran the existing lockfile's `npm ci` in `client/`, then reran `npm run build` successfully, without changing the manifest or lockfile. Some initial document reads were truncated or displayed UTF-8 incorrectly; the assistant used explicit UTF-8 and smaller targeted reads. The availability discrepancy above was found in existing main, not introduced or fixed by this task.
- **Checks:** assistant ran `npm run check` before the brief commit (Prettier and ESLint passed); `node mock/server.mjs` on port 3001, then `node docs/requires/contract-check.mjs --base http://localhost:3001` against that freshly started mock (39/39 examples, 11/11 listed endpoints covered, exit 0). An inline Node script run with `node --input-type=module` sent the post-deposit payment/availability/reminder requests described above, plus `GET /api/auth/me?mode=slow` (200 after about 2 seconds), `GET /api/auth/me?mode=error` (500 `INTERNAL`) and `GET /api/reminders?mode=empty` (200 with `[]`). These are API probes, not browser-mode checks. `npm ci` in `client/` and the second `npm run build` passed. `git diff -- docs/api mock client/package-lock.json` was empty. The assistant stopped its mock after checking. The new build output was preserved outside the repository at `D:/Temp/gradstudio-yen-pa3-review-1601c65-dist`; an attempted cleanup deletion was blocked by automatic execution policy, so the assistant verified the source path and moved the output instead. No existing build output was overwritten. A final `npm run check` is run before the separate log commit.
- **Not checked yet:** awaiting Yến's reading of the summary and both documentation diffs; browser sign-in/sign-out/role navigation, direct routes and reload, offline preview, 360/768/1280 widths, keyboard/accessibility/contrast, W3C, and UI Retry across restarted mock modes were not checked in this turn. The Figma URL from `docs/design/README.md` was attempted but the web tool reported it inaccessible; frame content, approval and visual correspondence remain pending human inspection. Facebook/Jira claims are taken from repository notes, not independently verified on those services. No push, remote CI check, PR or teammate review was performed. The complete Linh flow, Express/PostgreSQL, sandbox gateway and SMTP remain future work.

### 2026-11-26 — Yến — Map WG-14, WG-15 and WG-18 to owners and integration dependencies

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (GPT-6; a more specific runtime model identifier is not exposed). Branch: `yen/admin-api`. Date: 2026-11-26, Asia/Ho_Chi_Minh.
- **Request:** see [brief.md, 2026-11-26 · Yến · map WG-14, WG-15 and WG-18 ownership and integration dependencies](brief.md#2026-11-26--yến--map-wg-14-wg-15-and-wg-18-ownership-and-integration-dependencies). The text is verbatim; the attachment is described separately. Yến said she had read and accepted the previous understanding; this does not claim she performed the pending browser checks.
- **Changed:** `brief.md` · commit `8ff2608`, after a passing `npm run check` and before this analysis; `AI-LOG.md` · this entry. No contract, seed, mock, client code or dependency was changed. `git fetch origin` confirmed `origin/main` remains at `d98c51f`. The branch was already `yen/admin-api` with a clean working tree at the start.
- **Compared:** `AGENTS.md`; `docs/team/KE-HOACH.md` ownership table, Sprint 1/2 and the 25/11 changes; all 15 decisions in `docs/team/PO-DECISIONS.md`; `docs/api/README.md`, `payments.md`, `reminders.md`; `mock/data/bookings.json`; the booking lookup, payment counters, availability/recheck, payment-result and reminder code in `mock/server.mjs`; `client/src/App.jsx`, auth guard, request wrapper and data-loading hook; current API/client/data file lists. The supplied Jira screenshot confirms WG-14 due 27/11, WG-15 due 28/11 and WG-18 due 30/11; Jira itself was not opened.
- **Ownership and reuse:** WG-14 owns new `docs/api/conversations-admin.md` and `bookings-admin.md`, plus their endpoint rows in the shared API index. WG-15 implements those endpoints in the shared `mock/server.mjs` and agreed data files, preserving the existing common in-memory booking state and four modes. WG-18 owns the A1 conversation/check/propose/create flow and A2–A4 booking list/detail/change/cancel/final-link screens, new API modules under `client/src/api/`, admin pages/styles and the necessary shared router/navigation integration. It reuses Vy's authentication/guard, layout, API error/token wrapper, `useApi`, `AsyncView`, CSS tokens, mock infrastructure and availability API; payment, customer booking APIs, settings and clash logic remain Vy's. Hằng owns customer messages/requests/accept-or-decline, catalogue, gallery and staff-job contracts/mock/endpoints; the two sides must share conversation/proposal/booking identifiers, fields and state rather than duplicate data. New component/module filenames are proposals, not existing implementation. Yến's SMTP reminder task belongs to PA#4, outside these three tickets.
- **Dependencies reported before implementation:** (1) GS-1024 already exists in the seed, while `payments.md:72` expects `bookings-admin.md` to create it. Agree one initialization strategy with Vy before changing seed or examples; do not create a duplicate or bypass agreement. (2) Contract examples run alphabetically: `bookings-admin.md` precedes both conversation files, so its prerequisite agreement must already exist in suitable seed data or be established by documented requests that respect that execution order. `payments.md` expects GS-1024 still waiting for deposit at the agreed price/times and the first payments to be `pay-1`/`pay-2`; earlier change/cancel/payment examples must not consume or mutate those prerequisites. (3) Availability still misses booked slots; moving an existing booking also needs a defined way to exclude itself from clashes. These belong to coordination with Vy, not a silent change of her contract. (4) Admin payment labels cannot be inferred solely from `depositPaid`: after a paid deposit loses its slot, the payment says paid but the booking stays waiting and that flag stays false. Admin responses need a shared payment view; both existing payment-read endpoints are customer-only. (5) Change/cancel must recalculate/remove reminders and update related jobs, whereas current reminders only append at successful deposit and the list has no cancellation filter. (6) The 70% flow needs Hằng's job/photo-choice updates to reach the current readiness flags; the failure message in `payments.md` also always says waiting for deposit, even for a remaining payment. Report that wording to Vy for a separate contract-first change. (7) New admin forms need contracted API sources for package/staff/room options, and an explicit mapping between staff resource keys (`staff:mai`) and account IDs (`u-mai`); do not hard-code those options in components.
- **Proposed order:** interpret the requested two days as 27–28/11, matching the screenshot: day 1 WG-14, agree shared IDs/schema/seed strategy, write `bookings-admin.md` first for Vy's customer-booking dependency, then `conversations-admin.md`, separate contract commits; day 2 WG-15, implement and check the mock in separate commits, run all contract examples from a fresh mock and verify the four modes. Contract and mock can be in the same API PR, with contract commits first, so the final CI is green. WG-18 follows after the API PR is reviewed/merged, on separate screen branches/PRs through 30/11: A1 first, then A2–A4; shared screen checks include direct routes, three widths, all modes, build, W3C and accessibility. Every task/screen gets its own verbatim brief and same-day log. Yến opens PRs for Vy to review; Vy merges with a merge commit after green CI. No assistant merge is authorized.
- **Rejected:** nothing; the two-day interpretation is a proposed schedule, not a change to Jira's dates or a claim all three tickets will be finished by 28/11.
- **Went wrong → caught by → told it:** no new implementation error; some combined reads exceeded the output limit, so the assistant reread relevant sections in smaller batches. Existing integration gaps are reported, not fixed.
- **Checks:** assistant ran `git status --short --branch`, `git log`, `git fetch origin`, `rg --files`, targeted UTF-8 document/code reads and searches, `npm run check` before the brief commit (passed), and `git diff 2762078 -- docs/api mock client` (empty). A final `npm run check` is run before this log commit. No mock, contract-check, build or browser checks were rerun in this planning turn; the prior entry's 39/39 result is not a new result here.
- **Not checked yet:** awaiting Yến/Vy's agreement on the GS-1024 initialization and example order, and coordination with Hằng on the shared schema and transitions. No new contracts or endpoints are implemented; no PR, push, remote CI or merge has been performed. The proposed two-day work and all WG-18 browser checks remain future work. The attachment shows ticket labels and dates, not acceptance criteria beyond its visible text.

### 2026-11-26 — Yến — Record GS-1024 starting-state decisions and hold implementation for review

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (GPT-6; a more specific model identifier is not exposed). Branch: `yen/admin-api`. Date: 2026-11-26, Asia/Ho_Chi_Minh.
- **Request:** see `brief.md` sections `2026-11-26 · Yến · let Thao create GS-1024 and separate contract and demo starting states` and `2026-11-26 · Yến · hold implementation for review`, both verbatim and in order. The second prompt arrived before any implementation and explicitly limits the work to reading and recording until Yến has reviewed it.
- **Changed:** `brief.md` · commit `639a7a9` records the starting-state request before analysis; commit `eac6e22` records the hold instruction. `AI-LOG.md` · this entry. No contract, mock, seed, client or dependency changes were made; no push, PR or merge was performed.
- **Recorded decision, not implemented:** Thảo must create GS-1024. A fresh mock for the sequential contract suite must have Linh's agreed conversation but no GS-1024; the `bookings-admin.md` example creates that booking once and Vy's payment examples consume it on the same running mock. The UI demo must also support starting before agreement, with booking creation disabled until Linh agrees in chat. Yến is handling coordination with Hằng. Existing customer field names/IDs should be reused if available; otherwise a readable ID must be documented and reported to Yến. No ID, field schema, new endpoint or scenario-switch mechanism was chosen or written into a contract in this turn.
- **Compared:** reread `AGENTS.md`, existing brief/log context, `mock/server.mjs` auth and availability sections, `mock/README.md`, API index/resource owners, package scripts and ESLint config. `rg` found no `conversationId`, `proposalId`, `conv-linh`, `agreement` or `agreedAt` in the searched `client`, `mock` and `docs/api` trees (exit 1 means no matches); no customer conversation contract/data file appeared in the file search. This finding does not establish a new shared schema.
- **Rejected:** no implementation proposal was kept or discarded; Yến instructed the assistant to hold implementation for review, and the assistant stopped. Its initial intention to implement is superseded by that instruction.
- **Went wrong → caught by → told it:** no implementation error was introduced. The assistant initially interpreted the preceding request as authorization to implement; Yến clarified `khoan làm, đọc ghi lại thôi, tôi xem đã rồi làm` before any feature edits, and the assistant limited the remainder to the record.
- **Checks:** `git status --short --branch`, `git fetch origin` (`origin/main` still `d98c51f`), `git log`, file searches and targeted UTF-8 reads; `npm run check` before each brief commit (passed). A final `npm run check` and diff review are run before the log commit. The full sequential contract suite, mock scenarios and UI flow were not run or changed in this turn.
- **Not checked yet:** awaiting Yến's review and explicit instruction to proceed. All implementation, shared-ID/schema selection, scenario setup, sequential contract run and UI acceptance checks remain pending. Earlier human/browser checks remain pending except for Yến's previously recorded acceptance of the project-understanding summary.

### 2026-11-26 — Yến — Specify admin booking operations for Vy’s customer contract

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/admin-api`.
- **Request:** [WG-14 booking contract prompt](brief.md#2026-11-26--yến--specify-the-admin-booking-contract), recorded before contract work in `26b065f`.
- **Changed:** [bookings-admin.md](docs/api/bookings-admin.md) and the endpoint table in [README.md](docs/api/README.md), commit `924f3c9`. Six admin operations and nine HTTP example pairs cover creation, list/detail, moving, cancelling and delivery. A2/A3 read the booking status and payment attempts separately. The agreed conversation is `conv-linh-1024`. The contract reserves GS-1023 for moving/cancelling and GS-1022 for delivery so later payment examples retain GS-1024.
- **Rejected:** nothing.
- **Went wrong → caught by → told it:** the current mock returned 404 on all nine new examples. The sequential contract run exposed the pending WG-15 handlers. Yến requested a separate contract commit.
- **Checks:** compared the fields and example order with `payments.md`, `availability.md`, `reminders.md`, the API index, mock booking/suggestion data and the prior PO review. Searched `docs/api`, `mock` and `client/src` for existing conversation IDs. Inspected the diff, ran `git diff --check`, `git diff --cached --check` and `npm run check` (passed). Ran `node docs/requires/contract-check.mjs --base http://localhost:41376` on one freshly started normal mock until the last example. All 17 indexed endpoints had an example. 39 of 48 examples passed (exit 1). Payments still used the old seeded booking.
- **Not checked yet:** Vy’s contract review and WG-15 verification that the payment examples consume the booking created by Thảo. UI agreement and the A2/A3 screens await their respective tasks.

### 2026-11-26 — Yến — Specify A1 conversation replies and proposals

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/admin-api`.
- **Request:** [A1 conversation contract prompt](brief.md#2026-11-26--yến--specify-a1-admin-conversations), recorded verbatim in `9b04630`.
- **Changed:** [conversations-admin.md](docs/api/conversations-admin.md) and four endpoint rows in [README.md](docs/api/README.md), commit `21f2501`. Six example pairs illustrate list, detail, first reply, and a new offer after refusal. The customer and admin share `conversationId`, `currentProposal.proposalId`, its decision and the nullable booking link. The accepted GS-1024 thread is read after booking creation. Separate fixtures handle the writes.
- **Rejected:** nothing.
- **Went wrong → caught by → told it:** the fresh mock returned 404 for six A1 examples and the nine earlier admin booking examples. All fifteen need WG-15 handlers.
- **Checks:** compared PO decisions 4, 12, 13 and 15 with the booking and availability contracts. Reviewed the endpoint and example inventory, `git diff --stat`, `git diff --check` and `git diff --cached --check`. `npm run check` passed before the contract commit. Ran `node docs/requires/contract-check.mjs --base http://localhost:41378` once against one fresh normal mock. The tool read bookings before conversations, then payments and reminders. All 21 indexed endpoints had examples. 39 of 54 examples passed (exit 1). Payment examples still consumed the old seed.
- **Not checked yet:** Vy’s review, agreement with Hằng on the shared fields, and a passing sequential run with WG-15 handlers. Browser checks belong to WG-18.

### 2026-11-26 — Yến — Review the WG-14 contracts before the mock

- **Who / Tool:** Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`.
- **Request:** [WG-14 contract review prompt](brief.md#2026-11-26--yến--review-the-wg-14-contracts-before-the-mock), recorded verbatim in `e456234` before the review. Review only: Yến decides the fixes later.
- **Changed:** `brief.md` (`e456234`) and this entry. No contract, mock, seed or client file was changed.
- **Read:** `AGENTS.md`, `docs/team/HUONG-DAN.md`, `docs/team/KE-HOACH.md` (ownership table, the payment-label note, Sprint 1 and §8 of 25/11), `docs/team/PO-DECISIONS.md` (1–15), `docs/requires/PA3-rubric-react-front-end.md`, the course brief's flow steps 2 and 5 (search only), the comparison rules at the top of `docs/requires/contract-check.mjs`; `git diff origin/main...HEAD` (5 files) and the commits `26b065f`–`4fb1822`; all of `bookings-admin.md`, `conversations-admin.md`, `docs/api/README.md`, `payments.md`, `availability.md`, `reminders.md`; `mock/data/*.json`; the clash, re-check, reminder and payment-counter code of `mock/server.mjs`; `FRONTEND.md` §1–4; AI-LOG entries 23–27. `auth.md` and `admin.md` were not read.
- **Findings (for Yến to decide):** (1) blocker: the contract asks one fresh mock to start `conv-linh-1024` both accepted (contract run) and before acceptance (UI walk), but `node mock/server.mjs` has one starting data set, and the alphabetical order puts `bookings-admin.md` before the customer's accept and `payments.md` after it; the team has to choose the starting state and, if needed, numbered file names with Vy and Hằng. (2) blocker: `POST /api/admin/bookings` takes only `conversationId`, but `bookingRequest.package` may be `null` and a proposal has no package, so the server cannot always find the price. (3) the shared booking fields have no `deposit`/`remaining` amounts (G7, R3), no `extras` (PO 6) and no customer name for A2, and Vy builds `bookings-customer.md` on them. (4) the payment status of each part is left to the screen, with a fourth label for "no attempt", while KE-HOACH asks for the three payment statuses. (5) an accepted thread without a booking refuses a new proposal, so a `SLOT_CLASH` at creation leaves no way forward. (6) `final-link` depends on "edited photos ready", which no contract field defines yet (Hằng's `staff-jobs.md`/`gallery.md`). (7) `conv-linh-pending` is a second open thread of Linh without a booking, against PO 15; the owners and dates of GS-1022 and GS-1023 are not written. (8) no field/limit/message tables and no `400` example, unlike Vy's files; `schedule` requires `resources` but forbids changing them without saying which error follows; A1 has no contracted list of staff and rooms.
- **Rejected:** nothing yet; no fix was proposed as a change in this turn.
- **Went wrong → caught by → told it:** nothing went wrong in this review turn.
- **Checks:** assistant ran `git status`, `git branch -a`, `git log`, `git fetch origin`, `git diff --stat origin/main...HEAD`; `npm run check` before the brief commit (passed); `PORT=41391 node mock/server.mjs` freshly started, then `node docs/requires/contract-check.mjs --base http://localhost:41391`: 39/54 examples, 21/21 endpoints have an example, exit 1; the 15 FAIL lines are the 9 `bookings-admin.md` and 6 `conversations-admin.md` examples answered `404`, as entry 27 recorded. The mock was stopped afterwards. `npm run check` before this log commit.
- **Not checked yet:** Yến's reading of the findings and her decisions; agreement with Vy on the starting state, example order and booking fields, and with Hằng on the shared conversation fields. Figma frames A1–A4 were not reopened in this turn. No push, PR or browser check.

### 2026-11-26 — Yến — Align WG-14 with the merged PO decisions

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra), `yen/admin-api`.
- **Request:** [Yến’s verbatim WG-14 follow-up](brief.md#2026-11-26--yến--align-wg-14-with-the-merged-po-decisions), committed in `5083121` before the contract edits. Yến relayed Vy’s answers from outside this session.
- **Changed:** Merge commit `0a0f2ab` brings in `origin/main` at `1a3ceb6`. Booking creation, assignments, money and lifecycle in `docs/api/bookings-admin.md` (`e62f50b`); offer fields, replacement, opening hours and the two demo threads in `docs/api/conversations-admin.md` (`3204b37`). Six branch-only headings in `AI-LOG.md` retitled in `dcef0aa`. Decisions, provisional catalogue ID and pending integrations recorded in `docs/team/WG-14-CHO-DUYET.md` (`dc3ddd4`). Updated the [draft PR #9 description](https://github.com/NhatVy177/grad-studio/pull/9) to point to the dated Claude review. This entry also restores the original paragraph break before Vy’s brief section.
- **Compared:** `AGENTS.md` §§4, 7–8, `KE-HOACH.md` §9, `PO-DECISIONS.md` 4–6, 12–30, the dated Claude review and WG-14 note, `docs/api/{README,admin,availability,payments,reminders}.md`, both WG-14 contracts, the course GS-1024 story, `mock/data/bookings.json`, `mock/server.mjs` and the checker’s comparison and ordering rules.
- **Rejected:** Claude’s file renumbering and an alternative UI startup for the same thread. Vy chose one accepted seed for GS-1024 and a separate pending thread. Payment expiry belongs in Vy’s contract first; mock and reminder implementation stay with WG-15.
- **Went wrong → caught by → correction:** Both branches had appended prompts and log entries at the same location. Git reported conflicts in `brief.md` and `AI-LOG.md`; kept both histories. Reviewing the main-to-branch diff also caught a lost blank line in the brief, restored here.
- **Checks:** `git status -sb`, `git fetch origin`, `git merge-base --is-ancestor origin/vy/payments-contracts origin/main`, `git merge --no-ff --no-commit origin/main`, `git diff --check` and `npm run check` before commits. One fresh normal-mode `node mock/server.mjs` on port 41378, then `node docs/requires/contract-check.mjs --base http://localhost:41378`: 39/58 passed, 21/21 indexed endpoints covered, exit 1. All 19 failures returned route-level 404 (11 booking, 8 conversation). Payment examples still operate on the pre-seeded GS-1024. A separate static comparison parsed the 19 Admin request/response pairs and checked the agreed proposal against the created booking, the two amounts, the three assignees and the example order. Compared six historical entry bodies with `dad73e1` and headings with main. `git diff origin/main...HEAD -- mock client` was empty. Pushed the contracts to `origin/yen/admin-api`; verified the updated PR body, base, head, draft status and existing reviewer. CI for `dc3ddd4` failed at Contract check.
- **Not checked yet:** Yến’s confirmation and Vy’s PR review/merge. Await Vy’s shared customer booking, payment expiry, resource list and reminder contract, and Hằng’s catalogue ID/pricing and customer/staff/gallery contracts. WG-15 must replace the pre-created GS-1024 and run the suite end to end, including deadline locks and reminder replacement. No UI or human checks recorded.

### 2026-11-26 — Yến — Implement the WG-15 admin mock

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra), `yen/admin-api`. Implementation and local checks on 26 November, log written during the 27 November handoff.
- **Request:** [Verbatim WG-15 prompt](brief.md#2026-11-26--yến--implement-the-wg-15-admin-mock), committed in `3640e1a` before implementation.
- **Changed:** `735c19b` implements the ten Admin endpoints in `mock/{admin-route,bookings-admin,conversations-admin}.mjs`, shares schedule and payment checks through `mock/{schedule,server}.mjs`, and replaces the pre-created booking with conversation, booking and studio fixtures in `mock/data/{conversations,bookings,studio}.json`. `d20106b` adds four regression tests in `mock/test/admin-workflow.test.mjs`. `d2997a4` corrects the list example in `docs/api/conversations-admin.md`.
- **Compared:** Fetched origin. Main was still `1a3ceb6`. Checked `AGENTS.md`, both approved Admin contracts, `docs/team/WG-14-CHO-DUYET.md`, the payment, reminder and availability contracts, the old booking seed and the shared server. The fixture package uses the agreed temporary ID `pkg-tot-nghiep-premium`.
- **Rejected:** Pre-seeding GS-1024 would allow payments to pass without Thảo’s creation. Only the three older bookings exist at startup. No gateway TTL was assumed for payments created by Vy’s handler. GS-1021 has its own startup-relative fixture deadline.
- **Went wrong → caught by → correction:** The first strict run passed 57/58. The checker applied the first summary’s null proposal to later conversations carrying proposal objects. Corrected the example’s additional list item in `d2997a4`, keeping the first-thread assertion and the real mixed list.
- **Checks:** `npm run check` before commits, `git diff --check`, full `node docs/requires/contract-check.mjs --base http://localhost:41378` on one newly started normal mock and a separate fresh run on port 41379 with `--strict-values`. Both passed 58/58, 21/21 endpoints covered. `node --test mock/test/admin-workflow.test.mjs` passed 4/4. HTTP checks signed in as Thảo and Linh, found no GS-1024 and refused payment before creation, rejected the pending thread, raced two creates (201/409), paid the resulting booking, verified availability and reminder before/after deposit, and exercised normal/slow/error/empty. A separate fresh run forced a clash during payment and used the retained deposit to confirm a new time. In-process tests covered expiry, shoot-job locks, previously sent reminders and cancelled jobs.
- **Pending integration:** Live gateway attempts lack Vy’s `expiresAt`. Both schedule and cancel return 409 while pending. The exact unlock time and automatic expiry for newly initiated payments await that timestamp. The mock checks a supplied deadline on use. Also pending are Vy’s resource mapping and customer bookings and Hằng’s catalogue, per-person pricing, customer decisions, staff and gallery endpoints. No React or human UI verification in WG-15.

### 2026-11-27 — Yến — Hand WG-15 to Vy for review

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra), `yen/admin-api`.
- **Request:** [Continuation from Yến](brief.md#2026-11-27--yến--finish-the-wg-15-review-handoff), recorded in `2ce5896`.
- **Changed:** Completed this PA#3 record for mock `735c19b` and tests `d20106b`. Pushed them to [PR #9](https://github.com/NhatVy177/grad-studio/pull/9) and updated the PR description with the new results, fixture deadline and dependencies. Marked it ready for Vy’s review.
- **Rejected / went wrong:** No additional changes requested at handoff.
- **Checks:** `gh pr view 9` confirmed base `main`, head `yen/admin-api` and reviewer `NhatVy177`. `gh pr checks 9` reported both CI gates passing at `d20106b`. Yến confirmed WG-14 in the implementation prompt. Vy’s WG-15 review and merge are pending.

### 2026-11-27 — Yến — Review the WG-15 admin mock before Vy's merge

- **Who / Tool:** Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`.
- **Request:** [WG-15 review prompt](brief.md#2026-11-27--yến--review-the-wg-15-admin-mock-before-vys-merge), recorded verbatim in `dbdf9c0` before the review. Review only: code, seed and contracts unchanged.
- **Changed:** `brief.md` (`dbdf9c0`) and this entry. No file under `mock/` or `docs/api/` was changed. The probe script stayed outside the repository, in the assistant's scratchpad.
- **Read:** `AGENTS.md`, `docs/team/HUONG-DAN.md`, `docs/team/KE-HOACH.md` §2, §8 and §9 (unchanged since `d20106b`), `docs/api/bookings-admin.md`, `docs/api/conversations-admin.md`, `docs/team/WG-14-CHO-DUYET.md`; all of `mock/bookings-admin.mjs`, `mock/conversations-admin.mjs`, `mock/admin-route.mjs`, `mock/schedule.mjs`; `git diff 1a3ceb6 HEAD -- mock/server.mjs`; the seed in `mock/data/bookings.json`, `studio.json` and the proposals of `conversations.json`; `mock/README.md`.
- **Findings:** (1) WG-15 bug, `paymentLock` in `mock/bookings-admin.mjs`: a `Chờ thanh toán` attempt with no deadline locks schedule and cancel for ever. Reproduce on a fresh mock: Thảo creates GS-1024; Linh sends `POST /api/payments` twice for the deposit and answers only the second (`pay-2`, success); then `PATCH /api/admin/bookings/GS-1024/schedule` and `POST /api/admin/bookings/GS-1024/cancel`. Expected: both allowed, since the deposit is paid and `pay-1` can no longer settle anything. Actual: both `409 INVALID_STATUS` "Khách đang thanh toán. Chưa có giờ hết hạn…", and `POST /api/payments/pay-1/result` answers `409` "Khoản thanh toán này đã được xử lý." while `pay-1` stays `Chờ thanh toán`, so the lock never clears. Vy's missing `expiresAt` makes it reachable, but the mock could ignore attempts that can no longer settle. (2) Changes in Vy's part, to be pointed out in PR #9: `POST /api/payments` gains a `409` "Booking đã nhận tiền cọc. Không cần thanh toán lại." that `payments.md` does not list; the availability check now counts booked bookings and drops a suggestion whose slot is taken, which matches `availability.md`. (3) Waiting on others, not WG-15: `expiresAt` (Vy); late success after cancellation (PO 20, Vy); `GET /api/availability/resources` (Vy); catalogue ID and per-person `headcount` (Hằng; the mock answers `400` to any `headcount`); `photosChosen` and job status updates (Hằng), so the 70% payment is reachable only through the GS-1022 seed. (4) Minor: cancel checks the payment lock before the status, so a cancelled booking with a live attempt reports the lock instead of the status; `mock/test/admin-workflow.test.mjs` is not run by CI.
- **Rejected:** nothing; no fix was made, as asked.
- **Went wrong → caught by → told it:** the first probe run used `node -I`, which this Node does not accept ("bad option: -I"); the assistant reran without it.
- **Checks:** assistant ran `npm run check` before the brief commit (passed); `PORT=41401 node mock/server.mjs`, then `node docs/requires/contract-check.mjs --base http://localhost:41401`: 58/58 examples, 21/21 endpoints, exit 0. A probe script (`walk.mjs`, scratchpad) on three separately started mocks: scenario `main` 61 pass, 0 fail (fresh list without GS-1024; deposit before creation 404; `NOT_AGREED` on `conv-linh-pending` with the thread and booking count unchanged; wrong assignee and an extra `price` field 400; customer 403; `?mode=error` create 500 with nothing stored; create GS-1024 201 with 1.800.000/540.000/1.260.000; second create 409; `pay-1` failure then `pay-2` success on that same GS-1024, admin detail showing both attempts, one reminder at 23/10 13:00; clash, out-of-hours, resource, duration and milestone-count refusals with booking and reminder unchanged; move to 25/10 replacing the reminder and moving the held slot; final-link refusals and replacement; GS-1021 cancel 409 with a time; cancel of GS-1024 keeping payments, removing the unsent reminder and freeing the slot; repeated cancel, move and deposit on a cancelled booking 409; error-mode reply stored nothing; create from `conv-offer-accepted` got GS-1025; 401/403 for no token, `linh`, `mai`, `superadmin`). Scenario `abandoned` 2 pass, 2 fail (finding 1). Scenario `modes` 13 pass, 0 fail (`slow` ≥ 2 s, `error` 500 and `empty` with every nested list `[]` on the four admin GET routes; sign-in still 200 in `error` mode). `gh pr checks 9`: both `gates` runs passed. `npm run check` before this log commit.
- **Not checked yet:** Yến's reading of the findings and her decision on finding 1; Vy's review of PR #9; `MOCK_MODE` set at startup (modes were tried per request with `?mode=`); customer-side flows that do not exist yet (Hằng); browser screens (WG-18).

### 2026-11-27 — Yến — Fix the WG-15 payment lock found in review

- **Who / Tool:** Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`.
- **Request:** [fix request](brief.md#2026-11-27--yến--fix-the-wg-15-payment-lock-found-in-review), recorded in `d81c9c9` before the fix: Yến's "Yes, fix it" to finding 1 of the review entry above.
- **Changed:** `mock/bookings-admin.mjs` · `2547a55`: `paymentLock` now counts only `Chờ thanh toán` attempts that can still settle (a deposit while the booking is `Chờ cọc 30%` and the deposit is unpaid, a remaining payment while it is `Đã đặt lịch` and the remaining is unpaid), the same condition the payment-result handler in `mock/server.mjs` applies. `mock/test/admin-workflow.test.mjs` · `e6619a7`: test "an abandoned deposit attempt does not lock the booking once another attempt pays". No contract changed: `bookings-admin.md` locks only while an attempt is live, and an attempt that can no longer settle is not live. `mock/server.mjs` (Vy's payment handler) was not touched.
- **Rejected:** marking the abandoned attempt `Thất bại` when another attempt pays. That changes payment records, which `payments.md` (Vy) owns; the attempt still shows `Chờ thanh toán` in A3, left for Vy's `expiresAt` change.
- **Went wrong → caught by → told it:** nothing went wrong in this turn.
- **Checks:** `npm run check` before each commit (passed). The new test was run against the previous `mock/bookings-admin.mjs` (restored from `HEAD~1` into the working tree, then put back with `git checkout`): it failed, 4 pass and 1 fail. With the fix: `node --test mock/test/admin-workflow.test.mjs` 5 pass, 0 fail. On four freshly started mocks: `node docs/requires/contract-check.mjs` 58/58; the review's probe script `main` 61 pass, `abandoned` 4 pass (was 2 pass, 2 fail), `modes` 13 pass, all 0 fail.
- **Not checked yet:** a single abandoned attempt with no later payment still locks schedule and cancel until Vy adds `expiresAt` (PO 20–21); the two changes to Vy's part noted in the review entry are still to be pointed out to Vy in PR #9. Not pushed; the PR description still says 4/4 tests.

### 2026-11-27 — Yến — Push the WG-15 fix to PR #9

- **Who / Tool:** Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`.
- **Request:** [push request](brief.md#2026-11-27--yến--push-the-wg-15-fix-to-pr-9), recorded in `a0282b1` before the push.
- **Changed:** `git push origin yen/admin-api` moved the branch from `3b4cad1` to `a0282b1` (review `dbdf9c0`, `0379447`; fix `d81c9c9`, `2547a55`, `e6619a7`, `6189d9a`; this request `a0282b1`). `gh pr edit 9 --body-file …` updated the description of [PR #9](https://github.com/NhatVy177/grad-studio/pull/9): the fix and test commits, `node --test` 5/5 instead of 4/4, links to the two 27/11 entries, and a paragraph asking Vy to look at the two changes in her part of `mock/server.mjs` (the new deposit `409` message missing from `payments.md`, and the shared clash check that counts booked bookings). This entry is pushed after it.
- **Rejected:** nothing.
- **Went wrong → caught by → told it:** nothing went wrong in this turn.
- **Checks:** `npm run check` before the brief commit (passed); `gh pr view 9` after the edit (the new lines are in the description; head `a0282b1`, open, not a draft); the app's PR status for `a0282b1`: 2 checks passing, 0 failing, mergeable. Vy's review and merge are pending.

### 2026-11-27 — Yến — Build and verify the A1 admin conversation screen

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra), branch `yen/a1-hoi-thoai`.
- **Request:** [A1 prompt](brief.md#2026-11-27--yến--build-the-a1-admin-conversation-screen) in `9c29ea3`; [temporary staff ID entry](brief.md#2026-11-27--yến--enter-staff-account-ids-until-the-resource-list-is-available) in `98c4460`; [replace it with Vy’s selector](brief.md#2026-11-27--yến--replace-temporary-id-entry-when-vy-delivers-the-resource-list) in `972b3e6`.
- **Changed:** `9d2fb48` adds `client/src/pages/admin/{ConversationsPage.jsx,Planner.jsx,BookingPanel.jsx,conversations.css}` and `client/src/api/studio.js`, connects the protected route in `client/src/App.jsx` and menu in `client/src/components/Layout.jsx`, and records the manual-ID handoff in `FRONTEND.md` §4. `2209799` adds the three full-page `screenshots/hoi-thoai-*.png` and `checks/validator-hoi-thoai.txt`. [PR #12](https://github.com/NhatVy177/grad-studio/pull/12) is open for Vy’s review.
- **Compared:** Started with a clean tree, ran `git switch main`, `git pull --ff-only` and `git switch -c yen/a1-hoi-thoai` at `5b40bda`. Read the merged booking, conversation and availability contracts, local Figma handoff, published A1 Figma frame in Edge, PA#2 studio reference, shared router, authentication, API request helper, AsyncView and style tokens. The client uses the merged API’s proposal, package and resource data. A thread without an offer can start from an existing schedule selected by Thảo.
- **Rejected / dependencies:** Vy’s resource-list API is still pending. Yến approved manual entry of the three staff account IDs for this iteration and requested replacing those fields with Vy’s resource selector and account mapping when published. Kept the check, proposal and creation requests on documented endpoints. The customer’s answer remains an API-owned state.
- **Went wrong → caught by → correction:** The first browser script expected different text on the wrong-role page. Its accessibility snapshot showed the real guard heading; corrected the assertion and repeated the flow. The 360 px screenshot revealed the date and time inputs touching. Changed their grid to wrap and verified their rectangles no longer overlap at all three widths.
- **Checks:** `npm run check`, `npm --prefix client run build`, `node --test mock/test/admin-workflow.test.mjs` (5/5), `git diff --check` and `git diff -- docs/api mock` (empty). Playwright drove Edge against the production build served by Vite preview and a freshly started `node mock/server.mjs`; non-local requests were blocked. Checked direct entry through sign-in, Admin navigation, selection and reload at 360/768/1280, no horizontal overflow, one H1, accessibility landmarks and no page errors. Applied normal/slow/error/empty to real conversation API requests and verified Retry. Checked the first reply and first proposal on an unanswered thread. On Linh’s pending fixture, the 09:00 check returned Mai’s 08:00–12:00 clash and the two suggested milestones were sent to the same chat. The declined fixture stayed locked. Linh’s accepted fixture returned GS-1024 after valid manual assignments. Two immediate clicks produced one create request; the code survived reload. Local Nu HTML Checker checked five rendered DOM snapshots, including the booking form and created state, with no messages.
- **Human / not checked yet:** Yến approved the temporary input design. Pending, declined and accepted decisions were read from mock fixtures. No customer-side click to accept or decline was verified. Vy’s review and merge, Yến’s visual sign-off and the later resource selector are pending.

### 2026-11-27 — Yến — Document the Figma Make handoff

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra), branch `yen/a1-hoi-thoai`.
- **Request:** [Official prompt](brief.md#2026-11-27--yến--document-the-figma-make-handoff), commit `fd56483`.
- **Changed:** [Design handoff](docs/design/README.md#hand-off-a-figma-make-screen-for-react), commit `9c3cb87`. Included Make export instructions, the sibling directory, the A1 source paths and a reusable agent prompt.
- **Checks:** Listed the local export root and matched its page and style paths with `rg --files`. Ran `git diff --cached --check` and `npm run check`. Yến supplied the export. Repeating the download with a second team member's Figma account is pending.
- **Rejected:** None.

### 2026-11-27 — Yến — Publish the design README separately

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.2-astra).
- **Request:** [Verbatim prompts](brief.md#2026-11-27--yến--publish-the-design-readme-separately), `feef5ba`.
- **Changed:** [PR #13](https://github.com/NhatVy177/grad-studio/pull/13) published only `docs/design/README.md` from `83f97e4` to `main` via merge commit `f30b11d`. The brief and log are on the A1 branch.
- **Checks:** Ran `npm run check`, inspected the PR file list, waited for both CI gates to pass and verified the README matched the merged copy with `git diff --exit-code 83f97e4 origin/main -- docs/design/README.md`.
- **Rejected:** None.

### 2026-11-27 — Hằng — Read the project before WG-12, WG-13 and WG-16

- **Who / Tool:** Nguyễn Thị Trúc Hằng, Claude Code (Claude Opus 5.5). Read-only turn on `main` at `7f243c2`.
- **Request:** [request in brief.md](brief.md#2026-11-27--hằng--read-the-project-before-wg-12-wg-13-and-wg-16): read the project, check the branch and commit, then summarise the problem, the four roles, the GS-1024 flow, what PA#3 hands in, the stack, how far the code is, where the documents no longer match the code, and Hằng's current share of the work.
- **Changed:** nothing in that turn: no file edited, no branch, no commit. The documentation is prepared on `hang/customer-staff-contracts`.
- **Read:** `AGENTS.md`, `CLAUDE.md`, `README.md`, `brief.md`, `FRONTEND.md`, `BACKEND.md`, `HARNESS.md`, `SELF_ASSESSMENT_REPORT.md`, `docs/team/{KE-HOACH,YEU-CAU,PO-DECISIONS,HUONG-DAN,WG-14-CHO-DUYET}.md`, `docs/api/` (all files; contracts not owned by Hằng in part), `docs/design/README.md`, the Markdown copies in `docs/requires/` (PA#3 rubric, course brief and milestones in full; PA#4 to PA#6 only in part), `contract-check-README.md`, the client source, `mock/` and `mock/data/`, `.github/workflows/ci.yml`, `eslint.config.js`, `.prettierignore`. Outside the repository: `Proposal/` (`PROPOSAL.md` and two of its three wireframes), `PA-2/PA1-gradstudio`, `figma-make/` and `DU_LIEU_MAU_GRADSTUDIO.md`.
- **Checks the assistant ran:** `git status`, `git branch -a`, `git log`, and `git ls-remote --heads origin` compared with the local remote refs (all equal; PR #14 on `vy/payments-contracts` open, not merged). `node docs/requires/contract-check.mjs --base http://localhost:3101` on a freshly started `PORT=3101 node mock/server.mjs`: 58/58 examples answered as written, 21/21 endpoints have an example. A second contract-check run was then sent to the same mock, which was no longer fresh; its output was discarded and is not a result. `node --test mock/test/admin-workflow.test.mjs`: 5/5 pass. The mock was stopped and `git status` stayed clean.
- **Found:** `FRONTEND.md` §1 still gives Hằng the F7 screen and F8, and Yến F11, against `KE-HOACH.md` §8. `HARNESS.md` §2 still says the first CI run is pending. `docs/design/README.md` points to a `data-model.md` that does not exist. `PA-2/PA1-gradstudio` is a second clone of this repository at the same commit, with the old remote name. `figma-make/guidelines/` is empty, and the Figma prototype and `DU_LIEU_MAU_GRADSTUDIO.md` carry rules that PO decisions 6, 16 and 22 replaced (priced extras, a booking date from tomorrow on, a class of at least 20).
- **Rejected:** nothing.
- **Went wrong → caught by → told it:** after the valid run, the assistant sent contract-check a second time to the same mock, which was no longer freshly started, so that run could not count as a contract check. The output of that second run was never read; the assistant pointed the run out itself when it wrote this entry, and only the first run is reported. It was a mistake in how the check was run, not a fault in the contract or the mock.
- **Not checked yet:** `npm run check` and `npm --prefix client run build` (no `node_modules` on this machine, and installing them was outside a read-only turn); the app in a browser; the published Figma links and the merged Figma Make file; the PDF copies of the rubrics.

### 2026-11-27 — Hằng — Propose the WG-12 design

- **Who / Tool:** Nguyễn Thị Trúc Hằng, Claude Code (Claude Opus 5.5). Analysis on `main` at `7f243c2`.
- **Request:** [WG-12 design proposal in brief.md](brief.md#2026-11-27--hằng--propose-the-wg-12-design), recorded in commit `f4b78a2`.
- **Changed:** no contract, mock, test or screen. Proposed the API operations, shared data and open design choices for catalogue, customer conversations, gallery and staff jobs.
- **Read and compared:** `mock/bookings-admin.mjs` (job creation, seed loading and booking counter), `mock/conversations-admin.mjs` (proposals reject `headcount`), `mock/server.mjs` (remaining-payment conditions, payment results and body parsing), Linh's seeded booking request, `docs/requires/contract-check.mjs` (generated upload files), and the payments contract on `main` against `origin/vy/payments-contracts`.
- **Found:** the next booking code depends on the highest seed code; adding a gallery fixture needs coordination. The body reader converts uploads to UTF-8 with a 1,000,000-byte cap. Payment expiry was documented on the unmerged payments branch. Gallery and payment conditions need to agree.
- **Decisions pending:** per-person pricing and headcount, upload permissions and limits, job identifiers, proposal examples, the gallery fixture and shared remaining-payment conditions. The proposal does not establish approval from Hằng, Vy or Yến.
- **Checks:** code and document inspection only; no tests, contract-check or mock run for this analysis. P01 test results are not new results for this request.
- **Not checked yet:** the proposed design against implemented endpoints; no implementation was added.

### 2026-11-27 — Hằng — Clarify five WG-12 design points

- **Who / Tool:** Nguyễn Thị Trúc Hằng, Claude Code (Claude Opus 5.5).
- **Request:** [five design questions in brief.md](brief.md#2026-11-27--hằng--clarify-five-wg-12-design-points). The request was recorded in `3cf036f`; its heading is corrected with this entry to match the retained design scope.
- **Changed:** no contract, mock, test or screen. Analysed conversation routing, gallery fixture dependencies, proposal-response examples, shared payment conditions and offline preview images.
- **Read and compared:** booking-list and reminder assertions in `mock/test/admin-workflow.test.mjs`; the first example in `docs/api/reminders.md`; endpoint coverage in `docs/requires/contract-check.mjs`; payment examples on the PR #14 branch; `paid()` and `readyForRemaining()`; Linh's seeded proposal IDs; and the mock's synchronous handler execution and JSON response handling.
- **Findings:** adding a gallery booking affects exact booking-list assertions and reminder expectations, not just the booking counter. Tests must preserve their original business checks. Dynamic proposal IDs can be obtained from API responses in HTTP tests. Gallery must not import the server entry point merely to reuse payment conditions. Upload-check bytes and valid images for browser previews serve different purposes.
- **Proposals still open:** how a booking request identifies the current conversation, the fixture and affected examples, proposal acceptance/refusal test sequences, shared helper design and preview delivery. No new pricing, headcount or upload limits were approved by this analysis.
- **Went wrong → caught by → told it:** the initial fixture discussion did not enumerate the affected Admin test assertions or reminder example order. Hằng's follow-up requested a complete dependency list; the assistant inspected and listed the affected assertions and examples.
- **Checks:** document and code inspection only; no tests, contract-check or mock run for this analysis. The design still needs implementation and verification.

### 2026-11-27 — Hằng — Plan the gallery fixture and proposal examples

- **Who / Tool:** Nguyễn Thị Trúc Hằng, Claude Code (Claude Opus 5.5).
- **Request:** [gallery fixture and proposal planning in brief.md](brief.md#2026-11-27--hằng--plan-the-gallery-fixture-and-proposal-examples), recorded in `a0700b4`.
- **Changed:** no contract, mock, test or screen. Prepared a gallery fixture proposal, its dependencies, proposal-response examples and a question for Vy about PO 24.
- **Read and compared:** dates in `docs/api/`, `mock/data/` and `mock/test/`, plus payment and reminder counters. The proposed 17/10/2026 fixture date was not used by the existing examples.
- **Design directions retained by Hằng:** one message-write endpoint with `kind` and optional `conversationId`; job identifiers derived from booking code and job type; business helpers in a separate module; protected preview files backed by real offline images. Pricing, headcount and upload limits remained open at this stage.
- **Fixture proposal:** GS-1020 for Linh, with a CV shoot on 17/10/2026, a paid deposit, unpaid remaining balance, completed makeup/shoot jobs and an edit job not started. Proposed conversation/proposal/payment IDs were `conv-linh-1020`, `prop-linh-1020` and `pay-9005`. The proposal required coordination on shared seeds, per-job loader states, reminder data, exact booking-list assertions and reminder examples; no shared file was changed.
- **Proposal examples:** keep the current proposal-ID behaviour; use known seed IDs in contract examples and response IDs in dynamic HTTP tests. Test actual acceptance and refusal rather than treating a pre-seeded refused proposal as proof that the response endpoint works.
- **Open question:** when a booked conversation receives a new booking request while another unbooked conversation exists, ask Vy how PO 24 routes it. The assistant drafted the question for Hằng; it sent no message and recorded no teammate approval.
- **Rejected:** dropping the direct-route gallery fixture, adding `customer2` for these examples, or requiring deterministic proposal IDs solely to accommodate static examples.
- **Checks:** code and data inspection only; no mock, contract-check or tests run for this design analysis. Fixture values and integration remained proposals pending confirmation.

### 2026-11-27 — Hằng — Settle WG-12 design choices and draft handoffs

- **Who / Tool:** Nguyễn Thị Trúc Hằng, Claude Code (Claude Opus 5.5).
- **Request:** [design choices and handoff request in brief.md](brief.md#2026-11-27--hằng--settle-the-design-choices-for-wg-12-and-draft-the-handoffs), recorded in `dd0c1c6`.
- **Changed:** no contract, mock, test or screen. Drafted messages for Yến and Vy and identified which contract sections could be written and which depended on coordination.
- **Chosen by Hằng:** keep `pkg-tot-nghiep-premium`, use `pkg-` and `svc-` prefixes; price class packages at 350.000đ per person with integer `headcount` 1–100, entered by the customer and confirmed by Admin, with no endpoint to change headcount after booking; CV at 690.000đ, 60 minutes and 10 edited photos. Use GS-1020 with 12 real previews, a paid deposit, unpaid remaining balance and no saved selection; test CV selection boundaries 10/11 and Premium 30/31.
- **Other choices:** JPEG/PNG uploads checked by first bytes, at most 2 MiB per file, one file per request in `photo`; only the assigned shoot worker may upload while the booking is `Đã đặt lịch` and the remaining balance is unpaid. Chat uses a manual refresh button. Keep proposal IDs unchanged, use seed IDs in static examples and response IDs in dynamic tests. Add `request.packageId` alongside the package name, coordinated with Admin.
- **Handoff to Yến:** proposed catalogue sharing, headcount support, the booking-request field, GS-1020 seed data, per-job loader states and affected Admin tests. The CV deposit is 207.000đ and the remaining balance is 483.000đ.
- **Handoff to Vy:** proposed reminder-example changes, upload error codes, multipart/image transport, authenticated image loading, shared remaining-payment conditions, the payment return route and the unresolved PO 24 routing case. These were drafts for Hằng to send, not messages sent by the assistant or teammate approvals.
- **Still open at this stage:** class-package duration and photo count; nullable package IDs and exact job-ID format; the upload error registry entry; shared-file ownership and fixture integration; PO 24; and handling a remaining-payment result if the shoot job was moved back before it arrived.
- **Review issue:** the draft said Vy's payment code needed no change, although the pending-payment case still required a decision. The later review requested separating the selection-lock mechanism from that unresolved case and marking proposals distinctly from approved choices.
- **Checks:** no command was run in this analysis and drafting turn. No test, contract-check, build or implementation result is claimed.

### 2026-11-27 — Hằng — Refine handoffs and identify open design choices

- **Who / Tool:** Nguyễn Thị Trúc Hằng, Claude Code (Claude Opus 5.5).
- **Request:** [handoff refinement in brief.md](brief.md#2026-11-27--hằng--shorten-the-handoffs-and-mark-the-open-points), recorded in `8adbd2b`.
- **Changed:** no contract, mock, test or screen. Shortened the messages drafted for Yến and Vy, moved the detailed dependency list into a technical note and distinguished approved choices from proposals.
- **Read and compared:** the course brief, PO decisions, team documents, contracts, `Proposal/`, `figma-make/` and `DU_LIEU_MAU_GRADSTUDIO.md` for class-package duration and edited-photo count. The brief specifies a starting price of 350.000đ per person; PO 14 lets the team define the other package details. The Figma reference gives four hours and per-person photo quantities, but those are not approved requirements.
- **Proposal:** `pkg-ky-yeu-lop`, 240 minutes and 60 edited photos for the whole booking, with the chosen per-person price and headcount range. The package ID, duration and photo count were proposals at this stage, not final decisions. The alternative of scaling photo count with headcount was discussed but not recommended.
- **Handoff refinements:** propose one shared catalogue source, identify shared seed/loader/test changes, and ask who owns each change. Keep nullable `packageId`, the exact job-ID format, `413 FILE_TOO_LARGE` and the helper module name explicitly open. The messages were drafted for Hằng; no message was sent by the assistant.
- **Payment clarification:** removed the blanket claim that payment code needs no change. Selection locking after a successful remaining payment is distinct from the unresolved case where a shoot job moves back before a pending payment result arrives. No outcome for that case was chosen in this turn.
- **Delivery plan:** keep contract and mock changes distinct, account for teammate dependencies and require passing checks before merge. Do not modify the assignment's contract-check tool or omit examples merely to get passing CI.
- **Went wrong → caught by → told it:** Hằng's review identified an overconfident payment claim and handoff drafts that mixed decisions with proposals. The revised response separated the cases, marked pending choices and shortened the messages.
- **Checks:** document inspection only; no mock, contract-check, tests or build run for this analysis. Implementation and teammate confirmation remained pending at the time of this response.

## PA#4 — Express back end

## PA#5 — Harness and AI dossier
