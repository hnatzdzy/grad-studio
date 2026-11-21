**Final project — milestones and rubrics** 

**CSC13008 · CQ2024/31 · GradStudio · 6 milestones · 40% of the course** 

Your team builds GradStudio in six milestones. Each one is handed in on its own Classroom assignment, due at **22:00**, with its full rubric attached to that assignment. This page puts the six together so you can plan the rest of the semester: what each milestone asks, when it is due, and what its rubric scores. When this page and a rubric disagree, the rubric is right. 

**The six milestones** 

|  | Milestone  | Weight  | Due  | Status on  November 19 |
| ----- | :---- | ----- | ----- | :---- |
| PA\#1  | Idea and wireframe  | 3%  | Sunday, October 18  | marked and  returned |
| PA\#2  | Responsive prototype of GradStudio | 3%  | Wednesday, November 11 | closed; marks come by email and on  Classroom |
| PA\#3  | Front end in React, on a written API contract and a mock | 7%  | Wednesday, December 2  | given in session 8, November 19 |
| PA\#4  | Express back end: the same contract served by a real server | 7%  | Wednesday, December 16 | assignment posted later on Classroom |
| PA\#5  | Harness and AI dossier, with the final build | 5%  | Wednesday, December 23 | assignment posted later on Classroom |
| PA\#6  | Final demo and  individual oral | 15%  | sessions on Thursday, December 24 and  Thursday, December 31 | slides and video due Wednesday,  December 23 |

**PA\#5 and the PA\#6 slides and video share one deadline, Wednesday, December 23**, the day before the first demo session. PA\#5 is mostly history you write as you go: start it now. 

The milestones build on one another: PA\#3 writes the contract and builds the screens against a mock; PA\#4 replaces the mock with Express on the same port, without changing the front end; PA\#5 hands in the final build with the harness that checked it; PA\#6 scores that build as a whole, running on your laptop, and asks each of you about it. 

**The features of GradStudio you must implement** 

Every team builds these eleven features. PA\#3 builds them in React against your mock (steps G1–G11); PA\#4 makes the server enforce the rules R1–R9 and closes the security flaws S1–S5; PA\#6 checks all eleven in the final build. Screens, layout and wording are your team's choice.

| \#  | Feature  | Who  | What must work  | Server  rules  (PA\#4) |
| ----- | ----- | :---- | :---- | :---- |
| F1  | **Home and  catalogue** (G1) | Visitor  | The services with their packages and prices, extras, sample photos and reviews. No sign-in needed. | — |
| F2  | **Sign-in and  roles** (G2) | Everyone  | Demo accounts for the four roles; each lands on its own home and sees only its own screens; sign out. Signed out, a protected screen goes to sign-in and back. | S4 |
| F3  | **Ask the studio** (G3) | Customer  | Chat with the studio, or send a  booking request with the shoot type, preferred date and time, and extras such as make-up or costume rental. What was sent appears in the  conversation. | — |
| F4  | **Conversations** (G4) | Admin  | The conversation list with each status (Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành); open one and reply. | — |
| F5  | **Clash check** (G5)  | Admin  | For a time, the people and the room: whether there is a clash, **why** (Mai is busy 08:00–12:00), and which time is  free instead, in words. Propose a time in the chat. | R1 |
| F6  | **Agreement and booking** (G6) | Customer,  then Admin | The customer agrees to, or declines, the proposed time. Until then Tạo booking is disabled and says why; after agreement the booking is created, linked to the conversation, in Chờ cọc 30%. | R2 |
| F7  | **My bookings  and the deposit** (G7) | Customer  | Bookings with status, package, agreed times, price, the 30% deposit and the remainder. Paying the deposit through the test gateway: success → Đã đặt lịch; failure → still Chờ cọc 30%, with a message. Reminders listed with their e-mail status. | R3, R4,  R8, R9 |
| F8  | **Staff jobs** (G8)  | Staff  | Their assigned work: when, where and what. Update the status of a job; add preview photos to the booking. | S4, S5 |

