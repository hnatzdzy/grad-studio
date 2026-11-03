# AI log — GradStudio PA#2

Dates use Asia/Ho_Chi_Minh. Tool: OpenAI Codex in the existing local repository. Entries are written during work. Assistant checks below are not represented as checks personally performed by the students.

## 01 — Read brief, preserve PA#1, establish rules (04/11/2026)

- Request: the original user request in `brief.md`; read the revised PA#1 folder and rubric, then implement PA#2.
- Inputs: rubric PDF, all existing Markdown, three main screenshots and supplemental admin screenshots.
- Changed: added team rules and the verbatim brief before page implementation; copied the current PA#1 screens for traceability. Chose a static post-agreement admin state to preserve the prerequisite for creating a booking without JavaScript.
- Rejected: no user rejection at this point. Do not invent lecturer comments, classmate tests or student edits.
- Check: read all seven rubric criteria. Initial PDF extraction failed because Windows used cp1252; reran Python with UTF-8 successfully. No website validation claimed at this stage.
- Authorship: retain the repository's existing Git identity (`NhatVy177`, `vynhat2k5@gmail.com`). Code and documentation in this milestone are assistant-authored under the user's task; no work is attributed to the other two members without evidence.

## 02 — Screen 1: services and customer chat (04/11/2026)

- Tool/request: Codex; implement the first PA#1 screen as `index.html` under the original brief and team rules.
- Changed: local stock photos from the PA#1 source list; cream/brown visual system; hero, package cards, sample conversation and relative link to `scheduling.html`. Added a deliberately long Vietnamese package title to test wrapping. Replaced runtime chat composition with a readable sample and explicit role transition.
- Rejected: no student rejection received. Removed no existing PA#1 files.
- Check at this point: image downloads completed, page markup and headings reviewed by the assistant. Browser evidence and W3C results will be recorded after all destination pages exist.

## 03 — Screen 2: resource conflict and booking (04/11/2026)

- Tool/request: Codex; implement PA#1 admin screen and the supplemental approved-time form.
- Changed: `scheduling.html` uses the already-agreed 14:00 state, preserves the 09:00 conflict and Linh's actual agreement, and submits a native GET form to `appointment.html`. Read-only sample fields avoid suggesting edits are saved. A semantic resource table replaces the dense timeline; other sample conversations remain available in a native details disclosure.
- Rejected: the JavaScript state machine, auto-redirect and fixed-height nested scroll areas were intentionally not carried over; these are assistant implementation choices, not claimed user corrections.
- Check at this point: source review confirms visible labels, native form action and no scripts. The booking stays pending deposit. Full browser checks follow the third page.

## 04 — Screen 3: appointment and deposit (04/11/2026)

- Tool/request: Codex; implement PA#1 customer's appointment screen in static HTML.
- Changed: `appointment.html` preserves the week, crossed-out initial hour, separate makeup/shoot times, booking ID and cost breakdown. A native details control reveals deposit information. Payment is explicitly unavailable in this static milestone, and the booking never falsely becomes confirmed. The status counts are readable text; the decorative map is replaced by studio information.
- Rejected: no student correction received so far. The simulated successful charge and fake directions link are excluded and will be listed in PROTOTYPE.md.
- Check at this point: source review of totals and state consistency; all three flow destinations now exist. Starting browser and W3C checks next.
