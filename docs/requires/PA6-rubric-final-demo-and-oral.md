**PA\#6 — Final demo and individual oral · rubric** 

**CSC13008 · project assignment · teams of up to 3 · one mark for each member · 15% of the course · 100 points** 

In the sessions on **Thursday, December 24, 2026** and **Thursday, December 31, 2026** (12:40–16:10, cs2:D105), each team has one slot. The list of slots is announced on Classroom. In your slot, the team runs the final GradStudio build through its main flow, then the examiners question each member on the team's own code and decisions. 

**The examiners are this class's teaching assistant and lab instructors**, one table each, working in parallel. The slot list says which table your team goes to. 

**Each member receives one mark out of 100, in two parts:** 

**The final build — 40 points, the same for every member of the team.** The examiners check the build you demo against a fixed list (The final build, below): the eleven features of GradStudio (The features you must implement), real data, failure cases, roles, and what you built beyond the brief. 

**Your explanation — 60 points, for each member.** There is no fixed number of questions or points per question; the examiners decide what to ask, and of whom. 

The build is the one you handed in with PA\#5; there is nothing new to build for this milestone. PA\#3 and PA\#4 scored its parts one layer at a time, against a mock and through our own requests. Here we score the whole product working together on your laptop, and the questions find out what each of you can explain about the code your team committed, including the lines your assistant wrote. 

**Before your slot** 

Hand in on the PA\#6 Assignment, by the PA\#5 deadline (**Wednesday, December 23, 2026, 22:00**), from one member's account: 

\<StudentID1\>-\<StudentID2\>-\<StudentID3\>\_slides.pdf — **at most three slides**: (1) the scope you built, including the product owners' decisions you relied on; (2) one diagram of the architecture: front end, API, database, sign-in and roles; (3) what does not work yet \<StudentID1\>-\<StudentID2\>-\<StudentID3\>\_main-flow.mp4 , or a link to it — a screen recording, **at most 4 minutes**, of the main flow running on the final commit. We play it only if the demo cannot run (see When the laptop fails) 

Bring: 

**the laptop the demo runs on**, charged, with its charger and an adapter for an HDMI projector, and a second member's laptop at the same final commit: it is the first fallback **the app already running** before you walk up: database seeded, back end and front end started, one browser window per role, signed in 

**your student ID card** 

Do not count on the room's network. Run the database and both servers on the laptop; if you use a cloud database, bring a phone hotspot. A step that needs an outside service (the  
payment gateway's sandbox, sending email) and fails because the network is down is shown from your recording, and is not held against you. 

**How the slot runs** 

| Part  | Time  | Who |
| :---- | :---- | :---- |
| Check the commit  | 30 s  | We run git log \-1 \--format=%H and git status on the demo laptop |
| Slides  | up to 1 min  | The team |
| Main flow and the other features | 7 min  | The team, every role; we ask for the features the flow did not show, and for the reloads |
| Build checks  | 2 min  | We name two server rules to try as failure cases, and one role or ownership check |
| Questions  | about 3 min per member | The examiners, one member at a time |

A team of three takes about 20 minutes; a team of two, about 17\. Be at the room from the start of your session: when a slot ends early, the next one starts. The examiners may ask questions during the demo too. 

**The features you must implement** 

These are the features of GradStudio that your build must have. Each one is a step of the PA\#3 main flow; the last column names the PA\#4 server rules and security checks that apply to it. In the slot, the main flow below shows most of them; we then ask for any feature the flow did not show.

| \#  | Feature  | Who  | What must work  | Server  rules  (PA\#4) |
| ----- | :---- | :---- | :---- | :---- |
| F1  | **Home and  catalogue** (G1) | Visitor  | The services with their packages and prices, extras, sample photos and reviews. No sign-in needed. | — |
| F2  | **Sign-in and  roles** (G2) | Everyone  | Demo accounts for the four roles; each lands on its own home and sees only its own screens; sign out. Signed out, a protected screen goes to sign-in and back. | S4 |
| F3  | **Ask the studio** (G3) | Customer  | Chat with the studio, or send a  booking request with the shoot type, preferred date and time, and extras such as make-up or costume rental. What was sent appears in the  conversation. | — |

