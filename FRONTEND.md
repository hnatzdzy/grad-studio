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
| `/admin/hoi-thoai` (optional `?conversationId=…`) | admin | A1, G4–G6 | `GET /api/admin/conversations`, `GET /api/admin/conversations/{conversationId}`, `POST /api/admin/conversations/{conversationId}/messages` and `/proposals`, `POST /api/availability/check`, `POST /api/admin/bookings` |

| `/admin/booking` | admin | A2 | `GET /api/admin/bookings` |
| `/admin/booking/:code` | admin | A3 handoff placeholder | None yet |

**A2 review.** Sign in as Thảo and open Booking. GS-1022 shows two paid installments; GS-1021 has a pending deposit on a fresh mock. Search and filters operate on the returned list. Amounts and individual attempt statuses come from that response. A part without attempts is labelled “Chưa có giao dịch”. The detail link preserves the real booking code. A3 is pending implementation and its route currently displays a handoff message; verify the route again when A3 is integrated.


**A1 walkthrough.** Sign in as Thảo and open **Hội thoại**. Use `conv-linh-pending` to check the requested 09:00 shoot on 24 October, read the clash, and send the suggested afternoon milestones into that thread. **Cập nhật phản hồi** reads the current proposal decision from the API. On a fresh mock, open `conv-linh-1024` for Linh’s accepted offer. Enter `u-mai` for makeup and `u-tuan` for both shoot and edit. Creation displays the booking code returned by the server.

**Temporary staff assignment entry (27 November).** Yến approved typing the three staff account IDs while Vy’s resource list is pending. When Vy publishes the resource contract and its staff-account mapping, replace these inputs with selectors populated from that API. Existing offers provide package IDs, resource keys and milestone durations for availability checks. Customer acceptance and refusal belong to the customer chat.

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


## 8. Shared Select

Use `client/src/components/Select.jsx` for single-choice dropdowns on every screen.
Keep a visible `label htmlFor` paired with its `id`, pass `value`, `onChange` and `option` children just as for a native select. The callback exposes `event.target.value`. Pass `disabled`, `aria-invalid` and `aria-describedby` for form feedback. The shared CSS owns both the trigger and option menu, arrow inset, hover, selection, focus and disabled styling. Arrow keys, Home/End and typing navigate; Enter/Space select, Escape closes and Tab continues through the form. A1 and A2 use this component. New screens should import the same shared files.


## 9. A2 booking progress dependencies

The current Admin booking response includes milestone resource keys and account IDs, but no resource display names. It also excludes jobs and photo-selection internals and provides no edited-photo counts. A2 therefore omits raw resource/payment IDs and displays progress descriptions derived from booking status and scheduled time. It cannot report actual shoot completion or edited-photo counts yet. Pending Yến's decision, define the resource display data and job/photo progress on a separate contract/mock branch before connecting them to A2. The temporary GS-1000 preview remains runtime-only until Yến finishes viewing it.
