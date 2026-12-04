# BACKEND.md — PA#4

> To be completed in sprint 3 (by 15/12), after the PA#4 assignment gives the exact sections.

## Team

| Name | Student ID |
| --- | --- |
| Nguyễn Nhật Vy (lead) | 23120192 |
| Trần Kim Yến | 23120193 |
| Nguyễn Thị Trúc Hằng | 23120201 |

Who owns which feature and rule: `docs/team/KE-HOACH.md` §10.1.

## How to run

Needs Node 22.9 or later and PostgreSQL 17. Everything below is run in `server/`.

**1. PostgreSQL 17.** With Docker (no password; the container listens on your machine only):

```sh
docker run -d --name gradstudio-pg -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=gradstudio -p 5432:5432 postgres:17
docker exec gradstudio-pg createdb -U postgres gradstudio_test
```

Without Docker, install PostgreSQL 17 and run `createdb gradstudio` and `createdb gradstudio_test`. Keep two databases: **`npm test` erases the database in `DATABASE_URL`**, so run the tests against `gradstudio_test`, never against the one you demo with.

**2. Install and configure.**

```sh
npm ci --ignore-scripts
cp .env.example .env
```

Edit `.env`: `JWT_SECRET` has no default and the server does not start without it; `DATABASE_URL` is `postgres://postgres@localhost:5432/gradstudio`. `.env` is never committed. A variable already set in your shell wins over `.env`, which is how the tests use the other database:

```sh
DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_test npm test          # bash
$env:DATABASE_URL = 'postgres://postgres@localhost:5432/gradstudio_test'; npm test   # PowerShell
```

**3. Run.**

| Command | What it does |
| --- | --- |
| `npm start` | Starts the API on `PORT`, reading `.env` when there is one |
| `npm test` | Runs `test/*.test.js` one file at a time, against an empty database in `DATABASE_URL` |
| `npm run seed` | Recreates GS-1024 and the demo accounts (written in V2; until then it says so and stops) |

For the reminder e-mails, Mailpit catches the mail on `SMTP_PORT` and shows it on <http://localhost:8025>: `docker run -d --name gradstudio-mail -p 1025:1025 -p 8025:8025 axllent/mailpit`.

**Variables** (all read in `src/config.js`, all in `.env.example`):

| Variable | Needed | Meaning |
| --- | --- | --- |
| `PORT` | no | Port of the API, 3001 by default |
| `DATABASE_URL` | yes | PostgreSQL 17 connection string, the only way the server reaches the database |
| `JWT_SECRET` | yes | Signs the sign-in tokens; the server stops with a message when it is missing |
| `CORS_ORIGIN` | no | The one origin allowed to call the API from a browser; empty means none (the Vite proxy needs none) |
| `UPLOAD_DIR` | for uploads | Folder where preview photos are stored, outside `src/`, never committed |
| `SMTP_HOST` | for e-mail | SMTP server of the reminder e-mails |
| `SMTP_PORT` | for e-mail | Its port (Mailpit: 1025) |
| `SMTP_USER` | no | SMTP user, empty for Mailpit |
| `SMTP_PASS` | no | SMTP password, empty for Mailpit |
| `MAIL_FROM` | for e-mail | The sender address of the reminders |
| `APP_NOW` | no | "Now" for every comparison with a date, Vietnam time, e.g. `2026-10-23T14:00`; the real time when empty |
| `VNP_TMN_CODE` | for payments | Terminal code of the payment gateway sandbox, from its registration e-mail (read in the F7 branch) |
| `VNP_HASH_SECRET` | for payments | Key that signs and checks the gateway's results (read in the F7 branch); never in a commit or a chat |
| `VNP_URL` | for payments | Address of the gateway's payment page in its sandbox (read in the F7 branch) |
| `VNP_RETURN_URL` | for payments | Where the browser comes back after paying: the client's `/ket-qua-thanh-toan` page (read in the F7 branch) |

## Structure

## Database and seed

## Sign-in, JWT and roles

## Rules R1–R9: where each is enforced and tested

| Rule | Enforced in | Failure-case test |
| --- | --- | --- |

## Security flaws S1–S5: how each is closed

| Flaw | Fix | Test |
| --- | --- | --- |

## Tests
