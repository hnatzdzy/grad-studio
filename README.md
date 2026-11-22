# GradStudio

Booking and shoot management for one photo studio, from the first question to the delivered photos. Final project of CSC13008 (CQ2024/31), team 23120192 · 23120193 · 23120201.

- Product brief and the GS-1024 story: [AGENTS.md §1](AGENTS.md#1-what-we-are-building)
- API contract: [docs/api/](docs/api/README.md)
- Team plan (Vietnamese): [docs/team/KE-HOACH.md](docs/team/KE-HOACH.md) · requirements: [docs/team/YEU-CAU.md](docs/team/YEU-CAU.md) · setup and git: [docs/team/HUONG-DAN.md](docs/team/HUONG-DAN.md)

## Run it

Requires Node.js 22 or later; from sprint 3 (PA#4) also a PostgreSQL server running on your own machine.

```bash
npm install              # gates (Prettier, ESLint) at the root
npm run check            # format + lint
```

From sprint 1 (PA#3):

```bash
npm run mock             # mock API on http://localhost:3001 (MOCK_MODE=normal|slow|error|empty)
cd client && npm install && npm run dev      # http://localhost:5173, /api proxied to :3001
```

From sprint 3 (PA#4):

```bash
cd server && npm install
cp .env.example .env        # set DATABASE_URL (your own local PostgreSQL) and JWT_SECRET
npm run seed && npm start   # Express on :3001, same contract
```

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
