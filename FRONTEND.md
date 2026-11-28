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
| `/chat` (list and *Nhắn studio*; `?conversationId=…` opens one thread, an empty value is the list, an ID the contract refuses sends no request) | customer | G3 (K5) | `GET /api/conversations`, `GET /api/conversations/{conversationId}` (on opening a thread and on *Tải tin mới*), `POST /api/conversations/messages` (`kind: text`; without `conversationId` from *Nhắn studio*, with the thread's ID inside a thread) |
| `/yeu-cau` (optional `?packageId=…` from K3, `?conversationId=…` from a thread) | customer | G3 (K6) | `GET /api/catalogue` (the layout's), `POST /api/conversations/messages` (`kind: bookingRequest`) |
| `/admin/hoi-thoai` (optional `?conversationId=…`) | admin | A1, G4–G6 | `GET /api/admin/conversations`, `GET /api/admin/conversations/{conversationId}`, `POST /api/admin/conversations/{conversationId}/messages` and `/proposals`, `POST /api/availability/check`, `POST /api/admin/bookings` |

**F1 walkthrough.** Start the mock and `npx vite preview`, open `http://localhost:4173/`, `/goi` and the three packages (`/goi/pkg-ky-yeu`, `/goi/pkg-tot-nghiep-premium`, `/goi/pkg-chan-dung-cv`). The three public routes use the prototype's header and footer (`<PublicLayout />` in `App.jsx`, `client/src/components/public/`): the header floats transparent over the hero on `/` and turns cream after 40 px of scroll, below 48rem the links are in a drawer, and if the catalogue fails the footer has its own *Thử lại*; from a package, *Tất cả gói* and *Xem các gói khác* return to the list where it was left (or to that package's card when the package was opened directly); signed in, the navigation and footer link to the role's home (`Trang của tôi` for Linh), and *Đăng nhập* from `/goi` or `/goi/:packageId` comes back to that page through `?next=`. The gallery autoplay has a pause button; the hero has no visible one: its slides wait while a dot has focus, and a pause button appears only when it gets keyboard focus (Tab past *Tất cả gói và giá*); the polaroids of *Cả lớp, một khung hình* load `matter-js` only when the block comes near the screen. What differs from the prototype and why: `client/src/assets/home/README.md`, *F1 implementation*.

**F3 walkthrough.** Start a fresh mock and `npx vite preview`, sign in as Linh and open **Tin nhắn** (header, menu drawer or footer), or `/chat` directly (signed out, the guard asks for sign-in and comes back to the same path and query). The list shows her three threads in the API's order with their status, booking code and current proposal; the summary has no last message or time, so none is shown. Under 48rem the list and a thread are two views (*← Tất cả cuộc trò chuyện* goes back); from 48rem they sit side by side, and from 80rem the thread has its *Cuộc trò chuyện* panel beside it. Type in *Nhắn studio* and press *Gửi*: the server picks the thread (on the fresh seed `conv-linh-1024`, PO 17's seed exception), the URL becomes `/chat?conversationId=conv-linh-1024` (replaced, not pushed) and a line says where the message went. As Thảo, read and answer it in `/admin/hoi-thoai?conversationId=conv-linh-1024`; back as Linh, press *Tải tin mới* (no page reload). Open `conv-linh-1020` (GS-1020) and press *Gửi yêu cầu đặt lịch*: the form opens with `?conversationId=conv-linh-1020`; send a request and the chat opens the thread the server answered with (`conv-linh-1024` on that seed), with a line saying why. From a package (`/goi/pkg-ky-yeu`), *Gửi yêu cầu đặt lịch* preselects it and keeps it through sign-in; *Chat với studio* opens `/chat` without a package. A proposal shows its own snapshot (package, total, extras, milestones) and whether it is the current one; answering it is not part of F3. Mock modes: `MOCK_MODE=slow|error|empty`, or `?mode=` per request. Answers that come late: an answer acts on the screen only where it was sent from; after a move to another thread, Back, leaving the page or signing out (also the same person signing in again) it opens nothing, writes no notice and hands nothing over, and the chat reads the real state when opened. A thread keeps the newest answer it has seen (more messages, or the later request with as many), whatever order the first load, *Tải tin mới*, its own send and a send from another thread that the server put there arrive in; with mock modes mixed per request, an `empty` answer with no message does not replace a thread that shows messages.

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