| \#  | Feature  | Who  | What must work  | Server  rules  (PA\#4) |
| ----- | :---- | ----- | :---- | :---- |
| F9  | **Gallery and  completion** (G9) | Customer  | Choose photos, no more than the package allows (30); pay the  remaining 70%; with the final file link there, Nhận ảnh makes the booking Hoàn thành. | R5, R6 |
| F10  | **Manage  bookings** (G10) | Admin  | Bookings with their payment status; change or cancel a booking, with the clash check at the new time; add the final file link. | R7 |
| F11  | **Admins and  settings** (G11) | Superadmin  | Admin accounts (list, create); system settings: opening hours, and how long before a shoot reminders go out. | S4 |

**Where your features are scored** 

**PA\#3** scores the front end of every step of the main flow, against your mock: we serve your build and walk each step through your own links and buttons (criteria 1–4). **PA\#4** scores the server: your contract's examples, the rules, the whole flow on the real API, sign-in and roles, the security flaws, and your tests. 

**PA\#6** scores the **whole final build** working together on your laptop (40 of the 100 points): each of the eleven features F1–F11, two server rules, roles, and **what your team built beyond the brief** (B5). The brief's screens are a guide: a different screen, layout or wording costs nothing anywhere. 

**For every milestone** 

**Teams of up to 3**, the same team all semester. One member submits for the team. **One zip** of your team repository folder, **including its hidden .git folder**, without any node\_modules/ or .env . Name it after the student IDs, in ascending order, **and the total you give yourselves**: \<StudentID1\>-\<StudentID2\>-\<StudentID3\>\_\<total\>.zip . PA\#6 has its own hand-in (see below). 

**SELF\_ASSESSMENT\_REPORT.md** inside: one row per criterion of the rubric, each with the evidence — a file, a section, a commit or a test name — adding up to the number in the file name. 