| \#  | Feature  | Who  | What must work  | Server  rules  (PA\#4) |
| ----- | ----- | ----- | :---- | :---- |
| F4  | **Conversations** (G4) | Admin  | The conversation list with each status (Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành); open one and reply. | — |
| F5  | **Clash check** (G5)  | Admin  | For a time, the people and the room: whether there is a clash, **why** (Mai is busy 08:00–12:00), and which time is  free instead, in words. Propose a time in the chat. | R1 |
| F6  | **Agreement and booking** (G6) | Customer,  then Admin | The customer agrees to, or declines, the proposed time. Until then Tạo booking is disabled and says why; after agreement the booking is created, linked to the conversation, in Chờ cọc 30%. | R2 |
| F7  | **My bookings  and the deposit** (G7) | Customer  | Bookings with status, package, agreed times, price, the 30% deposit and the remainder. Paying the deposit through the test gateway: success → Đã đặt lịch; failure → still Chờ cọc 30%, with a message. Reminders listed with their e-mail status. | R3, R4,  R8, R9 |
| F8  | **Staff jobs** (G8)  | Staff  | Their assigned work: when, where and what. Update the status of a job; add preview photos to the booking. | S4, S5 |
| F9  | **Gallery and  completion** (G9) | Customer  | Choose photos, no more than the package allows (30); pay the  remaining 70%; with the final file link there, Nhận ảnh makes the booking Hoàn thành. | R5, R6 |
| F10  | **Manage  bookings** (G10) | Admin  | Bookings with their payment status; change or cancel a booking, with the clash check at the new time; add the final file link. | R7 |
| F11  | **Admins and  settings** (G11) | Superadmin  | Admin accounts (list, create); system settings: opening hours, and how long before a shoot reminders go out. | S4 |

**The final build — 40 points, for the team** 

The demo is scored against the list at the end of this section. Every member of the team gets the same build points. The demo is also where the questions start.  
**The whole main flow, on the real back end.** The main flow is section 3 of the brief, one booking from start to finish: the customer asks in chat or sends a request → the Admin checks staff and rooms, sees the clash and its reason, and proposes another time in chat → the customer agrees → the Admin creates the booking, Chờ cọc 30% → the customer pays the deposit and the booking becomes Đã đặt lịch → staff put previews in the gallery → the customer chooses the photos and pays the remaining 70% → the Admin adds the file link → the customer presses Nhận ảnh and the booking is Hoàn thành. A scope decision the product owners posted (brief, section 6\) replaces the step it changes; name it on slide 1\. 

You may start from seed data: the catalogue, staff, rooms, costumes and accounts. The booking itself is created during the demo. Each role works in its own signed-in window, through the real API: when we ask you to reload, the data is still there, and the Network tab shows the requests. Screens, layout and wording are your team's choice: we look at whether each step works, not whether it looks like the brief's screens. 

**Failure cases from the brief.** We name two, for example: a booking at 09:00 when Mai is busy 08:00–12:00; creating the booking before the customer has agreed; a customer opening another customer's booking; a Staff account trying an Admin action; a deposit payment that fails or is cancelled. The app should refuse with a message that says what went wrong, and after a reload the data should be unchanged — refused by the API, not only by a hidden button. 

**The build you handed in.** The demo laptop is at the final commit you handed in with PA\#5, and git status shows no change to the code. Tell us before you start about any small change (a port, a seed value). A bug fixed after the PA\#5 deadline is not part of the demo; you may tell us about the fix when you are questioned. If your PA\#5 was not accepted (more than 24 hours late), you demo the latest commit on your laptop, and we note that it is not a build you handed in.

| \#  | We check  | Points |
| ----- | :---- | ----- |
| B1  | **The eleven features F1–F11** (table above), each shown through the real back end, in the role's own signed-in window. 2 for a feature that works; 1 for one that works only in part, only after a restart or a second try, or only in the recording; 0 for one that is missing or faked (a state set in the front end, the mock instead of the API, a row edited by hand in the database) | 22 |
| B2  | **Real data:** when we ask, a reload at two points keeps the data, and the Network tab shows the requests to your API | 4 |
| B3  | **Two server rules** from the last column of the table, which we name and you try as a failure case: refused by the API with a message that says what went wrong, and the data unchanged after a reload. 3 each; 1 when the screen refuses but the API would accept it | 6 |
| B4  | **Roles and ownership:** we try one screen or endpoint of another role or another user, by its URL or with curl ; the API refuses it | 4 |
| B5  | **Beyond the brief:** what your team built that the brief does not ask for, listed on slide 1\. 4 for one that works through the real API and is in docs/api/ ; 2 if it works but is not in the contract; 0 if there is none | 4 |
|  | **Total**  | **40** |

A product owners' scope decision (brief, section 6\) is not "beyond the brief": it replaces the step it changes in B1. Screens, layout and wording are not scored here. The build points are the same for every member of the team, including a member whose part is not the one that failed. 

**What you may be asked** 

Anything in your team's repository and your team's decisions — not lecture theory; that is what the exam is for. The examiners choose the questions during your slot, from the repository on the demo laptop; you do not choose them, and your teammates get different ones. Typical starting points: 

