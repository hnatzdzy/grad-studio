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
| customer2 | customer | `customer2@gradstudio.test` | `demo1234` | Another customer, with a booking or conversation of their own (PA#4 server checks) |
| thao | admin | `thao@gradstudio.test` | `demo1234` | Thảo |
| mai | staff | `mai@gradstudio.test` | `demo1234` | Mai, make-up artist |
| tuan | staff | `tuan@gradstudio.test` | `demo1234` | Tuấn, photographer |
| staff3 | staff | `staff3@gradstudio.test` | `demo1234` | A staff member not assigned to GS-1024 (PA#4 server checks) |
| superadmin | superadmin | `superadmin@gradstudio.test` | `demo1234` | Quản trị hệ thống |

## 4. Routes

One row per route, as the browser shows it (`BrowserRouter`). Ids are ones the mock starts with. A route that exists only after a step says so (*after G7*) and, opened earlier, shows a message.

| Path | Role | Steps | Endpoints it calls |
| --- | --- | --- | --- |
| `/dang-nhap` (optional safe `?next=…`) | anyone; signed-in users go to their role home or valid return path | F2, G2 (K4) | `POST /api/auth/login`, existing context's `GET /api/auth/me` when restoring a session |
| `/dang-ky` (keeps safe `?next=…` through sign-in) | anyone; creates customer only | F2, G2 (K4 registration) | `POST /api/auth/register`, existing session context |
| `/` | anyone | G1 (K1) | `GET /api/catalogue` (services, packages for the card links, reviews); the rest of the page is decoration from `client/src/assets/home/` |
| `/goi` | anyone | G1 (K2) | `GET /api/catalogue` |
| `/goi/pkg-tot-nghiep-premium` (`/goi/:packageId`; an unknown ID shows *Không tìm thấy gói*) | anyone | G1 (K3) | `GET /api/catalogue/packages/{packageId}` |
| `/chat` (list and *Nhắn studio*; `?conversationId=…` opens one thread, an empty value is the list, an ID the contract refuses sends no request) | customer | G3 (K5), G5 customer side (F6) | `GET /api/conversations`, `GET /api/conversations/{conversationId}` (on opening a thread, on *Tải tin mới*, and after a `404`/`409` answer to a proposal), `POST /api/conversations/messages` (`kind: text`; without `conversationId` from *Nhắn studio*, with the thread's ID inside a thread), `POST /api/conversations/{conversationId}/proposal-answers` (*Đồng ý*, *Từ chối*) |
| `/yeu-cau` (optional `?packageId=…` from K3, `?conversationId=…` from a thread) | customer | G3 (K6) | `GET /api/catalogue` (the layout's), `POST /api/conversations/messages` (`kind: bookingRequest`) |
| `/lich-chup` (`/khach-hang` redirects here) | customer | G7 (K7), F7 | `GET /api/bookings`; `POST /api/payments` for a new deposit, then the API's `redirectUrl` |
| `/lich-chup/GS-1020` (`/lich-chup/:code`) | customer, booking owner | G7–G10 (K8), F7 | `GET /api/bookings/{code}`, `GET /api/reminders`, `GET /api/bookings/{code}/gallery`; `POST /api/payments` when eligible |
| `/thanh-toan-thu/pay-9005` (`/thanh-toan-thu/:id`, **after G7** use the new payment ID). The seed payment is already paid, so this page shows the result without outcome buttons. For a pending payment the PA#3 mock offers test outcomes and PA#4 lets the customer resume sandbox checkout. Without an ID, `/thanh-toan-thu` links back to the booking list. | customer, payment owner | G7/G9 (K9), F7 | `GET /api/payments/{id}`, booking and reminders reads; mock only: `POST /api/payments/{id}/result` with the chosen test outcome |
| `/ket-qua-thanh-toan/pay-9005` (`/ket-qua-thanh-toan/:id`, stored result; **after G7** use the new payment ID. PA#4 returns to `/ket-qua-thanh-toan` with gateway parameters and no path ID) | customer, payment owner | G7/G9 (K9 return), F7 | Stored result: payment, booking and reminders reads. Gateway return: `POST /api/payments/vnpay/confirm` or `POST /api/payments/zalopay/confirm` |
| `/thong-bao` | customer | G7 (K10), F7 | `GET /api/reminders` |
| `/chon-anh/GS-1020` (`/chon-anh/:code`; a code that is not `GS-<digits>` shows *Không tìm thấy booking này* and sends no request) | customer, owner of the booking | G8 (K11) | `GET /api/bookings/{code}/gallery`, `GET /api/previews/{photoId}` (each photo once, with the Bearer header, as an object URL), `PUT /api/bookings/{code}/selection` (*Lưu lựa chọn*); `POST /api/payments` (*Thanh toán 70%*), then its `redirectUrl` |
| `/nhan-anh/GS-1020` (`/nhan-anh/:code`; same code rule) | customer, owner of the booking | G9–G10 (K12) | `GET /api/bookings/{code}/gallery`, `POST /api/bookings/{code}/receive` (*Nhận ảnh*) |
| `/quan-tri` (legacy link; redirects to `/admin/hoi-thoai` after the Admin role guard) | admin | F2, G2 | none for the redirect; the destination loads A1 |
| `/admin/hoi-thoai` (optional `?conversationId=…`) | admin | A1, G4–G6 | `GET /api/admin/conversations`, `GET /api/admin/conversations/{conversationId}`, `POST /api/admin/conversations/{conversationId}/messages` and `/proposals`, `GET /api/catalogue`, `POST /api/availability/check`, `GET /api/availability/resources` (once per workspace load, to name resources and list assignees), `POST /api/admin/bookings` |
| `/admin/booking` | admin | A2, G10 | `GET /api/admin/bookings` |
| `/admin/booking/GS-1022` (`/admin/booking/:code`; an unknown code or a value that is not a booking code shows *Không tìm thấy booking*) | admin | A3, A4, G10 | `GET /api/admin/bookings/{code}` (once per load; again after a `409` from the link or from a change), `PUT /api/admin/bookings/{code}/final-link` (*Gắn link*, *Thay link*), `PATCH /api/admin/bookings/{code}/schedule` (*Đổi lịch*, *Xác nhận đổi lịch*), `POST /api/availability/check` (only after a `SLOT_CLASH`, for a free time), `POST /api/admin/bookings/{code}/cancel` (*Hủy lịch*, confirmed in its dialog) |
| `/staff/viec-cua-toi` (`/nhan-vien` redirects here) | staff | N1, G8, F8 | `GET /api/staff/jobs` (assigned jobs only; day/week filtering is local) |
| `/staff/anh` | staff | F8 photo-work navigation | `GET /api/staff/jobs`; own shoot jobs link to N3, own edit jobs to N2; no customer-gallery read |
| `/staff/cong-viec/job-GS-1020-edit` (`/staff/cong-viec/:jobId`; sign in as Tuấn for this example) | staff, job assignee | N2, G8–G9, F8 | `GET /api/staff/jobs/{jobId}`, `PATCH /api/staff/jobs/{jobId}`; edit jobs use `PATCH /api/staff/jobs/{jobId}/editing`, `POST /api/staff/jobs/{jobId}/editing/report` and private `GET /api/previews/{photoId}` with Bearer auth |
| `/staff/anh-xem-truoc/job-GS-1020-shoot` (`/staff/anh-xem-truoc/:jobId`; sign in as Tuấn for this example) | staff, shoot-job assignee | N3, G8, F8 | `GET /api/staff/jobs/{jobId}`, `POST /api/staff/jobs/{jobId}/photos` (one real file), `GET /api/previews/{photoId}` with Bearer auth |
| `/he-thong` | superadmin | G11 | none (goes on to `/he-thong/tai-khoan`, the home of the Superadmin) |
| `/he-thong/tai-khoan` | superadmin | S1, G11 | `GET /api/admin/accounts`, `POST /api/admin/accounts` |
| `/he-thong/cai-dat` | superadmin | S2, G11 | `GET /api/admin/settings`, `PUT /api/admin/settings` |

**Admin notification bell.** Not a route: for the `admin` role the shared header (`<Layout />`: `/admin/hoi-thoai`, `/admin/booking`, `/admin/booking/:code` and the not-found screen) has the *Thông báo* popover, which calls `GET /api/admin/notifications` each time it is opened and never otherwise; opening it again while an answer is still out sends no second request. A notification with a `conversationId` links to `/admin/hoi-thoai?conversationId=…`; the others are text. To see the states, sign in as Thảo on a `normal` mock, then restart the mock with `MOCK_MODE=slow|error|empty` and open the bell without reloading the page; after `error`, restart it in `normal` and press *Thử lại*.

**F1 walkthrough.** Start the mock and `npx vite preview`, open `http://localhost:4173/`, `/goi` and the three packages (`/goi/pkg-ky-yeu`, `/goi/pkg-tot-nghiep-premium`, `/goi/pkg-chan-dung-cv`). The three public routes use the prototype's header and footer (`<PublicLayout />` in `App.jsx`, `client/src/components/public/`): the header floats transparent over the hero on `/` and turns cream after 40 px of scroll, below 80rem the links are in a drawer (the export keeps its menu button below 1024 px), and if the catalogue fails the footer has its own *Thử lại*; from a package, *Tất cả gói* and *Xem các gói khác* return to the list where it was left (or to that package's card when the package was opened directly); signed in as Linh, the navigation and footer link to *Tin nhắn* (`/chat`), *Lịch chụp của tôi* (`/lich-chup`, where a customer lands after sign-in without `?next=`) and *Thông báo* (another role: its home, under its name), and *Đăng nhập* from `/goi` or `/goi/:packageId` comes back to that page through `?next=`. The gallery autoplay has a pause button; the hero has a visible pause/resume button before the dots, and focusing or selecting a dot pauses the slideshow until the customer resumes it with one press; the polaroids of *Cả lớp, một khung hình* load `matter-js` only when the block comes near the screen. What differs from the prototype and why: `client/src/assets/home/README.md`, *F1 implementation*.

**F3 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Linh and open **Tin nhắn** (header, menu drawer or footer), or `/chat` directly (signed out, the guard asks for sign-in and comes back to the same path and query). The screen follows the approved export (`ChatPage.tsx`): from 80rem a list on the left (*Trò chuyện (n)*, *+ Mới*, *«* to collapse it, groups *Đang mở* and *Đã hoàn thành* from each thread's `status`, the open thread marked) and a wide chat on the right (header with *Tải tin mới* and *Chi tiết*, messages that scroll inside, the box at the bottom); under 80rem the list and the chat are two screens (*←* goes back to the list, the chat header and the box stick to the top and bottom of the page). A row shows the package name, then one short line on where the thread stands from the summary's own fields (*Cuộc trò chuyện đã hoàn thành*, *Booking GS-1024 đã được tạo*, *Đang chờ bạn trả lời đề xuất*, *Bạn đã đồng ý đề xuất*, *Bạn đã từ chối đề xuất* or *Chưa có đề xuất lịch*; the proposal's day stays on its card and in *Chi tiết*), a dot while a proposal waits for her, then the status and the booking code; the summary has no last message or time, so none is shown and no thread is loaded to fill them. *Chi tiết* opens a drawer (a modal bottom sheet under 80rem, a panel over the chat from 80rem with the covered chat inert), closed by its button or Esc, focus back on *Chi tiết*. On `/chat` from 80rem, and after *+ Mới* on a phone (Back returns to the list), *Nhắn studio* sends a text without `conversationId`: the server picks the thread (an open thread, else the not-`Hoàn thành` thread with the latest message, else a new one; on the fresh seed `conv-linh-1024`, PO 17's seed exception), the URL becomes `/chat?conversationId=conv-linh-1024` (replaced, not pushed) and a line says where the message went. In a thread, Enter sends and Shift+Enter adds a line; Enter while an input method composes is left to it. As Thảo, read and answer in `/admin/hoi-thoai?conversationId=conv-linh-1024`; back as Linh, press *Tải tin mới* (no page reload). In `conv-linh-pending`, the proposal card has *Đồng ý* and *Từ chối* (`POST …/proposal-answers` with its `proposalId`): both wait while one is out, the card and the thread change from the answer only, and acceptance says it is not a booking yet. If Thảo replaced the proposal or it was answered elsewhere, the `409` message stays on the card and the thread is read again. A thread with a booking or `Hoàn thành` has no answer buttons. A `Hoàn thành` thread is read only: with an open thread in the list (no booking, not `Hoàn thành`, the first in the API's order) it offers *Tiếp tục* there and *Gửi yêu cầu đặt lịch*; without one, its box sends with the finished thread's ID, the server puts the text in the open thread or a new one, and the chat moves there. *Gửi yêu cầu đặt lịch* (under the box and in *Chi tiết*, also in a booked thread) opens the existing form with `?conversationId=` (and `packageId` when the thread has one); the chat then opens the thread the server answered with, with a line saying why: from booked `conv-linh-1024`, `conv-linh-pending`. From a package (`/goi/pkg-ky-yeu`), *Gửi yêu cầu đặt lịch* preselects it and keeps it through sign-in; *Chat với studio* opens `/chat` without a package. Mock modes: `MOCK_MODE=slow|error|empty`, or `?mode=` per request. Answers that come late: an answer acts on the screen only where it was sent from; after a move to another thread, Back, leaving the page or signing out (also the same person signing in again, which starts the screen afresh) it opens nothing, writes no notice and hands nothing over. A thread orders its answers by when each request ran on the page (`freshness.js`): an answer whose request started after another answered is newer, whatever it contains (fewer messages after a mock restart or in `empty` mode included); when a GET and a send or proposal answer overlapped, the send's answer is kept. While reading older messages, *Tải tin mới* does not move the view; opening a thread and the user's own send show the newest message.

**F7 walkthrough.** Sign in as Linh: the role home, public header, menu drawer and footer open *Lịch chụp của tôi* (`/lich-chup`) and *Thông báo* (`/thong-bao`). A booked chat links to its booking; detail links back to that conversation, to photo selection and to receipt, and both gallery screens always link back to detail. K7 filters the returned statuses and shows the agreed schedule, resource names, package snapshot and money. K8 reads booking, reminders and gallery together: actual job statuses and saved selection drive progress, every payment attempt remains visible, and eligibility for the 70% comes from the gallery's `canPayRemaining`. Resume a pending attempt or create a new one; the server supplies the amount and redirect path. For a pending payment, K9 offers simulated success or failure on the PA#3 mock and resumes sandbox checkout on PA#4. Both mock buttons are disabled while sending the result. The stored result page reads the payment, booking and reminders again on reload without resubmitting the result. A retained deposit after `SLOT_CLASH` is shown as paid with the booking still waiting, explains that no slot is held and offers chat instead of another deposit. An already-paid part cannot be paid again through another pending attempt. Failure keeps the attempt in history; a new attempt starts from the booking. Missing/malformed IDs send no F7 data request; unknown/foreign IDs show the API message. Signed-out visits return after sign-in; wrong roles see no access without F7 data requests. K10 shows the stored send time, channels and e-mail status, including *Gửi lỗi*, with a booking link. All data screens use loading, error with *Thử lại* and empty through `AsyncView`; use `MOCK_MODE=slow|error|empty` for these states.

**Cancelled customer bookings (Issue #51).** List and detail keep agreed amounts and actual payment history. A cancelled booking hides selection/receipt and payment continuation actions; unpaid remaining shows *Booking đã hủy*, while a paid remaining still says *Đã thanh toán*. Pending attempts remain visible without a gateway link; settled attempts retain result links. No refund is inferred and active/completed navigation is unchanged. Reproduction and before/after browser evidence: [checks/cancelled-booking-ui/README.md](checks/cancelled-booking-ui/README.md).

**F9 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Linh and open `/chon-anh/GS-1020` directly (signed out, the guard asks for sign-in and comes back; Thảo or a staff member sees *Bạn không có quyền xem trang này* and no request is sent). The K11 and K12 routes include the booking code and can now be opened from F7 detail; both have a persistent booking backlink. GS-1020 has 12 previews, a limit of 10 and no saved choice on the fresh seed. Tick photos: the count and *Có thay đổi chưa lưu* change on the screen only; *Lưu lựa chọn* sends the whole draft once (the photos are locked and the button busy until the answer), and *Đã lưu n ảnh lúc …* comes from the answer. A failed save keeps every ticked photo and shows the contract's message (per photo for `photoIds[n]`, the limit for `422`, the sentence for `409` and `500`); a `409` also reads the gallery again, and if it is now locked or read-only the screen shows the saved choice and says that the unsaved change was not kept. Each preview is fetched with `Authorization: Bearer` when its frame comes near the screen and shown from an object URL; ticking, saving or reloading the gallery fetches none again, a failed photo has its own *Thử lại*, and leaving the page, opening another booking or signing out aborts the requests and revokes every URL. An answer that arrives after such a change is dropped. *Thanh toán 70%* follows `canPayRemaining` and `payRemainingNotice`, waits for a saved draft and now uses F7 to create the real mock payment and follow its `redirectUrl`. `/nhan-anh/GS-1020` shows the steps and one card from the gallery: before the 70%, paid with the edit job *Chưa bắt đầu*, *Đang làm* or *Hoàn thành*, the final link (*Mở link ảnh* opens the link the API gave in a new tab), and after *Nhận ảnh* the booking *Hoàn thành*. *Nhận ảnh* changes the status and runs the glitter only after the `200`; an error keeps the real status and the button. Staff job completion, preview upload and the final link still need the staff/Admin endpoints (or their screens when available); these are test setup, not customer controls. Other states: `/chon-anh/GS-1022` (An's booking) answers *Bạn không có quyền thực hiện thao tác này.*, `/chon-anh/GS-9999` *Không tìm thấy booking này.*, both with *Thử lại*; `MOCK_MODE=slow` shows the photo skeleton, `error` the message and *Thử lại*, `empty` *Chưa có ảnh xem trước* with no placeholder photos.

**A2 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Thảo (`thao@gradstudio.test`) and open **Booking** in the header, or `/admin/booking` directly (signed out, the guard asks for sign-in and comes back; Linh, a staff member or the superadmin sees the no-access screen and no request is sent). Sample data on a fresh mock, newest shoot day first:

| Code | Customer | Shoot day | Booking | Deposit | Remaining |
| --- | --- | --- | --- | --- | --- |
| GS-1023 | An | 23/10/2026 | `Chờ cọc 30%` | `Đã thanh toán` (the slot was lost) | no attempt |
| GS-1022 | An | 22/10/2026 | `Đã đặt lịch`, *Đã chỉnh 30/30* | `Đã thanh toán` | `Đã thanh toán` |
| GS-1021 | An | 21/10/2026 | `Chờ cọc 30%` | `Chờ thanh toán`; `Thất bại` 15 minutes after the mock started | no attempt |
| GS-1020 | Nguyễn Thùy Linh | 17/10/2026 | `Đã đặt lịch` | `Đã thanh toán` | no attempt |

For a booking with no attempt, then a failed one and a retry: open `/admin/hoi-thoai?conversationId=conv-linh-1024`, enter `u-mai` for makeup and `u-tuan` for shoot and edit, and create GS-1024; the list shows *Chưa có giao dịch* for both parts. Then sign in as Linh, open `/lich-chup/GS-1024`, press *Thanh toán cọc 30% (540.000đ)* and choose *Thanh toán thất bại* on the test payment screen; go back through *Xem chi tiết booking*, start a new deposit and choose *Thanh toán thành công*. Sign in as Thảo again and open the list: the row keeps `Thất bại`, then `Đã thanh toán`, and the booking reads `Đã đặt lịch`. Click a row, or Tab to it and press Enter, to open its own code. Search, the status buttons, the payment and date filters and the sort work on the returned list. Below 48rem the status, payment and date filters open from **Bộ lọc**; with 200 % browser text this also applies at 768 and 1280 px, and at 360 px the list becomes one column. Mock modes: `MOCK_MODE=slow|empty`, or `?mode=slow|error|empty` on the list request; `MOCK_MODE=error` stops at the shared sign-in check. Evidence: `checks/a2/`, `screenshots/a2/`.

**A3 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Thảo (`thao@gradstudio.test`, `demo1234`) and click a row of `/admin/booking`, or open `/admin/booking/GS-1022` directly (signed out, the guard asks for sign-in and comes back; other roles see the no-access screen and no booking request is sent). The screen shows the booking as the API returns it: payments with every attempt and its times, the agreed milestones with people and rooms, the job and photo states, and the final file link. **GS-1022** is the booking that can take a link (booked, both parts paid, edit job `Hoàn thành`): try an empty value, `http://…` and then `https://files.example.org/GS-1022`; reload and the link is still there until the mock restarts. **GS-1020** (balance unpaid, edit not started), **GS-1021** and **GS-1023** (waiting for the deposit; GS-1023 has a paid deposit and no slot) show the reasons the link is locked. **GS-1024** answers *Không tìm thấy booking* on a fresh mock; create it from `/admin/hoi-thoai?conversationId=conv-linh-1024` and reload. To see the server refuse a link, open GS-1022 in two tabs, cancel it with *Hủy lịch* in one, then send the form in the other. Mock modes: `MOCK_MODE=slow|empty`, or `?mode=slow|error|empty` on the API request; `MOCK_MODE=error` stops at the shared sign-in check. Pressing **Đăng xuất** goes to `/dang-nhap` without `next` (shared behaviour). Evidence: `checks/a3/`, `screenshots/a3/`.

**A4 walkthrough.** A4 has no route of its own: *Đổi lịch* and *Hủy lịch* are in the head of `/admin/booking/:code` while the booking is `Chờ cọc 30%` or `Đã đặt lịch` (below 48rem they open from *Thao tác khác*). Start a fresh mock and `npx vite preview`, sign in as Thảo (`thao@gradstudio.test`, `demo1234`).

| Booking | State on a fresh mock | What to try |
| --- | --- | --- |
| GS-1023 | `Chờ cọc 30%`, deposit paid, no slot, 23/10/2026 | *Đổi lịch*: day 24/10/2026, make-up 08:00, shoot 09:00 → *Mai bận 08:00–12:00 ngày 24/10/2026.*, the typed values stay and a free time is offered (*Điền giờ gợi ý* only fills the form). Then 13:00 and 14:00 → the booking becomes `Đã đặt lịch`. |
| GS-1021 | `Chờ cọc 30%`, a deposit waiting for 15 minutes from the mock's start | Both actions answer `409` with the deadline. From that moment they work and the attempt reads `Thất bại`. |
| GS-1022 | `Đã đặt lịch`, shoot `Hoàn thành` | *Đổi lịch* is disabled with the reason. *Hủy lịch* lists the people, room and times it releases; try *Giữ lịch*, *Đóng* and Esc, then confirm. |
| GS-1020 | `Đã đặt lịch`, shoot `Hoàn thành`, one reminder already sent | As GS-1022. To make it `Hoàn thành`, see the test setup of the F9 walkthrough: the actions then disappear and the API refuses both with `409`. |
| GS-1024 | not created yet | Create it on A1 (`/admin/hoi-thoai?conversationId=conv-linh-1024`, staff `u-mai`, `u-tuan`, `u-tuan`). Without a deposit a change keeps `Chờ cọc 30%`. After a deposit as Linh (`POST /api/payments`, then `…/result` with `success`) it is `Đã đặt lịch` with jobs and a reminder. |

To check the other roles after a change: as Tuấn `GET /api/staff/jobs` (new times, or *Booking đã hủy* and read only), as Linh `GET /api/reminders` (`Authorization: Bearer token-u-linh`; the unsent reminder moves with the booking or disappears with it), as Thảo `GET /api/admin/conversations/{conversationId}` (still `Đã chốt lịch`). A shoot job in `Đang làm`: as Tuấn `PATCH /api/staff/jobs/job-GS-1024-shoot` with `{"status":"Đang làm"}`. Opening hours on a fresh mock: Monday to Friday 08:00–20:00, weekend 07:30–20:00. The free time of the mock exists only for the request above (make-up 08:00–09:00 and shoot 09:00–11:00 on 24/10/2026); after any other clash, and for the same request once GS-1024 is booked and paid (it holds 24/10 13:00–16:00), the screen shows the refusal with *Chưa tìm được giờ trống gợi ý. Hãy chọn ngày hoặc giờ khác.* under it. Tab and Shift+Tab go round inside a dialog (the shared `Modal.jsx`, also used by *Tạo Admin*). Mock modes: `MOCK_MODE=slow|empty`, or `?mode=slow|error|empty` on the API request; `MOCK_MODE=error` stops at the shared sign-in check. A dialog stays open while its request is out. Evidence: `checks/a4/`, `screenshots/a4/`.

**A1 walkthrough.** Start a fresh mock and `npx vite preview`, and sign in as Thảo (`thao@gradstudio.test`, §3). `/admin/hoi-thoai?conversationId=conv-linh-pending` opens directly and after a reload; signed out, the guard asks for sign-in and comes back to the same path and query. *Đăng xuất* goes to `/dang-nhap` without `next`, so the next Admin sign-in opens `/admin/hoi-thoai` directly. The header has **Hội thoại** and **Booking**, with no separate Admin dashboard; old `/quan-tri` links redirect to A1 after authentication and the Admin role check. Explicit protected return paths are preserved. Linh, a staff member and the Superadmin get the no-access screen and no Admin request is sent.

- *Locked.* In `conv-linh-pending`, **Tạo booking** is disabled and says *Khách chưa đồng ý giờ đề xuất.*
- *Check.* Under *Kiểm tra người và phòng*, 24/10/2026 at 09:00 counted from *Chụp ảnh* answers *Trùng lịch tài nguyên*: *Mai bận 08:00–12:00 ngày 24/10/2026.* on the make-up milestone, then the suggestion 13:00–14:00 and 14:00–16:00 with *Gửi đề xuất vào chat*. 25/10 at 06:00 counted from *Trang điểm* answers *Ngoài giờ mở cửa* with the reason on each early milestone; 24/10 at 07:15 answers *Trùng lịch và ngoài giờ mở cửa* with both reasons on the make-up milestone. Without free times there is no send button. 25/10 at 18:00 counted from *Chụp ảnh* ends exactly at closing time and can be sent; 18:01 cannot.
- *Create.* In `conv-linh-1024` (accepted, no booking), *Phân công* reads `GET /api/availability/resources`. The make-up and shoot lists hold the people with that job who are on the agreed milestones; the editing list holds everyone with the `edit` job. The room is named from `rooms[]`. Choose Mai, Tuấn and Tuấn: the screen sends `u-mai`, `u-tuan`, `u-tuan`, and shows GS-1024 from the answer (1.800.000đ, deposit 540.000đ in the API). A booking without make-up asks for two people.
- *States.* `MOCK_MODE=slow|error|empty` shows the page's loading, error with *Thử lại* and empty states. The people list has its own three states inside *Phân công*; **Tạo booking** is disabled with the reason until the list holds someone.

**Cập nhật phản hồi** reads the current proposal decision from the API. Customer acceptance and refusal belong to the customer chat.

**Where the offer form gets people and rooms.** Staff are assigned from the resources list since 1 December 2026, which replaces the typed account IDs Yến had approved on 27 November. The form that composes an offer still borrows people, rooms and the make-up length from offers already sent.

**F11 walkthrough.** Sign in as `superadmin@gradstudio.test`: you land on **Tài khoản Admin** (S1), which lists the Admin accounts, Thảo first. **Tạo Admin** opens a dialog (Esc or Hủy closes it, focus goes back to the button). Try `thao@gradstudio.test` to see the API's duplicate e-mail message on the e-mail field, then `phuong@gradstudio.test` with `demo1234`: the dialog closes, the list is read again, and Phương can then sign in as an Admin. **Cài đặt** (S2) shows the opening hours and the reminder lead time in two cards; change a value and the bar **Có thay đổi chưa lưu** appears with **Hủy** and **Lưu**; save, then reload the page to see the value kept (the mock keeps it in memory until it restarts). An Admin, a staff member or a customer who opens these routes sees the no-access screen, and the API itself answers `403`. In mock `empty` mode S1 says there is no Admin account and keeps its **Tạo Admin** button; a single object such as the settings is not emptied by the mock, so S2 still shows its form.

**F8 walkthrough.** Sign in as Mai or Tuấn: *Việc của tôi* in the header/footer now opens N1, `/staff/viec-cua-toi`. The list uses only assigned jobs from the staff API. N1 initially selects the nearest upcoming unfinished assignment using the Vietnam date; if all such work is in the past, it opens the latest unfinished day, then falls back to non-cancelled history (or today for undated work); *Ngày*/*Tuần*, the seven-day strip and previous/next week buttons filter that same answer without another endpoint. Undated edit work stays in *Việc ảnh*. The job link uses the actual `jobId` (for example `/staff/cong-viec/job-GS-1024-makeup` for Mai, `/staff/cong-viec/job-GS-1024-shoot` for Tuấn); N2 shows booking, customer display name, agreed milestone/rooms, package/extras and the job's real status. The status form offers only `allowedStatuses`, honours `readOnly` and says the API's `notice`; a successful PATCH reads the detail again. The step bar marks only the actual current status, without inventing a history of completed steps. Edit jobs show `selection.savedAt`, `locked` and `selectedPhotos` in saved order, also when read-only. No staff screen reads the customer's booking or gallery endpoint.

From a shoot job, *Ảnh xem trước* opens N3, `/staff/anh-xem-truoc/job-GS-1024-shoot`. It reads `previews.canUpload` and `notice`, checks one selected file's size and JPEG/PNG first-byte signature in the browser, then sends the real `File` in the multipart `photo` field. Exactly 2 MiB is accepted; an empty file, a wrong signature or a larger file sends nothing. A filename or declared MIME type does not decide the content type. The input and submit lock while validating/sending; the photo list is read again after the server's 201 rather than appended optimistically. Field errors stay beside the file control, a server rejection keeps the selected file, and a 409 or uncertain network/server error re-reads eligibility. No automatic upload retry. Private images are fetched with Bearer auth and displayed as object URLs; no token appears in a URL. A broken/failing image has its own *Thử lại ảnh* action. N3 links back to N2, and both link to N1; all routes open directly and preserve `next` through sign-in. Wrong roles send no staff data request; foreign/unknown jobs show the API error with Retry, as AGENTS requires; a foreign-job 403 also explains the assignment restriction and offers a link to the caller's own list. Malformed IDs show a useful message without a staff request. `slow`, `error`/Retry and `empty` follow `AsyncView`; empty list mode clears the jobs/photos/allowed statuses while keeping single detail objects as the contract defines. Test setup and evidence are in `checks/f8-ui/README.md`.

**F8 editing walkthrough.** Sign in as Tuấn and open an assigned *Chỉnh ảnh* card in *Việc ảnh*. The Photos tab stays active. GS-1020 starts with no saved customer choice and no remaining payment; GS-1022 is a paid legacy example with a saved choice and completed photos, but no fabricated completion report. For editable work, click a photo's status to cycle *Chưa chỉnh → Đang chỉnh → Đã xong*, filter the cards, select unfinished photos and mark the selection done. Notes on the cards are the customer's requests, read-only for staff. Customers enter them under *Ghi chú cho studio* on `/chon-anh/:code` and save them with the selected photos before paying 70%. Optional staff deadlines use a `dd/mm/yyyy` dialog; a conflict retains that deadline draft until *Tải giá trị mới nhất*. After the last photo is done, explicitly report to Admin; the Admin bell shows the real completion. Reopening a photo before the final link removes that report. Current verification: [checks/f8-ui/customer-notes](checks/f8-ui/customer-notes/README.md); earlier detailed editing verification remains historical.

## 5. Product owner decisions

**F2 implementation clarification, approved by Vy on 2 December (not a new PO ruling):** self-registration creates only customers. Staff, Admin and Superadmin cannot be selected in the form or injected into the request. Registration opens sign-in only after the real API success; login and session restoration keep the existing shared context and role guards. The approval is recorded verbatim in `brief.md` under *Approve the customer registration API*. Existing PO decisions below are unchanged.

Decisions posted under *"GradStudio — questions for the product owners"* (#WAD2431) that the front end relies on; full log in `docs/team/PO-DECISIONS.md`.

| Decision | Link |
| --- | --- |
| A successful deposit confirms only after the server re-checks resources. If the slot was taken, keep the paid deposit, show the booking still waiting and contact the studio; never offer another deposit (PO 19). | [PO-DECISIONS.md, row 19](docs/team/PO-DECISIONS.md) |
| Test attempts keep their stored expiry and every failed/paid attempt. Result pages read canonical state, including cancelled/refund cases; the client never invents confirmation (PO 20). | [PO-DECISIONS.md, row 20](docs/team/PO-DECISIONS.md) |
| The remaining payment waits for the gallery's saved selection and server eligibility; receipt completes the booking only after the server accepts it (PO 29). | [PO-DECISIONS.md, row 29](docs/team/PO-DECISIONS.md) |
| Show actual reminder times and e-mail states, including send errors; no invented unread or resend feature (PO 30–31). | [PO-DECISIONS.md, rows 30–31](docs/team/PO-DECISIONS.md) |
| Use the booking's agreed milestones and makeup snapshot, including shoot-only bookings. The old 09:00 clash need not be repeated on the appointment; chat retains the discussion (PO 32–33). | [PO-DECISIONS.md, rows 32–33](docs/team/PO-DECISIONS.md) |
| Staff see their assigned jobs; a job's status is separate from booking status. The UI never marks the booking complete after a job PATCH (PO 2–3). | [PO-DECISIONS.md, rows 2–3](docs/team/PO-DECISIONS.md) |
| Statuses may jump or move back when the API allows it. Cancelled bookings remain visible but locked; makeup/shoot lock after the 70%, and editing locks after the final link. A live remaining payment can temporarily block shoot rollback (PO 26 and the confirmed staff contract). | [PO-DECISIONS.md, row 26](docs/team/PO-DECISIONS.md), [staff-jobs.md](docs/api/staff-jobs.md) |
| Edit work reads the customer's actual saved choice and may start only when the API allows it after the remaining payment; photos and locks come from the shared record (PO 28–29). | [PO-DECISIONS.md, rows 28–29](docs/team/PO-DECISIONS.md) |
| A booking without makeup creates no makeup assignment. N1 renders the API's jobs, without generating a makeup task from a package name (PO 32). | [PO-DECISIONS.md, row 32](docs/team/PO-DECISIONS.md) |
| The Superadmin must be able to list and create Admin accounts. Locking is optional and not graded; there is no edit and no delete. S1 has a list and a create dialog only (PO 1). | [PO-DECISIONS.md, row 1](docs/team/PO-DECISIONS.md) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| The Superadmin sets the opening hours for weekdays and for the weekend. Proposals, bookings and time changes outside them are refused, and existing bookings stay as they are when the hours change. S2 says so in the note of its first card (PO 22). | [PO-DECISIONS.md, row 22](docs/team/PO-DECISIONS.md) |
| A change of the reminder lead time applies only to reminders created after it; reminders already created keep their time. S2 says so under the field (PO 31). | [PO-DECISIONS.md, row 31](docs/team/PO-DECISIONS.md) |

**F11 sending-window update (2 December 2026).** S1/S2 now follow the attached Figma layout with full-width content, aligned search/filter controls, placeholders, smaller day switches and the Superadmin chip. S2 saves `reminderSendWindow` through the contracted settings API; the lead select retains every integer from 1 to 168. Both channels are checked and fixed. Vy chose the nearest earlier valid sending time instead of Figma's fixed 20:00 wording; pre-existing reminders remain unchanged. The explanatory example is an illustrative clock calculation, not a customer record. See [scope, reproduction and screenshots](checks/superadmin-figma-polish/README.md).

## 6. Libraries

| Library | Why |
| --- | --- |
| React 19 + Vite | Required by the rubric |
| React Router | Routing with `BrowserRouter`; required by the rubric |
| Plain CSS with custom properties | No CSS framework: the team kept the PA#2 tokens and breakpoints |
| matter-js 0.20.0 (MIT) | 2D physics for the F1 home block *Cả lớp, một khung hình* (`YearbookGravity` in the prototype): falling, colliding and dragged polaroids. Approved by Hằng on 2026-11-28 under `AGENTS.md` §2 and added on its own. Used by `components/catalogue/YearbookGravity.jsx`, imported lazily into its own chunk |

## 7. Not done

- F2 K4 sign-in/registration: the camera, beam, frosted card, typography, field icons, password reveals and links follow the supplied `dky.png`/`dangnhap.png` and the local Figma `AuthScene.tsx`. At narrow widths the camera sits above the card; at enlarged text the camera is constrained and the card's padding reduces with its own width. A compact footer provides the required landmark. Only decorative light is clipped; content is never hidden to conceal horizontal overflow. Auth pages have their own shell and reuse the existing context, token store, role homes and API client.
  - No fake *Quên mật khẩu*, activation or resend-email link: there is no contract/API for them. Registration has no e-mail activation step, as approved by Vy; its success notice comes from a `201`, and *Bạn đã đăng xuất* appears only when the shared context records a sign-out. No URL `?state=` presets, timed success, flash or hard-coded demo-account autofill was copied from Figma. Demo accounts remain documented in §3.
  - Register with name, e-mail, a 10-digit phone beginning with 0, a password of 8–100 characters containing a letter and digit, and matching browser-only confirmation. The API checks uniqueness across roles and rejects unknown fields. Then sign in using that account. The mock keeps accounts only until restart. Both pages retain field values on error, focus the first invalid field, expose API field messages and prevent a second submit while waiting. Registration aborts its client wait when leaving the route. An expired token returns to sign-in; a failed session check keeps the token and offers *Thử lại*.

- **F11, S1:** as approved by Vy on 2 December 2026, shows API-backed active/locked status, display job title and actual last sign-in, with client-side name/e-mail search and status filters. Vy explicitly removed the invited state. There is no invitation/activation, edit/delete, lock/unlock action, reset-password, phone or paging UI; creating an Admin still takes a password. The locked fixture cannot authenticate or use its token; the list does not pretend to implement lock management. PO1's required list/create behavior remains.
- **F11, S2:** as approved by Vy on 2 December 2026, has separate Monday–Sunday open/closed switches and clock ranges. The form expands legacy weekday/weekend settings received from the API, then saves seven daily rows. Availability, suggestions, proposals, creation and rescheduling share the day-aware check, in Vietnam time, retaining half-open ranges and past-date checks. Closed days refuse new schedule writes, while existing bookings are retained. The reminder remains one 1–168-hour lead time (PO22/31); no send-time window, channel selector, predefined lead-time list, example booking or changed-by display is added. Those controls in Figma are outside this change.
- **F11, both:** no icons, and the confirmation of a save is a message in the page, not a toast. The time fields follow the language of the browser: an English browser shows 12-hour times, the value sent is always 24-hour `HH:MM`.

- F3 and the customer side of F6 (`/chat`, `/yeu-cau`), what the approved export shows and the screen does not, and why:
  - *Tư vấn viên: Thảo*, the author name over studio messages and the staff and room names of a proposal (*với Mai*, *Phòng B*): a message has only `senderId`, and a milestone's `resources` are keys (`staff:mai`) with no customer endpoint for names (Vy's planned `GET /api/availability/resources` is for Admin). Studio messages are signed *Studio*; the chat header says *Studio GradStudio*; names appear where the studio's own text writes them.
  - A last message, its time and an unread mark in the list: the summary has none of them, and no thread is loaded to fill them. The time slot on the right of a row stays empty, a difference Hằng accepted on 28/11/2026 (no contract or mock change asked for it); the row's second line says where the thread stands (finished, booking created, proposal waiting, accepted or declined, no proposal) and its dot marks a proposal waiting for the customer. That line is 16 px instead of the export's 14 px (`AGENTS.md` §5); the package name, weights, paddings, gaps and the selected row follow the export.
  - F7 integration (1 December 2026): booked codes and *Xem booking* now link to booking detail, which reads real booking/payment data. No deposit or booking status is guessed from the chat proposal.
  - *Ảnh chỉnh* in a proposal: shown when the snapshot has `editedPhotos`. Since the F1 and mock base (`b0d7673`, Yến's `editedPhotos` snapshot) every new proposal has it, so the row now appears (30 ảnh for Premium); an older message without it shows no row.
  - *Hôm nay* and *Hôm qua* on the day separators: the day is written as *Thứ Bảy, 24/10/2026* from the message's own date.
  - *+ Mới* opens *Nhắn studio*, not *Cuộc trò chuyện mới*: the server decides the thread (the open one, or a new one), so the screen does not promise a new thread; its text says so. A finished thread offers *Nhắn studio* instead of *Bắt đầu cuộc trò chuyện mới* for the same reason.
  - *Tải tin mới* in the chat header (an icon button with that name under 48rem): the app is not realtime; no typing indicator, automatic reply or timer.
  - Hằng originally kept the message label visually hidden to match the export. On 2 December 2026, at Vy's request for PA#3 form verification, *Tin nhắn cho studio* became visible directly above the message box in both an existing conversation and the new-message view. Hằng [confirmed the visible label on PR #35](https://github.com/NhatVy177/grad-studio/pull/35#issuecomment-7343061833). API send errors appear below the field, with the draft retained and focus returned to the textarea. The status, booking-code and proposal-state badges use the export's 14/20 px text, padding and dot.
  - Under the box, *+ Gửi yêu cầu đặt lịch*, the Enter hint and *Gửi* are 16 px instead of the export's 14 px, and the box is 44 px high instead of 46 (padding 8 px on the spacing scale instead of 10). The box's keyboard focus adds a 2 px caramel ring to the export's caramel border.
  - The proposal card's outer border is the export's caramel (`#8e6126`, 1 px), as its booking and request cards, instead of its own `#e2d3bf` (Hằng's request, so the card stands out); its inner rules keep the line colour.
  - Text at 16 px instead of the export's 14 px secondary text, so a row's second line is cut sooner and the drawer title uses a smaller letter spacing to stay on one line (`AGENTS.md` §5). The colours are the export's own (white panels, `#e2d3bf` line, `#6b5e52` muted, `#8e6126` and `#7d5420` browns, its success pair), set for the chat screen only in `customer.css` (Hằng's decision of 28/11/2026); the app tokens of other screens are unchanged.
  - After the shared typography of #32 (`layout.css`: `.field label`, `.field-error` and `.field-hint` at 14/20), the form's field labels and the field errors of the form and the message box stay 16/24, as approved, through `.field.cu-field label` and `.field-error.cu-field-error` in `customer.css`; shared tokens, `base.css` and `layout.css` are unchanged. The 16 px reasons above were written under the earlier 16 px rule of `AGENTS.md` §5; since 29/11/2026 they stand as Hằng's decision for these screens.
  - With the browser text enlarged (200 %), the one-column grids of the form, its price box, the message box and the label and value rows follow the column (`minmax(0, 1fr)`) instead of growing to their widest content; a label and its value go on two lines when they no longer fit side by side; the thread title keeps at least `--cu-heading-min` (5rem) and the header buttons move to a second line; *Gửi* moves under the box when the box would be narrower than `--cu-composer-min` (10rem); the reference price may wrap only after a thousands dot or the slash, as the F1 price card. At 100 % the screens are drawn as before (both minimums are below what the title and the box have at 360 px). The thread title, its second line and the list rows keep their ellipsis; the full topic is in *Chi tiết*.
  - The message box uses the export's `#e2d3bf` border on its cream fill, so its edge against the white panel is light (below 3:1 non-text contrast); the placeholder and the focus border mark it.
  - The *Chi tiết* close button has no permanent round fill (Hằng's request), only on hover, with the usual focus ring. The two long explanations of *Chi tiết* are justified (Hằng's request).
  - The list and the chat sit side by side from 80rem; the export does it from 1024 px. The app's breakpoints are 48rem and 80rem; at 360, 768 and 1280 both show the same layout.
  - Public header: same height, content width, italic logo, link spacing and account chip as the export at 360, 768 and 1280 (links in the menu below 80rem). Links are 16 px instead of 14 px. The link to `/` is labelled *Trang chủ* instead of the export's *Dịch vụ* (Hằng's request, 2026-11-30). The F7 integration adds *Lịch chụp của tôi* and *Thông báo* for customers, so a customer has *Trang chủ*, *Gói chụp*, *Tin nhắn*, *Lịch chụp của tôi* and *Thông báo*; the booking request (`/yeu-cau`) is opened from the chat and the package pages, not from the menu. The customer home and footer use the same routes; other roles keep their existing links.
  - In the form: the class representative, the *Tạm tính* total, prices of extras, the minimum date, the fixed start times, the 20-person minimum and the prototype's own list of shoot types are not in the contract (PO 6, 16, 22). The list price is shown as *Giá tham khảo*; the note of the prototype becomes the required *Lời nhắn* (`text`).
  - `Field` (PR #22) is not on this branch. `Select` (PR #17) is, through the F1 and mock base, but the form has no single-choice dropdown: it keeps the `.field` markup, radio buttons and checkboxes inside F3 only.
- F9 (K11 *Chọn ảnh*, K12 *Nhận ảnh*): the routes `/chon-anh/:code` and `/nhan-anh/:code` (`pages/customer/ChoosePhotosPage.jsx`, `ReceivePhotosPage.jsx`) read and write the gallery through `client/src/api/gallery.js`; `useGallery` keeps the draft apart from the saved choice and drops answers of another booking or sign-in, `usePreviewImages` fetches the preview bytes with the Bearer header. F7 now supplies the payment hook, gateway and result route; K11/K12 and booking detail link to one another. The customer payment-to-receipt flow is checked on the real mock, with staff/Admin preparation through HTTP. What the views leave out from the prototype, and why:
  - The prototype's 120 placeholder tiles, fixed limit of 30, `?state=` presets, store and timers: the count, the limit and every status come from the gallery (`photoLimit`, `selection`, `canPayRemaining`, `canReceive`); with no `photoLimit` the view says so and lets nothing be chosen.
  - A tap on a photo toggles it in the prototype; here each photo is a real checkbox with its label, and *Xem lớn* is a separate button (no button inside a label). In the one-photo view a click or tap on the top photo now chooses or unchooses it, as in the prototype (correcting the first port, where only the checkbox under the stack chose): the top card is a second `<label>` of that checkbox, so there is one draft and one control for the keyboard. A gesture that moved more than 6 px at any point, was cancelled, lost its pointer capture or had a second finger is a drag, never a choice; the cards behind are decoration only.
  - A preview whose object URL is ready but does not load or decode shows *Ảnh lỗi* (grid) or *Không tải được ảnh* (one-photo view) with *Thử lại*, like a failed fetch. The failure belongs to that photo's src: a new src is tried again, and *Thử lại* only calls the container back.
  - *Lưu lựa chọn* is new: the prototype saved every tick at once; the contract replaces the saved choice with `PUT …/selection`, so the draft and the saved choice are shown apart and *Thanh toán 70%* waits for a saved draft.
  - K12: no edited count (*Đã chỉnh 18 trên 30*), due date, progress bar or rating form, and no e-mail sentence: the gallery has `editStatus` and `finalFileUrl` only, and rating is not part of the contract. Paid in full without a final link, the card follows `editStatus`: *Chưa bắt đầu* waits for the studio, *Đang làm* is editing, *Hoàn thành* is edited and waiting for the link (the editing step then shows as done); `null` or another value says the status is not known, never "đang chỉnh". The third step is named *Chỉnh ảnh* (the prototype: *Đang chỉnh*), and `receiveNotice` is shown on these cards. The final link is opened by *Mở link ảnh*; *Nhận ảnh* only calls back, and the status changes when the server answers. The glitter runs only when the container reports that answer.
  - Text is 16 px where the prototype uses 14 px (labels, photo numbers, steps, notes). Two columns start at 80rem (the prototype: 1024 px); the grid has 3, 4 and 6 columns (the prototype: 5 at 1024 px).
  - The large view is the inline one-photo stack, not a dialog: `Modal` (PR #22) is not on this branch.
  - With the browser text enlarged (200 %), the one-column grids of K11 and K12 (the page layout, the panel's actions, a K12 card) follow the column (`minmax(0, 1fr)`), and the view switch, the stack's arrows and pill and the amount under *Còn lại 70%* wrap; the stack's pill is never wider than the column, and the K12 panel and link box take less padding only when the column is very narrow for the text (360 px at 200 %). At 100 % the screens are drawn as before.
  - The K11 bar under the photos (below 80rem: count, the action and its reason) sticks to the bottom of the window only while it takes at most half of the height left under the sticky header (`useBarSticks`, Hằng's decision of 29/11/2026); otherwise it scrolls with the page where it stands, with the same box and content. The window's size and the header are measured again on resize; a change of the bar's own content (draft, save error, lock) can only release it, never pin it again, so ticking a photo does not make it come and go. At 100 % on a usual window (360, 768) it sticks as before; at 360 × 800 with text at 200 % it scrolls (header 129 px, bar 443 px with nothing chosen), and the photos get 671 px instead of 228 px. From 80rem the panel is used, as designed.
- A2 (`/admin/booking`), what the Figma export shows and the screen does not, because the contract has no field or parameter for it: the *Nguồn* filter, the customer's phone number and searching by it, and paging. The search placeholder is *Mã, tên khách* so that it fits at 360 px with 200 % browser text.
- A3 (`/admin/booking/:code`), what the Figma export shows and the screen does not. No field or endpoint in `docs/api/`: the customer’s phone number, e-mail and note about them; *Ghi chú khách*; *Lịch sử*; the owner and due date of each preparation step (*Mốc chuẩn bị* is shown as the server’s job and photo states instead); the name of an assigned account that has no milestone of its own (the editor); changing the assignment (*Lưu phân công*; the contract refuses it); the reason a paid deposit did not hold the slot. No screen yet: *Xem ở Thanh toán*. The button says *Gắn link* and not *Gắn link và báo khách*, because the contract promises no message to the customer. Badges have no dot, cards no shadow and money is written `1.800.000 ₫`, as on A2.
- A4 (*Đổi lịch*, *Hủy lịch* on `/admin/booking/:code`), what the Figma export (`ChangeModals.tsx`) shows and the screen does not, or does differently:
  - The new time is saved by the Admin at once. The export sends a proposal to the chat and waits for the customer; the contract has no such endpoint and PO decision 5 says her agreement is not required.
  - No live table *Kiểm tra tài nguyên* before sending: `POST /api/availability/check` cannot leave out the booking being moved, so a booked booking would clash with itself. The server checks people, room and opening hours when the change is sent; after a clash the screen shows its sentence, the busy milestone and the free time the check offers, one suggestion and not a list.
  - One start time for each milestone, kept at its own length. The export asks for the shoot time only and places the make-up 60 minutes before. The time is a native field in the browser's language and any minute can be typed: the Admin cannot read the opening hours, so there is no list of allowed times.
  - Cancelling asks for no requester, reason, note or tick *Tôi đã trao đổi với khách*, and states no deposit policy: the request has no body, nothing would be stored, and refunds are handled outside GradStudio (PO decision 3).
  - No promise of an e-mail or account notice to the customer, no reminder time and no *Mốc chuẩn bị*: the contract returns none of them.
  - The dialogs use the shared `Modal` (button *Đóng* instead of ×) and the shared button shape; the result is a message on the page, not a toast. Below 48rem *Thao tác khác* opens two buttons, not a menu with the ellipsis icon.
- Admin notification bell (issue #30, `components/AdminNotifications.jsx`), what the export (`src/layouts/RoleLayout.tsx`, `adminNotices` in `src/data/studio.ts`) shows or one might expect and the screen does not, and why:
  - The dot on the bell, its name *Thông báo, n mới*, the line *n thông báo mới* and the dot on each row: `docs/api/notifications-admin.md` has no read or unread state and no unread count.
  - Realtime updates: the contract has none and no polling; the list is read when the bell opens, and again with *Thử lại*.
  - The right-hand drawer: the list stays in the popover of the shared header.
  - A title with a detail line under it: a notification has one sentence (`message`); the line under it is its time (`at`).
  - A notice for a booking request with its package and wished time, and one for a staff member's leave leading to *Tài nguyên*: the contract has no such kinds, the data has no leave and the app has no `/admin/tai-nguyen` route. A new request shows as an unanswered conversation only while its thread is `Chưa trả lời`.
  - A link to the booking: a notification that names only a booking (a payment, the previews, a time to change; `conversationId` is `null`) opens `/admin/booking/<code>`, the A3 detail (since 2 December 2026). One about a proposed time opens its conversation, also when the booking exists. A notification with neither stays text.
- A1 (`/admin/hoi-thoai`), what the export (`pages/admin/hoi-thoai/`) shows and the screen does not (compared on 1 December 2026, pictures in `screenshots/a1-availability/compare/`):
  - The day grid of all people and rooms with booked, waiting and leave blocks, and the previous and next day buttons: no endpoint lists the busy blocks of a day, so the timeline draws only the checked milestones and the clashes of the answer.
  - Several free times with *Chọn*: `POST /api/availability/check` answers at most one `suggestion`.
  - Resource keys (`staff:mai`, `room:phong-b`) are never shown (fixed on 2 December 2026). The offer cards in the chat and the rows of the timeline take the names from `resourceDetails` of the Admin conversation (`docs/api/conversations-admin.md`, same meaning as in `bookings-admin.md`); the two pickers of *Soạn đề xuất* and the suggested times, whose answer has no names, take them from `GET /api/availability/resources`, read once for each load of the screen. A name that is `null`, or a list that cannot be read, shows *Nhân viên chưa rõ tên* or *Phòng chưa rõ tên*; requests still send the keys.
  - The card after creation with status, milestones, price, deposit, remaining amount and *Mở lịch studio*: the screen shows the code and a link *Xem booking* to `/admin/booking/<code>`. That route comes from the A3 pull request, so the link works once A2 and A3 are merged. If a second creation is refused (409), the screen keeps the refusal (`role="alert"`) and names the existing booking.
  - Editable package, date, time and price in the booking card, *Gửi báo giá vào chat*, the costume rental, the customer's e-mail and phone, and the tab *Yêu cầu*.
  - Loading skeleton and illustrated error and empty cards: the shared `AsyncView` is used.
- *Đăng ký* is now available through the sign-in screen at `/dang-ky` (F2, Vy).
- The column headings of the public footer (*Dịch vụ*, *Tài khoản*, *Liên hệ*) are 14 px uppercase labels from F1; F3 did not change them.

- F7 (K7–K10): follows the local prototype source for typography, status filters, calendar/timeline, booking/payment cards and reminder layout. Reuses existing tokens and fonts; no new dependencies. The running Figma prototype was not compared side by side in this task.
  - No hard-coded 09:00 rejected slot, address, consultant, due date, amount or progress. Milestones, resources, job statuses and all attempts come from the APIs; a selection is saved only when `selection.savedAt` exists.
  - No prototype unread badges, mark-all-read, non-reminder notification kinds, resend or fake payment timers: the contracts have none. The calendar displays the appointment rather than choosing a date.
  - The gateway offers explicit test success/failure without real banking fields. Pending attempts refresh once at their stored expiry; only the server determines the outcome. A result network error triggers a fresh read rather than assuming the POST failed.
  - Browser checks and remaining limits are recorded in the task's AI-LOG entry; a headless accessibility-tree inspection does not replace a human screen-reader check.

- F8 N1–N3: the layout follow-up compares the running Figma staff prototype at 360/768/1280 px and its local page sources with the production app. N1 uses a greeting and factual date/count summary, top-right day/week controls, compact week cells with accessible assignment counts, a timeline and compact photo-work sidebar. The staff main width/padding and the header's staff-only links/chip are scoped to staff routes/role; other roles keep the shared shell. Contract-driven differences:
  - Edit jobs use an edit-specific workspace on `/staff/cong-viec/:jobId`. The *Chỉnh ảnh* card in N1/Photos opens the assigned job and activates *Ảnh* in the staff header. The contract supplies per-photo `Chưa chỉnh`/`Đang chỉnh`/`Đã xong` states, customer-authored requests, optional editor-entered deadline, actual shoot date and the booking's photo-limit snapshot. Filters and selection operate on the saved customer's photos in saved order; a batch update is atomic and versioned. Completion counts and the progress bar use canonical API data. Changing a photo status after reporting reopens the job and removes its completion notification; the final link or cancellation locks staff updates, not the act of reporting. Existing PO26 direct whole-job completion remains supported by the API. Cards have real photo-ID overlays, compact 28px selectors with 44px hit areas at normal text size, a comment icon and aligned state buttons; the gallery uses one/two/three columns at the existing responsive breakpoints.
  - *Báo Admin đã chỉnh xong* calls the report endpoint only after every selected photo is done. It records the real actor/time, completes the edit job and supplies one computed `editingCompleted` notice to the Admin bell; finishing the last photo does not report automatically. No customer notification, e-mail, unread state or final-link assignment is fabricated. Vy corrected the earlier internal-note interpretation on 2 December: customer requests now belong to optional `selection.notes`, saved through the existing customer selection endpoint. Staff cannot write them, and old staff-internal strings are never presented as customer requests. Note changes alone make the customer draft dirty; payment waits for a successful save, unsaved text survives an error, and notes lock with the paid selection under PO9/28. The internal deadline remains optional, without a sample deadline or automatic overdue lock. This extension was approved by Vy; no new teacher/PO requirement is claimed.
  - The Photos-tab follow-up adds real preview strips grouped by assigned shoot booking, with per-booking loading/error/Retry/empty states and links to the full N3 gallery. N3 has a booking title/customer/package/date, multi-file drop or picker, complete local previews with removal, a confirmation dialog, compact sent-image grid and a summary with the real send action. Files remain local until confirmation; confirmed files use sequential existing multipart requests, with successful items removed and unsent/failed items retained. G8 requires assigned work/status updates/preview upload. The 2 MiB limit, immediate visibility after upload and absence of a separate publish action come from `staff-jobs.md`, rather than a rubric rule forcing this layout. The staff response supplies no suggested selection deadline, 80-photo cap or package selection quota. Those prototype values and actions are omitted until a contract supplies them.
  - No other staff's timetable, customer contact details, coworker assignments, preparation checklist, incident notes or elapsed shoot timer: the staff contract has none. The edit progress bar counts completed saved photos; it does not invent a percentage of work within an individual photo. An unset internal deadline remains unset.
  - Day/week views derive from assigned appointments, including historical dates, rather than the prototype's fixed today/week. Edit jobs have no appointment, so they remain in *Việc ảnh*. A cancelled booking is still readable and never becomes an invented new task.
  - Each upload request contains one real file. The client accepts multiple local files and confirms the batch before any upload request. Removing a local draft does not delete a saved server photo. No fake upload percentage, saved-photo delete/rotate action, pagination or free-text photo metadata. No such action endpoint exists; previews appear from a fresh staff detail read. Only the three requested screens are added; edit photos are shown in N2 rather than a separate N4 route.
  - Use stable `jobId` route parameters rather than booking code alone, to distinguish shoot/edit/makeup and preserve assignment checks. API status names remain `Chưa bắt đầu`, `Đang làm`, `Hoàn thành` instead of the prototype's local phase names.
  - The shared header now has *Việc của tôi* and *Ảnh* for staff. The latter opens `/staff/anh`, listing only the caller's assigned shoot/edit jobs, with N3/N2 links using real job IDs; Mai has a meaningful empty photo list. Desktop staff links appear from 48rem; narrower/enlarged-text layouts expose both through the existing keyboard-accessible menu. Previous/next week controls remain beside the view switch so real dates beyond the prototype's fixed week remain reachable. Counts/statuses reflect API data, so the number of cards differs from the prototype. No token change. Calendar controls and long file names reflow with enlarged text, and no root/wrapper overflow is hidden.

## 8. Shared Select

Use `client/src/components/Select.jsx` for single-choice dropdowns on every screen.
Keep a visible `label htmlFor` paired with its `id`, pass `value`, `onChange` and `option` children just as for a native select. The callback exposes `event.target.value`. Pass `disabled`, `aria-invalid` and `aria-describedby` for form feedback. The shared CSS owns both the trigger and option menu, arrow inset, hover, selection, focus and disabled styling. Arrow keys, Home/End and typing navigate; Enter/Space select, Escape closes and Tab continues through the form. A1 and A2 use this component. New screens should import the same shared files.

## 9. Screen conventions

How to build the **content of a page** so that the screens of the three of us look and behave alike. It does not cover the shared frame (`Layout`, `StudioHeader`, `StudioFooter`, navigation): that belongs to PR #17.

Order of authority when two sources disagree: `AGENTS.md`, then the contract and the PO decisions, then the Figma prototype, then what the code does today. Where the Figma file shows something the first two do not allow, it is not built.

### 9.1 Sources and what exists today

Read on 2026-11-28. Every row says where a thing lives, because three of them are not on `main` yet.

| Source | State |
| --- | --- |
| `origin/main` (`caab020`): `tokens.css`, `base.css`, `components.css`, `layout.css`, `AsyncView.jsx`, the `.button`, `.field`, `.form-error` and `.auth-card` classes | merged |
| PR #22 `vy/f11-superadmin` (`758880a`): `Field.jsx`, `Avatar.jsx`, `Modal.jsx`, `.page-head`, `.modal`, `.save-bar`, the account table and cards, the tokens `--overlay` and `--shadow-pop`, `.field-hint`, `.form-success`, `.visually-hidden` | open, **not on `main`** |
| PR #17 `yen/a1-hoi-thoai` (`80b81c8`): `Select.jsx`, `StudioHeader`, `StudioFooter`, the new `Layout` | open, **not on `main`** |
| Figma Make export: `src/styles/theme.css` (the real theme; `src/index.css` only imports it), `src/components/ui/*`, `guidelines/Guidelines.md` | reference only, written in Tailwind, never copied into `client/` |

Until #22 and #17 are merged, a screen on another branch cannot import their files. Do not import `superadmin.css` from another screen: the classes in it belong to the Superadmin screens, and moving the shared ones (`.page-head`, `.avatar`, `.modal`) into `components.css` is a separate change to a shared stylesheet (see 9.4).

### 9.2 Tokens

Layout code uses the custom properties of `client/src/styles/tokens.css` only: no hex values, no other spacing, no `!important`. The table compares them with `theme.css` of the Figma export. **The differences are recorded, not decided**: changing a token changes every screen, so it needs a PR agreed by all three of us (9.4).

| Figma token (value) | Repo token (value) | Same? |
| --- | --- | --- |
| `bg` `#faf6f0` | `--paper` `#faf6f0` | yes |
| `surface-2` `#f1e8dc` | `--sand` `#f1e8dc` | yes |
| `ink` `#2b2118` | `--ink` `#2b2118` | yes |
| `surface` `#ffffff` | `--surface` `#fffdfa` | no |
| `line` `#e2d3bf` | `--line` `#d8cbbc` | no |
| `muted` `#6b5e52` | `--muted` `#6d6054` | slightly |
| `primary` `#8e6126` | `--brand` `#83551f` | no |
| `brown` `#7d5420` | `--brand-dark` `#744d1b` | no |
| `danger` `#a8432f`, `danger-bg` `#f6e3de` | `--danger` `#963c2c`, `--danger-bg` `#faeee8` | no |
| `success` `#4f6b3a`, `success-bg` `#e7ede0` | `--success` `#365b3c`, `--success-bg` `#e9efdf` | no |
| `warn` `#7a5410`, `warn-bg` `#f8ebcf` | none | Figma only |
| h1 2rem/2.5rem, h2 1.5rem/2rem, body 1rem/1.5rem | `--text-2xl`, `--text-xl`, `--text-base` with `--leading` 1.5; headings use line height 1.2 | sizes yes, h1/h2 line height differs |
| small 0.875rem/1.25rem, cell 0.8125rem | none | see below |
| label: 14 px, 600, 0.12em, uppercase | none; `superadmin.css` (#22) uses 16 px, 600, 0.08em | no |
| spacing 4, 8, 12, 16, 24, 32, 48 px | `--space-1` to `--space-7` (0.25 to 3 rem); `--space-8` (4 rem) has no Figma step | yes |
| radius: input 12 px, card 16 px, buttons pill | `--radius` 0.75 rem (12 px) for inputs, cards and buttons | input only |
| shadow card `0 1px 2px …, 0 8px 24px …` | none | Figma only |
| shadow pop `0 16px 48px / 0.16` | `--shadow-pop` `0 8px 32px / 0.2` (#22) | no |
| overlay `rgb(43 33 24 / 0.4)` | `--overlay` `/ 0.5` (#22) | no |
| focus: 2 px `primary`, offset 2 px | `--focus-ring`: 3 px `--focus` (ink), offset `--space-1` | no |
| content width 1232 px (admin pages: no limit) | `--content-max` 72 rem (1152 px) | no |
| tap size `min-h-11` (44 px) | `--tap-size` 2.75 rem | yes |
| Playfair Display and Be Vietnam Pro, loaded from Google Fonts | the same two families, bundled in `client/src/assets/fonts/` | families yes |

- Font files stay bundled: `AGENTS.md` §2 forbids a font service.
- Text size: Figma is the typography standard, including its 12 to 14 px for secondary text and dense screens. The team sets no minimum size (Vy's decision of 29/11/2026, which replaces the earlier rule that all text a user must read is at least 16 px; recorded in `AI-LOG.md`). Every text must still be easy to read, have a contrast of at least 4.5:1, never be cut off or overlap, and work when the browser text is enlarged to 200 %. There is no token for sizes below `--text-base`; adding one is a separate change agreed by the three of us (9.4).
- Colour contrast: every Figma text and background pair I computed (primary, brown, muted, danger, success and warn on their backgrounds) is at least 4.83:1, and the repo pairs I computed are at least 5.02:1. Computed by a script on 2026-11-28, not measured in a browser. Measure any new pair.

### 9.3 Building a screen

Use a pattern when its "use when" is true; none is required on every screen.

| Part | Use when | How, and what exists |
| --- | --- | --- |
| Heading and description | every screen | One `<h1>` (Playfair, `--text-2xl`), then one `--muted` paragraph and, if the screen has a main action, the button at the right. Markup and CSS exist as `.page-head` only inside `superadmin.css` (#22). |
| List of records | the rows have three or more comparable fields | A real `<table>` with a `<caption>` and `<th scope="col">` from 48 rem, a list of cards (`<ul>` with a `<dl>`) below it. Never scroll sideways to fit a table. Figma also pages the table by 8 rows; the contract has no paging, so do not add it. The pattern exists only in `AdminAccountsPage` (#22); there is no shared table component. |
| List of one or two fields, or rich rows (a conversation) | the row is mostly one text | Cards or a plain list; no table. |
| Form | the user types values | `Field` for text-like inputs (label above, hint, error under the input, `aria-describedby`); `Select` for choices after #17. Check in the browser first, then show the API's `message` next to its field. A message that belongs to no field goes in `.form-error` at the top of the form. The submit button is disabled while the request runs. |
| Success after saving | a form was saved | An inline `.form-success` (#22) that takes focus, so a screen reader hears it. Figma uses toasts that disappear after 5 s; there is no toast component, and a message that vanishes is hard to read with a keyboard or a screen reader, so we do not build one. |
| Disabled action | the rule says an action is not yet allowed (for example **Tạo booking**) | Say why in text next to the button and tie it with `aria-describedby`. Do not rely on `disabled` and a grey button alone. Figma's `Button` has a `disabledReason` prop for this; the repo has no such component. |
| Dialog | a short form or a confirmation (about four fields at most) | `Modal` (#22): native `<dialog>`, Esc and **Đóng** close it, focus returns to the opening button, and it cannot close while a request runs. Use a route, not a dialog, for a long flow. Figma has two widths (560 px and 760 px, full screen below 768 px), a sticky footer and a click on the backdrop to close; `Modal` has one narrow width (`--form-max`) and no backdrop click. |
| Save bar | a settings form changes saved values (S2) | A bar **Có thay đổi chưa lưu** with **Hủy** and **Lưu**, shown only while there is a change. `.save-bar` exists in `superadmin.css` (#22). Do not use it for a form that creates something. |
| Loading, error, empty | every screen that loads data | `AsyncView` (main): loading text with `role="status"`, an error with **Thử lại**, empty text. Figma shows skeletons, an error with a title and an empty state with an icon and an action; `AsyncView` does not. If an empty screen needs a button, keep the button next to `AsyncView`, as S1 does, and do not change `AsyncView`. |
| Status of a conversation or booking | a record shows its status | Write the exact status string as text (`AGENTS.md` §1). A colour or a dot may support it, never replace it. Figma maps conversation statuses to ink, warn, success and brown, and booking statuses to warn, success, brown and danger. No shared badge exists (the `.a1-badge` in `conversations.css` is Yến's own) and `warn` has no token. A shared badge needs the agreement in 9.4. |

### 9.4 Shared components and who to tell

| Component | Where | Use for | Do not |
| --- | --- | --- | --- |
| `AsyncView` | main | the three data states of every data screen | change it for one screen |
| `Field` | #22 | a text-like `<input>` with a visible label | use it for textarea, checkbox or select; write those with the same `.field` markup |
| `Select` | #17 (§8 of `FRONTEND.md` on that branch) | single-choice dropdowns | use a bare `<select>` |
| `Avatar` | #22 | a round badge with the first letter of the given name, decoration beside the written name | use a photo of a person |
| `Modal` | #22 | the dialog in the table above | build a second dialog |
| `.button`, `.button-secondary` | main | `<button>` and `<Link>` that look like buttons | make a `div` clickable |

There is no shared `Button`, `Badge`, `Table`, `Card`, `Toast`, `Textarea`, `Checkbox` or `Switch` component. Do not copy the Figma Tailwind markup.

- Need a new shared component or class: tell Vy first.
- Before changing `Layout`, `StudioHeader`, `tokens.css`, any `styles/*.css`, `auth/roles.js`, `AsyncView`, `Field`, `Modal` or anything else other screens use: tell Yến and Hằng first.
- A change to a token value (9.2), moving `.page-head`, `.avatar` or `.modal` into a shared stylesheet, or adding a badge, is its own PR with the three of us agreeing.
- No new dependency, and no dependency in the same change as a feature (`AGENTS.md` §2).

### 9.5 Words on the screen

- Screen text is Vietnamese and follows the Figma wording where the contract and the PO decisions allow it. Status names are exactly the strings in `AGENTS.md` §1.
- The Figma guidelines forbid joining pieces of text on one line with `·`, `•`, `|`, `/` or `–` (for example "Kỷ yếu · 2026"). Use two lines (main text, then a smaller line), `Label: value`, separate chips, or a sentence with commas. Time ranges (13:00–14:00) and dates are not affected. This is the Figma file's own rule; follow it on new screens.
- Do not build what the Figma file shows and the contract or the PO decisions do not allow (for F11: status, edit, lock, invitation, day-by-day hours, reminder channels). Add a line to §7 *Not done* that names the Figma element and the reason.
- Things in the Figma export that only serve the prototype are not copied: `?state=` URLs, the internal `__trang-thai` page and hash routes (the app uses `BrowserRouter` and the mock modes), and the Google Fonts import.

### 9.6 Checking a screen before the PR

Done means `AGENTS.md` §10, which asks for these checks in Chrome. Write in the PR and in `AI-LOG.md` which of them a person did and which the assistant ran.

1. 360, 768 and 1280 px: no sideways scroll, nothing cut off on the right, no fixed width on a layout box, nothing hidden with `overflow` on `html`, `body` or a wrapper.
2. Mock modes `slow`, `error` and `empty` (`?mode=` or `MOCK_MODE`): the right state each time, and **Thử lại** works after the error.
3. Keyboard only: Tab order follows the reading order; every button, link and field can be reached and used; Esc closes a dialog and focus goes back to the button that opened it; the focus ring is visible.
4. Accessibility pane: one `<h1>`, no skipped level, `header`, `nav`, `main` and `footer` landmarks, a label for every input, `alt` on every image.
5. Forms: an empty submit shows one message per field, the API message appears next to its field, the submit button is disabled while the request runs, and a second click sends nothing.
6. Contrast of any new text and button colour is at least 4.5:1; targets are at least 44 px; text is easy to read, not cut off or overlapping, also with the browser text enlarged to 200 %.
7. The wrong role sees the no-access screen and no request is sent; a signed-out user goes to `/dang-nhap?next=<path>` and comes back.


## A1 integration review — 29 November 2026

Built preview route: `/admin/hoi-thoai?conversationId=conv-linh-1024`. Use Thảo (`thao@gradstudio.test`, `demo1234`). Fresh mock plus the accepted thread creates GS-1024 once. The pending thread starts with the 09:00 clash and locks booking creation.

Verification is recorded in `checks/a1-integration/README.md`; matching-state prototype comparisons are in `screenshots/a1-integration/`. A1 still uses the existing Admin API contracts and the approved temporary staff account ID fields. (Replaced on 1 December 2026 by the lists of the resources endpoint; see the A1 walkthrough and `checks/a1-availability/README.md`.)

PR #22 integration requires Vy to merge main after #17 and transfer both Superadmin links into StudioHeader. Set ROLE_HOME to /he-thong/tai-khoan, remove the extra Superadmin home menu item and keep Tài khoản Admin and Cài đặt. Check brand and footer destinations, active links, direct routes, signing out and keyboard/mobile navigation at 360/768/1280. Verify that the S2 save bar and its html/body bottom spacing leave StudioFooter and focused fields visible, including at 200% text size.

A2 currently supplies the same Layout with one additional Admin link, /admin/booking. Retain that link when integrating A2 and keep the StudioHeader key, Outlet, sign-out handler and StudioFooter. The A2 route is pending on its own branch and is absent from this build.

## A2 booking display data

A2 reads `resourceDetails` and `progress` from the Admin booking contract (`docs/api/bookings-admin.md`). Resource names resolve by the keys of each milestone; the line under the booking status uses the shoot and edit job states and `editing.done`/`editing.total`, and the appointment date does not mark a job as done. The summary tiles count by the API's data, never by the date of the appointment or of the machine: *Sắp chụp* is a `Đã đặt lịch` booking whose `progress.shootStatus` is not `Hoàn thành`, *Đã chụp, đang xử lý ảnh* is a `Đã đặt lịch` booking whose `progress.shootStatus` is `Hoàn thành`, and *Chờ cọc 30%* is that status. Pressing a tile applies the same rule (`client/src/pages/admin/bookingTiles.js`) with the other filters cleared, so the number and the rows agree; `mock/test/booking-tiles.test.mjs` covers it. Photo metadata can be `null`. The future staff and photo handlers must keep these fields in step with their own records.


## Internal editing-link handoff — 2 December 2026

The existing staff editing route, /staff/cong-viec/:jobId, now requires an HTTPS URL in *Link ảnh đã chỉnh* when reporting via its form. It submits the candidate to the existing POST /api/staff/jobs/{jobId}/editing/report with the displayed version. A completed legacy job without a candidate can add one. The field retains its draft after errors and is read-only while sending; server locks still apply. PO26 whole-job transitions and version-only legacy report callers remain supported, so completion without a candidate is possible through the existing API and is shown honestly as not yet handed off.

Admin sees *Link do nhân viên bàn giao* and *Mở link kiểm tra* in *Ảnh và file cuối* on /admin/booking/:code. The delivery field automatically prefers the published finalFileUrl, then the received editingHandoff.url. A manual draft, including a cleared field or a failed submission, is preserved and scoped to its booking. Without a candidate the card says *Nhân viên chưa bàn giao link ảnh* and still accepts a manually entered link. Only *Gắn link cho khách* (or *Thay link cho khách*) publishes through the existing PUT /api/admin/bookings/{code}/final-link after full payment and edit completion (PO29); automatic prefill sends no write. Customer booking and gallery responses omit the internal candidate; they read finalFileUrl only after Admin publishes it. There is no new route, notification kind, file upload or dependency. The existing editingCompleted bell event opens the booking. Reopening editing clears the obsolete candidate; a final link locks further handoffs.

Manual check: use an already shot booking such as GS-1020; as Linh save up to ten photos and pay the remaining amount, then as Tuấn finish the edit job and submit its link. As Thảo open the same booking and check the prefilled candidate; before publishing, Linh still has no final link. Confirm *Gắn link cho khách*, reload Linh's *Nhận ảnh* page and use its receipt action. Check invalid URLs, another staff member, an old completed job, failed submission and retry. The local preview prepared through those APIs is test setup, not a product demo control.

## Rules moved from AGENTS.md: product, stack, layout, contract and front end

Moved here word for word from `AGENTS.md` on 20 December 2026, when the rules file was cut to a two-minute read for PA#5 (see `HARNESS.md`, *Rules file timeline*). A reference to "AGENTS.md §n" in an older document means the section of the same number below.

### Former AGENTS.md §1. What we are building

GradStudio: one photo studio's website that ties every step to **one booking from start to finish** — customer asks → admin checks clashes and agrees a time in chat → booking `Chờ cọc 30%` → deposit through a test gateway → `Đã đặt lịch` → shoot → previews → customer picks photos → pays 70% → `Nhận ảnh` → `Hoàn thành`.

Four roles: `customer`, `staff`, `admin`, `superadmin`. The superadmin never handles bookings.

The scored features are F1–F11 in the table *The features of GradStudio you must implement* of the course [milestones file](<docs/requires/Final project — milestones, features and rubrics (CQ2024-31).md>); `docs/team/YEU-CAU.md` §2 is a Vietnamese summary. Do not build anything on the brief's *Not building* list (marketplace, crawling, Zalo/Facebook sync, SMS, native apps, multiple branches, AI photo editing, face recognition).

#### The story every seed, mock and demo tells (GS-1024)

Linh asks for a graduation shoot with make-up on Saturday 24/10/2026 at 09:00. Make-up artist **Mai is busy 08:00–12:00**, so the studio proposes **make-up 13:00–14:00 with Mai, shoot 14:00–16:00 with Tuấn in Phòng B**. Linh agrees in chat. Admin **Thảo** creates booking **GS-1024**: package **Gói Tốt nghiệp Premium** (2 hours, 30 edited photos), shoot type **Tốt nghiệp cá nhân**, price **1.800.000đ**, deposit **540.000đ**, remaining **1.260.000đ**.

#### Status names — use exactly these strings

- Conversation: `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`
- Booking: `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành` (plus `Đã hủy` for a cancelled booking)

#### Domain rules that are easy to get wrong

- A booking in `Chờ cọc 30%` **does not hold the slot**. Only a successful deposit **plus a fresh resource re-check** moves it to `Đã đặt lịch`.
- `Tạo booking` stays disabled until the customer has agreed in chat, and the screen says why.
- A clash is explained **in words** (who/what is busy, from when to when) and offers a free time; never by colour alone.
- Time ranges are half-open: `[start, end)`. 12:00–13:00 does not clash with 08:00–12:00.
- The customer may choose at most the package's photo count (30 for GS-1024).
- Reminders go out by e-mail **and** in the account, the configured number of hours (default 24) before the **earliest** milestone (13:00 make-up for GS-1024).
- Money is an integer number of đồng. Deposit = 30% of price, rounded to the nearest 1.000đ; remaining = price − deposit.

### Former AGENTS.md §2. Stack — do not add to it without asking the team

| Part | Choice |
| --- | --- |
| Front end | React 19 + Vite, `react-router`, plain CSS with custom properties (no CSS framework, no UI kit) |
| Mock API | `mock/server.mjs` — **Node built-in modules only** (`node:http`, `node:fs`, `node:url`…). No npm packages |
| Back end (PA#4) | Node 22+, Express, PostgreSQL (reached only through `DATABASE_URL`), `jsonwebtoken`, `bcryptjs` |
| Tests | `node:test` + `node:assert` (server); add a test runner for the client only if the team agrees |
| Gates | Prettier, ESLint, GitHub Actions (`.github/workflows/ci.yml`), `contract-check` from the PA#3 assignment |

Ports: the API (mock, then Express) listens on the port in `PORT`, **3001 by default** (the PA#3 rubric fixes this). Vite dev runs on 5173; `client/vite.config.js` forwards `/api` to `http://localhost:3001` in **both** `server.proxy` and `preview.proxy`, so `npm run dev` and `npx vite preview` both reach it. The front end only ever calls relative URLs under `/api` (never `http://localhost:3001/…`), so swapping the mock for Express changes nothing in `client/`.

Router: React Router with `BrowserRouter`. No other JavaScript framework (no Next.js, no Remix framework mode). No form library unless the team approves one.

**Never add a dependency** (npm package, CDN script, font service) in the same change as a feature. Propose it, wait for a team member to approve, then add it in its own commit and note it in `AI-LOG.md`.

### Former AGENTS.md §3. Repository layout

```
AGENTS.md  CLAUDE.md  README.md
brief.md  AI-LOG.md  SELF_ASSESSMENT_REPORT.md  HARNESS.md  FRONTEND.md  BACKEND.md
client/            React app (Vite). Built output client/dist/ is handed in for PA#3
mock/              server.mjs + data/*.json — the PA#3 mock, Node built-ins only
server/            Express app (PA#4): src/routes → controllers → services → repositories; db/ schema + seed; test/
docs/api/          The API contract — one file per resource, examples fenced as ```http
docs/design/       Data model, screen specs, Figma links
docs/team/         Internal notes in Vietnamese (plan, requirement summary, setup guide)
checks/            W3C results, gate output, CI screenshots
screenshots/       <page>-360.png, <page>-768.png, <page>-1280.png
docs/pa1/ docs/pa2/  Archived PA#1 proposal and PA#2 static prototype — read-only, do not edit
docs/requires/     The course brief and the milestone rubrics — read-only
```

Put new code where this layout says. Do not create new top-level folders. This repository continues the PA#2 one, so the PA#2 `brief.md`, `AGENTS.md` and self-assessment stay in the history; the PA#2 pages live in `docs/pa2/` and are not part of the app.

### Former AGENTS.md §4. Contract first

1. A new or changed endpoint is written in `docs/api/<resource>.md` **and committed before** any client or server code that calls it.
2. Every endpoint section has: method + path, who may call it (role), request body, success response, every error response, and at least one example request **and** response in a ` ```http ` block.
3. **One error shape** everywhere:

   ```json
   { "error": { "code": "SLOT_CLASH", "message": "Mai bận 08:00–12:00", "details": {} } }
   ```

   `code` is UPPER_SNAKE_CASE and listed in `docs/api/README.md`. `message` is Vietnamese and safe to show to the user.
4. The mock and, later, the Express server must answer every example exactly as written. If code and contract disagree, fix the code, or change the contract in its own commit first.
5. `docs/api/README.md` has the base path `/api`, the header `Authorization: Bearer <token>`, the error shape, the status codes, and **a table of every endpoint**: method, path, roles, file.
6. Examples: a request block followed by its answer block, both ` ```http `. A request that needs a token writes `Authorization: Bearer {{token:linh}}`, with a name from the *Demo accounts* table in `FRONTEND.md`. `…` stands for any value, object, list, or trailing items. The examples are sent to **one freshly started mock** in this order: `README.md`, then the other files alphabetically, each top to bottom — write them so they work in that order (number the files, `01-auth.md`, if the flow needs it).
7. Each resource file ends with a `## Changes` section. Once front-end code calls an endpoint, every later change to it gets a line there: date, what changed, why.

#### The mock (`mock/server.mjs`)

- `node mock/server.mjs` with **Node built-in modules only** — it must run with no `npm install`.
- Starts from `mock/data/`, keeps every change in memory, starts over on restart. The data tells the GS-1024 story and can show every state the flow needs (the 09:00 clash, a failed payment, a booking with photos to choose).
- `MOCK_MODE`: `normal` (answers after ~150 ms), `slow` (after 2 s), `error` (`500` with our error shape for **every request except sign-in**), `empty` (every list in an answer is `[]`, including lists inside objects; a single object still answers). `?mode=` may override it per request for manual tests.
- Sign-in returns a token that still works after a restart (`token-<user id>`); every other request reads it to know who is asking.
- Prints one line per request: method, path, status.

### Former AGENTS.md §5. Front-end rules

- Mobile first. Usable at **360, 768 and 1280 px** with no horizontal scroll. No fixed widths on layout boxes; images get `max-width: 100%`. Never hide overflow on `html`, `body` or a wrapper to fake it.
- Breakpoints: `48rem` (768 px) and `80rem` (1280 px), `min-width` media queries only.
- Spacing only from the scale in `client/src/styles/tokens.css` (`--space-1` … `--space-8`). No magic numbers, no `!important`.
- Type follows the Figma file. The team sets no minimum text size. Text must stay easy to read, never cut off or overlapping, and every screen must still work when the browser text is enlarged to 200 %. Text and buttons ≥ 4.5:1 contrast. Stand-alone buttons and links ≥ 44 px tall. (Vy's decision of 29/11/2026, which replaces the earlier 16 px rule of the team; recorded in `AI-LOG.md`.)
- Semantics: `header`, `nav`, `main`, `footer` landmarks; exactly one `<h1>` per screen; no skipped heading levels; `<button>` for actions, router `<Link>` for navigation; every input has a visible `<label>`; every `<img>` has `alt`. No `div` with `onClick`.
- No link to `#`, no demo controls (`Màn 1/2/3`, `Đặt lại demo`, `Mô phỏng…`), no photos of real people without a named licence.
- Never join pieces of text on one line with a middle dot (`·`) or a similar separator (`•`, `|`, `/`, `–`), e.g. `Kỷ yếu · 2026`, `Makeup · 2 giờ chụp · 30 ảnh chỉnh`, `Thảo · Admin`. Use one of:
  - two lines: the main text, then a smaller, muted secondary line below it;
  - `Label: value`, e.g. `Thời lượng: 2 giờ`;
  - separate chips or badges, one fact each;
  - a normal sentence with commas, e.g. `Makeup, 2 giờ chụp và 30 ảnh chỉnh`.

  Time ranges (`13:00–14:00`) and dates (`24/10/2026`) are not joined text. The rule covers screen text, seed and mock data, and e-mail content.
- **All data comes from the API** through `client/src/api/`. No hard-coded bookings, packages or users in components.
- **Call only endpoints that are in `docs/api/`.** If a screen needs one that is missing, **stop and say so** — do not invent it, and do not add it to the mock yourself. A screen task never edits `docs/api/` or `mock/`; the human reads `git diff -- docs/api mock` after every request.
- Every screen that loads data shows three states through the shared component: loading, error with a **Thử lại** (Retry) button that reloads without a page reload, and empty. One request per thing loaded — no repeated requests while waiting.
- Forms: check what the contract requires before sending; after the first try show one message per field next to it, tied with `aria-describedby`; show a `400`'s field messages on the matching fields; keep what the user typed after an error; the submit button cannot send twice while a request is out. The preview upload refuses a wrong type or too large a file before sending, using the contract's limits.
- After an action (send a message, create a booking) the screen updates from the API's answer, without a page reload.
- The signed-in user and token live in one context, read through a hook; sign-out clears them; every request after sign-in sends `Authorization: Bearer`.
- Every route opens directly and after a reload, showing the current state from the API. An unknown path shows a not-found screen. A route that only makes sense after a step (the test payment page, after G7) shows a message, not a blank screen, when opened too early.
- A protected route sends a signed-out user to `/dang-nhap?next=<path>` and back after sign-in. A user of the wrong role sees a "no access" screen, never another role's data. Changing role is signing out and in again, never a link.
- Payment goes to a test-gateway route inside the app, labelled plainly as a test payment, offering success and failure; keep the redirect and result handling a real gateway would need.
- Screen text may be Vietnamese. Code identifiers, comments and documents are English.
