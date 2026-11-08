# GradStudio — PA#2 responsive prototype

GradStudio is the class final project. This milestone follows the **GradStudio final project brief** (`GradStudio-final-project-brief.pdf`) and the updated PA#2 rubric (05/11/2026): the team chooses layout, content, colours and file names; together the three pages deliver the features the brief gives its three screens, and none of the problems on its "Fix these" list appears. Our files are `index.html`, `studio.html`, `booking.html`; static HTML and plain CSS (no React).

## 1. Team

| Student ID | Full name |
| --- | --- |
| 23120192 | Nguyễn Nhật Vy |
| 23120193 | Trần Kim Yến |
| 23120201 | Nguyễn Thị Trúc Hằng |

## 2. How to open it

**Open `index.html`** in Chrome, Edge or any modern browser. No network, server, npm or build step is needed: CSS, font and images are local files. There is no JavaScript at all, so it works with JavaScript off.

Because PA#2 has no sign-in, the page says who continues: on Screen 1 *Nhân viên studio (Admin Thảo) tiếp tục → Mở cuộc trò chuyện của Linh*; on Screen 2 the *Tạo booking* button opens Screen 3, where *khách Linh* continues. The footer of each page also has three plain links labelled with the role that uses the page.

The date 24/10/2026 is fixed sample data from the brief, not live availability.

## 3. Screens

