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


## Update 05/11/2026 — GradStudio becomes the final project (lecturer message, verbatim)

> Final project: the whole class builds GradStudio
>
> GradStudio won the Final project poll. Congratulations to Nguyễn Nhật Vy, Trần Kim Yến and Nguyễn Thị Trúc Hằng, who each earn 0.5 bonus points on the final project.
>
> GradStudio, a system that takes a photo studio's booking from the first chat to delivering the photos, is now the final project for the whole class. Every team keeps its members and builds GradStudio in its own repository. PA#2 to PA#6 are checked against the attached project brief, not against your own PA#1 proposal.
>
> What this means for you:
> • PA#1: your mark stands. Nobody redoes PA#1.
> • PA#2: build the three GradStudio screens in the brief, as index.html, studio.html and booking.html. You do not design your own three screens. The brief lists the problems in those screens that you need to fix. The assignment and its rubric are updated. The deadline moves to Wednesday, November 11, 2026, 22:00.
> • If you have already started PA#2 on your own idea: keep your repository, your rules file and your CSS choices, and replace the pages.
> • PA#3 to PA#6: their rubrics will use the same brief.
> • The three authors are the product owners. They decide how GradStudio behaves and what is in scope, and they build and are marked like every other team. They open a post "GradStudio — questions for the product owners" in the Facebook group, starting with #WAD2431, and answer within two working days. Questions about marks and deadlines go to the lecturer.

## Update 05/11/2026 — user messages in this session (verbatim)

> đọc yêu cầu này cùng cái file GradStudio-final-project-brief.pdf
> t là Nhật Vy, nóm trưởng của nhóm được chọn á, thì t cần làm gì, nói rõ giúp t. Ngoài ra thì hình như trong brief có nhận xét về bài t, dịch và cho t biết đó là gì

