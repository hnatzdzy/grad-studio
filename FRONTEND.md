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
| `/admin/hoi-thoai` (optional `?conversationId=…`) | admin | A1, G4–G6 | `GET /api/admin/conversations`, `GET /api/admin/conversations/{conversationId}`, `POST /api/admin/conversations/{conversationId}/messages` and `/proposals`, `POST /api/availability/check`, `POST /api/admin/bookings` |

**F1 walkthrough.** Start the mock and `npx vite preview`, open `http://localhost:4173/`, `/goi` and the three packages (`/goi/pkg-ky-yeu`, `/goi/pkg-tot-nghiep-premium`, `/goi/pkg-chan-dung-cv`). The three public routes use the prototype's header and footer (`<PublicLayout />` in `App.jsx`, `client/src/components/public/`): the header floats transparent over the hero on `/` and turns cream after 40 px of scroll, below 80rem the links are in a drawer (the export keeps its menu button below 1024 px), and if the catalogue fails the footer has its own *Thử lại*; from a package, *Tất cả gói* and *Xem các gói khác* return to the list where it was left (or to that package's card when the package was opened directly); signed in, the navigation and footer link to the role's home (`Trang của tôi` for Linh), and *Đăng nhập* from `/goi` or `/goi/:packageId` comes back to that page through `?next=`. The gallery autoplay has a pause button; the hero has no visible one: its slides wait while a dot has focus, and a pause button appears only when it gets keyboard focus (Tab past *Tất cả gói và giá*); the polaroids of *Cả lớp, một khung hình* load `matter-js` only when the block comes near the screen. What differs from the prototype and why: `client/src/assets/home/README.md`, *F1 implementation*.

