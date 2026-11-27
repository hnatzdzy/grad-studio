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
| `/he-thong` | superadmin | G11 | none (goes on to `/he-thong/tai-khoan`, the home of the Superadmin) |
| `/he-thong/tai-khoan` | superadmin | S1, G11 | `GET /api/admin/accounts`, `POST /api/admin/accounts` |
| `/he-thong/cai-dat` | superadmin | S2, G11 | `GET /api/admin/settings`, `PUT /api/admin/settings` |

**A1 walkthrough.** Sign in as Thảo and open **Hội thoại**. Use `conv-linh-pending` to check the requested 09:00 shoot on 24 October, read the clash, and send the suggested afternoon milestones into that thread. **Cập nhật phản hồi** reads the current proposal decision from the API. On a fresh mock, open `conv-linh-1024` for Linh’s accepted offer. Enter `u-mai` for makeup and `u-tuan` for both shoot and edit. Creation displays the booking code returned by the server.

**Temporary staff assignment entry (27 November).** Yến approved typing the three staff account IDs while Vy’s resource list is pending. When Vy publishes the resource contract and its staff-account mapping, replace these inputs with selectors populated from that API. Existing offers provide package IDs, resource keys and milestone durations for availability checks. Customer acceptance and refusal belong to the customer chat.

**F11 walkthrough.** Sign in as `superadmin@gradstudio.test`: you land on **Tài khoản Admin** (S1), which lists the Admin accounts, Thảo first. **Tạo Admin** opens a dialog (Esc or Hủy closes it, focus goes back to the button). Try `thao@gradstudio.test` to see the API's duplicate e-mail message on the e-mail field, then `phuong@gradstudio.test` with `demo1234`: the dialog closes, the list is read again, and Phương can then sign in as an Admin. **Cài đặt** (S2) shows the opening hours and the reminder lead time in two cards; change a value and the bar **Có thay đổi chưa lưu** appears with **Hủy** and **Lưu**; save, then reload the page to see the value kept (the mock keeps it in memory until it restarts). An Admin, a staff member or a customer who opens these routes sees the no-access screen, and the API itself answers `403`. In mock `empty` mode S1 says there is no Admin account and keeps its **Tạo Admin** button; a single object such as the settings is not emptied by the mock, so S2 still shows its form.

## 5. Product owner decisions

Decisions posted under *"GradStudio — questions for the product owners"* (#WAD2431) that the front end relies on; full log in `docs/team/PO-DECISIONS.md`.

| Decision | Link |
| --- | --- |
| The Superadmin must be able to list and create Admin accounts. Locking is optional and not graded; there is no edit and no delete. S1 has a list and a create dialog only (PO 1). | [PO-DECISIONS.md, row 1](docs/team/PO-DECISIONS.md) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| The Superadmin sets the opening hours for weekdays and for the weekend. Proposals, bookings and time changes outside them are refused, and existing bookings stay as they are when the hours change. S2 says so in the note of its first card (PO 22). | [PO-DECISIONS.md, row 22](docs/team/PO-DECISIONS.md) |
| A change of the reminder lead time applies only to reminders created after it; reminders already created keep their time. S2 says so under the field (PO 31). | [PO-DECISIONS.md, row 31](docs/team/PO-DECISIONS.md) |

## 6. Libraries

| Library | Why |
| --- | --- |
| React 19 + Vite | Required by the rubric |
| React Router | Routing with `BrowserRouter`; required by the rubric |
| Plain CSS with custom properties | No CSS framework: the team kept the PA#2 tokens and breakpoints |

## 7. Not done

- **F11, S1:** the Figma file also shows status badges, job title and phone number, last sign-in, search and filters, paging, edit, lock, a reset-password link, and an invitation by e-mail instead of a password. None of it is in `docs/api/admin.md`, and PO decision 1 says there is no edit and no delete and that locking is optional and not graded. S1 shows the name, the e-mail and the creation date, and creates an Admin with a password, as the contract says.
- **F11, S2:** the Figma file also sets opening hours for each day of the week, a time window and the channels of the reminder, picks the lead time from a list, shows an example reminder for GS-1024 and who last changed the settings. The contract has one pair of times for weekdays, one for the weekend, and one lead time of 1 to 168 hours (PO decisions 22 and 31). The example would need booking data, which the Superadmin cannot read.
- **F11, both:** no icons, and the confirmation of a save is a message in the page, not a toast. The time fields follow the language of the browser: an English browser shows 12-hour times, the value sent is always 24-hour `HH:MM`.