> 1, cho t nội dung để t post trên fb group
> 2. dưới đây là nội dung bài PA#2 (đc gửi từ tuần trước) và đoạn tin nhắn mình gửi bạn lúc nãy là tin nhắn mới của thầy gần đây. nếu có chỉnh sửa thay đổi gì thì báo lại t.
> (pasted: the original PA#2 assignment text, identical in substance to the first message above, but it names `docs/pa1/ (the brief's screen images)`, the deadline Wednesday 11/11/2026 22:00 and the three required files `index.html`, `studio.html`, `booking.html`)
> đây là file PA2-rubric-responsive-prototype.pdf được đính kèm cùng nội dung kiểm tra
> thực hiện toàn bộ yêu cầu để t hoàn thành việc PA#2 nhen

## Constraints given to the assistant for this round

Source of truth: `GradStudio-final-project-brief.pdf` (its "Fix these" list, section 3 example, section 5 screens) plus the unchanged rules in `AGENTS.md` (plain CSS, 4/8/12/16/24/32/48/64 px spacing, mobile first with 48rem and 68.75rem breakpoints, no fixed widths, no JavaScript or new dependency, semantic landmarks and one h1, relative links, 360/768/1280 checks, W3C checker, accessibility tree). Done is checked at three widths with JavaScript off, with the Nu checker and with the accessibility tree.


## Update 05/11/2026 — later user messages in this session (verbatim)

> h mình có thể làm gì để cải thiện điểm khong, nếu có thì bảo mình

> đâu thấy chỗ upload file đâu m
> bước B: nói rõ mở file nào, làm gì
> c ác bước vui lòng bạn nói rõ mình là mở file nào, thực hiện ra sao nhen

> nè 3 hình ở bước A nè, bạn đổi tên, mình xếp theo thứ tự rùi á nh
> xem thử cap
> ê sao cái index.html xấu z, đâu giống cái t làm đâu m
> cái t làm cái đoạn chat đó hiện lên mà, rồi khung ảnh này kia cũng k hợp lí nữa

Answers Vy chose to the assistant's three questions:

> Ảnh ở hero và 3 thẻ dịch vụ: "Ảnh có giấy phép, không thấy mặt (Recommended)"
> Khung chat ở index.html: "Giống widget của bạn (Recommended)"
> Sửa ô tin nhắn và ô Makeup để bấm label thì con trỏ vào ô: "Có, sửa luôn (Recommended)"


> ủa k lấy ảnh như trên prototype của t được hả m, lấy ảnh y chang luôn
> nma m để nguồn kĩ lưỡng vào trong prototype.md là được rồi. thầy cho k
> với cái hình 1 là kiểu box chat hiện lên mà, k làm cho nó đóng lại à
> với hình như figma có xuất file html được, m có cần t gửi để làm k


> chuyển lựa ảnh nền nào sáng hơn được k
> cái ảnh bạn lựa cho index.html nó đen quá
> bạn nhìn hình đi, kiểu chữ, vị trí, kích thước box chat khác hẳn với cái bạn đang làm luôn á
> (screenshot of the team's Figma prototype, Screen 1)

> tiep tuc


> mình chưa thấy giao diện oke, có mấy mục hiển thị bị dư thừa, k thể làm như prototype được ac

Answer Vy chose: "Làm phần dưới hero giống prototype".


> bạn tự đối chiếu lại đi
> cái hình 1 là bạn làm, cái hình 2 là prototype tụi mình
> từ kiểu chữ, cỡ chữ đều khác hết, cái form hiện lên cũng khác luôn
> form mình là góc phải như vậy mà giỡn hả
> (three screenshots: prototype hero, our hero, prototype chat)

Answer Vy chose: "Giữ tối thiểu 16 px (Recommended)".

> ủa từ bạn cho mình tiêu chí chấm đi được k
> và nói rõ những mục nào prototype làm z nma vì nội dung mục chấm nên bạn cần đổi


## Update 05/11/2026 — lecturer: team decides the design, React allowed (verbatim, pasted by Vy)

> PA#2: your team decides the design, and may use React
>
> In PA#2 your team decides the layout, the content and the colours of your three pages. The screens in the brief are a starting point, not a picture to copy. Together your pages must deliver the features the brief gives its three screens, and none of the problems on the Fix these list may appear in them. A difference from the brief's screens does not cost marks.
>
> You may build the pages as static HTML and CSS, or with React. If you use React, also hand in the built dist/ folder and list the path of each screen in PROTOTYPE.md; we open it through a local server with JavaScript on. Static pages are marked as before. The brief and the rubric attached to the PA#2 assignment are updated. The deadline does not change. This replaces the line "You do not design your own three screens" in the earlier announcement.

> thầy nhắn z là sao á m, có ảnh hưởng gì đến bài mình k

## Update 05/11/2026 — updated assignment text (verbatim, pasted by Vy) and updated rubric PDF attached in chat

> Project milestone, teams of up to 3 (your PA#1 team), 3% of the course, 100 points. Rubric attached — read it before you start.
>
> GradStudio is the final project for the whole class. Build three pages that cover the GradStudio main flow (services and chat, advice and clash handling, review the appointment and pay the deposit) in your team repository. Your team decides the layout, the content, the colours and the file names; index.html is the first page. Together the pages must deliver the features the GradStudio final project brief gives its three screens, and none of the problems on its Fix these list may appear in them: https://drive.google.com/open?id=1KUI7f7WPM93fZeL6Fi9ltvVL8xCOC-BZ. A difference from the brief's screens does not cost marks. The pages link to each other and work at 360, 768 and 1280 px with no sideways scrolling. Semantic, valid HTML (0 errors in the W3C checker). A CSS framework is allowed.
>
> Static pages or React, your choice. Static: relative links, a CSS framework that loads as a CSS file, and all content visible with JavaScript turned off, which is how we mark them. React: also hand in the built dist/ folder and list the path of each screen in PROTOTYPE.md; we serve dist/ from a local server with JavaScript on and the outside network blocked.
>
> Use your assistant. You are scored on what the pages do in a browser, what you told the assistant, and how you checked what it wrote — the criteria and points are in the rubric.
>
> Hand in by Wednesday, November 11, 2026, 22:00: ONE zip per team named <ID1>-<ID2>-<ID3>_<total>.zip, IDs ascending (e.g. 24120001-24120002_85.zip) — the total is the score you give yourselves. Zip the folder itself (GitHub's Download ZIP drops .git). Inside: the repository WITH its .git folder, your rules file, PROTOTYPE.md, screenshots/, checks/, brief.md, AI-LOG.md and SELF_ASSESSMENT_REPORT.md (one row per rubric criterion, each with evidence; template in Course documents). Missing SELF_ASSESSMENT_REPORT.md: −10. Honesty adjustment as in the rubric.
>
> Turn in from your <StudentID>@student.hcmus.edu.vn account.

> rồi bạn xem thử, mình up file mà thầy sửa ròi á


> ý là mình code theo 3 hình được cap thoi hả m
> vì nó còn cuộn xuống dưới được nữa, thì mình code luôn cái đó luôn chớ đúng k

> làm luôn đi m, làm sao mà nó giống với prototype nhất có thể, nma k được vi phạm các mức bên rubic. Và nói rõ t những thứ mà m k thể làm giống prototype chỉ do k thỏa rubic nhen