**a commit of yours** ( git log \--author ): what it changes, why, and how you checked that it works 

**a line in the team's code**, anywhere on the main flow, including code a teammate committed and code the assistant wrote: what it does, what would break if it were removed or changed, and why it is written this way 

**working with the assistant**: an entry in AI-LOG.md or HARNESS.md — an incident, a Rejected line, a Tool: none , a human gate — what the assistant got wrong and which check caught it, or why you did not hand that work over 

**something the demo showed**: a step that failed, a refusal, a request in the Network tab Questions sound like these: 

"This commit changes the booking route. What does it change, and what would break if we reverted it?" 

"Where is the 30% deposit computed? Which test fails if it is wrong?" 

"The slot is held only after the deposit succeeds. Where is that enforced: in the front end, in the API, or both?" 

"Which role may call this endpoint, and which line checks it?" 

"You added this package. What does it do for you, and what would you need without it?" "Your log says the assistant invented a column. How did you find out?" 

**Your explanation — 60 points, for each member** 

The examiners give each member the points in the band that best describes that member's answers. How they get there — how many questions, which parts, how much a follow-up weighs — is theirs to decide.

| Points  | What it looks like |
| ----- | :---- |
| 51–60  | Explains correctly what the code they are asked about does, why it is there and how it was checked — their own commits and the team's code alike, including lines the assistant wrote — and handles follow-up questions. |
| 39–50  | Right about what the code does, but not always why or how it was checked, or gets there after a hint. Or explains correctly why a step of the demo failed. |
| 24–38  | Part of the answers is wrong, or code is read aloud rather than explained. |
| 9–23  | Can explain little of the team's code, their own commits included. |

| Points  | What it looks like |
| ----- | ----- |
| 0–8  | Cannot say what code they committed does, or absent without an accepted reason. |

Code you cannot explain counts against your explanation points, even if it runs, whoever or whatever wrote it. It does not change your team's marks for PA\#3, PA\#4 or PA\#5, nor the build points. 

**How you answer** 

**In your own words.** You may use what is on the laptop to show us: the editor, the terminal, git show , git blame , the browser, DevTools. You may run the tests or the app, or add a console.log and run it. 

**The assistant stays closed while you answer.** The oral measures what you can explain; everything else on the laptop stays open. 

**"I don't know yet", followed by finding out** with those tools, is a fair answer and earns marks. A confident guess does not. 

**Nobody asks you to write code**, from memory or on paper. If a question asks what you would change, say it and point at the line. 

**Teammates do not answer for you.** If one does, you get a different question instead. 

**What we write down** 

For every member we record what was asked (the commit, the file and line, the log entry), the mark, and the reason for it. When the results come out, you may ask to see the record for your own questions. A request for review goes by email to the lecturer within one week of the results, and names the question. 

**Absence, lateness, and when the laptop fails** 

A team that is not ready when its slot is called moves to the end of that session's list, once. A member absent without an accepted reason scores 0\. 

A member with an accepted reason (illness with a certificate, a clash with an exam) emails the lecturer before the slot and gets one make-up slot, on a date the lecturer sets. That member keeps the team's build points and is questioned in the make-up slot. 

When the demo laptop fails: 

1\. Switch to the second laptop, at the same final commit. 

2\. If neither runs within 3 minutes, the questions go ahead on time (we read the code on the laptop or from your PA\#5 zip), and the team gets one retry at the end of the same session. 3\. If the retry fails too, we play your recording, and for a failure case you show us the line in the code where the refusal happens. A feature that the recording shows but the laptop could not run earns 1 of its 2 points; a check the recording cannot show (B2, B4) earns none.  
**Converting to the course mark** 

Each member's mark is build points \+ explanation points , out of 100\. PA\#6 is 15% of the course: mark / 100 × 15 . A member whose team scores 34 for the build and who scores 48 for the explanation has 82, and earns 12.3 of the 15 percentage points. Members of one team share the build points and can receive different marks. 

PA\#6 has no SELF\_ASSESSMENT\_REPORT.md and no honesty adjustment: nothing in it is self-scored. The product owners' bonus (brief, section 6\) is added separately and is not part of this rubric. 

**Notes** 

Same team as PA\#5. 

Prepare by reading your own repository: your commits, the AI-LOG.md entries for your part, and the code of the main flow, your teammates' parts too. Rehearse the demo once from a cold start, on the laptop you will bring. 

Commit under your own name during the semester. Questions about your commits start from git log \--author , and commits under a teammate's name are their questions, not yours. 

A question on a line your assistant wrote is a normal question: the code in your repository is your team's code.