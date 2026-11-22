# FRONTEND.md — PA#3

> Skeleton, 2026-11-21. Sections are the seven the PA#3 rubric asks for. Each owner fills the rows of their own routes by 1/12.

## 1. Team

| Student ID | Name | Owns |
| --- | --- | --- |
| 23120192 | Nguyễn Nhật Vy | F2 sign-in and roles, F5 clash logic, F7 payment and reminders, harness |
| 23120193 | Trần Kim Yến | F4, F5 admin screen, F6 create booking, F10, F11 |
| 23120201 | Nguyễn Thị Trúc Hằng | F1, F3, F6 customer agreement, F7 screen, F8, F9 |

## 2. How to run it

Requires Node.js 22 or later.

```bash
node mock/server.mjs                 # mock API on http://localhost:3001; MOCK_MODE=normal|slow|error|empty
cd client
npm ci
npm run dev                          # http://localhost:5173, /api forwarded to :3001
npm run build && npx vite preview    # serve client/dist, /api forwarded to :3001
```

## 3. Demo accounts

The *Name* column is the name used in `{{token:<name>}}` in the examples of `docs/api/`. Password for all: `demo1234`.

| Name | Role | E-mail | Password | Person in the story |
| --- | --- | --- | --- | --- |
| linh | customer | `linh@gradstudio.test` | `demo1234` | Nguyễn Thùy Linh |
| thao | admin | `thao@gradstudio.test` | `demo1234` | Thảo |
| mai | staff | `mai@gradstudio.test` | `demo1234` | Mai, make-up artist |
| tuan | staff | `tuan@gradstudio.test` | `demo1234` | Tuấn, photographer |
| superadmin | superadmin | `superadmin@gradstudio.test` | `demo1234` | Quản trị hệ thống |

## 4. Routes

One row per route, as the browser shows it (`BrowserRouter`). Ids are ones the mock starts with. A route that exists only after a step says so (*after G7*) and, opened earlier, shows a message.

| Path | Role | Steps | Endpoints it calls |
| --- | --- | --- | --- |

## 5. Product owner decisions

Decisions posted under *"GradStudio — questions for the product owners"* (#WAD2431) that the front end relies on; full log in `docs/team/PO-DECISIONS.md`.

| Decision | Link |
| --- | --- |

## 6. Libraries

| Library | Why |
| --- | --- |
| React 19 + Vite | Required by the rubric |
| React Router | Routing with `BrowserRouter`; required by the rubric |
| Plain CSS with custom properties | No CSS framework: the team kept the PA#2 tokens and breakpoints |

## 7. Not done

-