**F3 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Linh and open **Tin nhắn** (header, menu drawer or footer), or `/chat` directly (signed out, the guard asks for sign-in and comes back to the same path and query). The screen follows the approved export (`ChatPage.tsx`): from 80rem a list on the left (*Trò chuyện (n)*, *+ Mới*, *«* to collapse it, groups *Đang mở* and *Đã hoàn thành* from each thread's `status`, the open thread marked) and a wide chat on the right (header with *Tải tin mới* and *Chi tiết*, messages that scroll inside, the box at the bottom); under 80rem the list and the chat are two screens (*←* goes back to the list, the chat header and the box stick to the top and bottom of the page). A row shows the package name, then one short line on where the thread stands from the summary's own fields (*Cuộc trò chuyện đã hoàn thành*, *Booking GS-1024 đã được tạo*, *Đang chờ bạn trả lời đề xuất*, *Bạn đã đồng ý đề xuất*, *Bạn đã từ chối đề xuất* or *Chưa có đề xuất lịch*; the proposal's day stays on its card and in *Chi tiết*), a dot while a proposal waits for her, then the status and the booking code; the summary has no last message or time, so none is shown and no thread is loaded to fill them. *Chi tiết* opens a drawer (a modal bottom sheet under 80rem, a panel over the chat from 80rem with the covered chat inert), closed by its button or Esc, focus back on *Chi tiết*. On `/chat` from 80rem, and after *+ Mới* on a phone (Back returns to the list), *Nhắn studio* sends a text without `conversationId`: the server picks the thread (an open thread, else the not-`Hoàn thành` thread with the latest message, else a new one; on the fresh seed `conv-linh-1024`, PO 17's seed exception), the URL becomes `/chat?conversationId=conv-linh-1024` (replaced, not pushed) and a line says where the message went. In a thread, Enter sends and Shift+Enter adds a line; Enter while an input method composes is left to it. As Thảo, read and answer in `/admin/hoi-thoai?conversationId=conv-linh-1024`; back as Linh, press *Tải tin mới* (no page reload). In `conv-linh-pending`, the proposal card has *Đồng ý* and *Từ chối* (`POST …/proposal-answers` with its `proposalId`): both wait while one is out, the card and the thread change from the answer only, and acceptance says it is not a booking yet. If Thảo replaced the proposal or it was answered elsewhere, the `409` message stays on the card and the thread is read again. A thread with a booking or `Hoàn thành` has no answer buttons. A `Hoàn thành` thread is read only: with an open thread in the list (no booking, not `Hoàn thành`, the first in the API's order) it offers *Tiếp tục* there and *Gửi yêu cầu đặt lịch*; without one, its box sends with the finished thread's ID, the server puts the text in the open thread or a new one, and the chat moves there. *Gửi yêu cầu đặt lịch* (under the box and in *Chi tiết*, also in a booked thread) opens the existing form with `?conversationId=` (and `packageId` when the thread has one); the chat then opens the thread the server answered with, with a line saying why: from booked `conv-linh-1024`, `conv-linh-pending`. From a package (`/goi/pkg-ky-yeu`), *Gửi yêu cầu đặt lịch* preselects it and keeps it through sign-in; *Chat với studio* opens `/chat` without a package. Mock modes: `MOCK_MODE=slow|error|empty`, or `?mode=` per request. Answers that come late: an answer acts on the screen only where it was sent from; after a move to another thread, Back, leaving the page or signing out (also the same person signing in again, which starts the screen afresh) it opens nothing, writes no notice and hands nothing over. A thread orders its answers by when each request ran on the page (`freshness.js`): an answer whose request started after another answered is newer, whatever it contains (fewer messages after a mock restart or in `empty` mode included); when a GET and a send or proposal answer overlapped, the send's answer is kept. While reading older messages, *Tải tin mới* does not move the view; opening a thread and the user's own send show the newest message.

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
| matter-js 0.20.0 (MIT) | 2D physics for the F1 home block *Cả lớp, một khung hình* (`YearbookGravity` in the prototype): falling, colliding and dragged polaroids. Approved by Hằng on 2026-11-28 under `AGENTS.md` §2 and added on its own. Used by `components/catalogue/YearbookGravity.jsx`, imported lazily into its own chunk |

## 7. Not done

- F3 and the customer side of F6 (`/chat`, `/yeu-cau`), what the approved export shows and the screen does not, and why:
  - *Tư vấn viên: Thảo*, the author name over studio messages and the staff and room names of a proposal (*với Mai*, *Phòng B*): a message has only `senderId`, and a milestone's `resources` are keys (`staff:mai`) with no customer endpoint for names (Vy's planned `GET /api/availability/resources` is for Admin). Studio messages are signed *Studio*; the chat header says *Studio GradStudio*; names appear where the studio's own text writes them.
  - A last message, its time and an unread mark in the list: the summary has none of them, and no thread is loaded to fill them. The time slot on the right of a row stays empty, a difference Hằng accepted on 28/11/2026 (no contract or mock change asked for it); the row's second line says where the thread stands (finished, booking created, proposal waiting, accepted or declined, no proposal) and its dot marks a proposal waiting for the customer. That line is 16 px instead of the export's 14 px (`AGENTS.md` §5); the package name, weights, paddings, gaps and the selected row follow the export.
  - The booking card in the thread, *Xem booking*, *Đặt cọc 540.000đ*, the booking status and its note: no customer booking route or endpoint yet (F7, Vy). The booking code is shown in the list, the chat header and *Chi tiết* as text, with no link, and no deposit is derived from the proposal.
  - *Ảnh chỉnh* in a proposal: shown only when the snapshot has `editedPhotos`, which the Admin side does not send yet (Yến).
  - *Hôm nay* and *Hôm qua* on the day separators: the day is written as *Thứ Bảy, 24/10/2026* from the message's own date.
  - *+ Mới* opens *Nhắn studio*, not *Cuộc trò chuyện mới*: the server decides the thread (the open one, or a new one), so the screen does not promise a new thread; its text says so. A finished thread offers *Nhắn studio* instead of *Bắt đầu cuộc trò chuyện mới* for the same reason.
  - *Tải tin mới* in the chat header (an icon button with that name under 48rem): the app is not realtime; no typing indicator, automatic reply or timer.
  - Exceptions Hằng decided on 28/11/2026 for the chat only: the message box's label *Tin nhắn cho studio* is visually hidden as in the export (still a `<label for>` of the box), in place of the visible label of `AGENTS.md` §5; the status, booking-code and proposal-state badges use the export's 14/20 px text, padding and dot, in place of the 16 px rule, because they are not interactive. Other forms keep visible labels; other chat text stays 16 px or more and controls 44 px or more.
  - Under the box, *+ Gửi yêu cầu đặt lịch*, the Enter hint and *Gửi* are 16 px instead of the export's 14 px, and the box is 44 px high instead of 46 (padding 8 px on the spacing scale instead of 10). The box's keyboard focus adds a 2 px caramel ring to the export's caramel border.
  - The proposal card's outer border is the export's caramel (`#8e6126`, 1 px), as its booking and request cards, instead of its own `#e2d3bf` (Hằng's request, so the card stands out); its inner rules keep the line colour.
  - Text at 16 px instead of the export's 14 px secondary text, so a row's second line is cut sooner and the drawer title uses a smaller letter spacing to stay on one line (`AGENTS.md` §5). The colours are the export's own (white panels, `#e2d3bf` line, `#6b5e52` muted, `#8e6126` and `#7d5420` browns, its success pair), set for the chat screen only in `customer.css` (Hằng's decision of 28/11/2026); the app tokens of other screens are unchanged.
  - The message box uses the export's `#e2d3bf` border on its cream fill, so its edge against the white panel is light (below 3:1 non-text contrast); the placeholder and the focus border mark it.
  - The *Chi tiết* close button has no permanent round fill (Hằng's request), only on hover, with the usual focus ring. The two long explanations of *Chi tiết* are justified (Hằng's request).
  - The list and the chat sit side by side from 80rem; the export does it from 1024 px. The app's breakpoints are 48rem and 80rem; at 360, 768 and 1280 both show the same layout.
  - Public header: same height, content width, italic logo, link spacing and account chip as the export at 360, 768 and 1280 (links in the menu below 80rem). Links are 16 px instead of 14 px. *Lịch chụp của tôi* and the *Thông báo* bell are not shown: no customer booking or notification route yet (F7); a customer keeps *Trang của tôi*, which opens `/khach-hang`.
  - In the form: the class representative, the *Tạm tính* total, prices of extras, the minimum date, the fixed start times, the 20-person minimum and the prototype's own list of shoot types are not in the contract (PO 6, 16, 22). The list price is shown as *Giá tham khảo*; the note of the prototype becomes the required *Lời nhắn* (`text`).
  - `Field` and `Select` (PRs #22 and #17) are not on this branch: the form uses the `.field` markup, radio buttons and checkboxes inside F3 only.
- *Đăng ký* waits for F2 (Vy).
- The column headings of the public footer (*Dịch vụ*, *Tài khoản*, *Liên hệ*) are 14 px uppercase labels from F1; F3 did not change them.
