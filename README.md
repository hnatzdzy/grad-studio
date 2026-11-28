# GradStudio

Booking and shoot management for one photo studio, from the first question to the delivered photos. Final project of CSC13008 (CQ2024/31), team 23120192 · 23120193 · 23120201.

- Product brief and the GS-1024 story: [AGENTS.md §1](AGENTS.md#1-what-we-are-building)
- API contract: [docs/api/](docs/api/README.md)
- Team plan (Vietnamese): [docs/team/KE-HOACH.md](docs/team/KE-HOACH.md) · requirements: [docs/team/YEU-CAU.md](docs/team/YEU-CAU.md) · setup and git: [docs/team/HUONG-DAN.md](docs/team/HUONG-DAN.md)

## Run it

Requires Node.js 22 or later; from sprint 3 (PA#4) also a PostgreSQL server running on your own machine. Git setup and the daily workflow are in [docs/team/HUONG-DAN.md](docs/team/HUONG-DAN.md) (Vietnamese).

What runs today (the gates only):

```bash
npm install              # Prettier and ESLint at the root
npm run check            # format + lint; run it before every commit
```

The rest is built in the sprints of [KE-HOACH.md](docs/team/KE-HOACH.md#3-các-sprint). Until its sprint is done, the command does not work yet:

| Part | Command | Starts in | What it gives |
| --- | --- | --- | --- |
| Mock API | `npm run mock` | sprint 1 (by 25/11) | `http://localhost:3001`, `MOCK_MODE=normal\|slow\|error\|empty` |
| Front end | `cd client && npm install && npm run dev` | sprint 1 | `http://localhost:5173`, `/api` proxied to `:3001` |
| Express back end | see below | sprint 3 (from 3/12) | the same contract on `:3001`, with PostgreSQL |

PA#4, once `server/` exists:

```bash
cd server && npm install
cp .env.example .env        # set DATABASE_URL (your own local PostgreSQL) and JWT_SECRET
npm run seed && npm start   # Express on :3001, same contract
```

## Who does what

The plan and the owners are in [docs/team/KE-HOACH.md](docs/team/KE-HOACH.md) (Vietnamese). It is the source of truth; the table below is a copy as of 25/11, and if they disagree, KE-HOACH.md wins. To find your own work:

1. Open [KE-HOACH.md §2](docs/team/KE-HOACH.md#2-ai-sở-hữu-tính-năng-nào) and find your name in the **Owner** column: those features are yours end to end (contract, mock, screen, and later endpoint and tests). Whoever opens a pull request picks another member to review it.
2. Open [§3](docs/team/KE-HOACH.md#3-các-sprint) and read the checklist under your name for the current sprint, with its dates.
3. Open the [Resources table in docs/api/README.md](docs/api/README.md#resources): it names the owner of each contract file, so nobody edits a file that is not theirs.
4. When a feature is done, add your entry to [AI-LOG.md](AI-LOG.md) the same day and fill in your part of [FRONTEND.md](FRONTEND.md).

| Feature | Owner |
| --- | --- |
| F1 Home and catalogue | Hằng |
| F2 Sign-in and roles | Vy |
| F3 Ask the studio (customer) | Hằng |
| F4 Conversations (Admin) | Yến |
| F5 Clash check: function and suggestions | Vy |
| F5 Clash check: Admin screen | Yến |
| F6 Agree or decline the time (customer) | Hằng |
| F6 Create booking (Admin) | Yến |
| F7 My bookings and deposit | Vy |
| F7 Reminder e-mails (PA#4) | Yến |
| F8 Staff jobs and previews: contract, mock, endpoint | Hằng |
| F8 Staff jobs and previews: screens | Vy |
| F9 Choose photos, pay 70%, Nhận ảnh | Hằng |
| F10 Manage bookings | Yến |
| F11 Superadmin | Vy |
| Back-end base (PA#4), harness | Vy |

The scored features F1–F11 are described in the table *The features of GradStudio you must implement* of the course [milestones file](<docs/requires/Final project — milestones, features and rubrics (CQ2024-31).md>); [docs/team/YEU-CAU.md](docs/team/YEU-CAU.md) is a Vietnamese summary. The rules for every change (branch name, one commit per part, `npm run check`, pull request with another member's review, merge commit) are in [AGENTS.md §7](AGENTS.md#7-git).

## Demo accounts

Listed in [FRONTEND.md §3](FRONTEND.md#3-demo-accounts).

## Repository layout

| Path | What it holds |
| --- | --- |
| `client/` | React + Vite front end |
| `mock/` | PA#3 mock API, Node built-in modules only |
| `server/` | PA#4 Express back end, PostgreSQL, tests |
| `docs/api/` | API contract, written before the code that calls it |
| `docs/design/` | Data model, screen specs, Figma links |
| `docs/team/` | Internal team notes (Vietnamese) |
| `checks/` | W3C results, gate output, CI screenshots |
| `docs/pa1/`, `docs/pa2/` | Archived PA#1 proposal and PA#2 static prototype (read-only) |
| `docs/requires/` | Course brief and milestone rubrics |
| `screenshots/` | Each screen at 360, 768 and 1280 px |

Milestone documents at the root: `brief.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`, `HARNESS.md`, `FRONTEND.md`, `BACKEND.md`.