**AI-LOG.md** : one file for the whole project; each milestone adds its own heading ( \#\# PA\#3 …) with real Changed and Rejected entries. 

**brief.md** and the **rules file** your assistant reads ( CLAUDE.md , AGENTS.md , …) are updated for each milestone; the history keeps the old versions. 

**Commit history** is scored: one commit per part, under the name of whoever did the work. A history split or rebuilt after the work was finished does not count as one commit per part; it scores at the level for commits that mix several parts. 

Write the documents in English. The text on the screens may be in Vietnamese.  
Turn in from your **\<StudentID\>@student.hcmus.edu.vn** account. 

**Honesty adjustment (PA\#1–PA\#5)** 

Your self-assessment is compared with the mark you actually earn, on the same 100-point scale. 

| Gap: your total − the mark  | Adjustment |
| :---- | :---- |
| within ±10  | none |
| \+11 to \+20  | −3 |
| \+21 to \+30  | −6 |
| more than \+30  | −10 |
| −21 or worse  | −3 |
| no SELF\_ASSESSMENT\_REPORT.md  | −10, and the file-name total is ignored |

A criterion you claim with no evidence line counts as claimed and not done. The adjustment never takes a mark below 0\. 

**PA\#3 — Front end in React · 7% · due Wednesday, December 2** 

The **whole main flow of GradStudio**, steps G1–G11, for the four roles, in a React app made with Vite in client/ , with a router 

**Sign-in** with demo accounts: each role lands on its own home; signed out, a protected screen goes to sign-in and back 

**Every piece of data from the API**; every screen that loads data shows loading, an error with Retry, and an empty state 

**The contract first:** docs/api/ — every endpoint, one error shape, examples fenced as http — committed before the code that calls it; a mock mock/server.mjs with Node's built-in modules only and the modes normal , slow , error , empty . contract-check is attached to the assignment 

Hand in also client/dist/ , FRONTEND.md , brief.md , AI-LOG.md ( \#\# PA\#3 )

| \#  | Criterion  | Points |
| :---- | :---- | :---- |
| 1  | The whole main flow, in React  | 25 |
| 2  | Routing, sign-in and shared state  | 10 |
| 3  | Data from the API: loading, errors, empty lists  | 10 |
| 4  | Forms  | 10 |
| 5  | The contract and the mock  | 15 |
| 6  | Responsive, semantic, valid  | 5 |
| 7  | The brief and the rules file  | 10 |

| \#  | Criterion  | Points |
| :---- | :---- | :---- |
| 8  | AI-LOG.md  | 10 |
| 9  | Commit history  | 5 |

**PA\#4 — Express back end · 7% · due Wednesday, December 16** 

An **Express server** that answers every example of your docs/api/ — on the port the mock used, so the front end does not change 

The project's **rules R1–R9** enforced by the server, a **database** with a seed, **sign-in with JWT and roles**, and the **five security flaws S1–S5** closed 

**Tests** for the server; the whole main flow running on the real API 

Hand in also BACKEND.md , brief.md , AI-LOG.md ( \#\# PA\#4 ); leave server/.env and uploaded files out 

| \#  | Criterion  | Points |
| :---- | :---- | :---- |
| 1  | The contract, served  | 15 |
| 2  | The rules R1–R9  | 15 |
| 3  | The whole flow on the real API  | 10 |
| 4  | Structure, database and seed  | 5 |
| 5  | Sign-in, JWT and roles  | 10 |
| 6  | The five security flaws S1–S5  | 15 |
| 7  | Tests  | 10 |
| 8  | The brief and the rules file  | 5 |
| 9  | AI-LOG.md  | 10 |
| 10  | Commit history  | 5 |

**PA\#5 — Harness and AI dossier · 5% · due Wednesday, December 23** 

The **final build**, tagged final — the one you run in PA\#6 

The **gates** (formatter, linter, tests, CI) that ran during the project and can fail; checks/gates-final.txt and checks/ci-runs.png show them running 

HARNESS.md : the rules file and how it changed, the gates, what the harness caught, the human gates; AI-LOG.md for the whole project 

Start HARNESS.md now, not in December: the rules file timeline and the red runs come from your history

| \#  | Criterion  | Points |
| :---- | :---- | :---- |
| 1  | The rules file and how it changed  | 15 |

| \#  | Criterion  | Points |
| :---- | :---- | :---- |
| 2  | Gates that run and can fail  | 25 |
| 3  | Self-review: what the harness caught  | 25 |
| 4  | AI-LOG.md for the whole project  | 20 |
| 5  | Human gates  | 10 |
| 6  | Commit history of the harness  | 5 |

**PA\#6 — Final demo and individual oral · 15% · sessions on Thursday, December 24 and Thursday, December 31** 

**Before your slot**, by Wednesday, December 23, on the PA\#6 assignment: \<StudentID1\>- \<StudentID2\>-\<StudentID3\>\_slides.pdf (at most three slides) and \<StudentID1\>-\<StudentID2\>- \<StudentID3\>\_main-flow.mp4 or a link (at most 4 minutes) 

**In your slot**, the team runs the final build through its main flow, then the examiners question each member on the team's own code and decisions. The examiners are this class's teaching assistant and lab instructors 

**Each member gets one mark out of 100, in two parts: the final build, 40 points, the same for the whole team** (table below), and **your explanation, 60 points, for each member**. The assistant stays closed while you answer; the repository, terminal, tests and DevTools stay open. Nobody asks you to write code, from memory or on paper There is no SELF\_ASSESSMENT\_REPORT.md and no honesty adjustment in PA\#6

| \#  | The final build — 40, for the team  | Points |
| :---: | :---- | ----- |
| B1  | The eleven features F1–F11, each through the real back end: 2 if it works, 1 if only in part, after a retry or only in the recording, 0 if missing or faked | 22 |
| B2  | A reload at two points keeps the data; the Network tab shows the requests  | 4 |
| B3  | Two server rules we name from the feature table, tried as failure cases and refused by the API (1 instead of 3 if only the screen refuses) | 6 |
| B4  | One screen or endpoint of another role or another user, refused by the API  | 4 |
| B5  | What your team built beyond the brief, listed on slide 1: 4 if it works through the API and is in docs/api/ , 2 if it works but is not in the contract | 4 |

| Points  | Your explanation — 60, for each member |
| :---: | :---- |
| 51–60  | Explains correctly what the code they are asked about does, why it is there and how it was checked — their own commits and the team's code alike, including lines the assistant wrote — and handles follow-up questions. |
| 39–50  | Right about what the code does, but not always why or how it was checked, or gets there after a hint. |
| 24–38  | Part of the answers is wrong, or code is read aloud rather than explained. |

| Points  | Your explanation — 60, for each member |
| ----- | ----- |
| 9–23  | Can explain little of the team's code, their own commits included. |
| 0–8  | Cannot say what code they committed does, or absent without an accepted reason. |

Code you cannot explain counts against your explanation points, even if it runs, whoever or whatever wrote it. It does not change your team's marks for PA\#3, PA\#4 or PA\#5, nor the build points.