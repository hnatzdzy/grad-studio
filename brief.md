# PA#2 — actual brief

## User message, 04/11/2026 (verbatim)

Project milestone, teams of up to 3 (your PA#1 team), 3% of the course, 100 points. Rubric attached — read it before you start.

Turn the three screens of your PA#1 main flow into static HTML and CSS pages in your team repository: index.html is the first screen, the pages link to each other with relative links, and they work at 360, 768 and 1280 px with no sideways scrolling. Semantic, valid HTML (0 errors in the W3C checker). A CSS framework is allowed if it loads as a CSS file; data is written into the HTML. Pages are marked with JavaScript turned off.

Use your assistant. You are scored on what the pages do in a browser, what you told the assistant, and how you checked what it wrote — the criteria and points are in the rubric.

Hand in by Sunday, November 8, 2026, 22:00: ONE zip per team named <ID1>-<ID2>-<ID3>_<total>.zip, IDs ascending (e.g. 24120001-24120002_85.zip) — the total is the score you give yourselves. Zip the folder itself (GitHub's Download ZIP drops .git). Inside: the repository WITH its .git folder, your rules file, PROTOTYPE.md, docs/pa1/, screenshots/, checks/, brief.md, AI-LOG.md and SELF_ASSESSMENT_REPORT.md (one row per rubric criterion, each with evidence; template in Course documents). Missing SELF_ASSESSMENT_REPORT.md: −10. Honesty adjustment as in the rubric.

Turn in from your <StudentID>@student.hcmus.edu.vn account.

thông tin các sinh viên: 23120192_23120193_23120201
m đọc trong folder PA1-gradstudio nhen. Cái này t có sửa lại sau những nhận xét của thầy á. Rồi h làm PA#2 tiếp trên này nhen. Hình ảnh là t đã đính kèm là nội dung slide có liên quan đến yêu cầu bài á, bạn xem thử hen. có gì hỏi lại mình

## Materials actually supplied

- Three slide images in the chat: “PA#2 — Responsive prototype · 3%”, “PA#2 — how you will check it before we do”, “PA#2 — hand in”. These are not local image files; their original pixels have not been fabricated or recreated for the submission.
- `PA2-rubric-responsive-prototype.pdf`: read in full before implementation; contains all seven scoring criteria and the required checks.
- Existing `PROPOSAL.md`, `prototype/` and `reference/`: read and visually inspected. Baseline Git commit: `7a0ec9a`. The user says these include revisions following lecturer feedback; the exact original submission is not independently verified.

## Assistant decisions stated before implementation (not user quotations)

Use the current corrected PA#1, plain CSS, spacing 4/8/12/16/24/32/48/64 px, mobile first, breakpoints 768/1100 px, no fixed content widths or runtime dependencies. Preserve the cream/brown identity and booking example. Show the admin screen after Linh agrees to 14:00, with the earlier conflict visible as context. Use relative file navigation and native HTML disclosures where useful. Follow the semantic and verification rules in `AGENTS.md`.

The assistant asked whether the team had already chosen a CSS framework, and whether additional lecturer feedback or special Classroom template fields existed. Follow-up answers, if any, belong below verbatim, rather than being rewritten as part of the original brief.

## User follow-up received during implementation, 04/11/2026 (verbatim)

Answer about the CSS choice:

> mình chưa, bạn thấy nào phù hợp thì làm

Lecturer feedback supplied by the user:

> Feedback:  90/100 (problem 17/20, scope 15/15, screens 30/35, explanations 14/15, AI-LOG 14/15). One customer, one date and one conflict run through all three screens — 09:00 clashes with the make-up artist, the studio offers 14:00, Linh sees the agreed times and the 540,000 đ deposit — and each screen description starts with what that person wants. Your AI log gives real reasons for what you rejected. The Screen 2 image shows the state *before* the admin picks 14:00, and the "Booking mới" form is cut off at the bottom, so the step that leads to Screen 3 (Linh agrees, the admin creates the booking) is not visible. Submit the screenshot of that moment. The labels inside the resource calendar are truncated and small; widen the blocks or add a legend. The package is "Gói Tốt nghiệp Premium" on Screen 2 but "Tốt nghiệp cá nhân" on Screen 3, and Screen 3 says the remaining 70% is paid on the shoot day while the proposal says after the shoot; keep the details consistent. Your Not building list is concrete. The building list, though — four roles, chat, conflict-checked scheduling of people and rooms, a real payment gateway in two instalments, email reminders and a photo gallery — is a great deal for three people in ten weeks; decide now which parts are the core. Screen 1 uses photos of real people; unless you have their permission, replace them with illustrations or licensed stock photos and say where they came from. You claimed 100: a gap of +10 — no adjustment, but it is the edge of the band.  If you have a question about the mark, reply to this email within a week and name the criterion and the file.  Nguyễn Huy Khánh

## User follow-up: continue and audit carefully (verbatim)

> thực hiện tiếp cho t

> tiếp tục thực hiện giúp t
> mà sao có 94/100 á m, sai gì, nhớ check thật kĩ nhen

The user also supplied the full current `AGENTS.md` instructions in the conversation, including the chosen plain-CSS stack, spacing scale, breakpoints and verification rules. This occurred after the initial implementation; it is not retroactively represented as the first prompt.
