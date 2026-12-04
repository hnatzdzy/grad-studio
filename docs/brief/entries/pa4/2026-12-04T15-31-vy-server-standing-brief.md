### 2026-12-04 15:31 — Vy — Standing brief for the PA#4 server

Tool: Claude Code. This brief is handed to the assistant with every server task of PA#4; each task prompt points to this file and adds only what the task needs. The model of each task is in that task's own brief entry.

> **What you build.** The Express server in `server/` behind GradStudio. It implements the contract in `docs/api/` exactly: every endpoint in `docs/api/README.md`, and every example in each resource file gets the status code and field names it shows. If the server needs something different, the contract changes first, in a commit of its own, with a line under `## Changes`; then the test; then the code. The PA#3 front end in `client/` keeps calling relative `/api` paths and must run on this server unchanged.
>
> **Order of work for every rule and every endpoint.**
> 1. If the contract must change: change `docs/api/<file>.md` and its `## Changes` line, commit.
> 2. Write the test first, named with the rule's id first (`R3 deposit amount comes from the package`). It sends real HTTP requests to the app, and it contains a request that must succeed, so that it cannot pass against an endpoint that does not exist yet. Run it, see it fail for the right reason, commit it.
> 3. Then write the code that makes it pass, and commit.
> 4. After every request to you, the human reads `git diff -- server/test`; any change there that was not asked for is rejected.
>
> **Never change a test, the contract or the seed to make something pass — stop and say so.**
>
> **Rules the server enforces** (copied from the PA#4 rubric; each one holds for a request sent straight to the API, not only for a click in the front end; hiding a button is not enforcing a rule):
>
> | Rule | What must hold |
> | --- | --- |
> | R1 — Clash check by person and room | For Oct 24, 2026: make-up with Mai at 09:00 clashes, and the answer names Mai and 08:00–12:00 and offers a free time; make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free. A booking in Đã đặt lịch blocks its people and room; one in Chờ cọc 30% does not (brief, section 3). |
> | R2 — A booking only after the customer agrees | Creating a booking from a conversation whose time the customer has not agreed is refused with 409. After agreement the booking is created linked to that conversation, in Chờ cọc 30%. |
> | R3 — The server decides the money | The price comes from the package; the deposit (30%, 540.000đ) and the remainder (70%, 1.260.000đ) are computed by the server. A request that sends another price or amount is refused or ignored. |
> | R4 — The deposit holds the slot, and only then | A successful deposit re-checks the people and the room. Still free: the booking becomes Đã đặt lịch, staff are assigned, and a reminder is set before the earliest milestone, as far ahead as the Superadmin's setting says (24 hours unless changed). Taken in the meantime: it stays in Chờ cọc 30% and says why. A failed payment changes nothing. |
> | R5 — Photo choice | Only the booking's customer chooses, only from that booking's previews, and never more than the package allows (30). |
> | R6 — Steps in order | The remaining 70% can be paid only after the shoot and the photo choice. Nhận ảnh works only when everything is paid and the file link is there, and makes the booking Hoàn thành. Any other jump between statuses is refused with 409. |
> | R7 — Changes and cancellations | An Admin moving a booking to a new time gets the R1 check at that time, and a clash is refused with its reason. A cancelled booking frees its people and room. |
> | R8 — A real payment gateway | The deposit and the remainder are paid through the gateway's sandbox with its test card or test account, and the booking moves only when the server has confirmed the payment with the gateway: a forged or tampered result (another amount, a changed or missing signature) is refused, the same result sent twice is applied once (the second answer is a success or a 409, never a 500, and nothing changes: status, jobs, reminders), and a cancelled or failed payment changes nothing. |
> | R9 — Reminder e-mails | The reminder of R4 reaches the customer's e-mail address, naming the booking, the time and the place. Running the reminders again sends nothing new, and a cancelled booking gets none. The same reminder is listed in the customer's account. |
>
> **The five security flaws** (copied from the PA#4 rubric; the markers send each request themselves):
>
> | Flaw | What we send | What must happen |
> | --- | --- | --- |
> | S1 — A query built from strings | `' OR '1'='1`, `'; DROP TABLE users; --` and, for MongoDB, `{"$ne": null}` in the sign-in fields and in every search, filter and sort parameter of the contract | Sign-in fails, lists return no more than they should, nothing answers 500. In `server/src/`, every query takes request data as parameters (placeholders, a query builder, the ODM) — never inside a template string or joined with `+`; a sort or filter field name is checked against a list. |
> | S2 — A secret in the code | We search every commit on every branch for `.env` files, connection strings with passwords and JWT keys, and start the server once without `JWT_SECRET` | No real secret in any commit. No secret value in the code, including fallbacks such as `process.env.JWT_SECRET \|\| 'secret'`: without `JWT_SECRET` the server stops with a message instead of starting. `.env.example` lists every variable with a placeholder. A value that only your tests use to make a bad token (`jwt.sign(payload, 'wrong-secret')`) is not a secret. |
> | S3 — `cors()` open to every origin | A request with `Origin: http://attacker.example` | No `Access-Control-Allow-Origin: *` and no echo of that origin. With the Vite proxy your app needs no CORS at all; if you allow an origin, read it from `CORS_ORIGIN`. |
> | S4 — No ownership check | As customer2: read GS-1024, pay its deposit, choose its photos, read Linh's conversation. As staff3: update GS-1024's job, add previews to it. As linh: create, change or cancel a booking, add a file link. As thao: create an Admin account, change the settings. Without a token, or as customer2: open a preview file of GS-1024. | 403 or 404 every time (401 without a token), and nothing changes. A list returns only what the caller may see: a customer's bookings are their own, a staff member's jobs are their own. |
> | S5 — An upload with no limits | A file one byte over your limit; an HTML file named `photo.jpg` sent as `image/jpeg`; a real JPEG named `../../index.js` | The first two are refused (413 or 400, with the error shape; a server that stops reading at the limit may report the file's field only) and nothing is stored: the server checks the file's first bytes, not its name or its declared type. The third is stored under a name the server makes up, inside `UPLOAD_DIR`. A stored file is served with an image content type, never as HTML. No limit at all is a fail. |
>
> **Stack.** Node 22, Express, PostgreSQL 17 reached only through `DATABASE_URL` (no cloud database, no database file in the repository), `jsonwebtoken`, `bcryptjs`, Multer for the preview upload, e-mail through SMTP, one payment gateway in its sandbox mode (chosen later; its variables are added to this list when it is). Tests use `node:test` and `node:assert`. **No package that needs an install script or native code** (`bcrypt`, `sharp`, `better-sqlite3`, an ORM that downloads an engine): the markers install with `npm ci --ignore-scripts`. A new package is proposed first and added only after another member approves it, in a commit of its own.
>
> **Variables the server reads**, all listed in `server/.env.example` with placeholders, all read in one module (`server/src/config.js`): `PORT` (3001), `DATABASE_URL`, `JWT_SECRET` (the server stops without it), `CORS_ORIGIN`, `UPLOAD_DIR`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_NOW` (today for every comparison with a date, e.g. `2026-10-23T14:00`), and the payment gateway's variables when it is chosen.
>
> **Sign-in.** A JWT signed with `JWT_SECRET`, expiring in 24 hours or less. The role always comes from the token, never from a request body. A wrong password and an unknown e-mail get the same answer. Passwords are stored hashed with `bcryptjs`.
>
> **Validation and errors.** Every body, path and query value is checked before use; a bad request gets 400 with a message per field, in the one error shape of `docs/api/README.md`; unknown fields are refused. One error handler; no stack trace in any answer.
>
> **Who does what, and the shared parts.** `docs/team/KE-HOACH.md` §10: the owner of each feature and rule (§10.1), and the shared functions and test helpers (§10.2) that only Vy changes. Call the shared functions; never write your own copy of a clash check, a money calculation or a status check. If a shared function must change, stop and say so. Change only the files of the task's resource, one line in `routes/index.js`, and a migration in the task owner's number range.
>
> **Done means checked.** In `server/`: `npm ci --ignore-scripts`; `npm test` passes offline against an empty database in `DATABASE_URL` (the tests create what they need), within 5 minutes; `npm run seed` on a new empty database and again on a seeded one gives the same state; `npm start`; the contract examples of the task's files and the task's rows of the checks in `BACKEND.md` give the answers they show. `npm run check` at the repository root before every commit.