| File | Brief screen / PA#1 source | What the user wants / does | Where its links go |
| --- | --- | --- | --- |
| [index.html](index.html) | Screen 1, customer — [brief image](docs/pa1/brief-screen-1-services-chat.png), [PA#1](docs/pa1/01-customer-services-chat.png) | Linh looks for a graduation package and asks whether 24/10 at 09:00 is possible. State: her question and the studio's "will check" reply; conversation status Đang tư vấn. | Logo, Dịch vụ → `index.html`; Lịch chụp của tôi → `booking.html`; *Mở cuộc trò chuyện của Linh* → `studio.html`; Xem gói chụp → `#goi-chup`; Chat với studio / Xem cuộc tư vấn của Linh → `#tu-van`; footer role links → the three pages. |
| [studio.html](studio.html) | Screen 2, Admin — [brief image](docs/pa1/brief-screen-2-admin-before-agree.png), [form image](docs/pa1/brief-screen-2-admin-form.png), [PA#1](docs/pa1/02-admin-scheduling.png) | Admin Thảo resolves the 09:00 clash and creates the booking. State: **after Linh agrees** — 14:00 chosen, conversation *Đã chốt lịch*, *Tạo booking* enabled, note that 09:00 clashed because Mai is busy 08:00–12:00. | Logo → `index.html`; Hội thoại → `studio.html`; Xem hội thoại / Xem form Booking mới → `#hoi-thoai` / `#booking`; submit *Tạo booking* (form `action="booking.html"`) → `booking.html`; footer role links. |
| [booking.html](booking.html) | Screen 3, customer — [brief image](docs/pa1/brief-screen-3-booking.png), [PA#1](docs/pa1/03-customer-appointment.png) | Linh checks the agreed times and the deposit. State: **GS-1024 waiting for the deposit** (*Đã thống nhất lịch · Chờ cọc 30%*). | Logo, Dịch vụ, Quay lại dịch vụ → `index.html`; Lịch chụp của tôi → `booking.html`; Xem lại cuộc trao đổi với studio → `studio.html#hoi-thoai`; footer role links. *Thanh toán cọc 30%* is a disabled button with a note. |

Every page: skip link → `#main`. All links are relative files or fragments that exist; none is `#`.

## 4. Your design choices

The main ways our pages differ from the brief's screens (and from our own PA#1 prototype in `docs/pa1/` and `prototype/`), and why. The first table also shows where each "Fix these" problem was removed; the second lists our own design decisions. Feature check against the brief: Screen 1 has the studio intro, the three services with the brief's prices and Linh's question with the studio's reply; Screen 2 has the conversation list, the chat with the *Booking mới* form below it and the resource calendar with suggested times, in the state after Linh agrees; Screen 3 has the week view with 24/10, the timeline with 09:00 struck out, make-up and shoot, and the booking card *Đã thống nhất lịch · Chờ cọc 30%* with package, price, deposit, remainder and *Thanh toán cọc 30%*.

| # | Brief "Fix these" item | What we did |
| --- | --- | --- |
| 1 | Photos of real people | Removed every photo of identifiable people. Hero and the three service cards use licensed photos with no recognisable face (graduates seen from above, caps thrown far away, a mortarboard, a camera), all from Wikimedia Commons: Faustin Tuyambaze (CC0), AKS.9955 (CC BY-SA 4.0), Cotrell and Leonard (public domain), Dennis Klein (CC0). Full source table in [assets/README.md](assets/README.md); a credit line is in the footer of `index.html`. Avatars are initials. |
| 2 | Demo controls | None exist: no Màn 1/2/3, Đặt lại demo, Mô phỏng phản hồi or Mô phỏng thanh toán. Role changes are real links with role labels. |
| 3 | Actions with no next page | *Gửi tin nhắn* (Screens 1 and 2, the round arrow button on Screen 1) and *Thanh toán cọc 30%* are disabled buttons with a visible note saying they do nothing in this prototype. The message boxes are `readonly`, so clicking their label still puts the cursor in the box but nothing can be typed. The deposit disclosure from the earlier draft was replaced by the disabled button. |
| 4 | One state per page | Screen 1 = Linh's question; Screen 2 = after she agrees; Screen 3 = GS-1024 waiting for the deposit. |
| 5 | Form on Screen 2 cut off | No fixed height and no inner scroll on chat or form; the whole chat and *Booking mới* form read by scrolling the page at 360, 768 and 1280 px. |
| 6 | Resource calendar truncates labels | The time-grid was replaced by a table with full names, times and the words **Trùng lịch** / **Không trùng**, so a clash is not shown by colour alone. Text wraps; nothing is cut. |
| 7 | Chat floats over the page | The chat keeps the look of our PA#1 widget (avatar header, "Đang hoạt động", "Đang hỏi về: Gói Tốt nghiệp", bubbles with times, one-line input and round send button) but sits in its own grid column at the right of the hero at 1100 px and above, and below the hero text on phones and tablets. It is never positioned over other content. Like the PA#1 widget it can be collapsed and reopened (*Thu nhỏ* / *Mở chat*) with a native `details`/`summary`, which works with JavaScript off; it starts open so Linh's question is visible, and it appears with a short CSS fade-in (turned off under `prefers-reduced-motion`). The handoff link stays visible when the chat is collapsed. |
| 8 | Screen 1 promises too early | Process step 3 now reads "Đặt cọc 30% để giữ lịch … Studio chỉ giữ lịch, phân công nhân sự sau khi cọc thành công"; step 2 says "Chốt giờ chưa phải là giữ lịch". |
| 9 | Status names | Conversations: Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành. Bookings: Chờ cọc 30% / Đã thống nhất lịch · Chờ cọc 30%, Đã đặt lịch, Hoàn thành. "Đã xác nhận" and "Đã thống nhất giờ" are gone. |
| 10 | Links that lead nowhere | Booking, Lịch studio, Tài nguyên, Nhân sự, Xem đường đi, Ảnh đã chọn and the old footer links are removed; the map is replaced by a text card. |
| 11 | One story | Names, times, package, prices and code follow brief section 3: Linh, Mai, Tuấn, Phòng B, Thảo, GS-1024, Gói Tốt nghiệp Premium (2 giờ, 30 ảnh chỉnh), Tốt nghiệp cá nhân, 1.800.000đ / 540.000đ / 1.260.000đ. Screen 1 lists the three services at the brief's prices (Kỷ yếu lớp từ 350.000đ/người, Tốt nghiệp từ 1.800.000đ, Chân dung/CV từ 690.000đ). |

Other changes relative to the earlier draft and the lecturer's PA#1 feedback:

| Change | Why |
| --- | --- |
| `scheduling.html` → `studio.html`, `appointment.html` → `booking.html` | File names required by the brief. |
| Admin header no longer links to the customer's booking page | Admin and customer are different roles; the handoff is spelled out in words. |
| Linh's conversation and the long conversation name ("Hồ Gia Bảo · Lớp 12A3 Trường THPT Chuyên Lê Hồng Phong") use the new status names | Consistency and a long Vietnamese item to test wrapping. |
| Screen 3 shows Mã booking, Loại buổi chụp (*Tốt nghiệp cá nhân*) and Gói (*Gói Tốt nghiệp Premium*) separately; the 70% is "sau buổi chụp và sau khi chọn ảnh" | Lecturer feedback on PA#1: keep package/type and the 70% timing consistent with the proposal and the brief. |
| Screen 1 restyled to look like our PA#1 design: dark header, photo hero with a dark overlay, chat card in the PA#1 widget style | Vy reviewed `index.html` on 05/11 and said it did not look like the team's design (chat, image frames). |
| Screen 1 rebuilt from the measurements of our PA#1 Figma prototype: Be Vietnam Pro body font, header over the photo, 84 px heading, trust line with dividers, "Cuộn xuống" cue, chat card 380 px wide with beige header and minimise sign, brighter studio photo (no people) | Vy compared the page with the prototype on 05/11 and found the photo too dark and the type, position and size of the chat different. Values were read from the prototype's own CSS/JS bundle. Kept different on purpose: chat in its own column instead of fixed over the page, no fixed 520 px height with inner scroll, text ≥ 16 px (the prototype uses 12–14 px), brand brown `#83551f` instead of `#8e6126` (which is 4.45:1 on beige). |
| Below the hero, Screen 1 now follows the PA#1 prototype's sections: *Dịch vụ* (tall photo cards, "Phổ biến" badge, italic numbers, *Tư vấn gói này*, price note), *Quy trình* (4 steps on a line), *Kỷ yếu lớp* (beige band with polaroids) and the dark *Ngày ra trường chỉ có một lần* band. Left out: the prototype's photo gallery and "Những gương mặt đã ghé" grid (photos of identifiable customers and JavaScript-only effects). Step 02 reworded from the prototype's "giữ lịch cho bạn" to "Lịch chỉ được giữ khi cọc 30% thành công" (brief: Screen 1 promises too early). | Vy chose "làm phần dưới hero giống prototype" on 05/11. |
| Screen 1 also has the prototype's *Thư viện ảnh* and *Khách hàng* sections, rebuilt without JavaScript: the gallery is a strip of six licensed photos without recognisable faces that widens the hovered photo with CSS only (on phones and tablets a 2/3-column grid with captions); the last dark section is a grid of 40 small crops of those photos (the prototype's grid of customer faces) that are dimmed and, on a pointer device, magnify under the cursor with their neighbours (CSS only, `:hover` and `:has()`). Not carried over: the gallery's category filter buttons and auto-play, and the faces grid's push-away physics and click-to-open viewer (JavaScript). The service cards also get the prototype's hover lift, shadow and image zoom, and the section heading says "Những khoảnh khắc ngày ra trường" instead of "Những gương mặt đã ghé GradStudio" because there are no customer faces. The heading says "cảm hứng cho buổi chụp" rather than "đã chụp tại GradStudio" because the photos are stock, not our customers; both sections say the images are illustrative. | Vy asked on 05/11 to build everything the prototype shows when scrolling, as close as possible without breaking the rubric. |
| The collapsed chat is the prototype's round brown bubble with a green dot; the line "Nhân viên studio: mở chat này" under the chat is gone | A floating bubble would cover content (brief "Fix these"), so the bubble stays in the page, at the bottom right of the first screen, and scrolls away with it. The way to the studio page is the footer link "Admin: Tư vấn & xếp lịch". | Vy asked on 08/11 for the bubble and to drop the extra link. |
| Yearbook polaroids: a pile of 12 that drops in when scrolled into view and can be dragged with the mouse (small `app.js`) | The only script in the project. It only adds the effect: without it all 12 photos sit in the pile and every page shows all its content (checked with JavaScript off in `check_browser.py`, and with it on in `check_enhancement.py`). The rubric allows "a little" JavaScript if all content stays visible without it. Dragging is mouse-only (a touch screen keeps scrolling), the photos are decorative (`aria-hidden`), and no photo shows an identifiable face, so the prototype's student photos are not used. | Vy asked on 08/11 for the falling and dragging. |
| Footer of `index.html` has the prototype's four columns (brand, Dịch vụ, role links, Liên hệ) and a copyright row | Left out because they would be links to nowhere or invented data: Gia đình, Cặp đôi, Ảnh đã chọn, social icons, phone number, opening hours. The photo credits stay in the bottom row. | Vy asked on 08/11 to follow the prototype. |
| `booking.html` right-hand card has the prototype's rows (Gói, Bao gồm, Ngày, Bắt đầu, price box) and a map card | Rows I had added (Khách hàng, Mã booking, Loại buổi chụp) are removed. Kept for the brief: status *Đã thống nhất lịch · Chờ cọc 30%*, the button *Thanh toán cọc 30%* as a **disabled** button with a visible note (the prototype's is active), "Phòng B" and "Mai 08:00–12:00" in the timeline (one story), no *Xem đường đi* link (leads nowhere, so the map is a drawing labelled *Bản đồ minh họa*), initial "L" instead of Linh's photo. Text is 16 px or more where the prototype uses 11–14 px (rubric criteria 2 and 4). | Vy asked on 08/11 why the booking page differs. |
| Booking page heading is 34 px on phones and 44 px from 768 px, as in the prototype; the intro line and the eyebrow "Một ngày dành riêng cho bạn" are not in the prototype and were removed | Plain intro: the eyebrow was our own copy; the intro no longer says the deposit *holds* the slot, because the brief says a waiting deposit does not reserve it. | Vy asked on 08/11 to match the prototype and to remove text we invented. |
| Timeline and price rows follow the prototype: "Có mặt sớm 10 phút để chuẩn bị", "Phòng B", "Còn lại 70% · Thanh toán sau buổi chụp" | Our longer wording ("Có mặt lúc 12:50…", "Concept tốt nghiệp cá nhân", "và sau khi chọn ảnh") came from us, not from the brief. | Vy asked on 08/11. |
| Filter tab *Chờ cọc* (prototype) | Kept as *Chờ cọc 30% · 1*. The brief lists the booking status as "Chờ cọc 30%" and asks for the same status names on every page ("Status names do not match" is on its Fix list). Vy asked for "Chờ cọc" only; if Vy decides on the short label, this row changes and the decision goes to AI-LOG. | Brief, Fix these, status names. |
| `booking.html` was rebuilt to copy the prototype's *Lịch chụp của tôi* (same structure, sizes and spacing: 34/44 px heading, tabs with counts, calendar with the selected day dark and the others muted, timeline with dotted/solid connector and icons, booking card with the gold bar, price box, map card with the "GradStudio" pin and the dashed note "Studio đề xuất 14:00 vì khung makeup lúc 09:00 đã kín lịch") | Differences, all from the brief's Fix these list unless noted: (1) initial "L" instead of Linh's photo, no chevron menu (photos of people; leads nowhere); (2) *Thanh toán cọc 30%* and *Xem đường đi →* are disabled buttons with a short note (no page to open); (3) tab *Chờ cọc 30%* and status *Đã thống nhất lịch · Chờ cọc 30%* (status names); (4) "Phòng B" and "30 ảnh chỉnh" in the timeline and card (one story, brief section 3); (5) the *Màn 1/2/3* and *Đặt lại demo* buttons and the payment simulation are not built (demo controls); (6) footer role links instead of the prototype's footer, and the fixed header is a normal header. Not from Fix these: every text is 16 px or more (the prototype uses 11–15 px) and unselected days and tabs use #7a6d60 instead of the prototype's lighter grey, because the rubric asks for 16 px text and 4.5:1 contrast (criteria 2 and 4); the tabs are a plain list because there is no JavaScript. | Vy asked on 08/11 to copy the prototype exactly except where Fix these requires otherwise. |
| Booking form on Screen 2 shows *Makeup: đã chọn · 13:00–14:00 với Mai* as text instead of a disabled checkbox | A disabled checkbox cannot take focus from its label; the value is fixed sample data anyway. |
| Carried over from the earlier draft: one-column phone layout, 2/3-column tablet and desktop grids, local Playfair Display for headings, ≥16 px text, ≥44 px targets | Phone layout, contrast and tap-target rules in [AGENTS.md](AGENTS.md). |

## 5. Not wired yet

| Feature / control | State in PA#2 |
| --- | --- |
| Sending chat messages (Screens 1 and 2) | Read-only message box and disabled send button with a note; nothing is sent or stored. |
| Paying the 30% deposit | Disabled button with a note; no gateway, no charge, the booking stays *Chờ cọc 30%* and does not hold the slot. |
| Creating a booking | The form submit only opens `booking.html`; nothing is saved. Fields are read-only sample values. |
| Sign-in, roles (Superadmin, staff), reminders by email, paying the remaining 70%, photo gallery and photo choice, receiving files | Not part of the three screens. |
| Clash detection and suggested times | Result is written in the HTML; no algorithm. |
| Booking, Lịch studio, Tài nguyên, Nhân sự, Xem đường đi, Ảnh đã chọn, footer links | Removed rather than shown as dead links. |

No product-owner scope decision from the Facebook group has been used yet; if one is relied on later it must be cited here.

## 6. CSS

- Plain CSS in [styles.css](styles.css); no framework, no CDN. Local font files under `assets/fonts/` (Playfair Display for headings, Be Vietnam Pro for text, both SIL OFL) and local JPEG photos under `assets/`.
- Spacing tokens `--space-1/2/3/4/6/8/12/16` = **4/8/12/16/24/32/48/64 px**. Borders, outlines, radii and control heights are functional values, not spacing.
- Mobile first. Breakpoints **48rem (768 px)** and **68.75rem (1100 px)**. Fluid container with `max-width: 75rem`; grid tracks `minmax(0, …)` with `min-width: 0`; text wraps (`overflow-wrap`); images `max-width: 100%`. No fixed widths, `overflow-x: hidden/clip` or `!important`.
- Body 16 px; stand-alone links, buttons and summaries ≥ 44 px (buttons 48 px); visible `:focus-visible` outline.
- Contrast: [contrast-results.json](checks/contrast-results.json) (WCAG formula on the palette), every text pair ≥ 4.5:1; text over the hero photo measured from rendered pixels in [hero-contrast.json](checks/hero-contrast.json), lowest 5.06:1.
- The most important thing per page: Screen 1 the link to the studio conversation, Screen 2 *Tạo booking*, Screen 3 the price/deposit card.

## Verification and limits

- Chrome `file://`, JavaScript off, three widths × three pages: [browser-results.json](checks/browser-results.json) — viewport width matches, `scrollWidth > clientWidth` is false, nothing past the right edge, no overflow masking, targets ≥ 44 px, text ≥ 16 px, one h1, no skipped heading level, labels and alt present, every link/fragment target exists, the flow index → studio → booking is clicked for real, the disabled payment button has its note. Nine screenshots in [screenshots/](screenshots/README.md) were looked at by the assistant.
- HTML: official Nu Html Checker 26.11.3 run **locally** with File upload through its web UI: 0 errors, 0 warnings on the final three pages ([checks/](checks/README.md)). Vy uploaded the three pages to the **public** validator.w3.org/nu on 05/11 (File upload): 0 errors, 0 warnings (`checks/validator-*-public.png`); `index.html` and `studio.html` changed after that upload and must be uploaded again.
- Accessibility tree: captured automatically through Chrome (`checks/accessibility-*.json`) and read by the assistant. No student has yet opened the DevTools Accessibility pane or tested on a phone; do not read this document as saying they did.
