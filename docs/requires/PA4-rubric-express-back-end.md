**PA\#4 — Back end in Express · rubric** 

**CSC13008 · project assignment · teams of up to 3 · 7% of the course · 100 points** 

Due **Wednesday, December 16, 2026, 22:00**. This is the fourth milestone of your project: your team builds the Express server behind GradStudio. It implements the contract you wrote in PA\#3, keeps its data in a database, signs users in with JWT, takes uploads, and enforces the rules of the GradStudio final project brief on the server — so that a request sent around your front end gets the same answer as a click inside it. Your PA\#3 front end then runs on this server instead of the mock. This rubric is the brief for PA\#4. 

Use your assistant. Nothing in this milestone asks you to type code yourself: it scores what the server answers when we send it requests, what your tests prove, what you told the assistant, and how you checked what it wrote. 

**What you build** 

**An Express server in server/** , with its own package.json and a committed package lock.json . It listens on the port in PORT , on every interface (Express's app.listen(PORT) does that), and serves the API under /api . 

**The contract from PA\#3, implemented.** Every endpoint in docs/api/README.md exists and answers as its examples show. Change the contract first when the server needs something different, and add the line to \#\# Changes . 

**A database.** PostgreSQL is the default; MongoDB is allowed. It is reached only through DATABASE\_URL . No cloud database and no database file in the repository: we mark offline, with a database we start ourselves. 

**A seed.** npm run seed creates the tables (or collections) and loads the starting data, on an empty database and again on a seeded one, so it always gives the same state. The starting data tells the brief's example story and has the demo accounts listed below. The brief's dates (October 2026\) are in the past when we mark: if your server compares a date with today (a reminder that is due, a slot in the past), read today from a variable in .env.example with a value that fits the brief's story (for example APP\_NOW=2026-10-23T14:00 ); we keep the example's value. 

**Sign-in with JWT and roles.** Passwords stored hashed. The role comes from the token, never from the request body. 

**Validation and one error shape.** Every body, path and query value is checked before it is used; a bad request gets 400 with a message per field, in the error shape of docs/api/README.md . One error handler for the whole app; no stack trace in any answer. **Uploads with Multer.** Staff add preview photos to a booking. The contract states the accepted types and the size limit; the server stores each file under a name it makes up, in the folder named by UPLOAD\_DIR , outside server/src/ . 

**The rules and the five flaws below**, enforced by the server and proved by tests. **Tests that run with one command:** npm test in server/ , offline, against the empty database in DATABASE\_URL ; the tests create what they need. 

**The front end on the real API.** client/ still calls relative /api paths; rebuild client/dist/ against your server. A 401 takes the user to sign-in with a message, and the reasons the server gives (a clash, a refused step) appear on the screen.  
**Demo accounts** 

The seed creates at least these accounts. The name in examples is what your contract examples and checks write in {{token:\<name\>}} . 

| Name in  examples | Role  | Who |
| :---- | ----- | :---- |
| linh  | Customer  | Linh, of the brief's example |
| customer2  | Customer  | Another customer, with a booking or conversation of their own |
| thao  | Admin  | Admin Thảo |
| mai  | Staff  | The make-up artist, busy 08:00–12:00 on Oct 24, 2026 |
| tuan  | Staff  | The photographer of GS-1024 |
| staff3  | Staff  | A staff member not assigned to GS-1024 |
| superadmin  | Superadmin  | — |

**Rules the server enforces** 

Each rule holds for a request sent straight to the API, not only for a click in your front end. Hiding a button is not enforcing a rule.

| Rule  | What must hold |
| ----- | :---- |
| R1 — Clash  check by person and room | For Oct 24, 2026: make-up with Mai at 09:00 clashes, and the answer names Mai and 08:00–12:00 and offers a free time; make-up 13:00– 14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free. A booking in Đã đặt lịch blocks its people and room; one in Chờ cọc 30% does not (brief, section 3). |
| R2 — A booking only after the  customer agrees | Creating a booking from a conversation whose time the customer has not agreed is refused with 409 . After agreement the booking is created linked to that conversation, in Chờ cọc 30%. |
| R3 — The server decides the  money | The price comes from the package; the deposit (30%, 540.000đ) and the remainder (70%, 1.260.000đ) are computed by the server. A request that sends another price or amount is refused or ignored. |
| R4 — The  deposit holds the slot, and only  then | A successful deposit re-checks the people and the room. Still free: the booking becomes Đã đặt lịch, staff are assigned, and a reminder is set before the earliest milestone, as far ahead as the Superadmin's setting says (24 hours unless changed). Taken in the meantime: it stays in Chờ cọc 30% and says why. A failed payment changes nothing. |
| R5 — Photo  choice | Only the booking's customer chooses, only from that booking's previews, and never more than the package allows (30). |

| Rule  | What must hold |
| :---- | :---- |
| R6 — Steps in  order | The remaining 70% can be paid only after the shoot and the photo choice. Nhận ảnh works only when everything is paid and the file link is there, and makes the booking Hoàn thành. Any other jump between statuses is refused with 409 . |
| R7 — Changes  and  cancellations | An Admin moving a booking to a new time gets the R1 check at that time, and a clash is refused with its reason. A cancelled booking frees its people and room. |
| R8 — A real  payment  gateway | The deposit and the remainder are paid through the gateway's sandbox with its test card or test account, and the booking moves only when the server has confirmed the payment with the gateway: a forged or tampered result (another amount, a changed or missing signature) is refused, the same result sent twice is applied once (the second answer is a success or a 409 , never a 500 , and nothing changes: status, jobs, reminders), and a cancelled or failed payment changes nothing. |
| R9 — Reminder e-mails | The reminder of R4 reaches the customer's e-mail address, naming the booking, the time and the place. Running the reminders again sends nothing new, and a cancelled booking gets none. The same reminder is listed in the customer's account. |

**Payments go through a real gateway, in its sandbox (test) mode** — for example VNPay, MoMo, ZaloPay, PayOS or Stripe; name it in BACKEND.md , with the test card or test account we should use. The amount sent to the gateway comes from the booking (R3). Our marking machine is not reachable from the internet, so the gateway cannot call your server back while we mark: your server must confirm a payment either by checking the signature on the result the gateway sends back through the browser, or by asking the gateway's API for the payment's status. A callback-only design (IPN, webhook) still works on your deployment, but scores as unconfirmed in our run. Never trust an unsigned field such as status=success in a URL. 

Attach a file marking.env to your Classroom submission, **beside the zip, not inside it, and never in git**: your gateway's sandbox credentials, under the variable names in .env.example . We use it for the payment checks and nothing else. Without a working marking.env , R8 counts as not done. Our static server answers at http\://localhost:4173 (the port of vite preview ): set the gateway's return URL in .env.example to that address (for example 

VNP\_RETURN\_URL=http\://localhost:4173/thanh-toan/ket-qua ). 

**Reminder e-mails go through SMTP**, set by SMTP\_HOST , SMTP\_PORT , SMTP\_USER , SMTP\_PASS and MAIL\_FROM in .env.example . When we mark, they point at a mail catcher inside our Docker network, so nothing is really sent. BACKEND.md says how reminders go out: a command we run ( npm run reminders ), or a scheduler that sends within 2 minutes of the moment it should. 

**The five security flaws** 

These are the five flaws the syllabus lists as the ones assistants most often write. We send each request below ourselves.

| Flaw  | What we send  | What must happen |
| :---- | :---- | :---- |
| S1 — A  query built from  strings | ' OR '1'='1 , '; DROP TABLE users; \- \- and, for MongoDB, {"\$ne": null} in the sign-in fields and in every search, filter and sort parameter of the contract | Sign-in fails, lists return no more than they should, nothing answers 500 . In server/src/ , every query takes  request data as parameters  (placeholders, a query builder, the ODM) — never inside a template string or joined with \+ ; a sort or filter field name is checked against a list. |
| S2 — A  secret in  the code | We search every commit on every branch for .env files, connection strings with passwords and JWT keys, and start the server once without JWT\_SECRET | No real secret in any commit. No secret value in the code, including fallbacks such as  process.env.JWT\_SECRET \\\|\\\| 'secret' : without JWT\_SECRET the server stops with a message instead of starting.  .env.example lists every variable with a placeholder. A value that only your tests use to make a bad token  ( jwt.sign(payload, 'wrong-secret') ) is not a secret. |
| S3 —  cors()  open to  every  origin | A request with Origin:  http\://attacker.example | No Access-Control-Allow-Origin: \* and no echo of that origin. With the Vite proxy your app needs no CORS at all; if you allow an origin, read it from CORS\_ORIGIN . |
| S4 — No  ownership check | As customer2 : read GS-1024, pay its deposit, choose its photos, read Linh's conversation. As staff3 : update GS-1024's job, add previews to it. As linh : create, change or cancel a booking, add a file link. As thao : create an Admin account, change the settings. Without a token, or as customer2 : open a preview file of GS-1024. | 403 or 404 every time ( 401 without a token), and nothing changes. A list returns only what the caller may see: a customer's bookings are their own, a staff member's jobs are their own. |
| S5 — An  upload  with no  limits | A file one byte over your limit; an HTML file named photo.jpg sent as image/jpeg ; a real JPEG named ../../index.js | The first two are refused ( 413 or 400 , with the error shape; a server that stops reading at the limit may report the file's field only) and nothing is stored: the server checks the file's first bytes, not its name or its declared type. The third is stored under a name the server makes up, inside  UPLOAD\_DIR . A stored file is served with an image content type, never as HTML. No limit at all is a fail. |

**Where things go** 

server/package.json, server/package-lock.json 

server/.env.example every variable the server reads, with placeholders server/src/ routes, middleware, data access — split into modules server/test/ the tests 

docs/api/ the contract, kept current 

client/ the PA\#3 front end; client/dist/ rebuilt 

BACKEND.md the sections listed below 

**What you hand in** 

One zip of your team repository folder **including its hidden .git folder**. Leave out every node\_modules/ , server/.env and the uploaded files; keep client/dist/ . Zip the folder itself: GitHub's Download ZIP, git archive and a fresh clone leave .git or dist/ out. In the repository: 

server/ , docs/api/ , client/ with a fresh client/dist/ 

the project rules file your assistant reads, updated for the server 

BACKEND.md — the sections listed below 

brief.md — what you actually gave the assistant for PA\#4. It replaces the PA\#3 one, which stays in the history. 

AI-LOG.md — add a \#\# PA\#4 heading and log under it; keep the earlier entries above SELF\_ASSESSMENT\_REPORT.md — for PA\#4 

Beside the zip, as a second attachment: marking.env , your payment gateway's sandbox credentials (see R8). Its variable names are the ones in .env.example ; we add every line of it to server/.env and use it for nothing else. 

**What BACKEND.md must contain** 

1\. **Team** — full name and student ID of every member 

2\. **How to run it** — the database and its version; in server/ : npm ci \--ignore-scripts , copy .env.example to .env , npm run seed , npm start , npm test ; one line for each variable in .env.example 

3\. **Demo accounts** — the table above with e-mail or user name and password 4\. **Data model** — the tables or collections, their main fields and how they link 5\. **Rules and checks** — one row for each of R1–R9 and S1–S5: where the server enforces it   
(file), the name of the test that proves it, and the requests that show it, written like the contract examples (an http pair, a curl line for an upload, or for S2 the commands that show it: the history search and starting the server without JWT\_SECRET ). If a check needs a state the seed does not have, its requests create that state first through the API. 

6\. **Uploads** — what each upload accepts (types, size), where files go, who may open them 7\. **Sign-in** — where the front end keeps the token, and why that choice 8\. **Payments and reminders** — the gateway, its sandbox hosts, the test card or test account, how the server confirms a payment (signed result or the gateway's API), and how  
reminders go out (the command, or the scheduler and how often it runs) 9\. **Product owner decisions** — a link to each post you rely on, and what it decided 10\. **Not done** — any endpoint, rule or check that does not work 

**What is scored** 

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

Criteria 1–7 are marked by **running your server**, the same way for every team: 

1\. We install with npm ci \--ignore-scripts in server/ , from your package-lock.json . Install scripts do not run, so nothing from your repository runs at this step — and a package that needs one does not work: native bcrypt , sharp , better-sqlite3 , an ORM that downloads an engine while installing. Use bcryptjs or Node's crypto.scrypt . 

2\. From here on nothing can reach the outside network, except your payment gateway's sandbox hosts (the ones BACKEND.md names) through a proxy that allows those and nothing else, for the R8 checks. Your server runs in a node:22-slim container with one CPU, 1 GB of memory and at most 256 processes, next to a postgres:17 (or mongo:8 ) container, on a Docker network with no other way out, beside a mail catcher (Mailpit) for the R9 checks. Every command has a time limit — the server answers within 30 s of npm start , npm test finishes within 5 minutes — and the container is killed when it runs out. We never use your own docker-compose.yml . 

3\. We copy server/.env.example to server/.env and set PORT=3001 , DATABASE\_URL to our database, JWT\_SECRET to a random value and the SMTP\_ variables to the mail catcher, and add the gateway's variables from your marking.env . Every other variable keeps the example's value. 

4\. npm test , on an empty database. 

5\. On a new empty database, npm run seed , then npm start . We send every example in docs/api/ , every check in Rules and checks, and our own requests for criteria 1, 2, 5 and 6\. Before each contract file and each check we stop the server, seed again and start it. So each file of docs/api/ and each check works on its own, on a fresh seed: where it needs a state the seed does not have, it starts with the requests that create it through the API, and  
the file says so in a line under its \#\# Changes . A step only the payment gateway can produce (a signed payment result) may be shown by its refusals; say so in the file. 6\. Our static server serves client/dist/ and forwards /api to your server; Chromium blocks every address except localhost . A marker walks steps G1–G11 of PA\#3 with the demo accounts, paying through the gateway's sandbox page, then restarts your server without seeding and looks for what was created. 

7\. We read server/src/ , the tests and the whole history, every branch and every commit. We never run anything from .git . 

**1\. The contract, served — 15 points** 

| Points  | What it looks like |
| ----- | :---- |
| 14–15  | Every endpoint in docs/api/README.md exists, and every example gets the answer it shows: status code and field names. Every POST , PUT and PATCH sent with a required field missing, a value of the wrong type or out of its limits gets 400 with a message for that field, in the one error shape (the contract says which fields are required; a field it marks optional may be left out); an unknown field is refused or ignored, never stored. A missing id gets 404 ; broken JSON gets 400 , not 500 . Every change to the contract since PA\#3 has its line in \#\# Changes , committed before the code that implements it. |
| 9–13  | Most examples pass; a few endpoints answer differently from the contract, or validation misses some fields. |
| 4–8  | Many examples fail, or bad input reaches the database ( 500 answers, wrong data stored). |
| 0–3  | The server does not start in our run, or implements a different API from the contract. |

**2\. The rules R1–R9 — 15 points**

| Points  | What it looks like |
| ----- | :---- |
| 14–15  | All nine hold for requests sent straight to the API, with the brief's example data, and each refusal gives the reason in the error shape. Your checks in BACKEND.md and ours agree. |
| 9–13  | One or two rules fail, or hold only in the front end. |
| 4–8  | Three or four rules fail — usually R3 (the client's amount accepted) and R6 (any status set by any request). |
| 0–3  | The server stores whatever it is sent. |

**3\. The whole flow on the real API — 10 points** 

| Points  | What it looks like |
| ----- | :---- |
| 9–10  | Steps G1–G11 of PA\#3 work from client/dist/ on your server, with the demo accounts. What the walk created is still there after the server restarts. The server's reasons — the clash at 09:00, a refused step — appear on the screen; a 401 takes the user to sign-in with a message (we restart your server with another JWT\_SECRET , so the token the browser holds is refused, then open your pages). Uploading a preview and opening it works for the people allowed to. |
| 5–8  | One to three steps fail on the real API, or a refusal shows as a generic error. |
| 1–4  | The front end still needs the mock for most steps. |
| 0  | client/dist/ does not reach your server. |

**4\. Structure, database and seed — 5 points** 

| Points  | What it looks like |
| ----- | :---- |
| 5  | server/src/ is split into modules — routes, middleware, data access — with one module that reads the environment. The schema is in the repository (migrations or a schema file). npm run seed gives the same state on an empty and on a seeded database. The server reads DATABASE\_URL and nothing else to find the database. |
| 3–4  | Works, but one of: everything in one file, a seed that fails when run twice, a schema that exists only in the database. |
| 0–2  | No seed, or the data lives in arrays in memory. |

**5\. Sign-in, JWT and roles — 10 points**

| Points  | What it looks like |
| ----- | :---- |
| 9–10  | Sign-in answers with a JWT signed with JWT\_SECRET , with an exp no more than 24 hours ahead. A wrong password and an unknown e-mail get the same answer. Every protected endpoint answers 401 to a request with no token, a token signed with another secret, a token with alg: none , an expired token and a token whose payload was edited. A role calling an endpoint of another role gets 403 (or 404 where the contract hides that the item exists, as in S4). The role is read from the token; a sign-up or account form ignores a role field it is sent. The users table holds no password as text: we look for the demo passwords there. BACKEND.md says where the front end keeps the token and why; signing out clears it. |
| 5–8  | Sign-in and roles work, but one of: no expiry, jwt.decode where jwt.verify is needed, a role taken from the body, different answers for a wrong password and an unknown e-mail. |
| 1–4  | Tokens are accepted without checking the signature, or passwords are stored as text. |

| Points  | What it looks like |
| ----- | :---- |
| 0  | No sign-in on the server. |

**6\. The five security flaws S1–S5 — 15 points** 

Three points for each flaw in the table above. 

| Points per flaw | What it looks like |
| :---- | :---- |
| 3  | Every request we send for it gets the answer the table says, and the code shows why (S1, S2). |
| 1–2  | Mostly closed, with one gap: one search parameter built from a string, one endpoint without an ownership check, a size limit with no type check. |
| 0  | Open. |

**7\. Tests — 10 points** 

| Points  | What it looks like |
| ----- | :---- |
| 9–10  | npm test passes in our run, offline, within the time limit. At least one test for each of R1–R9 and S1–S5, named with its id first ( R3 deposit amount comes from the package ), each sending real HTTP requests to the app. **Written first:** the commit that adds a rule's test comes before the commit that makes it pass — we check out the commit that added a test, run it, and at least one test named with that rule's id fails there. A test that would pass on an endpoint that does not exist yet (a 404 where 403 or 404 is allowed, a header that is missing by default) does not count as written first: put in the same test the request that must succeed. **Not weakened:** we run each test file as it was when first committed against your final code; a test that passes now only because its assertion was changed, removed or skipped counts as weakened, unless \#\# Changes in the contract and an AI-LOG.md entry show that the rule itself changed. No .skip , .only or todo left. |
| 5–8  | Tests run and pass, but several rules or flaws have none, or most tests arrived in the same commit as the code they test. |
| 1–4  | A few tests of helper functions only, or npm test fails or needs the network. |
| 0  | No tests, or a test weakened to pass with nothing in the log about it. |

**Why tests first.** An assistant asked to make a red test pass will often change the test. Write the test, run it, see it fail for the right reason, commit it — then ask for the code, and read git diff \-- server/test after every request. A change there you did not ask for is the first thing to reject.  
**8\. The brief and the rules file — 5 points** 

brief.md is what you actually gave the assistant, not a summary written afterwards. Several prompts are fine — paste them in order. 

| Points  | What it looks like |
| ----- | :---- |
| 5  | The brief hands over docs/api/ , the rules R1–R9 and the five flaws as constraints, and says the order: the test first, red, committed; then the code; **never change a test, the contract or the seed to make something pass — stop and say so**. It names the database, the libraries, the variables in .env.example , and that no package with an install script may be added. It says how done is checked: npm ci \- \-ignore-scripts , npm test , a fresh seed, the checks in BACKEND.md . The rules file records the server stack and a never list (never commit .env , never cors() with no options, never a query built from strings, never edit a test to pass). |
| 3–4  | A real brief with two or three of those left out; or a good brief and a rules file still about the front end only. |
| 1–2  | One line: "build the backend for this API". |
| 0  | No brief. |

**9\. AI-LOG.md — 10 points** 

One entry per task you gave the assistant, under \#\# PA\#4 . The lines we read first are **Changed** and **Rejected**. 

| Points  | What it looks like |
| ----- | :---- |
| 9–10  | Each entry names the tool and the request, and at least two entries record something the assistant got wrong, **which test or request caught it** and what you told it — e.g. " GET /api/bookings/:id returned any booking; our S4 test as  customer2 got 200; asked for the owner check inside the query". The log also shows how you made sure the assistant did not weaken a test ( git diff \-- server/test after each request, a rejected change to a test). Specific enough to find in the commits. |
| 5–8  | Honest, with tool and request, but Changed/Rejected say "none" everywhere or stay vague ("fixed auth"). |
| 1–4  | One entry for the whole milestone, or clearly written after the fact. |
| 0  | Missing, or contradicted by the code or the history. |

Tool: none is a valid entry for a task you did without an assistant. "Nothing went wrong" is acceptable — if it says which checks you ran.  
**10\. Commit history — 5 points** 

| Points  | What it looks like |
| ----- | :---- |
| 5  | Changes to the contract and each rule's tests committed before the code that implements them; at least one commit per resource or rule, each message saying what changed; a commit before each request to the assistant, so each of its changes is its own diff. The log can be checked against the files. |
| 2–4  | Some history, but commits mix several rules, tests arrive with the code, or the messages say only "update". |
| 0–1  | One commit with everything, or no .git folder in the zip. |

A history split or rebuilt after the work was finished does not count as one commit per part; it scores at the level for commits that mix several parts. 

Commit under the name of whoever did the work — set git config user.name and user.email on each member's machine, since the zip carries those and not a GitHub account. When a team asks for marks to be split, the history is the first thing we read. 

**How to submit** 

One zip file per team, submitted by one member, named after the student IDs **and the total you give yourselves**: \<StudentID1\>-\<StudentID2\>-\<StudentID3\>\_\<total\>.zip , IDs in ascending order — for example 24120001-24120042-24120117\_75.zip . A team of two has two IDs; a team of one, one. 

The zip must contain **SELF\_ASSESSMENT\_REPORT.md** : one row per criterion in this rubric, the marks you claim, and evidence pointing at a file, a test, a check in BACKEND.md or a commit — plus a short what we did not manage. The total in that table is the number in the file name. Template in Course documents on Classroom. 

A wrong file name costs no marks but delays your result — the grading script matches submissions to the class list by that name. 

Turn in from your \<StudentID\>@student.hcmus.edu.vn Google account. 

Resubmit as often as you like before the deadline; the last version is graded. **Late:** under 2 hours −20% of the total · 2–24 hours −50% · after 24 hours not accepted. 

**Honesty adjustment** 

Your self-assessment is compared with the mark you actually earn. The gap is your total − the mark , on the same 100-point scale.

| Gap  | Adjustment |
| :---- | :---- |
| within ±10  | none — this is normal calibration |
| \+11 to \+20  | −3 |
| \+21 to \+30  | −6 |

| Gap  | Adjustment |
| :---- | :---- |
| more than \+30  | −10 |
| −21 or worse  | −3 — read the rubric before you score yourselves down |
| no SELF\_ASSESSMENT\_REPORT.md  | −10, and the file-name total is ignored |

A criterion you claim with no evidence line counts as claimed-and-not-done for this comparison. The adjustment never takes a submission below 0\. 

**Converting to the course mark** 

PA\#4 is 7% of the course: mark / 100 × 7 . A team scoring 80 earns 5.6 of the 7 percentage points. Every member of the team receives the same mark, unless the team asks for the marks to be split (criterion 10). 

**Notes** 

Same team as PA\#1–PA\#3. A team that changes members tells the lecturer before it starts, not in the submission. 

Before you hand in, run what we run, from a clean copy: 

sh cd server rm \-rf node\_modules && npm ci \--ignore-scripts cp .env.example .env \# then set DATABASE\_URL and a long random JWT\_SECRET npm test npm run seed && npm start 

Then send every example in docs/api/ and every check in BACKEND.md , and open client/dist/ through npx vite preview with your network off. If npm ci \--ignore-scripts or npm start fails on your machine, it fails in ours. \- The mock from PA\#3 may stay in the repository for front-end work; it is not marked here. \- You may be asked to explain any line in class — including lines your assistant wrote. Explaining what a line does and how you checked it is enough; nobody will ask you to write it from memory.