- F3 (`/chat`, `/yeu-cau`), what the full prototype shows and the screen does not, and why:
  - *Đồng ý* and *Từ chối* on a proposal: `POST …/proposal-answers` is a separate step (P15). The proposal shows its state only.
  - *Tư vấn viên: Thảo* and the staff names of a proposal (*với Mai*, *Phòng B*): a message has only `senderId`, and a milestone's `resources` are keys (`staff:mai`) with no customer endpoint for names. Studio messages are signed *Studio*; names appear only where the studio's own text writes them.
  - A last message and its time in the list: the summary has neither.
  - *Ảnh chỉnh* in a proposal: shown only when the snapshot has `editedPhotos`, which the Admin side does not send yet (Yến).
  - *Xem lịch chụp và đặt cọc*, *Lịch chụp của tôi*, *Thông báo*: no route yet. The booking code is shown as text.
  - In the form: the class representative, the *Tạm tính* total, prices of extras, the minimum date, the fixed start times, the 20-person minimum and the prototype's own list of shoot types are not in the contract (PO 6, 16, 22). The list price is shown as *Giá tham khảo*; the note of the prototype becomes the required *Lời nhắn* (`text`).
  - The typing indicator and automatic reply of the prototype: no polling; *Tải tin mới* reads the thread again.
  - `Field` and `Select` (PRs #22 and #17) are not on this branch: the form uses the `.field` markup, radio buttons and checkboxes inside F3 only.
- F9 (K11 *Chọn ảnh*, K12 *Nhận ảnh*): only the presentation views exist, in `client/src/components/customer/gallery/` (`ChoosePhotosView`, `ReceivePhotosView`, with `gallery.css`). They take the gallery object of `docs/api/gallery.md`, the draft and the request states as props, and call back; they send no request. There is no F9 route, page container, API module or preview-bytes fetch yet: `GET …/gallery`, `PUT …/selection` and `POST …/receive` have no mock handler, `editedPhotos` is not in proposals or bookings (Yến), `readyForRemaining` still reads `photosChosen` (Vy), and the booking detail and payment routes of F7 (Vy) do not exist. What the views leave out from the prototype, and why:
  - The prototype's 120 placeholder tiles, fixed limit of 30, `?state=` presets, store and timers: the count, the limit and every status come from the gallery (`photoLimit`, `selection`, `canPayRemaining`, `canReceive`); with no `photoLimit` the view says so and lets nothing be chosen.
  - A tap on a photo toggles it in the prototype; here each photo is a real checkbox with its label, and *Xem lớn* is a separate button (no button inside a label). In the one-photo view a click or tap on the top photo now chooses or unchooses it, as in the prototype (correcting the first port, where only the checkbox under the stack chose): the top card is a second `<label>` of that checkbox, so there is one draft and one control for the keyboard. A gesture that moved more than 6 px at any point, was cancelled, lost its pointer capture or had a second finger is a drag, never a choice; the cards behind are decoration only.
  - A preview whose object URL is ready but does not load or decode shows *Ảnh lỗi* (grid) or *Không tải được ảnh* (one-photo view) with *Thử lại*, like a failed fetch. The failure belongs to that photo's src: a new src is tried again, and *Thử lại* only calls the container back.
  - *Lưu lựa chọn* is new: the prototype saved every tick at once; the contract replaces the saved choice with `PUT …/selection`, so the draft and the saved choice are shown apart and *Thanh toán 70%* waits for a saved draft.
  - K12: no edited count (*Đã chỉnh 18 trên 30*), due date, progress bar or rating form, and no e-mail sentence: the gallery has `editStatus` and `finalFileUrl` only, and rating is not part of the contract. Paid in full without a final link, the card follows `editStatus`: *Chưa bắt đầu* waits for the studio, *Đang làm* is editing, *Hoàn thành* is edited and waiting for the link (the editing step then shows as done); `null` or another value says the status is not known, never "đang chỉnh". The third step is named *Chỉnh ảnh* (the prototype: *Đang chỉnh*), and `receiveNotice` is shown on these cards. The final link is opened by *Mở link ảnh*; *Nhận ảnh* only calls back, and the status changes when the server answers. The glitter runs only when the container reports that answer.
  - Text is 16 px where the prototype uses 14 px (labels, photo numbers, steps, notes). Two columns start at 80rem (the prototype: 1024 px); the grid has 3, 4 and 6 columns (the prototype: 5 at 1024 px).
  - The large view is the inline one-photo stack, not a dialog: `Modal` (PR #22) is not on this branch.
- *Đăng ký* waits for F2 (Vy).
- The column headings of the public footer (*Dịch vụ*, *Tài khoản*, *Liên hệ*) are 14 px uppercase labels from F1; F3 did not change them.
