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
| `/` | anyone | G1 (K1) | `GET /api/catalogue` (services, packages for the card links, reviews); the rest of the page is decoration from `client/src/assets/home/` |
| `/goi` | anyone | G1 (K2) | `GET /api/catalogue` |
| `/goi/:packageId` (for example `/goi/pkg-tot-nghiep-premium`; an unknown ID shows *Không tìm thấy gói*) | anyone | G1 (K3) | `GET /api/catalogue/packages/{packageId}` |
| `/chat` (list and *Nhắn studio*; `?conversationId=…` opens one thread, an empty value is the list, an ID the contract refuses sends no request) | customer | G3 (K5), G5 customer side (F6) | `GET /api/conversations`, `GET /api/conversations/{conversationId}` (on opening a thread, on *Tải tin mới*, and after a `404`/`409` answer to a proposal), `POST /api/conversations/messages` (`kind: text`; without `conversationId` from *Nhắn studio*, with the thread's ID inside a thread), `POST /api/conversations/{conversationId}/proposal-answers` (*Đồng ý*, *Từ chối*) |
| `/yeu-cau` (optional `?packageId=…` from K3, `?conversationId=…` from a thread) | customer | G3 (K6) | `GET /api/catalogue` (the layout's), `POST /api/conversations/messages` (`kind: bookingRequest`) |
| `/lich-chup` (`/khach-hang` redirects here) | customer | G7 (K7), F7 | `GET /api/bookings`; `POST /api/payments` for a new deposit, then the API's `redirectUrl` |
| `/lich-chup/:code` | customer, booking owner | G7–G10 (K8), F7 | `GET /api/bookings/{code}`, `GET /api/reminders`, `GET /api/bookings/{code}/gallery`; `POST /api/payments` when eligible |
| `/thanh-toan-thu/:id?` | customer, payment owner | G7/G9 (K9), F7 | `GET /api/payments/{id}`, booking/reminders/gallery reads; `POST /api/payments/{id}/result` with the chosen test outcome |
| `/ket-qua-thanh-toan/:id?` | customer, payment owner | G7/G9 (K9 return), F7 | Payment, booking, reminders and gallery GETs only; refresh never replays a result POST |
| `/thong-bao` | customer | G7 (K10), F7 | `GET /api/reminders` |
| `/chon-anh/:code` (for example `/chon-anh/GS-1020`; a code that is not `GS-<digits>` shows *Không tìm thấy booking này* and sends no request) | customer, owner of the booking | G8 (K11) | `GET /api/bookings/{code}/gallery`, `GET /api/previews/{photoId}` (each photo once, with the Bearer header, as an object URL), `PUT /api/bookings/{code}/selection` (*Lưu lựa chọn*); `POST /api/payments` (*Thanh toán 70%*), then its `redirectUrl` |
| `/nhan-anh/:code` (for example `/nhan-anh/GS-1020`; same code rule) | customer, owner of the booking | G9–G10 (K12) | `GET /api/bookings/{code}/gallery`, `POST /api/bookings/{code}/receive` (*Nhận ảnh*) |
| `/admin/hoi-thoai` (optional `?conversationId=…`) | admin | A1, G4–G6 | `GET /api/admin/conversations`, `GET /api/admin/conversations/{conversationId}`, `POST /api/admin/conversations/{conversationId}/messages` and `/proposals`, `POST /api/availability/check`, `POST /api/admin/bookings` |
| `/staff/viec-cua-toi` (`/nhan-vien` redirects here) | staff | N1, G8, F8 | `GET /api/staff/jobs` (assigned jobs only; day/week filtering is local) |
| `/staff/anh` | staff | F8 photo-work navigation | `GET /api/staff/jobs`; own shoot jobs link to N3, own edit jobs to N2; no customer-gallery read |
| `/staff/cong-viec/:jobId` | staff, job assignee | N2, G8–G9, F8 | `GET /api/staff/jobs/{jobId}`, `PATCH /api/staff/jobs/{jobId}`; edit jobs use `PATCH /api/staff/jobs/{jobId}/editing`, `POST /api/staff/jobs/{jobId}/editing/report` and private `GET /api/previews/{photoId}` with Bearer auth |
| `/staff/anh-xem-truoc/:jobId` | staff, shoot-job assignee | N3, G8, F8 | `GET /api/staff/jobs/{jobId}`, `POST /api/staff/jobs/{jobId}/photos` (one real file), `GET /api/previews/{photoId}` with Bearer auth |
| `/he-thong` | superadmin | G11 | none (goes on to `/he-thong/tai-khoan`, the home of the Superadmin) |
| `/he-thong/tai-khoan` | superadmin | S1, G11 | `GET /api/admin/accounts`, `POST /api/admin/accounts` |
| `/he-thong/cai-dat` | superadmin | S2, G11 | `GET /api/admin/settings`, `PUT /api/admin/settings` |

**Admin notification bell.** Not a route: for the `admin` role the shared header (`<Layout />`: `/admin/hoi-thoai`, `/quan-tri`, `/dang-nhap` and the not-found screen) has the *Thông báo* popover, which calls `GET /api/admin/notifications` each time it is opened and never otherwise; opening it again while an answer is still out sends no second request. A notification with a `conversationId` links to `/admin/hoi-thoai?conversationId=…`; the others are text. To see the states, sign in as Thảo on a `normal` mock, then restart the mock with `MOCK_MODE=slow|error|empty` and open the bell without reloading the page; after `error`, restart it in `normal` and press *Thử lại*.

**F1 walkthrough.** Start the mock and `npx vite preview`, open `http://localhost:4173/`, `/goi` and the three packages (`/goi/pkg-ky-yeu`, `/goi/pkg-tot-nghiep-premium`, `/goi/pkg-chan-dung-cv`). The three public routes use the prototype's header and footer (`<PublicLayout />` in `App.jsx`, `client/src/components/public/`): the header floats transparent over the hero on `/` and turns cream after 40 px of scroll, below 80rem the links are in a drawer (the export keeps its menu button below 1024 px), and if the catalogue fails the footer has its own *Thử lại*; from a package, *Tất cả gói* and *Xem các gói khác* return to the list where it was left (or to that package's card when the package was opened directly); signed in, the navigation and footer link to the role's home (`Trang của tôi` for Linh), and *Đăng nhập* from `/goi` or `/goi/:packageId` comes back to that page through `?next=`. The gallery autoplay has a pause button; the hero has no visible one: its slides wait while a dot has focus, and a pause button appears only when it gets keyboard focus (Tab past *Tất cả gói và giá*); the polaroids of *Cả lớp, một khung hình* load `matter-js` only when the block comes near the screen. What differs from the prototype and why: `client/src/assets/home/README.md`, *F1 implementation*.

**F3 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Linh and open **Tin nhắn** (header, menu drawer or footer), or `/chat` directly (signed out, the guard asks for sign-in and comes back to the same path and query). The screen follows the approved export (`ChatPage.tsx`): from 80rem a list on the left (*Trò chuyện (n)*, *+ Mới*, *«* to collapse it, groups *Đang mở* and *Đã hoàn thành* from each thread's `status`, the open thread marked) and a wide chat on the right (header with *Tải tin mới* and *Chi tiết*, messages that scroll inside, the box at the bottom); under 80rem the list and the chat are two screens (*←* goes back to the list, the chat header and the box stick to the top and bottom of the page). A row shows the package name, then one short line on where the thread stands from the summary's own fields (*Cuộc trò chuyện đã hoàn thành*, *Booking GS-1024 đã được tạo*, *Đang chờ bạn trả lời đề xuất*, *Bạn đã đồng ý đề xuất*, *Bạn đã từ chối đề xuất* or *Chưa có đề xuất lịch*; the proposal's day stays on its card and in *Chi tiết*), a dot while a proposal waits for her, then the status and the booking code; the summary has no last message or time, so none is shown and no thread is loaded to fill them. *Chi tiết* opens a drawer (a modal bottom sheet under 80rem, a panel over the chat from 80rem with the covered chat inert), closed by its button or Esc, focus back on *Chi tiết*. On `/chat` from 80rem, and after *+ Mới* on a phone (Back returns to the list), *Nhắn studio* sends a text without `conversationId`: the server picks the thread (an open thread, else the not-`Hoàn thành` thread with the latest message, else a new one; on the fresh seed `conv-linh-1024`, PO 17's seed exception), the URL becomes `/chat?conversationId=conv-linh-1024` (replaced, not pushed) and a line says where the message went. In a thread, Enter sends and Shift+Enter adds a line; Enter while an input method composes is left to it. As Thảo, read and answer in `/admin/hoi-thoai?conversationId=conv-linh-1024`; back as Linh, press *Tải tin mới* (no page reload). In `conv-linh-pending`, the proposal card has *Đồng ý* and *Từ chối* (`POST …/proposal-answers` with its `proposalId`): both wait while one is out, the card and the thread change from the answer only, and acceptance says it is not a booking yet. If Thảo replaced the proposal or it was answered elsewhere, the `409` message stays on the card and the thread is read again. A thread with a booking or `Hoàn thành` has no answer buttons. A `Hoàn thành` thread is read only: with an open thread in the list (no booking, not `Hoàn thành`, the first in the API's order) it offers *Tiếp tục* there and *Gửi yêu cầu đặt lịch*; without one, its box sends with the finished thread's ID, the server puts the text in the open thread or a new one, and the chat moves there. *Gửi yêu cầu đặt lịch* (under the box and in *Chi tiết*, also in a booked thread) opens the existing form with `?conversationId=` (and `packageId` when the thread has one); the chat then opens the thread the server answered with, with a line saying why: from booked `conv-linh-1024`, `conv-linh-pending`. From a package (`/goi/pkg-ky-yeu`), *Gửi yêu cầu đặt lịch* preselects it and keeps it through sign-in; *Chat với studio* opens `/chat` without a package. Mock modes: `MOCK_MODE=slow|error|empty`, or `?mode=` per request. Answers that come late: an answer acts on the screen only where it was sent from; after a move to another thread, Back, leaving the page or signing out (also the same person signing in again, which starts the screen afresh) it opens nothing, writes no notice and hands nothing over. A thread orders its answers by when each request ran on the page (`freshness.js`): an answer whose request started after another answered is newer, whatever it contains (fewer messages after a mock restart or in `empty` mode included); when a GET and a send or proposal answer overlapped, the send's answer is kept. While reading older messages, *Tải tin mới* does not move the view; opening a thread and the user's own send show the newest message.

**F7 walkthrough.** Sign in as Linh: the role home, public header, menu drawer and footer open *Lịch chụp của tôi* (`/lich-chup`) and *Thông báo* (`/thong-bao`). A booked chat links to its booking; detail links back to that conversation, to photo selection and to receipt, and both gallery screens always link back to detail. K7 filters the returned statuses and shows the agreed schedule, resource names, package snapshot and money. K8 reads booking, reminders and gallery together: actual job statuses and saved selection drive progress, every payment attempt remains visible, and eligibility for the 70% comes from the gallery's `canPayRemaining`. Resume a pending attempt or create a new one; the server supplies the amount and redirect path. K9 explicitly says this is a test with no real money or card input. Its success/failure buttons send one result while both are disabled. The return page re-reads payment, booking, reminders and gallery; a reload only reads. A retained deposit after `SLOT_CLASH` is shown as paid with the booking still waiting, explains that no slot is held and offers chat instead of another deposit. An already-paid part cannot be paid again through another pending attempt. Failure keeps the attempt in history; a new attempt starts from the booking. Missing/malformed IDs send no F7 data request; unknown/foreign IDs show the API message. Signed-out visits return after sign-in; wrong roles see no access without F7 data requests. K10 shows the stored send time, channels and e-mail status, including *Gửi lỗi*, with a booking link. All data screens use loading, error with *Thử lại* and empty through `AsyncView`; use `MOCK_MODE=slow|error|empty` for these states.

**F9 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Linh and open `/chon-anh/GS-1020` directly (signed out, the guard asks for sign-in and comes back; Thảo or a staff member sees *Bạn không có quyền xem trang này* and no request is sent). The K11 and K12 routes include the booking code and can now be opened from F7 detail; both have a persistent booking backlink. GS-1020 has 12 previews, a limit of 10 and no saved choice on the fresh seed. Tick photos: the count and *Có thay đổi chưa lưu* change on the screen only; *Lưu lựa chọn* sends the whole draft once (the photos are locked and the button busy until the answer), and *Đã lưu n ảnh lúc …* comes from the answer. A failed save keeps every ticked photo and shows the contract's message (per photo for `photoIds[n]`, the limit for `422`, the sentence for `409` and `500`); a `409` also reads the gallery again, and if it is now locked or read-only the screen shows the saved choice and says that the unsaved change was not kept. Each preview is fetched with `Authorization: Bearer` when its frame comes near the screen and shown from an object URL; ticking, saving or reloading the gallery fetches none again, a failed photo has its own *Thử lại*, and leaving the page, opening another booking or signing out aborts the requests and revokes every URL. An answer that arrives after such a change is dropped. *Thanh toán 70%* follows `canPayRemaining` and `payRemainingNotice`, waits for a saved draft and now uses F7 to create the real mock payment and follow its `redirectUrl`. `/nhan-anh/GS-1020` shows the steps and one card from the gallery: before the 70%, paid with the edit job *Chưa bắt đầu*, *Đang làm* or *Hoàn thành*, the final link (*Mở link ảnh* opens the link the API gave in a new tab), and after *Nhận ảnh* the booking *Hoàn thành*. *Nhận ảnh* changes the status and runs the glitter only after the `200`; an error keeps the real status and the button. Staff job completion, preview upload and the final link still need the staff/Admin endpoints (or their screens when available); these are test setup, not customer controls. Other states: `/chon-anh/GS-1022` (An's booking) answers *Bạn không có quyền thực hiện thao tác này.*, `/chon-anh/GS-9999` *Không tìm thấy booking này.*, both with *Thử lại*; `MOCK_MODE=slow` shows the photo skeleton, `error` the message and *Thử lại*, `empty` *Chưa có ảnh xem trước* with no placeholder photos.

**A1 walkthrough.** Sign in as Thảo and open **Hội thoại**. Use `conv-linh-pending` to check the requested 09:00 shoot on 24 October, read the clash, and send the suggested afternoon milestones into that thread. **Cập nhật phản hồi** reads the current proposal decision from the API. On a fresh mock, open `conv-linh-1024` for Linh’s accepted offer. Enter `u-mai` for makeup and `u-tuan` for both shoot and edit. Creation displays the booking code returned by the server.

**Temporary staff assignment entry (27 November).** Yến approved typing the three staff account IDs while Vy’s resource list is pending. When Vy publishes the resource contract and its staff-account mapping, replace these inputs with selectors populated from that API. Existing offers provide package IDs, resource keys and milestone durations for availability checks. Customer acceptance and refusal belong to the customer chat.

**F11 walkthrough.** Sign in as `superadmin@gradstudio.test`: you land on **Tài khoản Admin** (S1), which lists the Admin accounts, Thảo first. **Tạo Admin** opens a dialog (Esc or Hủy closes it, focus goes back to the button). Try `thao@gradstudio.test` to see the API's duplicate e-mail message on the e-mail field, then `phuong@gradstudio.test` with `demo1234`: the dialog closes, the list is read again, and Phương can then sign in as an Admin. **Cài đặt** (S2) shows the opening hours and the reminder lead time in two cards; change a value and the bar **Có thay đổi chưa lưu** appears with **Hủy** and **Lưu**; save, then reload the page to see the value kept (the mock keeps it in memory until it restarts). An Admin, a staff member or a customer who opens these routes sees the no-access screen, and the API itself answers `403`. In mock `empty` mode S1 says there is no Admin account and keeps its **Tạo Admin** button; a single object such as the settings is not emptied by the mock, so S2 still shows its form.

**F8 walkthrough.** Sign in as Mai or Tuấn: *Việc của tôi* in the header/footer now opens N1, `/staff/viec-cua-toi`. The list uses only assigned jobs from the staff API. N1 initially selects the nearest upcoming unfinished assignment using the Vietnam date; if all such work is in the past, it opens the latest unfinished day, then falls back to non-cancelled history (or today for undated work); *Ngày*/*Tuần*, the seven-day strip and previous/next week buttons filter that same answer without another endpoint. Undated edit work stays in *Việc ảnh*. The job link uses the actual `jobId` (for example `/staff/cong-viec/job-GS-1024-makeup` for Mai, `/staff/cong-viec/job-GS-1024-shoot` for Tuấn); N2 shows booking, customer display name, agreed milestone/rooms, package/extras and the job's real status. The status form offers only `allowedStatuses`, honours `readOnly` and says the API's `notice`; a successful PATCH reads the detail again. The step bar marks only the actual current status, without inventing a history of completed steps. Edit jobs show `selection.savedAt`, `locked` and `selectedPhotos` in saved order, also when read-only. No staff screen reads the customer's booking or gallery endpoint.

From a shoot job, *Ảnh xem trước* opens N3, `/staff/anh-xem-truoc/job-GS-1024-shoot`. It reads `previews.canUpload` and `notice`, checks one selected file's size and JPEG/PNG first-byte signature in the browser, then sends the real `File` in the multipart `photo` field. Exactly 2 MiB is accepted; an empty file, a wrong signature or a larger file sends nothing. A filename or declared MIME type does not decide the content type. The input and submit lock while validating/sending; the photo list is read again after the server's 201 rather than appended optimistically. Field errors stay beside the file control, a server rejection keeps the selected file, and a 409 or uncertain network/server error re-reads eligibility. No automatic upload retry. Private images are fetched with Bearer auth and displayed as object URLs; no token appears in a URL. A broken/failing image has its own *Thử lại ảnh* action. N3 links back to N2, and both link to N1; all routes open directly and preserve `next` through sign-in. Wrong roles send no staff data request; foreign/unknown jobs show the API error with Retry, as AGENTS requires; a foreign-job 403 also explains the assignment restriction and offers a link to the caller's own list. Malformed IDs show a useful message without a staff request. `slow`, `error`/Retry and `empty` follow `AsyncView`; empty list mode clears the jobs/photos/allowed statuses while keeping single detail objects as the contract defines. Test setup and evidence are in `checks/f8-ui/README.md`.

**F8 editing walkthrough.** Sign in as Tuấn and open an assigned *Chỉnh ảnh* card in *Việc ảnh*. The Photos tab stays active. GS-1020 starts with no saved customer choice and no remaining payment; GS-1022 is a paid legacy example with a saved choice and completed photos, but no fabricated completion report. For editable work, cycle a photo's status, filter the cards, select unfinished photos and mark the selection done. Notes and optional deadlines use a dialog. After the last photo is done, explicitly report to Admin; the Admin bell shows the real completion. Reopening a photo before the final link removes that report. A stale version returns an API error and reloads progress, retaining a note draft until *Tải giá trị mới nhất* is chosen. Detailed verification and differences from the prototype: [checks/f8-ui/detailed-editing](checks/f8-ui/detailed-editing/README.md).

## 5. Product owner decisions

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

## 6. Libraries

| Library | Why |
| --- | --- |
| React 19 + Vite | Required by the rubric |
| React Router | Routing with `BrowserRouter`; required by the rubric |
| Plain CSS with custom properties | No CSS framework: the team kept the PA#2 tokens and breakpoints |
| matter-js 0.20.0 (MIT) | 2D physics for the F1 home block *Cả lớp, một khung hình* (`YearbookGravity` in the prototype): falling, colliding and dragged polaroids. Approved by Hằng on 2026-11-28 under `AGENTS.md` §2 and added on its own. Used by `components/catalogue/YearbookGravity.jsx`, imported lazily into its own chunk |

## 7. Not done

- **F11, S1:** the Figma file also shows status badges, job title and phone number, last sign-in, search and filters, paging, edit, lock, a reset-password link, and an invitation by e-mail instead of a password. None of it is in `docs/api/admin.md`, and PO decision 1 says there is no edit and no delete and that locking is optional and not graded. S1 shows the name, the e-mail and the creation date, and creates an Admin with a password, as the contract says.
- **F11, S2:** the Figma file also sets opening hours for each day of the week, a time window and the channels of the reminder, picks the lead time from a list, shows an example reminder for GS-1024 and who last changed the settings. The contract has one pair of times for weekdays, one for the weekend, and one lead time of 1 to 168 hours (PO decisions 22 and 31). The example would need booking data, which the Superadmin cannot read.
- **F11, both:** no icons, and the confirmation of a save is a message in the page, not a toast. The time fields follow the language of the browser: an English browser shows 12-hour times, the value sent is always 24-hour `HH:MM`.

- F3 and the customer side of F6 (`/chat`, `/yeu-cau`), what the approved export shows and the screen does not, and why:
  - *Tư vấn viên: Thảo*, the author name over studio messages and the staff and room names of a proposal (*với Mai*, *Phòng B*): a message has only `senderId`, and a milestone's `resources` are keys (`staff:mai`) with no customer endpoint for names (Vy's planned `GET /api/availability/resources` is for Admin). Studio messages are signed *Studio*; the chat header says *Studio GradStudio*; names appear where the studio's own text writes them.
  - A last message, its time and an unread mark in the list: the summary has none of them, and no thread is loaded to fill them. The time slot on the right of a row stays empty, a difference Hằng accepted on 28/11/2026 (no contract or mock change asked for it); the row's second line says where the thread stands (finished, booking created, proposal waiting, accepted or declined, no proposal) and its dot marks a proposal waiting for the customer. That line is 16 px instead of the export's 14 px (`AGENTS.md` §5); the package name, weights, paddings, gaps and the selected row follow the export.
  - F7 integration (1 December 2026): booked codes and *Xem booking* now link to booking detail, which reads real booking/payment data. No deposit or booking status is guessed from the chat proposal.
  - *Ảnh chỉnh* in a proposal: shown when the snapshot has `editedPhotos`. Since the F1 and mock base (`b0d7673`, Yến's `editedPhotos` snapshot) every new proposal has it, so the row now appears (30 ảnh for Premium); an older message without it shows no row.
  - *Hôm nay* and *Hôm qua* on the day separators: the day is written as *Thứ Bảy, 24/10/2026* from the message's own date.
  - *+ Mới* opens *Nhắn studio*, not *Cuộc trò chuyện mới*: the server decides the thread (the open one, or a new one), so the screen does not promise a new thread; its text says so. A finished thread offers *Nhắn studio* instead of *Bắt đầu cuộc trò chuyện mới* for the same reason.
  - *Tải tin mới* in the chat header (an icon button with that name under 48rem): the app is not realtime; no typing indicator, automatic reply or timer.
  - Exceptions Hằng decided on 28/11/2026 for the chat only: the message box's label *Tin nhắn cho studio* is visually hidden as in the export (still a `<label for>` of the box), in place of the visible label of `AGENTS.md` §5; the status, booking-code and proposal-state badges use the export's 14/20 px text, padding and dot, in place of the 16 px rule, because they are not interactive. Other forms keep visible labels; other chat text stays 16 px or more and controls 44 px or more.
  - Under the box, *+ Gửi yêu cầu đặt lịch*, the Enter hint and *Gửi* are 16 px instead of the export's 14 px, and the box is 44 px high instead of 46 (padding 8 px on the spacing scale instead of 10). The box's keyboard focus adds a 2 px caramel ring to the export's caramel border.
  - The proposal card's outer border is the export's caramel (`#8e6126`, 1 px), as its booking and request cards, instead of its own `#e2d3bf` (Hằng's request, so the card stands out); its inner rules keep the line colour.
  - Text at 16 px instead of the export's 14 px secondary text, so a row's second line is cut sooner and the drawer title uses a smaller letter spacing to stay on one line (`AGENTS.md` §5). The colours are the export's own (white panels, `#e2d3bf` line, `#6b5e52` muted, `#8e6126` and `#7d5420` browns, its success pair), set for the chat screen only in `customer.css` (Hằng's decision of 28/11/2026); the app tokens of other screens are unchanged.
  - After the shared typography of #32 (`layout.css`: `.field label`, `.field-error` and `.field-hint` at 14/20), the form's field labels and the field errors of the form and the message box stay 16/24, as approved, through `.field.cu-field label` and `.field-error.cu-field-error` in `customer.css`; shared tokens, `base.css` and `layout.css` are unchanged. The 16 px reasons above were written under the earlier 16 px rule of `AGENTS.md` §5; since 29/11/2026 they stand as Hằng's decision for these screens.
  - With the browser text enlarged (200 %), the one-column grids of the form, its price box, the message box and the label and value rows follow the column (`minmax(0, 1fr)`) instead of growing to their widest content; a label and its value go on two lines when they no longer fit side by side; the thread title keeps at least `--cu-heading-min` (5rem) and the header buttons move to a second line; *Gửi* moves under the box when the box would be narrower than `--cu-composer-min` (10rem); the reference price may wrap only after a thousands dot or the slash, as the F1 price card. At 100 % the screens are drawn as before (both minimums are below what the title and the box have at 360 px). The thread title, its second line and the list rows keep their ellipsis; the full topic is in *Chi tiết*.
  - The message box uses the export's `#e2d3bf` border on its cream fill, so its edge against the white panel is light (below 3:1 non-text contrast); the placeholder and the focus border mark it.
  - The *Chi tiết* close button has no permanent round fill (Hằng's request), only on hover, with the usual focus ring. The two long explanations of *Chi tiết* are justified (Hằng's request).
  - The list and the chat sit side by side from 80rem; the export does it from 1024 px. The app's breakpoints are 48rem and 80rem; at 360, 768 and 1280 both show the same layout.
  - Public header: the F7 integration now adds *Lịch chụp của tôi* and *Thông báo* for customers. The customer home and footer use the same routes; other roles keep their existing links.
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
- Admin notification bell (issue #30, `components/AdminNotifications.jsx`), what the export (`src/layouts/RoleLayout.tsx`, `adminNotices` in `src/data/studio.ts`) shows or one might expect and the screen does not, and why:
  - The dot on the bell, its name *Thông báo, n mới*, the line *n thông báo mới* and the dot on each row: `docs/api/notifications-admin.md` has no read or unread state and no unread count.
  - Realtime updates: the contract has none and no polling; the list is read when the bell opens, and again with *Thử lại*.
  - The right-hand drawer: the list stays in the popover of the shared header.
  - A title with a detail line under it: a notification has one sentence (`message`); the line under it is its time (`at`).
  - A notice for a booking request with its package and wished time, and one for a staff member's leave leading to *Tài nguyên*: the contract has no such kinds, the data has no leave and the app has no `/admin/tai-nguyen` route. A new request shows as an unanswered conversation only while its thread is `Chưa trả lời`.
  - A link to the booking (`/admin/booking/:code`): the app has no booking detail route yet, so a notification that only names a booking (payments, previews) is text. One about a proposed time opens its conversation, also when the booking exists.
- *Đăng ký* waits for F2 (Vy).
- The column headings of the public footer (*Dịch vụ*, *Tài khoản*, *Liên hệ*) are 14 px uppercase labels from F1; F3 did not change them.

- F7 (K7–K10): follows the local prototype source for typography, status filters, calendar/timeline, booking/payment cards and reminder layout. Reuses existing tokens and fonts; no new dependencies. The running Figma prototype was not compared side by side in this task.
  - No hard-coded 09:00 rejected slot, address, consultant, due date, amount or progress. Milestones, resources, job statuses and all attempts come from the APIs; a selection is saved only when `selection.savedAt` exists.
  - No prototype unread badges, mark-all-read, non-reminder notification kinds, resend or fake payment timers: the contracts have none. The calendar displays the appointment rather than choosing a date.
  - The gateway offers explicit test success/failure without real banking fields. Pending attempts refresh once at their stored expiry; only the server determines the outcome. A result network error triggers a fresh read rather than assuming the POST failed.
  - Browser checks and remaining limits are recorded in the task's AI-LOG entry; a headless accessibility-tree inspection does not replace a human screen-reader check.

- F8 N1–N3: the layout follow-up compares the running Figma staff prototype at 360/768/1280 px and its local page sources with the production app. N1 uses a greeting and factual date/count summary, top-right day/week controls, compact week cells with accessible assignment counts, a timeline and compact photo-work sidebar. The staff main width/padding and the header's staff-only links/chip are scoped to staff routes/role; other roles keep the shared shell. Contract-driven differences:
  - Edit jobs use an edit-specific workspace on `/staff/cong-viec/:jobId`. The *Chỉnh ảnh* card in N1/Photos opens the assigned job and activates *Ảnh* in the staff header. After Vy approved the business extension, the contract now supplies per-photo `Chưa chỉnh`/`Đang chỉnh`/`Đã xong` states, internal notes, optional editor-entered deadline, actual shoot date and the booking's photo-limit snapshot. Filters and selection operate on the saved customer's photos in saved order; a batch update is atomic and versioned. Completion counts and the progress bar use canonical API data. Changing a photo after reporting reopens the job and removes its completion notification; the final link or cancellation locks updates, not the act of reporting. Existing PO26 direct whole-job completion remains supported by the API.
  - *Báo Admin đã chỉnh xong* calls the report endpoint only after every selected photo is done. It records the real actor/time, completes the edit job and supplies one computed `editingCompleted` notice to the Admin bell; finishing the last photo does not report automatically. No customer notification, e-mail, unread state or final-link assignment is fabricated. Notes and deadlines are editing metadata, not new PO requirements; no sample deadline, count or quota is copied from the prototype. If a version conflict reloads the detail, a note draft is retained until the editor deliberately loads the latest value. Customer screens/gallery endpoints are unchanged.
  - The Photos-tab follow-up adds real preview strips grouped by assigned shoot booking, with per-booking loading/error/Retry/empty states and links to the full N3 gallery. N3 has a booking title/customer/package/date, multi-file drop or picker, complete local previews with removal, a confirmation dialog, compact sent-image grid and a summary with the real send action. Files remain local until confirmation; confirmed files use sequential existing multipart requests, with successful items removed and unsent/failed items retained. G8 requires assigned work/status updates/preview upload. The 2 MiB limit, immediate visibility after upload and absence of a separate publish action come from `staff-jobs.md`, rather than a rubric rule forcing this layout. The staff response supplies no suggested selection deadline, 80-photo cap or package selection quota. Those prototype values and actions are omitted until a contract supplies them.
  - No other staff's timetable, customer contact details, coworker assignments, preparation checklist, incident notes or elapsed shoot timer: the staff contract has none. The edit progress bar counts completed saved photos; it does not invent a percentage of work within an individual photo. An unset internal deadline remains unset.
  - Day/week views derive from assigned appointments, including historical dates, rather than the prototype's fixed today/week. Edit jobs have no appointment, so they remain in *Việc ảnh*. A cancelled booking is still readable and never becomes an invented new task.
  - Each upload request contains one real file. The client accepts multiple local files and confirms the batch before any upload request. Removing a local draft does not delete a saved server photo. No fake upload percentage, saved-photo delete/rotate action, pagination or free-text photo metadata. No such action endpoint exists; previews appear from a fresh staff detail read. Only the three requested screens are added; edit photos are shown in N2 rather than a separate N4 route.
  - Use stable `jobId` route parameters rather than booking code alone, to distinguish shoot/edit/makeup and preserve assignment checks. API status names remain `Chưa bắt đầu`, `Đang làm`, `Hoàn thành` instead of the prototype's local phase names.
  - The shared header now has *Việc của tôi* and *Ảnh* for staff. The latter opens `/staff/anh`, listing only the caller's assigned shoot/edit jobs, with N3/N2 links using real job IDs; Mai has a meaningful empty photo list. Desktop staff links appear from 48rem; narrower/enlarged-text layouts expose both through the existing keyboard-accessible menu. Previous/next week controls remain beside the view switch so real dates beyond the prototype's fixed week remain reachable. Counts/statuses reflect API data, so the number of cards differs from the prototype. No token change. Calendar controls and long file names reflow with enlarged text, and no root/wrapper overflow is hidden.

## 8. Shared Select

Use `client/src/components/Select.jsx` for single-choice dropdowns on every screen.
Keep a visible `label htmlFor` paired with its `id`, pass `value`, `onChange` and `option` children just as for a native select. The callback exposes `event.target.value`. Pass `disabled`, `aria-invalid` and `aria-describedby` for form feedback. The shared CSS owns both the trigger and option menu, arrow inset, hover, selection, focus and disabled styling. Arrow keys, Home/End and typing navigate; Enter/Space select, Escape closes and Tab continues through the form. A1 uses this component. A2 integrates the same files on its feature branch.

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

Verification is recorded in `checks/a1-integration/README.md`; matching-state prototype comparisons are in `screenshots/a1-integration/`. A1 still uses the existing Admin API contracts and the approved temporary staff account ID fields.

PR #22 integration requires Vy to merge main after #17 and transfer both Superadmin links into StudioHeader. Set ROLE_HOME to /he-thong/tai-khoan, remove the extra Superadmin home menu item and keep Tài khoản Admin and Cài đặt. Check brand and footer destinations, active links, direct routes, signing out and keyboard/mobile navigation at 360/768/1280. Verify that the S2 save bar and its html/body bottom spacing leave StudioFooter and focused fields visible, including at 200% text size.

A2 currently supplies the same Layout with one additional Admin link, /admin/booking. Retain that link when integrating A2 and keep the StudioHeader key, Outlet, sign-out handler and StudioFooter. The A2 route is pending on its own branch and is absent from this build.
