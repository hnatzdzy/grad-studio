# brief.md — what we actually gave the assistant

The PA#2 brief is in the history (`git show 3c17687:brief.md`); this file replaces it for PA#3.

This file holds the prompts we gave our assistants, **in the order we gave them**, pasted before the work they started. It is not a summary written afterwards. The standing constraints live in `AGENTS.md`; each section below adds what a milestone or task needed on top of them.

---

## PA#3 — standing brief (paste before the first line of React code)

> Status: final text of 2026-11-25. The dates when it was read by a teammate and when it was pasted into the assistant are added below as they happen.
>
> Pasted into the assistant on 2026-11-25 by Vy, as the first part of the message that gave the task "dựng khung client/" (task prompts below, same date).

You are helping a three-person team build the front end of GradStudio for PA#3. Read `AGENTS.md` first; everything in it applies.

**What to build.** The whole main flow G1–G11 for four roles, as a React app made with Vite in `client/`, with `react-router`. Every screen's data comes from the API described in `docs/api/`, served during PA#3 by `mock/server.mjs` on port 3001 (`PORT`; Vite forwards `/api` to it in both `server.proxy` and `preview.proxy`). In PA#4 the same contract will be served by Express on the same port, so the front end must not depend on anything mock-specific.

**The steps.** The lecturer's G1–G11; the routes are in `FRONTEND.md` §4 and the frames in Figma.

- G1 Visitor: home and catalogue (services, packages and prices, extras, sample photos, reviews), no sign-in.
- G2 Everyone: sign in with a demo account, land on the home of the role, sign out.
- G3 Customer: chat with the studio or send a booking request (shoot type, preferred date and time, extras); it appears in the conversation.
- G4 Admin: conversation list with status (`Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`); open one and reply.
- G5 Admin: clash check with the reason in words and a free time; propose a time in the chat.
- G6 Customer agrees or declines in the chat. `Tạo booking` stays disabled, with the reason on screen, until the customer agrees; then the Admin creates the booking in `Chờ cọc 30%`.
- G7 Customer: `Lịch chụp của tôi`; pay the 30% deposit on the test payment page (success → `Đã đặt lịch`, failure → still `Chờ cọc 30%` with a message); reminders listed with their e-mail status.
- G8 Staff: assigned work, update the job status, add preview photos.
- G9 Customer: choose photos (at most 30), pay the remaining 70%, press `Nhận ảnh` once the final file link is there → `Hoàn thành`.
- G10 Admin: bookings with payment status; change or cancel with the clash check; add the final file link.
- G11 Superadmin: list and create Admin accounts; settings (opening hours, reminder hours).

**Product owner decisions** (`docs/team/PO-DECISIONS.md`):

- Only the Admin cancels a booking (from `Chờ cọc 30%` or `Đã đặt lịch`), status `Đã hủy`; the customer has no cancel button.
- Job statuses: `Chưa bắt đầu`, `Đang làm`, `Hoàn thành`. A failed payment keeps the booking status and the customer may retry without limit. The photo choice can change until the 70% is paid.
- Extras have no separate price; the price is the package price. Costumes are not checked for clashes, only people and rooms. No registration, forgotten-password or profile screen; chat is requests (send, then reload or poll), not real-time.

**The test payment page.** Route `/thanh-toan-thu/<payment id>`, labelled plainly "Thanh toán thử", with a **Thành công** and a **Thất bại** button; no "Mô phỏng" or other demo wording. It exists after G7: opened before, it shows a message. The amount comes from the API (`POST /api/payments`, then `POST /api/payments/{id}/result`).

**Fix these** (the lecturer's list): no demo controls; no action that leads nowhere (a button is disabled only where the flow disables it, with the reason on screen); no photos of real people; the chat box never covers the page at 360 px; form and calendar labels are never cut off; no early promise to hold a slot (a booking in `Chờ cọc 30%` holds nothing); the exact status names; one story, GS-1024, on every screen.

**Screens.** Our Figma frames (link in `docs/design/README.md`) at 360, 768 and 1280 px are the design. Layout and wording may differ from the lecturer's three screens; behaviour may not differ from the brief.

**Constraints the assistant must not break.**

- Stack: React + Vite + react-router, plain CSS with the custom properties in `client/src/styles/tokens.css`. No CSS framework, no UI kit, no other JavaScript framework, no form library, **no new dependency** — if you think one is needed, ask first and wait.
- Mobile first; breakpoints `48rem` and `80rem` with `min-width`; no fixed widths; no horizontal scroll at 360, 768, 1280 px; no `overflow-x: hidden` on html/body/wrappers.
- Spacing only from `--space-*`; body text ≥ 16 px; contrast ≥ 4.5:1; stand-alone buttons and links ≥ 44 px tall; no `!important`.
- Semantics: header/nav/main/footer; one `<h1>` per screen; no skipped heading level; `<button>` for actions, router `<Link>` for navigation; every input has a visible `<label>`; every image has `alt`. No link to `#`, no demo controls.
- **Follow `docs/api/`.** Call only the endpoints it lists, with the fields it lists. If a screen needs an endpoint or a field that is not there, **stop and tell us**; do not invent it. **Do not edit anything in `docs/api/` or `mock/`** — we change the contract ourselves, in its own commit, and we read `git diff -- docs/api mock` after every request.
- Relative paths only: `/api/...`, never `http://localhost:3001/...`.
- Data: only through `client/src/api/`; nothing the user sees on a main-flow screen is written into a component. Every data-loading screen uses the shared async view: loading, error with **Thử lại**, empty.
- Forms: check what the contract requires before sending; after the first try, one message per field next to it (`aria-describedby`); a `400`'s field messages on the matching fields; values kept after an error; the submit button cannot send twice. The preview upload refuses a wrong type or size before sending.
- After an action, update the screen from the API's answer, without a page reload. An unknown path shows a not-found screen.
- Sign-in with the demo accounts; each role lands on its own home; a protected route goes to `/dang-nhap?next=…` and back.
- Use the exact status names and the GS-1024 story from `AGENTS.md` §1.
- Fonts and CSS are bundled by Vite; nothing is loaded from a CDN.

**How done is checked.** Each step G1–G11 of the task walked with the demo accounts through the app's own links and buttons; `npm run build` then `npx vite preview` with the network off; open each route **directly** (and after a reload) at 360, 768, 1280 px; restart the mock with `MOCK_MODE=slow`, `error`, `empty` and check the loading, error + Retry and empty states, then Retry back in `normal`; the mock's request log shows only contract endpoints and no repeated requests; W3C checker on the rendered `<html>` outerHTML (0 errors); DevTools Accessibility pane for landmarks and labels; `npm run check` passes.

**When you finish a task,** list the files you changed and end with a draft AI-LOG entry.

---

## PA#3 — task prompts

<!-- Paste each task prompt here, in order, before giving it to the assistant:

### <date> · <member> · <task>
<the prompt, verbatim>
-->

How these prompts were recorded: each one was copied verbatim from the Claude Code conversation record (a `.jsonl` file on Vy's machine), and the team keeps that record so a prompt can be compared with it on request. Up to and including 22/11 the prompts were committed after the code of the same task, and each entry says so. From 23/11 each prompt is committed before the code.

### 2026-11-21 · Vy · restructure the PA#2 repository for PA#3

Tool: Claude Code (Claude Opus 5.5), with this folder and the 18/11 scaffold folder `grad-studio/` open. Recorded after the session, verbatim:

> đọc PA#3 và xem thử mình nên cấu trúc lại như thế nào ở bên git của pa2 và tiếp tục thực hiện

### 2026-11-22 · Vy · review and publish the layout branch

Tool: OpenAI Codex (GPT-6). Excerpts from the user's handoff in this conversation, recorded before the documentation corrections; initial read-only review and the local Git identity correction had already happened:

> `git config user.name` đang là `NhatVy177`. Rubric đọc tên tác giả trong commit, nên nên đặt `git config user.name "Nguyễn Nhật Vy"` cho các commit sau.
>
> Theo `AGENTS.md`, các commit không có dòng `Co-Authored-By`.
>
> Xem lại các diff, rồi push nhánh, mở PR để Hằng hoặc Yến review, và xem CI lần đầu có xanh không.

The handoff also says the standing brief needs a team member's approval before React work. This task reviews the layout and prepares its PR; it does not implement auth, the mock or React, and does not delete the old scaffold directory.

### 2026-11-22 · Vy · rebalance the feature owners and plan the days up to PA#6

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim (the prompt Vy sent; the assistant had already discussed the split with Vy in the same conversation):

> Việc cần làm: cập nhật CHỈ file docs/team/KE-HOACH.md (tiếng Việt như phần còn lại của file). Không đụng vào docs/api/, mock/, client/ hay bất kỳ file nào khác.
>
> Ghi lại các quyết định dưới đây của Vy,  có hiệu lực từ 22/11/2026.
>
> 1. Cách chia việc: chia theo tính năng F1–F11, mỗi người làm trọn một tính năng (contract, mock, màn, endpoint, test), không chia theo vai trò người dùng. Giữ câu này ở §2.
> 2. Chuyển toàn bộ F7 sang Vy: "Lịch của tôi", chi tiết booking, trả cọc, kết quả thanh toán, trang thanh toán test và danh sách nhắc lịch. Hằng giữ F1, F3, F6 (khách), F8, F9 (F8 và F9 dùng chung dữ liệu thư viện ảnh nên ở cùng một người). Cập nhật bảng chủ và dòng "Tạm tính khối lượng" kèm số màn ước lượng: Hằng khoảng 10, Yến khoảng 10–11, Vy khoảng 9 cộng phần nền.
> 3. Vy viết contract phía khách của bookings. Tách thành bookings-admin.md (Yến) và bookings-customer.md (Vy) để hai người không sửa chung một file. Sửa checklist Sprint 1 cho khớp. KHÔNG sửa docs/api/README.md, mình sẽ sửa trong commit riêng.
> 4. Sau khi làm xong figma, Hằng và Yến viết contract
> 5. Thay phần thời gian của checklist Sprint 1 và Sprint 2 bằng bảng lịch từng ngày bên dưới. Giữ nguyên mọi hạn của thầy và các mốc nội bộ (25/11, 29/11, 1/12, 2/12).
> 6. tách file như bookings, vì cùng lý do: hai người sửa chung một file thì dễ conflict.
> đã có đề PA4 PA5 và PA6 trong thư mục docs/requires á, có gì đọc ròi chia luôn tới PA6
> 7. Không tick ô checklist nào. Chỉ đổi ngày ở dòng "Cập nhật lần cuối".
>
> Bảng lịch từng ngày:
> - 22/11: hạn Figma của Hằng và Yến. Vy mời cả nhóm vào repo, chốt các quyết định nhỏ, viết auth.md.
> - 23–24/11: Hằng viết contract catalogue.md, conversations.md (phía khách). Yến viết contract conversations.md (phía Admin), admin.md. Vy viết availability.md, payments.md, reminders.md và dựng khung mock.
> - 24–25/11: Hằng viết gallery.md, staff-jobs.md rồi mock route của mình. Yến viết bookings-admin.md rồi mock route của mình. Vy viết bookings-customer.md, dựng khung client, đưa contract-check vào CI.
> - 25/11: Vy review toàn bộ docs/api/, dán standing brief, chốt B5.
> - 26–28/11: làm màn. Hằng: F1, F3, F6 khách, F8, F9. Yến: F4, F5, F6 Admin, F10, F11. Vy: F2, F7.
> - 29/11: demo chéo 2, đi trọn GS-1024 bằng 4 tài khoản.
> - 30/11: responsive 360/768/1280, W3C, chụp ảnh.
> - 1/12: đóng băng tính năng, điền FRONTEND.md, brief.md, AI-LOG, SELF_ASSESSMENT_REPORT.md. Build và nộp
>
> Một commit duy nhất, tên: "Rebalance the feature owners and add the day-by-day plan for sprints 1 and 2". Nếu có chỗ nào mâu thuẫn với rubric hoặc file khác thì dừng lại hỏi mình, đừng tự chọn. Cuối cùng liệt kê file đã đổi và viết bản nháp AI-LOG gồm đề xuất Changed và Rejected để mình quyết định.

The assistant stopped on two contradictions and asked. Vy answered in the same conversation (not part of the prompt above): the database is PostgreSQL; PA#3 is finished, built and submitted on 1/12 with 2/12 as the buffer; R9 (reminder e-mails) moves to Yến.

### 2026-11-22 · Vy · write the sign-in contract

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim:

> Việc cần làm: viết contract đăng nhập. CHỈ sửa docs/api/README.md và tạo docs/api/auth.md. Không đụng vào mock/, client/, server/ hay file nào khác. Theo AGENTS.md §4 và các quy ước trong docs/api/README.md.
>
> Hai commit, theo thứ tự:
>
> Commit 1, tên "Update the contract file owners in docs/api/README.md after the split of bookings and conversations": sửa bảng Resources và cột Owner theo KE-HOACH.md §2 và §7: auth.md, availability.md, payments.md, reminders.md, bookings-customer.md là của Vy; catalogue.md, conversations-customer.md, gallery.md, staff-jobs.md là của Hằng; conversations-admin.md, bookings-admin.md, admin.md là của Yến. Thêm một dòng nói thầy gửi ví dụ theo thứ tự chữ cái nên "-admin" chạy trước "-customer". Không làm gì khác trong file này.
>
> Commit 2, tên "Add sign-in and current-user endpoints to the auth contract": tạo docs/api/auth.md với hai endpoint:
> - POST /api/auth/login, ai cũng gọi được. Body: email (chuỗi, bắt buộc, đúng dạng e-mail, tối đa 254 ký tự), password (chuỗi, bắt buộc, 1–100 ký tự). 200 trả { token, user: { id, name, role } }, role là một trong customer, staff, admin, superadmin. 400 VALIDATION_FAILED có thông báo cho từng trường. 401 UNAUTHENTICATED khi sai mật khẩu hoặc e-mail không tồn tại, và hai trường hợp này phải có CÙNG một câu trả lời.
> - GET /api/auth/me, mọi vai trò đã đăng nhập. 200 trả { user: { id, name, role } }. 401 khi thiếu token hoặc token sai.
> Đăng xuất làm ở client (quên token), không có endpoint.
> Mỗi endpoint có: ai được gọi, trường và giới hạn, câu trả lời thành công, mọi câu trả lời lỗi, và ít nhất một cặp ví dụ request rồi response trong khối http. Dùng tài khoản trong FRONTEND.md §3, và Authorization: Bearer {{token:linh}}. Ví dụ phải chạy đúng thứ tự trên một mock mới khởi động. Cuối file có mục "## Changes" để trống. Thêm hai dòng của hai endpoint vào bảng Endpoints trong docs/api/README.md ở commit này.
>
> Nếu có chỗ mâu thuẫn với rubric hoặc file khác, hoặc cần một endpoint hay trường chưa có trong contract, thì dừng lại hỏi mình, đừng tự chọn. Cuối cùng liệt kê file đã đổi và viết bản nháp AI-LOG với đề xuất Changed và Rejected để mình quyết định.

### 2026-11-22 · Vy · replace SQLite with PostgreSQL in the docs

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim (the earlier question, "sao chỗ này còn schema sqlite z", was sent with a pasted excerpt of KE-HOACH.md Sprint 0 and is not part of this prompt):

> sửa luôn cả 3 file để đồng nhất việc dùng PostgreSQL, xong r thì bắt đầu task của Vy nhen

### 2026-11-22 · Vy · availability and reminders contracts

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim. Vy then decided that commit 2 (reminders) waits until `payments.md` exists, so only commit 1 was done in this session:

> Việc cần làm: viết contract kiểm tra trùng lịch và contract nhắc lịch. CHỈ sửa docs/api/README.md và tạo docs/api/availability.md, docs/api/reminders.md. Không đụng vào mock/, client/, server/, brief.md, AI-LOG.md hay file nào khác. Theo AGENTS.md §4 và các quy ước trong docs/api/README.md. Làm trên nhánh mới vy/sprint1-contracts, tách từ vy/auth-contract.
>
> Quy tắc giữ chỗ: Booking Chờ cọc 30% không giữ slot; endpoint kiểm tra không đặt hoặc giữ chỗ.
>
> Hai commit, theo thứ tự:
>
> Commit 1, tên "Add the clash check endpoint to the availability contract": tạo docs/api/availability.md với một endpoint POST /api/availability/check, CHỈ admin gọi được (superadmin không). Body: items (mảng 1–10 phần tử, bắt buộc). Mỗi phần tử có resources (mảng 1–5 chuỗi dạng "staff:mai", "staff:tuan", "room:phong-b"), start và end (ISO 8601 có múi giờ +07:00, end phải sau start, khoảng nửa mở [start, end)). Trường lạ bị từ chối 400 như auth.md. 200 trả { available: boolean, clashes: [...], suggestion: { items: [...], note: "..." } hoặc null }. Mỗi phần tử trong clashes có: itemIndex, resource, busyFrom, busyTo, message (tiếng Việt, nói bằng chữ ai bận từ mấy giờ đến mấy giờ, ví dụ "Mai bận 08:00–12:00 ngày 24/10/2026."). suggestion.items cùng dạng với items của request nhưng ở giờ trống, note là câu giải thích bằng chữ. suggestion là null khi không có trùng, và cũng là null khi có trùng nhưng không tìm được giờ thay thế. Có trùng vẫn trả 200 với available=false, vì đây là câu hỏi kiểm tra, không phải ghi dữ liệu (409 SLOT_CLASH dành cho endpoint ghi như tạo booking). Lỗi: 400 VALIDATION_FAILED có thông báo cho từng trường, 401, 403, 404 NOT_FOUND khi một resource không tồn tại, 500. Ví dụ, đúng theo câu chuyện GS-1024 ngày 24/10/2026, Linh muốn chụp lúc 09:00: (a) trang điểm 08:00–09:00 với staff:mai và chụp 09:00–11:00 với staff:tuan + room:phong-b → available=false, một clash vì Mai bận 08:00–12:00, suggestion là trang điểm 13:00–14:00 với Mai và chụp 14:00–16:00 với Tuấn ở Phòng B; (b) chính bộ giờ gợi ý đó → available=true, clashes là [], suggestion là null; (c) trang điểm 12:00–13:00 với Mai → available=true, để chứng minh 12:00–13:00 không trùng với 08:00–12:00; (d) một ví dụ 400, một ví dụ 403 dùng {{token:linh}}. Các ví dụ dùng {{token:thao}} và phải chạy đúng khi mock mới khởi động, chỉ dựa vào dữ liệu có sẵn từ đầu. Thêm dòng của endpoint vào bảng Endpoints trong docs/api/README.md ở commit này. Cuối file có mục "## Changes" để trống.
>
> Commit 2, tên "Add the reminder list endpoint to the reminders contract": tạo docs/api/reminders.md với một endpoint GET /api/reminders, CHỈ customer gọi được, chỉ trả nhắc lịch của chính người đó. 200 trả { reminders: [...] }. Mỗi phần tử có: id, bookingCode (ví dụ "GS-1024"), milestone (chữ mô tả mốc nhắc, ví dụ "Trang điểm 13:00"), sendAt (ISO, bằng mốc sớm nhất của booking trừ số giờ nhắc trước, mặc định 24 giờ; với GS-1024 là 23/10/2026 13:00 vì mốc sớm nhất là trang điểm 13:00), channels (mảng gồm "email" và "account"), emailStatus (một trong "Chưa gửi", "Đã gửi", "Gửi lỗi"). Lỗi: 401, 403 khi vai trò khác customer, 500. Ví dụ: Linh gọi và nhận nhắc lịch của GS-1024. File này chạy sau payments.md trong thứ tự gửi ví dụ. Đối chiếu dữ liệu khởi tạo và ví dụ payments; nếu chưa có thì báo phần phụ thuộc chưa chốt, không tự giả định. Dùng "…" cho những giá trị không cố định như id. Thêm một ví dụ 403 dùng {{token:thao}}. Thêm dòng của endpoint vào bảng Endpoints trong docs/api/README.md ở commit này. Cuối file có mục "## Changes" để trống.
>
> Được định nghĩa trường trong phạm vi hai endpoint được giao; nếu cần sửa contract khác hoặc thêm endpoint ngoài phạm vi thì hỏi mình, đừng tự chọn. Nếu có chỗ mâu thuẫn với rubric hoặc file khác thì cũng dừng lại hỏi. Cuối cùng liệt kê file đã đổi, rồi gửi mình bản nháp entry cho brief.md và AI-LOG.md (đề xuất Changed và Rejected để mình quyết định). Chưa ghi hai file đó cho đến khi mình duyệt.

### 2026-11-22 · Vy · update the README: how to run, how to find your tasks

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim:

> cập nhật file readme, cách chạy dự án (nếu có), cách các thành viên đọc để biết phân công của mình

### 2026-11-22 · Vy · apply the confirmed follow-ups

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim. The four items are the assistant's list from the message before it, not Vy's words:

> 1. sửa dòng 409 SLOT_CLASH (chữ "costume") trong docs/api/README.md
> 2. điền docs/team/PO-DECISIONS.md (cần link bài đăng)
> 3. sửa KE-HOACH.md §5 (hạn viết contract B5)
> 4. ghi entry AI-LOG cho việc sửa auth.md (a8256d4)

Vy's answer, verbatim:

> 1,2,3,4 làm đi

### 2026-11-22 · Vy · add the product owners' post link to PO-DECISIONS.md

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim:

> https://www.facebook.com/share/p/1JgprcHUeE/
> đây là link bài t đã đăng vào ngày 5/11, và hôm nay 22/11 t có trả lời một số câu hỏi về đồ án ở dưới comment.
> Việc cần làm: điền link bài đăng vào docs/team/PO-DECISIONS.md. CHỈ sửa file đó. Không đụng vào file nào khác.
>
> Một commit, tiêu đề là một câu tiếng Anh. Nếu thiếu link cho một dòng, hoặc link không đúng dạng URL, thì dừng lại hỏi mình, đừng tự điền.

Vy then sent two links to the comments under the post, verbatim. They were not in the prompt above, and which of the ten rows each one answers was not said:

> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798

Vy then said which row each link belongs to, verbatim:

> bình luận là câu hỏi từ 1-10 và trả lời cũng trả lời theo thứ tự từ 1-10

And, when asked whether the posted answers differ from the text in the file, verbatim:

> tôi không đăng khác, ghi đi

### 2026-11-22 · Vy · write the mock skeleton

Tool: Claude Code (Claude Sonnet 5.5). Recorded after the session, verbatim (the doubled words in the branch sentence are Vy's own):

> Việc cần làm: viết khung mock. CHỈ sửa trong mock/. Không đổi package.json (script "mock" đã có sẵn). Không đụng vào docs/api/, client/, server/, brief.md, AI-LOG.md. Theo AGENTS.md §2 (mock chỉ dùng module có sẵn của Node, không npm package) và §4 (mock trả lời đúng từng ví dụ trong docs/api/). Làm trên nhánh  dùng nhánh vy/mock-skeleton Chạy npm run check trước mỗi commit.
>
> Ba commit, theo thứ tự:
>
> Commit 1, tên "Add the mock server skeleton with the four modes and the request log": mock/server.mjs dùng node:http, nghe ở PORT (mặc định 3001); đọc mock/data/*.json theo đường dẫn của chính server.mjs (import.meta.url), không phụ thuộc thư mục đang đứng; một bảng route gồm method + path + vai trò được gọi; MOCK_MODE hoặc ?mode= chọn normal (chờ khoảng 150 ms), slow (chờ 2 giây), error (mọi request trừ POST /api/auth/login trả 500 INTERNAL đúng dạng lỗi trong docs/api/README.md), empty (mọi mảng trong câu trả lời thành [], kể cả mảng nằm trong đối tượng; đối tượng đơn vẫn trả; không sửa trường nào khác); đường dẫn không có trong bảng trả 404 NOT_FOUND; mỗi request in một dòng "METHOD /path status"; body hỏng trả 400 VALIDATION_FAILED. Cập nhật mock/README.md ngắn gọn cho đúng.
>
> Commit 2, tên "Add the demo accounts and the sign-in endpoints to the mock": mock/data/users.json với các tài khoản trong FRONTEND.md §3 (linh, thao, mai, tuan, superadmin; mật khẩu demo1234). Cho mỗi tài khoản một id ổn định, đặt theo mẫu u-<tên> (u-linh, u-thao, u-mai, u-tuan, u-superadmin). Token là token-<id người dùng>. POST /api/auth/login và GET /api/auth/me trả lời đúng mọi ví dụ trong docs/api/auth.md, gồm giới hạn trường, thông báo từng trường, trường lạ, và hai câu 401 giống hệt nhau.
>
> Commit 3, tên "Add the clash check endpoint to the mock": mock/data/busy.json và POST /api/availability/check theo docs/api/availability.md. Thứ tự kiểm tra: 401, rồi 403 (chỉ admin gọi được), rồi 400, rồi 404. Tài nguyên hợp lệ chỉ có staff:mai, staff:tuan, room:phong-b; tài nguyên khác trả 404. Dữ liệu chỉ cần đúng các khoảng rảnh/bận mà phần "Data the examples need" ghi (ngày 24/10/2026, Mai bận 08:00–12:00). Phát hiện trùng với khoảng bận và giữa các item trong cùng request (otherItemIndex). suggestion là đáp án cố định trong mock/data khi có trùng và danh sách items của request giống hệt ví dụ đầu của availability.md; mọi trường hợp khác suggestion là null. Trả lời đúng mọi ví dụ trong docs/api/availability.md.
>
> Sau commit 3, gửi từng ví dụ trong README (docs/api), auth.md và availability.md vào mock mới khởi động, theo đúng thứ tự: README, rồi các file theo chữ cái, từ trên xuống. Dùng một script tạm đặt NGOÀI repo (không commit): thay {{token:<tên>}} bằng token lấy từ đăng nhập thật của tài khoản đó, coi … là "bất kỳ giá trị nào". Báo từng ví dụ đúng hay sai. Thử cả bốn chế độ với một đường dẫn. Nếu ví dụ nào mock không trả lời được đúng mà không sửa contract, hoặc cần endpoint hay trường chưa có trong contract, thì dừng lại hỏi mình, đừng tự chọn. Cuối cùng liệt kê file đã đổi, rồi gửi mình bản nháp entry cho brief.md và AI-LOG.md (đề xuất Changed và Rejected để mình quyết định). Chưa ghi hai file đó cho đến khi mình duyệt.

### 2026-11-25 · Vy · update KE-HOACH.md to the new split and dates

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim (the list is Vy's Jira text, pasted in the message):

> bạn chỉnh lại file kế hoạch giúp mình sao cho theo ý này
>
> Dựng khung React (WG-9) — Vy — 27/11
> Contract: catalogue, conversations-customer — Hằng — 27/11
> Contract: gallery, staff-jobs — Hằng — 27/11
> Contract: conversations-admin, bookings-admin — Yến — 27/11
> Contract: payments, reminders, bookings-customer, admin — Vy — 27/11
> Mock phần của mình — mỗi người — 28/11
> Màn F1, F3, F6 khách, F9 — Hằng — 30/11
> Màn F4, F5, F6 Admin, F10 — Yến — 30/11
> Màn F2, F7, F8, F11 — Vy — 30/11
> Demo chéo, responsive, W3C — cả nhóm — 30/11
> Nộp PA#3 — Vy — 1/12
>
> à sửa cái bảng tính năng ai sỡ hữu tính năng nào luôn nhen, bỏ cột review đi, rùi check lại đúng với kế hoạch đã giao trên jira chưa nhé. Nào có commit thì nhớ ghi brief lại nhé, xong coe r ai-log

### 2026-11-25 · Vy · sync README.md, docs/api/README.md and AGENTS.md with the new plan

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. Vy pasted the assistant's own list of the three stale places from its previous reply and added the words after it; the screenshot Vy attached shows the F7 e-mail reminder row of the README owner table. The same message also asked a question about F7 and about the AI-LOG wording; those are answered in chat and are not tasks:

> sửa README.md (dòng 45–60) còn bảng chủ tính năng có cột Review, F8 ở Hằng, F11 ở Yến.
> docs/api/README.md dòng 124 còn admin.md ghi Yến.
> AGENTS.md §7 vẫn ghi "another member reviews (see KE-HOACH.md §2)", mà §2 giờ không còn cột Review. cho phù hợp kế hoạch
> mình muốn hỏi F7 là chức năng bắt buộc có trong rubic à hay là tính năng thêm của mình

### 2026-11-25 · Vy · fix the duplicate AI-LOG entry numbers before merging main

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. The second paragraph is the assistant's own proposal from its previous reply, which Vy pasted into the message:

> Bạn giúp minh sửa số entry AI-LOG trùng nhen bằng cách
> Số entry AI-LOG trùng: main đã có entry 12 của Hằng ("no-middle-dot rule"), trong khi nhánh này có entry 12 (khung mock) và 13. Khi merge main vào nhánh sẽ đụng ở AI-LOG.md. Cách xử lý đúng quy tắc là merge main vào nhánh rồi đánh số lại entry của bạn thành 13 và 14, kèm cập nhật số trong brief.md nếu có tham chiếu.

### 2026-11-25 · Vy · write the payments, reminders and admin contracts

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. The last paragraph is a question to the assistant, answered in chat:

> Việc cần làm: viết ba contract payments.md, reminders.md, admin.md. CHỈ sửa docs/api/README.md (bảng Endpoints) và tạo ba file đó. Không đụng mock/, client/, server/, brief.md, AI-LOG.md. Theo AGENTS.md §4 và quy ước trong docs/api/README.md. Nhánh vy/payments-contracts, ba commit, mỗi file một commit, tên là một câu tiếng Anh.
> Luồng thanh toán thử: Sau khi đồng ý booking, màn hình hiển thị số tiền thanh toán thì khách bấm trả cọc thì gọi POST /api/payments, server tự tính số tiền (R3: 540.000đ cho GS-1024) và trả về đường dẫn tới trang thanh toán thử. Trang đó có hai nút Thành công và Thất bại, gọi tiếp một endpoint để chốt kết quả. Thành công thì booking thành Đã đặt lịch sau khi kiểm tra lại tài nguyên; thất bại thì giữ Chờ cọc 30%, cho thử lại không giới hạn (quyết định PO).
> Ví dụ phải chạy đúng khi mock mới khởi động, thứ tự chữ cái. Nếu cần endpoint hay trường ngoài phạm vi, hoặc bookings-admin.md chưa có mà ví dụ cần, thì dừng lại hỏi. Cuối cùng liệt kê file đã đổi.
> Với cho mình hỏi, ở phần này mình chỉ làm mô phỏng và để giao diện có dòng mô phỏng luôn hay nên làm việc thanh toán thật từ bây giờ

### 2026-11-25 · Vy · finalise the standing brief

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. The first sentence answers the assistant's options A, B and C from its previous reply:

> Mình chọn cách thêm danh sách G1–G11 ngắn, các quyết định PO, mục "Fix these" và ghi chú trang thanh toán thử, khoảng 15 dòng, rồi mới chốt.
> Đây là link figma prototype của dự án: https://zebra-snail-31177136.figma.site
> Dán nó vào làm tin nhắn đầu của phiên làm việc React rồi mới giao việc dựng khung client/

Vy then approved the assistant's draft of the final text without changing it, and gave the Figma link, verbatim. The pasted draft is the assistant's own text from its previous reply:

> mình xin chốt lại
>
> Link Figma: https://zebra-snail-31177136.figma.site .
> đúng link rồi nhé, bạn chỉ cần dán vào

### 2026-11-25 · Vy · build the client/ skeleton

Tool: Claude Code (Claude Opus 5.5). Committed before the work. Vy pasted the whole standing brief above (lines 9 to 60 of this file, as they stood) and then wrote the task below, verbatim:

> Việc cần làm: dựng khung client/. CHỈ sửa trong client/ (và package-lock.json của nó). Không đụng docs/api/, mock/, server/, AGENTS.md. Làm tiếp trên nhánh vy/payments-contracts, push một lần khi mình bảo.
>
> Bốn commit, theo thứ tự, tên là một câu tiếng Anh:
>
> 1. client/package.json với React 19, react-dom, react-router, Vite và plugin React (đúng stack trong AGENTS.md §2, không thêm gói nào khác), cùng package-lock.json.
> 2. vite.config.js chuyển /api tới http://localhost:3001 ở cả server.proxy và preview.proxy; index.html; src/main.jsx; src/styles/tokens.css với thang --space-1 đến --space-8, màu và font theo Figma.
> 3. src/api/ (gắn token, chuẩn hóa lỗi theo một kiểu lỗi trong docs/api/README.md), AuthContext đọc qua một hook, RequireRole (chưa đăng nhập thì sang /dang-nhap?next=… rồi quay lại; sai vai trò thì màn "không có quyền"), component <AsyncView> (đang tải, lỗi kèm Thử lại, trống).
> 4. Router với layout theo vai trò, màn đăng nhập K4 (F2) theo auth.md, trang chủ trống cho từng vai trò, màn 404.
>
> Kiểm tra: npm run check; npm run build rồi npx vite preview với mock chạy; đăng nhập bằng 5 tài khoản demo, mỗi vai trò vào đúng trang chủ; mở route được bảo vệ khi chưa đăng nhập; thử mock slow, error, empty với /api/auth/me; ba độ rộng 360, 768, 1280. Nếu cần endpoint hay trường chưa có trong contract, hoặc cần gói ngoài danh sách trên, thì dừng lại hỏi. Cuối cùng liệt kê file đã đổi.

### 2026-11-25 · Vy · fix the client lock file that failed CI

Tool: Claude Code (Claude Opus 5.5). Committed before the work, verbatim. The three steps are the assistant's own proposal from its previous reply, after CI failed on `npm ci` in the Client build step; Vy pasted them under the first line:

> hãy sửa lại những lỗi này:
> Tạo lại client/package-lock.json cho đủ các gói phụ đó. Không thêm hay đổi gói nào trong package.json.
> Kiểm tra bằng npm ci với npm 10 (bản CI dùng với Node 22), rồi vite build.
> Commit riêng, tên kiểu "Regenerate the client lock file so npm ci works on Linux", rồi push. CI sẽ chạy lại và phải xanh mới merge được.

### 2026-11-25 · Vy · mock for admin, payments and reminders

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim.

> Việc cần làm: viết mock cho admin, payments và reminders.
> Đọc trước: docs/api/admin.md, payments.md, reminders.md, mock/server.mjs.
> Làm theo thứ tự, mỗi phần một commit:
> 1. Mock cho admin (accounts, settings)
> 2. Mock cho payments (tạo, xem, gửi kết quả)
> 3. Mock cho reminders
> Kiểm tra: gửi từng ví dụ trong contract vào mock và so sánh, thử cả 4 chế độ, npm run check.
> Không làm: mock của bookings-customer, không thêm gói npm.

### 2026-11-26 · Vy · record the five PO answers in PO-DECISIONS.md

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. The earlier questions and drafts of these answers were a question-and-answer talk and are not recorded here; Vy then changed the wording a little and posted this text. Vy pasted the links below the text; they are the question and Vy's reply in the course group.

> Bạn giúp mình commit file PO-DECISIONS.md nhen.
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28852825087749622: link trả lời
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465: link câu hỏi
> nội dung trả lời của mình có 1 xíu thay đổi so với bạn
>
> 1. [G8, G9 · Khách · Trả 70%]
> Điều kiện "sau buổi chụp" xác định bằng trạng thái việc, không bằng đồng hồ. Khách chỉ trả 70% khi nhân viên đã cập nhật việc chụp ảnh của booking là Hoàn thành và khách đã lưu danh sách ảnh chọn. Khi chưa đủ điều kiện, nút trả 70% bị khóa và có chữ nói lý do.
> 2. [G10, G4 · Admin · Hủy booking]
> Hội thoại giữ nguyên Đã chốt lịch, không thêm trạng thái hội thoại mới. Booking hiển thị Đã hủy. Một hội thoại chỉ gắn một booking, nên khách muốn đặt lại thì gửi yêu cầu mới (xem câu 5).
> 3. [G6 · Khách · Từ chối giờ đề xuất]
> Hội thoại giữ Đang tư vấn. Admin được đề xuất giờ khác trong cùng hội thoại, không giới hạn số lần. Nút Tạo booking vẫn khóa cho đến khi khách đồng ý giờ, lúc đó hội thoại mới sang Đã chốt lịch.
> 4. [G1, G9 · Gói dịch vụ]
> Brief chỉ cố định Gói Tốt nghiệp Premium (GS-1024: 2 giờ, 30 ảnh chỉnh, 1.800.000đ). Các gói còn lại nhóm tự đặt, miễn mỗi gói có tên, thời lượng, số ảnh chỉnh và giá, và mỗi dịch vụ có ít nhất một gói. Giá "từ …đ" là giá thấp nhất của dịch vụ. Với Kỷ yếu lớp (từ 350.000đ/người), brief không quy định cách tính. Nhóm có thể tính giá booking bằng đơn giá mỗi người nhân số người, hoặc theo gói cố định. Dù tính cách nào, giá và cọc 30% phải do máy chủ tính (R3), và số ảnh khách được chọn là số ảnh chỉnh của gói (R5).
> 5. [G3 · Khách · Hỏi hoặc gửi yêu cầu]
> Nối vào hội thoại gần nhất của khách nếu hội thoại đó chưa Hoàn thành và chưa có booking, kể cả khi tin mới là một yêu cầu đặt lịch khác. Nếu hội thoại đó đã có booking (Đã chốt lịch) thì một yêu cầu đặt lịch mới mở hội thoại mới. Một câu hỏi thường (ví dụ nhắn xin hủy, theo câu trả lời 3 của bài trả lời trước) vẫn nối vào hội thoại cũ. Hội thoại đã Hoàn thành thì tin mới luôn mở hội thoại mới. Một hội thoại chỉ gắn một booking.

### 2026-11-26 · Vy · put the teacher's contract-check into CI

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. The text is the prompt the assistant proposed in its previous reply, which Vy pasted and sent, with one line of Vy's own at the end.

> Việc cần làm: đưa contract-check của thầy vào CI.
> Đọc trước: docs/requires/contract-check-README.md, docs/requires/contract-check.mjs (chỉ đọc, KHÔNG sửa file nào trong hai file này), .github/workflows/ci.yml (đoạn comment "Sprint 1"), HARNESS.md bảng gate (dòng "Contract check").
> Làm theo thứ tự, mỗi phần một commit:
> 1. Commit nguyên trạng hai file docs/requires/contract-check.mjs và contract-check-README.md như thầy gửi.
> 2. Trong ci.yml thay đoạn comment bằng bước thật, đặt sau Lint và trước Client build: khởi động mock ở nền trên cổng 3001, chờ đến khi nó trả lời, chạy `node docs/requires/contract-check.mjs --base http://localhost:3001`, rồi dừng mock. Chỉ dùng Node có sẵn, không thêm gói.
> 3. Điền ngày thêm vào dòng "Contract check" của bảng gate trong HARNESS.md.
> Kiểm tra: chạy lại đúng các lệnh của bước CI trên máy với mock mới (phải ra 39/39, exit 0); thử trên bản sao tạm một ví dụ bị sửa sai để thấy exit 1 (không commit bản sửa); npm run check; push và xem CI xanh.
> Không làm: không sửa contract-check.mjs hay README của nó, không sửa docs/api/ hay mock/, không chuyển file sang thư mục khác, không thêm gói npm. Nếu bước CI cần gì ngoài danh sách trên thì dừng lại hỏi.
>
> Mình đã bỏ git checkout client/package-lock.json trưowcs đó rồi nha.

### 2026-11-26 · Vy · fix the port in AGENTS.md and finish the contract-check log

Tool: Claude Code (Claude Sonnet 5.5). Committed before the work, verbatim. Vy answered the assistant's two draft lines for the AI-LOG entry of the contract-check task.

> bạn sửa AGENTS.md cho khớp cổng 3001  giúp mình nhé
> thêm câu tự sửa ở mục went wrong cụ thể  trước khi commit: ở HARNESS.md mình lỡ đổi cả cột lệnh, trong khi prompt chỉ bảo điền ngày

### 2026-11-26 · Vy · record PO answers 16 to 31 and the follow-up work

Tool: Claude Code (Claude Opus 5.5). Committed before the work, verbatim, except that trailing spaces at line ends are dropped. The prompt is the assistant's draft with the gaps filled in by Vy; the posted answers inside it are what Vy posted in the course group, after drafting them with the assistant in a question-and-answer talk.

> Việc cần làm: ghi các câu trả lời PO mới vào docs/team/PO-DECISIONS.md và thêm việc phát sinh vào docs/team/KE-HOACH.md.
> Đọc trước: docs/team/PO-DECISIONS.md (định dạng 15 dòng đã có), docs/team/KE-HOACH.md.
> Chỉ sửa hai file đó. Không sửa docs/api/, mock/, client/.
>
> Dữ liệu:
> - Bài 3 (3 câu, hỏi bởi Hoàng Đức), đăng ngày [26/11]:
>   link câu hỏi: https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28853607607671370
>   link trả lời: https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28852226657809465&reply_comment_id=28854602184238579
>   nội dung đã đăng:
>
> 1. [G3, G6, G10 · Kỷ yếu lớp · Số người] Nhóm tự chọn người nhập, miễn booking luôn có số người trước khi tạo. Gợi ý: khách nhập khi gửi yêu cầu đặt lịch, còn nếu khách chỉ chat thì Admin hỏi trong chat rồi nhập khi tạo booking. Brief không quy định số người tối thiểu hay tối đa, nhóm tự đặt (ví dụ tối thiểu 1) và máy chủ phải kiểm tra là số nguyên trong giới hạn đó. Sửa số người sau khi tạo booking là không bắt buộc. Nếu nhóm cho sửa, nên chỉ cho khi booking còn Chờ cọc 30%, máy chủ tính lại giá và cọc. Sau khi đã cọc (Đã đặt lịch) thì không sửa, vì giá và cọc đã chốt (theo câu trả lời 6: Admin không tự sửa giá).
> 2. [G3 · Hội thoại gần nhất] Theo tin nhắn mới nhất. Nhưng với quy tắc ở câu 5 thì mỗi khách chỉ có tối đa một hội thoại chưa Hoàn thành và chưa có booking, vì tin mới luôn được nối vào hội thoại đó. Nên thường không phải chọn giữa hai hội thoại. Nếu dữ liệu có nhiều hơn một (ví dụ dữ liệu mẫu), lấy cái có tin nhắn mới nhất.
> 3. [G5, G6 · Đề xuất giờ] Đề xuất mới thay đề xuất cũ. Đề xuất cũ hết hiệu lực: khách không còn đồng ý hoặc từ chối được, màn hình hiện chữ cho biết nó đã được thay bằng đề xuất mới. Chỉ đề xuất mới nhất trả lời được. Như vậy hội thoại không bao giờ có hai giờ cùng chờ đồng ý, và Đã chốt lịch luôn ứng với đúng một giờ.
>
> - Bài 4 (13 câu, câu hỏi Ẩn danh, đăng ngày [26/11]:
>   link câu hỏi: có 3 link https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28855464487485682
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28855467304152067
>   link trả lời:
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858446627187468
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858450227187108
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28855460470819417&reply_comment_id=28858454523853345
>   nội dung đã đăng:
> Phần I. Thanh toán
>
> Chào các bạn, nhóm mình trả lời theo từng câu.
>
> Khi dẫn câu trả lời cũ, nhóm mình ghi: bài 1 là 10 câu trả lời cho câu hỏi của bạn Nhựt Lê ngày 22/11; bài 2 là 5 câu trả lời cho câu hỏi của bạn Hoàng Đức ngày 26/11; bài 3 là 3 câu trả lời tiếp theo cho bạn Hoàng Đức.
>
> 1. Khôi phục booking đã thu cọc nhưng trùng lịch
> Admin đổi giờ ngay trên booking hiện tại, khách không phải thanh toán lại: khoản cọc đã thu được bảo lưu cho giờ mới. Khi Admin đổi giờ một booking Chờ cọc 30% đã có khoản cọc Đã thanh toán, máy chủ kiểm tra lại người và phòng ở giờ mới (R1, R7). Nếu còn trống, booking sang Đã đặt lịch bằng khoản cọc đã nhận, gán nhân viên và đặt nhắc lịch như khi cọc thành công (R4). Nếu trùng, hệ thống từ chối kèm lý do và booking giữ nguyên. Không có yêu cầu hay nút nào tự đặt trạng thái Đã đặt lịch (R6).
> Cách này chỉ áp dụng khi giữ nguyên gói. Khách muốn đổi sang gói khác, hoặc không muốn chụp nữa, thì Admin hủy booking (Đã hủy) và studio hoàn cọc ngoài hệ thống. Nếu đổi gói thì tạo booking mới theo gói mới, hệ thống không bù trừ chênh lệch. Câu này thay phần "hoặc hủy rồi tạo booking mới" của bài 1, câu 8, cho trường hợp lịch bị chiếm sau khi cọc.
>
> 2. Hủy booking khi khách đang thanh toán
> Mỗi lần thanh toán (cọc hoặc 70%) có thời hạn. Nhóm tự đặt thời hạn, nhưng phải bằng thời hạn giao dịch mà nhóm gửi cho cổng thanh toán, để cổng không nhận tiền sau khi hệ thống đã coi khoản đó hết hạn. Gợi ý: 15 phút. Trong lúc khách có một khoản Chờ thanh toán còn hạn, Admin chưa hủy được booking: hệ thống từ chối (409) và nói rõ khách đang thanh toán, đến mấy giờ thì hủy được. Quá hạn mà chưa có kết quả thì khoản đó tính là Thất bại. Lúc đó Admin hủy được, còn kết quả gửi tới sau đó bị từ chối, khách muốn trả thì tạo khoản mới (bài 1, câu 7).
> Có một trường hợp rất hiếm: cổng vẫn báo thành công sau khi booking đã hủy (ví dụ kết quả đến trễ). Khi đó hệ thống ghi nhận khoản đã thu (Đã thanh toán), booking giữ Đã hủy, và studio hoàn tiền ngoài hệ thống như khi hủy thường (bài 1, câu 3). Áp dụng cho cả cọc và 70%.
>
> 3. Đổi lịch khi khách đang thanh toán cọc
> Admin chưa đổi lịch được trong lúc khách có một khoản Chờ thanh toán còn hạn, giống như hủy ở câu 2: hệ thống từ chối (409) và nói rõ khách đang thanh toán, đến mấy giờ thì đổi được. Như vậy khách luôn trả tiền cho đúng giờ mình đã đồng ý. Khi đã có kết quả, hoặc khoản đó hết hạn, Admin đổi giờ bình thường (bài 1, câu 5). Nếu thanh toán thành công thì booking được kiểm tra lại theo giờ 09:00 lúc khách trả. Nếu giờ đó đã bị chiếm, booking giữ Chờ cọc 30%, khoản cọc được bảo lưu và Admin đổi sang giờ khác như câu 1.
>
> Phần II. Lịch chụp và quản lý booking
>
> 4. Giới hạn thời gian đặt lịch
>
> Khoảng thời gian là nửa mở [bắt đầu, kết thúc) (quy ước nhóm mình chọn): lịch kết thúc 14:00 thì lịch khác bắt đầu 14:00 trên cùng nhân viên hoặc phòng được, không cần khoảng đệm.
> Lịch phải nằm trong giờ mở cửa do Superadmin cài đặt (ngày thường thứ Hai đến thứ Sáu, cuối tuần thứ Bảy và Chủ nhật): giờ bắt đầu không sớm hơn giờ mở, giờ kết thúc không muộn hơn giờ đóng. Khi Admin đề xuất giờ, tạo booking hoặc đổi giờ mà lịch nằm ngoài giờ mở cửa, hệ thống từ chối và nói lý do bằng chữ (ví dụ "Thứ Bảy studio mở 07:30–20:00"), như khi trùng lịch. Giờ khách gửi trong yêu cầu chỉ là mong muốn, không bị chặn. Giờ mở cửa trong dữ liệu mẫu phải bao được lịch của GS-1024 (thứ Bảy 24/10/2026, từ 09:00 đến 16:00).
> Hệ thống không từ chối lịch trong quá khứ và không có thời gian đặt trước tối thiểu, khách đặt trong ngày cũng được. Lý do: câu chuyện bắt buộc GS-1024 (ngày 24/10/2026) đã nằm trong quá khứ lúc chấm, mà R1 và R9 vẫn được thử trên đúng ngày đó, nên mọi quy tắc tính từ giờ hiện tại đều làm hỏng nó.
> Superadmin đổi giờ mở cửa thì các booking đã có giữ nguyên, kể cả khi chúng nằm ngoài giờ mới. Lần kiểm tra lại khi cọc chỉ xét người và phòng (R4). Chỉ khi Admin đổi giờ booking đó sau này thì giờ mới phải nằm trong giờ mở cửa hiện tại.
> 5. Đề xuất giờ mới sau khi khách đã đồng ý
> Admin được gửi đề xuất khác khi chưa tạo booking. Đề xuất đã đồng ý hết hiệu lực, hội thoại quay về Đang tư vấn, và nút Tạo booking khóa cho đến khi khách đồng ý đề xuất mới. Admin không tạo booking theo giờ đã đồng ý trước đó được nữa. Việc quay về chỉ xảy ra khi chưa có booking, nên một hội thoại luôn chỉ ứng với một giờ đã đồng ý. Câu này bổ sung bài 1, câu 4: hội thoại giữ Đã chốt lịch từ khi khách đồng ý đến Nhận ảnh, trừ trường hợp này (chưa có booking và Admin gửi đề xuất mới).
>
> 6. Khách hàng có nhiều hội thoại
> Một khách có thể có nhiều booking (ví dụ chụp tốt nghiệp rồi chụp thêm chân dung/CV). Mỗi booking nằm trong một hội thoại riêng, nên khách có thể có nhiều hội thoại cùng lúc. Câu này làm rõ bài 3, câu 2, về "hội thoại gần nhất":
>
> Gửi từ trang dịch vụ (không chọn hội thoại nào): mọi tin, cả tin nhắn chat lẫn yêu cầu đặt lịch, nối vào hội thoại chưa có booking và chưa Hoàn thành. Trong ví dụ của các bạn là hội thoại A. Mỗi khách chỉ có tối đa một hội thoại như vậy. Nếu không có, yêu cầu đặt lịch mở hội thoại mới, còn tin nhắn chat nối vào hội thoại chưa Hoàn thành có tin nhắn mới nhất.
> Khách được mở một hội thoại cụ thể và nhắn tiếp trong đó, ví dụ để hỏi về booking của hội thoại đó.
> Đúng vậy: gửi yêu cầu đặt lịch mới ngay trong một hội thoại đã có booking thì mở hội thoại mới (bài 2, câu 5).
> 7. Phạm vi chỉnh sửa booking
>
> Admin đổi giờ khi booking ở Chờ cọc 30% hoặc Đã đặt lịch và việc chụp ảnh chưa sang Đang làm. Từ khi việc chụp ảnh đã Đang làm hoặc Hoàn thành, kể cả khi khách đã trả đủ mà chưa nhận ảnh, hoặc khi booking đã Hoàn thành, thì từ chối (409).
> Gói và giá khóa từ lúc tạo booking (R3). Muốn đổi gói thì hủy rồi tạo booking mới (câu 1). Với Kỷ yếu lớp, số người khóa sau khi khách đã cọc.
> Đổi nhân viên, phòng hoặc extras không bắt buộc, không chấm. Nhóm nào làm thì phải kiểm tra trùng người, phòng mới (R1), và extras không đổi giá (bài 1, câu 6).
> Phần III. Công việc nhân viên và thư viện ảnh
>
> 8. Chuyển trạng thái công việc
>
> Nhân viên chuyển việc của mình giữa ba trạng thái theo thứ tự nào cũng được, kể cả từ Chưa bắt đầu thẳng sang Hoàn thành.
> Việc đã Hoàn thành chuyển ngược được, trừ hai khóa. Việc trang điểm và việc chụp ảnh khóa khi khách đã trả 70%. Việc chỉnh ảnh khóa khi Admin đã gắn link ảnh cuối. Việc đã khóa thì từ chối (409). Nếu việc chụp ảnh bị chuyển ngược khi khách chưa trả 70%, nút trả 70% khóa lại (bài 2, câu 1).
> Khi booking bị hủy, việc vẫn hiện trong danh sách của nhân viên, kèm chữ "Booking đã hủy", không cập nhật được và không tính vào lịch bận.
> 9. Số ảnh được chọn tối thiểu
> Khách phải chọn từ 1 đến số ảnh của gói (GS-1024: từ 1 đến 30). Danh sách trống thì không lưu được (400) và chưa đủ điều kiện trả 70%.
>
> 10. Thay đổi danh sách ảnh trong lúc thanh toán
> Hệ thống khóa danh sách đã lưu thành công gần nhất tại lúc thanh toán 70% thành công, trong ví dụ là 25 ảnh. Lý do: khách được đổi danh sách cho đến khi trả xong 70% (bài 1, câu 9). Số tiền 70% tính theo gói, nên không đổi theo số ảnh.
>
> 11. Công việc chỉnh ảnh và giao ảnh cuối
>
> Admin chọn người cho từng việc (trang điểm, chụp ảnh, chỉnh ảnh) khi tạo booking. Khi booking sang Đã đặt lịch, cả ba việc được tạo và gán cho người đó (R4). Người chỉnh ảnh có thể là thợ chụp (GS-1024: Tuấn).
> Nhân viên chỉ bắt đầu chỉnh ảnh sau khi khách đã chọn ảnh và trả đủ 70%, theo đúng thứ tự trong brief: trả xong rồi mới chỉnh các ảnh đã chọn.
> Admin chỉ gắn link ảnh cuối khi khách đã trả đủ và việc chỉnh ảnh Hoàn thành. Nếu chưa đủ thì từ chối (409). Nhận ảnh chỉ chạy được khi đã trả đủ và có link (R6).
> Phần IV. Nhắc lịch và cấu hình hệ thống
>
> 12. Nhắc lịch sau khi đổi lịch hoặc đặt lịch gấp
>
> Đổi lịch thì tính lại nhắc theo mốc sớm nhất mới (bài 1, câu 5). Nhắc cũ chưa gửi thì bị thay và không gửi nữa. Nhắc cũ đã gửi rồi thì khách nhận thêm một email nhắc theo giờ mới.
> Một nhắc đến hạn khi thời điểm nhắc đã tới hoặc đã qua. Lúc đó email được gửi ở lần chạy nhắc lịch kế tiếp, và nhắc hiện ngay trong tài khoản. Trong ví dụ nhắc trước 24 giờ mà khách xác nhận khi còn 5 giờ, thời điểm nhắc đã qua nên email được gửi ở lần chạy kế tiếp. Mỗi nhắc chỉ gửi một lần (R9), và không có chuyện bỏ qua nhắc vì "quá muộn".
> Đổi lịch khiến thời điểm nhắc mới đã nằm trong quá khứ thì xử lý như trên.
> 13. Thay đổi cấu hình nhắc lịch và lỗi gửi email
>
> Đổi số giờ nhắc (ví dụ từ 24 lên 48 giờ) chỉ áp dụng cho nhắc được tạo sau đó: booking xác nhận sau, hoặc nhắc được tính lại vì đổi lịch sau. Nhắc đã tạo giữ nguyên.
> Gửi email thất bại thì khách thấy trạng thái Gửi lỗi ở nhắc đó trong tài khoản, và nhắc vẫn hiện trong tài khoản.
> Tự thử gửi lại hoặc nút gửi lại cho Admin là không bắt buộc, không chấm. Hệ thống chỉ cần ghi nhận Gửi lỗi, và không gửi trùng nhắc đã Đã gửi.
> Cảm ơn các bạn!
> Làm theo thứ tự, mỗi phần một commit:
> 1. PO-DECISIONS.md: thêm tên người hỏi vào cột "Câu hỏi (nhóm hỏi)" của dòng 1–10 (Nhựt Lê) và 11–15 (Hoàng Đức). Không sửa chữ nào khác của các dòng cũ.
> 2. PO-DECISIONS.md: thêm dòng 16–18 (bài 3) và 19–31 (bài 4), cùng định dạng: ngày, câu hỏi kèm tên người hỏi, quyết định viết gọn nhưng đúng nghĩa bản đã đăng, link, người trả lời Vy. Dòng nào sửa hoặc bổ sung quyết định cũ thì ghi rõ (bài 4 câu 1 sửa dòng 8, câu 5 bổ sung dòng 4). Ở dòng 4 và 8 cũ chỉ thêm một câu trỏ "xem dòng …".
> 3. KE-HOACH.md: thêm một mục ngắn "Việc phát sinh từ quyết định PO ngày 26/11", liệt kê theo người: Vy (payments.md, availability.md, reminders.md và mock), Yến (bookings-admin.md), Hằng (staff-jobs.md, gallery.md), Hằng và Yến (conversations-*.md), kèm số dòng PO-DECISIONS liên quan. Không đổi hạn hay phân công khác.
> Kiểm tra: npm run check; đối chiếu từng dòng mới với bản đã đăng, báo chỗ nào mình viết gọn khác nghĩa.
> Không làm: không sửa contract hay mock trong task này; không tự thêm quyết định không có trong bản đã đăng. Chỗ nào bản đăng và bản nháp của trợ lý khác nhau thì theo bản đăng và báo lại.

### 2026-11-26 · Vy · word two rows of PO-DECISIONS.md as posted

Tool: Claude Code (Claude Opus 5.5). Committed before the work, verbatim. The two lines under the first one are the assistant's own report from its previous reply, which Vy pasted.

> sửa giúp mình 2 dòng ở bảng PO-DECISIONS để tránh nhầm lẫn nhen
> Dòng 16 (bài 3, câu 1): bài đăng ghi "(theo câu trả lời 6: Admin không tự sửa giá)", trong bảng mình chỉ ghi "(dòng 6)".
> Dòng 22 (bài 4, câu 4): bài đăng ghi "quy ước nhóm mình chọn", trong bảng mình ghi "quy ước nhóm PO chọn".

### 2026-11-26 · Vy · AI-LOG headings without shared numbers

Tool: Claude Code (Claude Opus 5.5). Committed before the work, verbatim. The text is the prompt the assistant proposed in an earlier reply; Vy sent it unchanged.

> Việc cần làm: đổi cách đặt tiêu đề entry AI-LOG để ba người không trùng số.
> 1. AGENTS.md §8: thêm quy tắc tiêu đề "### <YYYY-MM-DD> — <tên> — <việc>", không đánh số cho entry mới; entry cũ giữ số; dẫn chiếu bằng ngày + tên việc hoặc mã commit.
> 2. HARNESS.md §1: thêm dòng cho thay đổi này (ngày, commit, lý do: PR #9 của Yến và nhánh của Vy cùng có entry 23).
> Mỗi phần một commit. Không sửa entry cũ.

### 2026-11-26 · Vy · AI-LOG template heading and the two missing HARNESS rows

Tool: Claude Code (Claude Opus 5.5). Committed before the work, verbatim. The text is the prompt the assistant proposed in its previous reply; Vy sent it unchanged.

> Làm tiếp phần quy định entry AI-LOG:
> 1. AI-LOG.md: đổi dòng tiêu đề trong khối "Entry template" ở đầu file thành "### <YYYY-MM-DD> — <name> — <task>". Không sửa entry nào.
> 2. HARNESS.md §1: thêm hai dòng còn thiếu cho 453cc83 (23/11, quy tắc dấu chấm giữa của Hằng) và 1d2a970 (25/11, người duyệt PR trỏ về KE-HOACH mục 6), đặt đúng thứ tự ngày, theo bản trợ lý vừa đề xuất.
> Mỗi phần một commit. Câu "entry cũ giữ số" trong AGENTS.md giữ nguyên.

### 2026-11-26 · Yến · start the official PA#3 record and review the project

Member: Trần Kim Yến. Tool: OpenAI Codex. Model: GPT-6 (the runtime identifies the agent as GPT-6; a more specific model identifier is not exposed). Branch: `yen/admin-api`. Execution date: 2026-11-26 (Asia/Ho_Chi_Minh). This is Yến's first official PA#3 prompt; earlier conversations and personal planning files remain local and outside this record.

Verbatim prompt:

> Bắt đầu làm chính thức nhé. Từ tin nhắn này mình mới bắt đầu ghi hồ sơ PA#3. Những trao đổi trước đó và file kế hoạch cá nhân cứ để riêng trên máy tôi.
>
> Trước tiên, đọc AGENTS.md và xem cách nhóm đang ghi brief.md và AI-LOG.md. Từ main mới nhất, mở nhánh yen/admin-api cho phần việc của tôi. Ghi nguyên văn prompt này vào phần PA#3 của brief.md, kèm ngày thực hiện, tên Yến và công cụ, model thực tế đang dùng. Chạy npm run check rồi commit phần brief trước khi bắt đầu đọc và phân tích dự án. Với các prompt chính thức tiếp theo, cũng ghi đúng lời tôi gửi, theo thứ tự và trên nhánh của phần việc đó.
>
> Giờ đọc đầy đủ tài liệu và các context để hiểu dự án, rồi tóm lại cho tôi để tôi xem bạn hiểu tới đâu. Đối chiếu với code vừa pull. Kể lại luồng từ lúc Linh hỏi lịch đến lúc nhận ảnh, chỉ cho tôi phần nào đã chạy được và phần nào đang ở thiết kế. Phần triển khai tính năng để lượt sau.
>
> Xong lượt này, ghi một entry trong mục PA#3 của AI-LOG.md ngay trong ngày, trên cùng nhánh. Làm theo mẫu của nhóm: dẫn tới prompt trong brief, ghi file và mã commit đã có, tài liệu hoặc code đã đối chiếu, lệnh thật sự đã chạy và đề xuất đã bỏ nếu có. Phần nào cần tôi tự kiểm thì ghi là đang chờ. Sau này mỗi task hoặc màn cũng ghi như vậy. Cuối lượt, cho tôi biết mục brief và entry AI-LOG nằm ở đâu để tôi đọc lại.

### 2026-11-26 · Yến · map WG-14, WG-15 and WG-18 ownership and integration dependencies

Member: Trần Kim Yến. Tool: OpenAI Codex. Model: GPT-6 (a more specific model identifier is not exposed). Branch: `yen/admin-api`. Execution date: 2026-11-26 (Asia/Ho_Chi_Minh). Recorded before analysis. The attached Jira screenshot shows WG-14 due 27/11/2026, WG-15 due 28/11/2026 and WG-18 due 30/11/2026; this note describes the attachment and is not part of the verbatim text below.

Verbatim prompt:

> Ok tôi đã đọc, bạn hiểu ok. Tôi là Yến. Bây giờ tôi có 3 task ứng với 3 ticket Jira của tôi là WG-14 viết conversations-admin và bookings-admin, WG-15 viết mock cho phần đó, WG-18 làm F4, F5, F6 phía Admin và F10 (xem ảnh). Đọc lại phân công mới nhất, rule của nhóm và quyết định PO. Cho tôi biết file nào tôi phụ trách, tôi dùng lại phần nào của Vy và chỗ nào nối với phần khách của Hằng. Tóm tắt thứ tự làm trong hai ngày. Tôi làm trên nhánh riêng, mở PR cho Vy duyệt và để Vy merge. Trước khi sửa, báo cho tôi nếu contract thanh toán hoặc dữ liệu mẫu hiện tại có điểm nào khiến luồng GS-1024 bị vướng.

### 2026-11-26 · Yến · let Thao create GS-1024 and separate contract and demo starting states

Member: Trần Kim Yến. Tool: OpenAI Codex. Model: GPT-6 (a more specific model identifier is not exposed). Branch: `yen/admin-api`. Execution date: 2026-11-26 (Asia/Ho_Chi_Minh). Recorded before implementation.

Verbatim prompt:

> Tôi muốn Thảo là người tạo GS-1024. Khi khởi động mock mới để chạy bộ ví dụ contract, chuẩn bị hội thoại Linh đã đồng ý giờ nhưng chưa có booking GS-1024. Ví dụ trong `bookings-admin.md` sẽ tạo booking đúng một lần, rồi các ví dụ thanh toán của Vy dùng chính booking vừa tạo. Chạy cả bộ ví dụ theo thứ tự trên cùng một mock để kiểm tra giúp tôi.
>
> Còn khi demo trên giao diện, tôi muốn đi được từ lúc Linh chưa đồng ý để thấy nút Tạo booking chỉ mở sau khi Linh chốt giờ trong chat. Phần trao đổi với Hằng tôi đã lo. Nếu repo đã có tên trường hoặc mã hội thoại phía khách thì dùng lại. Nếu chưa có, chọn một mã dễ đọc, ghi vào contract và gửi tôi tên chính xác để tôi báo Hằng.

### 2026-11-26 · Yến · hold implementation for review

Member: Trần Kim Yến. Tool: OpenAI Codex. Model: GPT-6 (a more specific model identifier is not exposed). Branch: `yen/admin-api`. Execution date: 2026-11-26 (Asia/Ho_Chi_Minh). This instruction pauses implementation of the preceding request; only reading and recording are authorized until Yến asks to proceed.

Verbatim prompt:

> khoan làm, đọc ghi lại thôi, tôi xem đã rồi làm

### 2026-11-26 · Yến · specify the admin booking contract

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/admin-api`

> Giờ làm contract booking phía Admin trước vì Vy còn dựa vào đó để viết phía khách. Tiếp tục trên nhánh yen/admin-api đã mở ở đầu phiên. Trong docs/api/bookings-admin.md, mô tả cách Thảo tạo booking từ hội thoại đã chốt, xem danh sách và chi tiết, đổi giờ, hủy và gắn link file cuối. Cho tôi thấy màn A2/A3 sẽ đọc trạng thái booking và trạng thái từng khoản thanh toán từ trường nào. Theo đúng tên và quy ước đang có trong payments.md.
>
> Mỗi endpoint cần có quyền gọi, trường gửi lên, dữ liệu trả về, các lỗi và cặp ví dụ HTTP. Nhớ đăng ký vào docs/api/README.md và có mục Changes. Lấy GS-1024 làm ví dụ tạo thành công. Cho thêm ca chưa đồng ý, tạo lần hai và đổi sang giờ bị trùng. Dùng booking khác cho ví dụ hủy hoặc đổi giờ nếu thao tác đó làm hỏng ví dụ thanh toán chạy phía sau. Kiểm tra diff, chạy gate rồi commit riêng phần contract. Đưa tôi commit để Vy có thể xem trước.

### 2026-11-26 · Yến · specify A1 admin conversations

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/admin-api`

> Tiếp tục trên nhánh API. Viết docs/api/conversations-admin.md cho những việc Thảo thực sự làm trên A1: xem danh sách, mở một hội thoại, trả lời và gửi đề xuất giờ. Tôi muốn nhìn vào response là biết Linh đang cân nhắc, đã từ chối hay đã đồng ý với đề xuất hiện tại, và hội thoại đã có booking hay chưa.
>
> Dùng đúng bốn trạng thái hội thoại trong quyết định PO. Lần đầu Thảo trả lời thì sang Đang tư vấn. Linh từ chối thì Thảo vẫn đề xuất giờ khác được. Thao tác đồng ý hoặc từ chối do phía khách của Hằng thực hiện. Viết rõ dữ liệu mà hai phía cùng đọc và ghi mã hội thoại mẫu ở chỗ dễ tìm. Cập nhật bảng endpoint, kiểm thứ tự ví dụ trên mock mới và commit riêng contract này.

### 2026-11-26 · Yến · review the WG-14 contracts before the mock

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`. Official review turn; recorded before the review starts. Review only: no contract or mock is changed in this turn.

> Bạn đã biết proposal GradStudio và prototype trên Figma rồi. Giờ tôi muốn nhờ bạn review phần tôi vừa làm trong repo gradstudio-team.
>
> Trước hết, đọc AGENTS.md và docs/team/HUONG-DAN.md để nắm quy tắc làm việc. Đây là lượt review chính thức. Kiểm tra đúng nhánh tôi đang làm, rồi ghi nguyên văn yêu cầu này vào brief.md theo cách nhóm quy định trước khi bắt đầu review.
>
> Tôi là Yến. Đọc docs/team/KE-HOACH.md để hiểu phần tôi được giao và chú ý bản phân công cập nhật ngày 25/11. Tôi vừa làm xong phần viết contract cho ticket WG-14, gồm docs/api/bookings-admin.md và docs/api/conversations-admin.md. Bước tiếp theo của tôi là viết mock cho hai contract này ở WG-15.
>
> Bạn xem diff của nhánh, đọc hai file tôi vừa viết rồi đối chiếu với yêu cầu PA#3, các quyết định của PO và những contract đã có trong repo. Review giúp tôi xem phần vừa làm đã đáp ứng ticket chưa, có chỗ nào thiếu, chưa rõ hoặc chưa khớp với phần của các bạn khác không. Nếu có vấn đề thì chỉ giúp tôi chỗ nào, vì sao cần sửa. Cuối cùng, cho tôi biết tôi có thể chuyển sang làm mock chưa.
>
> Lượt này bạn chỉ review, để tôi đọc nhận xét rồi quyết định sửa sau. Khi xong, ghi lại lượt review vào AI-LOG.md trên cùng nhánh theo rule của nhóm, ghi đúng những gì bạn thực sự đã đọc và kiểm tra.

### 2026-11-26 — Yến — check Claude's WG-14 review and ask Vy to decide the open points

Yến pasted Claude's WG-14 review into Codex. The review said the two contracts covered all ten endpoints and flagged the starting state of GS-1024 and the source of the agreed package as issues to settle before writing the mock. Yến asked for a second opinion:

> kết quả review như này, có đúng ko, giờ tui nên hỏi Vy hả

After Codex checked the review against the contracts, Yến asked:

> Vậy giờ task wg-14 là xong rồi chưa, nếu xong thì tạo PR, thì ghi các việc cần chốt vô file nào đó cho Vy, Vy xem rồi duyệt thì tôi sẽ làm tiếp

### 2026-11-26 · Yến · Align WG-14 with the merged PO decisions

Tool: OpenAI Codex, gpt-6.2-astra. Branch: `yen/admin-api`.

> Sau khi viết xong hai contract của WG-14, bookings-admin.md và conversations-admin.md, trên nhánh yen/admin-api, tôi mở một phiên Claude riêng để nhờ review độc lập trước khi làm mock. Phần trao đổi đó diễn ra ngoài phiên của bạn, nên tôi kể lại từ đây để bạn nắm.
> \
> Tôi nhờ Claude đọc rule, yêu cầu của ba ticket và diff trên nhánh, rồi kiểm xem hai contract đã đủ để chuyển sang WG-15 chưa. Claude đếm được 10 endpoint. Khi chạy contract-check, 39/54 ví dụ trả đúng; 15 ví dụ mới trả 404 vì chưa viết handler. Ngoài kết quả chạy, Claude chỉ ra một số điểm cần chốt trong thiết kế: cùng một hội thoại của Linh đang có hai trạng thái khởi đầu; lúc tạo booking chưa rõ lấy gói đã chọn ở đâu; và nếu giờ bị chiếm sau khi Linh đồng ý thì Thảo chưa có cách đề xuất lại. Kết quả review được ghi trong AI-LOG.md, ở mục có tên “Review the WG-14 contracts before the mock”.
> \
> Tôi mang kết quả đó sang một phiên Codex khác để hỏi lại nhận xét nào đúng và việc nào cần hỏi Vy. Sau đó tôi nhờ mở draft PR #9 từ yen/admin-api vào main, gom các câu hỏi vào docs/team/WG-14-CHO-DUYET.md rồi gửi Vy xem. Vy đã đọc và trả lời tôi. Ví dụ, Claude có gợi ý đổi thứ tự file, nhưng Vy đã chốt giữ tên và thứ tự hiện tại, dùng hai hội thoại mẫu cho hai tình huống. Vì vậy, khi đọc lại repo, hãy dùng review của Claude để hiểu vì sao có câu hỏi, và dùng câu trả lời của Vy dưới đây để sửa contract.
> \
> Giờ tôi quay lại phiên này để tiếp tục WG-14 với bạn. Tôi muốn bạn cập nhật ngữ cảnh, đồng bộ nhánh, sửa đúng các điểm Vy đã chốt, rồi báo lại để tôi xác nhận. Phần mock WG-15 sẽ bắt đầu ở lượt sau.
> \
> Trước hết kiểm tra nhánh và working tree, fetch origin rồi xem thay đổi của Vy đã vào main chưa. Vy dặn đợi nhánh của Vy merge trước, sau đó mới merge origin/main vào yen/admin-api bằng merge, không rebase. Nếu main chưa có phần Vy nói, báo tôi đang chờ phần nào. Nếu đã có, đồng bộ rồi đọc lại AGENTS.md §8, PO-DECISIONS.md, các contract liên quan và ghi chú WG-14 trong repo. Ghi brief và AI-LOG của lượt chính thức này theo rule thực tế của nhánh. Bên dưới là các điểm tôi cần bạn đối chiếu và sửa.
> \
> GS-1024 dùng một trạng thái khởi đầu cho cả contract và giao diện. Linh đã đồng ý giờ trong conv-linh-1024, chưa có booking. Thảo tạo GS-1024 đúng một lần bằng ví dụ trong bookings-admin.md. Dùng conv-linh-pending để demo nút Tạo booking đang khóa và lý do. Bỏ câu yêu cầu khởi động conv-linh-1024 trước khi đồng ý ở cả hai file nếu có dẫn lại. Giữ tên và thứ tự file hiện tại. Đây là quyết định của Vy thay cho phương án đánh số lại file được nêu lúc review.
> \
> Gói và dữ liệu chung. Đề xuất giờ mang packageId từ catalogue của Hằng. Lúc tạo booking, máy chủ lấy gói và giá từ đúng đề xuất khách đã đồng ý. Booking trả thêm deposit, remaining do máy chủ tính, extras và customerName. Có headcount nếu catalogue tính gói kỷ yếu theo người (PO 16). Kiểm mã gói và cách tính với contract của Hằng; nếu chưa có thì ghi rõ điểm tôi cần hỏi Hằng. bookings-customer.md của Vy dùng cùng đối tượng booking. Từng phần tử payments[] theo payments.md; Vy thêm expiresAt trước rồi phía mình theo. Nguồn danh sách người/phòng cho A1 là GET /api/availability/resources do Vy phụ trách, có id, tên và vai trò; Hằng dùng để nối staff:mai với u-mai. Kiểm xem những phần này đã vào main tới đâu.
> \
> Đề xuất, tạo và đổi giờ. Theo PO 22, cả ba thao tác phải kiểm giờ mở cửa, trả lý do bằng chữ khi ngoài giờ; lịch trong quá khứ vẫn được phép. Theo PO 23, hội thoại đã đồng ý nhưng chưa có booking vẫn được đề xuất lại. Khi đó hội thoại về Đang tư vấn, giờ cũ hết hiệu lực và Linh phải chốt giờ mới. Theo PO 19, nếu booking còn Chờ cọc 30% nhưng đã nhận cọc thành công, khi đổi sang giờ còn trống thì hệ thống kiểm lại người/phòng, chuyển Đã đặt lịch, gán nhân viên và đặt nhắc. Trạng thái này do máy chủ chuyển. Theo PO 20–21, đổi hoặc hủy khi có khoản Chờ thanh toán còn hạn phải trả 409, thông báo rõ đang thanh toán và đến mấy giờ mới thao tác được. Theo PO 25, chặn đổi giờ bằng 409 khi việc chụp đang Đang làm hoặc Hoàn thành.
> \
> Phân công, nhắc lịch và hủy. Theo PO 29, lúc tạo booking Thảo chọn người cho ba việc trang điểm, chụp và chỉnh ảnh; booking lưu phân công cho phía nhân viên đọc. Ở GS-1024, Tuấn nhận cả chụp và chỉnh ảnh. Kiểm lại body tạo booking và ví dụ để thể hiện cách Thảo chọn người. Theo PO 30, khi đổi giờ booking Đã đặt lịch, nhắc chưa gửi được thay bằng nhắc mới; nhắc đã gửi giữ lịch sử và thêm nhắc mới theo giờ mới. Lượt này sửa contract; để phần tính lại nhắc trong mock/server.mjs sang WG-15. Theo PO 26, hủy booking vẫn giữ việc trong danh sách nhân viên, có chữ “Booking đã hủy”, khóa cập nhật và nhả lịch bận. Sửa câu “cancel related work” cho rõ. Quy định từ chối query lạ phải chừa ?mode= của mock để thử đủ bốn chế độ.
> AI-LOG và PR. Sau khi merge main vào nhánh, tìm đúng sáu tiêu đề 23–28 thuộc nhánh Yến chưa merge, đổi riêng dòng tiêu đề sang dạng “### YYYY-MM-DD — tên — việc”. Giữ nội dung các entry và các tiêu đề đã vào main. Entry mới cũng dùng dạng ngày, tên, việc. Trong WG-14-CHO-DUYET.md, ghi rõ các điểm Vy đã chốt và những phần còn phụ thuộc; thay tham chiếu “entry 28” bằng ngày và tên việc. Kiểm mô tả PR #9 và sửa tham chiếu đó nếu có. Push thay đổi trên yen/admin-api để cập nhật đúng PR #9.
> \
> Khi xong, cập nhật ngữ cảnh làm việc của phiên này theo bản đã sửa và xác nhận lại với tôi bằng ba phần: bạn hiểu luồng GS-1024 thế nào; bạn đã sửa ở file, commit nào và kiểm tra được gì; còn chờ Vy hoặc Hằng ở điểm nào. Nhớ phân biệt ví dụ lỗi do chưa có handler WG-15 với lỗi contract thực sự. Dừng sau bản xác nhận để tôi đọc. Chỉ khi tôi yêu cầu mới bắt đầu viết mock.

### 2026-11-26 — Yến — Implement the WG-15 admin mock

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/admin-api`

> Tôi đã đọc phần bạn xác nhận, ok rồi. Tôi đồng ý với luồng GS-1024 và hai contract trên PR #9. Giờ bắt đầu **WG-15**, làm mock trên nhánh `yen/admin-api` theo bản contract vừa sửa. Ghi prompt này vào `brief.md` trước khi triển khai và ghi `AI-LOG.md` theo rule mới của nhóm.
>
> Ưu tiên kiểm tra luồng từ đầu trên một mock mới. `conv-linh-pending` phải bị từ chối tạo booking vì khách chưa đồng ý. `conv-linh-1024` đã đồng ý nhưng lúc khởi động chưa có booking. Thảo tạo ra GS-1024 đúng một lần, gọi lại thì nhận `409`. Các ví dụ thanh toán và nhắc lịch chạy sau phải dùng chính booking vừa tạo. Nhớ xử lý dữ liệu seed cũ để việc GS-1024 có sẵn không làm ca kiểm qua nhầm.
>
> Làm các handler booking và hội thoại đúng theo contract hiện tại. Những phần còn chờ Vy hoặc Hằng thì kiểm tra lại trên repo trước khi dùng. Với mã gói, tạm theo `pkg-tot-nghiep-premium` như hai contract đang ghi. Nếu một hành vi chưa thể làm đúng vì thiếu dữ liệu đã chốt, ghi cụ thể hành vi nào còn vướng và tiếp tục các phần độc lập. Riêng ca khóa đổi/hủy khi đang thanh toán cần để ý `expiresAt` bên Vy.
>
> Xong thì chạy `npm run check`, chạy toàn bộ `contract-check` trên mock mới và thử bốn chế độ mock. Báo lại số ví dụ đạt, luồng tạo → trả cọc đã chạy được đến đâu và còn chờ ai. Push các commit mock lên **PR #9**, để Vy duyệt và merge. Dừng ở WG-15; phần React tôi sẽ giao sau.

### 2026-11-27 — Yến — Finish the WG-15 review handoff

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/admin-api`

> Làm tiếp

### 2026-11-27 — Yến — Review the WG-15 admin mock before Vy's merge

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`. Official review turn, recorded before the review. Code, seed and contracts stay unchanged in this turn.

> Tôi vừa làm xong WG-15, phần mock API cho hội thoại và booking phía Admin của GradStudio. Tôi muốn bạn review độc lập trước khi tôi bàn giao cho Vy duyệt PR #9.
>
> Trước tiên, đọc AGENTS.md, docs/team/HUONG-DAN.md và phần phân công mới nhất trong docs/team/KE-HOACH.md để hiểu rule của repo và phạm vi của tôi. Kiểm tra đúng nhánh yen/admin-api và xem working tree. Đây là lượt review chính thức: ghi nguyên văn prompt này vào mục PA#3 của brief.md trên nhánh đó trước khi review. Chạy npm run check trước mỗi commit và chỉ stage file thuộc lượt của bạn.
>
> Đọc hai contract docs/api/bookings-admin.md, docs/api/conversations-admin.md và các quyết định của Vy trong docs/team/WG-14-CHO-DUYET.md. Sau đó xem diff phần mock tôi vừa làm. Tôi muốn biết mock có thực sự xử lý đúng contract và đúng nghiệp vụ không, nhất là những thao tác làm thay đổi dữ liệu hoặc liên quan đến phần của Vy và Hằng.
>
> Hãy tự chạy toàn bộ contract-check trên một mock mới. Sau đó khởi động lại mock và đi thử luồng GS-1024 qua API: kiểm tra hội thoại chưa đồng ý, tạo booking từ hội thoại đã đồng ý, thử tạo lần hai rồi trả cọc. Tôi muốn chắc chắn phần thanh toán dùng chính booking Thảo vừa tạo. Với các thao tác đổi giờ, hủy và gắn link cuối, bạn tự chọn những ca dễ sai từ contract để thử. Khi API từ chối, kiểm tra cả dữ liệu sau đó. Thử thêm các chế độ slow, error, empty và quyền truy cập bằng tài khoản khác vai trò.
>
> Giữ nguyên code, seed và contract trong lượt review để tôi đọc nhận xét trước. Nếu phát hiện lỗi, ghi file hoặc handler liên quan, cách tái hiện, kết quả mong đợi và kết quả thực tế. Phân biệt lỗi thuộc WG-15 với phần còn chờ contract của Vy hoặc Hằng. Cuối cùng trả lời thẳng giúp tôi: WG-15 đã sẵn sàng để Vy duyệt merge chưa?
>
> Xong việc, ghi kết quả thật vào AI-LOG.md trong ngày trên cùng nhánh. Theo mẫu mới, tiêu đề dùng ngày, tên người và tên việc, không đánh số. Dẫn tới prompt trong brief, ghi đúng lệnh đã chạy, số ca đạt hoặc lỗi và phần chưa kiểm được. Báo tôi vị trí hai mục vừa ghi và kết luận review. Để Vy duyệt merge; phần React tôi sẽ giao sau.

### 2026-11-27 — Yến — Fix the WG-15 payment lock found in review

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`. Yến's answer to the review's question whether to fix the payment-lock bug of `paymentLock` in `mock/bookings-admin.mjs` before Vy's review. Recorded before the fix.

> Yes, fix it

### 2026-11-27 — Yến — Push the WG-15 fix to PR #9

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-api`. Yến's answer to the question whether to push the six local commits to PR #9 and update its description. Recorded before the push.

> Yes, push

### 2026-11-27 — Yến — Build the A1 admin conversation screen

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Claude đã review phần mock, các lỗi đã được sửa và Vy đã merge PR #9. Giờ bắt đầu WG-18. Chuyển về `main`, chạy `git pull --ff-only`, rồi tạo nhánh `yen/a1-hoi-thoai` từ bản vừa pull. Ghi prompt vào brief trên nhánh mới và làm màn A1 theo contract đã merge.   Đây là màn Thảo dùng để xử lý một yêu cầu từ đầu: chọn hội thoại, xem nội dung, trả lời, kiểm tra giờ và gửi đề xuất. Bám frame Figma của nhóm. Dùng POST /api/availability/check của Vy để kiểm tra người và phòng. Khi chọn 09:00, màn phải nói rõ Mai bận 08:00–12:00. Khi có gợi ý, Thảo có thể gửi lịch makeup 13:00–14:00 với Mai và lịch chụp 14:00–16:00 với Tuấn ở Phòng B vào đúng cuộc chat.
>
> Đọc phản hồi của Linh từ API. Khi Linh chưa đồng ý hoặc đã từ chối, khóa nút Tạo booking và nói rõ lý do. Khi Linh đồng ý, Thảo tạo được booking và thấy mã trả về. Kiểm cả thao tác bấm hai lần. Nối màn vào menu Admin, thử mở thẳng và tải lại route. Nếu phía khách chưa ghép xong, chỉ ghi đúng những ca đã kiểm qua API hoặc dữ liệu mẫu.

### 2026-11-27 — Yến — Enter staff account IDs until the resource list is available

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Cho Thảo nhập ba ID tài khoản để tạo booking trong lúc chờ

### 2026-11-27 — Yến — Replace temporary ID entry when Vy delivers the resource list

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Mà ghi chú lại, hiện cho 3 ID vậy, nhưng khi Vy xong sẽ sửa lại theo Vy

### 2026-11-27 — Yến — Match A1 to the published Figma frame

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Tôi vừa mở A1 bằng tài khoản Thảo. Màn chạy được nhưng nhìn khác bản demo trên Figma, nhất là font chữ, danh sách hội thoại, khung chat và form tạo booking. Trước khi làm A2, tôi muốn bạn xem lại đúng frame Admin A1 trong docs/design/README.md rồi sửa giao diện cho sát thiết kế nhóm đã chốt.
>
> Tôi thấy có nhóm tải ZIP từ Figma để làm giao diện. Nếu cần tôi cung cấp thêm thiết kế, hỏi tôi đang có file Make, file Design hay chỉ có link đã publish rồi hướng dẫn từng bước. Nếu Make cho tải source ZIP, chỉ tôi tải ở đâu và đặt vào thư mục figma-reference/A1 bên cạnh repo gradstudio-team. Nếu dùng Design, chỉ tôi lấy link frame, ảnh PNG và thông số nào là đủ. Khi tôi đưa file xong thì tiếp tục ngay từ đó.
>
> So sánh cùng kích thước và cùng trạng thái hội thoại của Linh. Tìm nguyên nhân những chỗ lệch, kiểm cả font trình duyệt thực sự dùng cho chữ tiếng Việt, cỡ chữ, độ đậm và khoảng cách dòng. Sửa component và CSS trên nhánh A1, giữ các thao tác chat, đề xuất giờ và tạo booking chạy qua API. Nếu đổi style dùng chung thì kiểm các màn bị ảnh hưởng.
>
> Cuối cùng, cho tôi xem ảnh trước và sau khi sửa đặt cạnh frame gốc. Kiểm bản build ở 360, 768 và 1280 px; cỡ nào có frame thì đối chiếu trực tiếp. Nêu ngắn chỗ còn lệch và lý do để tôi xem lại trước khi sang A2.

### 2026-11-27 — Yến — Offer the Figma Make source for A1

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Hay tui bỏ source code do file Make figma làm ra bỏ vô, như vậy bạn làm sẽ dễ hơn

### 2026-11-27 — Yến — Document the Figma Make handoff

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> **Tôi đã bỏ toàn bộ code từ figma trong D:\HK7\WAD\PA - GradStudio\figma-reference\\. Hãy document hướng dẫn trong 1 file nào đó và push lên để nhóm tôi khi làm tới phần react cũng làm cách download code và bỏ vô cho agent đọc để làm cho chuẩn y như cách tôi vừa làm**

### 2026-11-27 — Yến — Keep the earlier Figma Make prompt

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> sao brief chỗ này lại xóa, giữ đi

### 2026-11-27 — Yến — Publish the design README separately

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Mở PR và merge cái file readme trong design vô main trước đi, để mọi người đọc làm cho dễ

> nhớ ghi brief

### 2026-11-27 — Yến — Compare A1 with the exported Make source

Trần Kim Yến · OpenAI Codex (gpt-6.2-astra) · `yen/a1-hoi-thoai`

> Rồi giờ đối chiếu a1 với code figma, sửa lại cho giống prototype figma

### 2026-11-27 — Yến — Verify A1 against the Make prototype

Trần Kim Yến · OpenAI Codex (GPT-6) · `yen/a1-hoi-thoai`

> Bây giờ tiếp tục phần màn A1, check lại xem, hiện code react đã khớp với code sinh ra từ figma Make chưa, phải đảm bảo giao diện giống prototype nhé

### 2026-11-27 — Yến — Align A1 serif numerals with the prototype

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a1-hoi-thoai`

> Ở màn A1, ở các số dùng font chữ có chân này, ở prototype tôi đã chỉnh cho nó cùng 1 kích cỡ cùng 1 hàng rồi, mà hiện react vẫn số to số nhỏ như ảnh. Xem và chỉnh sửa lại

Attachment: screenshot of the resource calendar heading, “Thứ Bảy, 24/10”.

### 2026-11-27 — Yến — Refresh A1 captures and inset select arrows

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a1-hoi-thoai`

> Checkout qua A1, chụp hình update lại A1 cái đã đi, hiện ảnh trong screenshot vẫn cũ và tuy nhiên sửa 1 lỗi như ảnh nữa cho tôi: Ở combo box, nút mũi tên số xuống đang sát méo box quá, điều chỉnh lại. Ở màn A2 cũng mắc lỗi này, sau khi sửa A1 xong check sửa A2 lại

Attachment: A1 anchor select with its arrow highlighted at the right border.

### 2026-11-27 — Yến — Style dropdown menus with a shared Select

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a1-hoi-thoai

> Ngoài ra, combo box còn lỗi như ảnh này nữa, Các list trong box sổ xuống đang style mặc định, chỉnh A1 và A2 lại cho chỉnh thành style cho khớp với combo, chỉnh components lại luôn để về sau không dính lỗi này nữa

Attachment: the native A1 option list with a blue selected row.

### 2026-11-27 — Yến — Share Select across all screens

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a1-hoi-thoai

> Dùng chung cho mọi màn, không chỉ A1 A2

### 2026-11-27 — Yến — Refine shared chrome and A2 prototype details

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a1-hoi-thoai

> Sửa tiếp một số lỗi sau:
> 
> - Header không giống prototype (xem ảnh 1 và 2). Các phần chuyển trang căn giữa, font chữ nhỏ lại. Chưa có chuông thông báo, chưa có logo chữ cái chữ đầu tên, chưa hiện role người dùng dưới tên, nút đăng xuất không tách riêng như hiện tại mà khi ấn vào logo/tên mới hiện ra nút đăng xuất như prototype. (Sửa cả A1 A2)
> - Khi ở trạng thái lọc Không có booking, font chữ vẫn đang lỗi font cũ, chưa khớp với các font của web như chữ GradStudio. (ảnh 3, A2)
> - Màn A2: Các thẻ KPI (hay thẻ tổng hợp số lượng đầu trang, thiếu các icon, các subtitle như prototype. Thiếu icon kính lúp trong Thanh tìm kiếm, combo box Sắp xếp theo. Các pill lọc phần số đang bằng chữ tiêu chí lọc, cho phần số của số lượng nhỏ lại, các số này cũng phải font khác với chữ tiêu đề của pill lọc (xem code prototype). Ở các pill lọc này thiếu tiêu đề "Trạng thái booking" nằm trên. (Xem ảnh 4 5)
> - Các booking khi hold vào thì phải đổi màu, con trỏ đổi thành bàn tay, để khi bấm vào chuyển sáng chi tiết booking của màn A3
> - Footer ở các trang đang rất xấu, figma quên chưa thiết kế chỗ này, bạn tự thiết kế và code footer component chung cho đẹp, áp dụng cho các trang luôn.
> - Sau khi làm xong nhớ last check lại xem có khớp code figma chưa
> - Có 1 ngoại lệ là các combo box màn A2 á, ở đây bạn làm 3 combo: Thanh toán, Từ ngày, Đến ngày với nút xóa bộ lọc, tuy khác prototype nhưng tôi đồng ý làm vậy

Attachments: five screenshots comparing the header, empty state, summary tiles and filters with the prototype.

### 2026-11-27 — Yến — Correct search spacing and account popovers

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a1-hoi-thoai

> - Kính lúp đang đè lên chữ trong Thanh tìm kiếm (ảnh 1)
> - Footer bỏ nút về trang quản trị (ảnh 2)
> - Chỗ bấm vào avt/tên người dùng thì phải có đổi màu. Box hiện ra bố cục lại, cho chữ thành 1 dòng Thảo, Quản lý studio. Chữ nút đang xuất và chữ tên role người dùng phải căn lề cho đều nhau. Ngoài ra, khi bấm 1 nút, nếu bấm nút khác thì nút cũ phải tự tắt, chứ như hiện tại hiện chi tiết 2 nút cùng lúc (ảnh 3)

Attachments: search overlap, footer link and simultaneously open header menus.

### 2026-11-27 — Yến — Differentiate the account role typography

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a1-hoi-thoai

> Thảo, Quản lý studio thì cái chữ Quản lý studio phải nhỏ hơn, và không được in đậm như chữ Thảo

### 2026-11-29 — Yến — Merge main into A1 and verify the screen

Trên yen/a1-hoi-thoai, đồng bộ main bằng merge, xử lý xung đột #17 và giữ đầy đủ chức năng A1 đã có ở #12. So với Figma, kiểm menu/footer, điều hướng theo vai, hội thoại, kiểm lịch, đề xuất và tạo GS-1024. Đối chiếu dự kiến menu Superadmin của #22 và chỗ A2 dùng Layout. Chạy kiểm màn theo Prompt 11 ở kế hoạch cá nhân rồi gửi ảnh, route, diff, SHA và mô tả PR cập nhật cho tôi duyệt. Báo điểm Vy cần kiểm lại trên #22 sau khi #17 merge.
### 2026-11-27 · Vy · payments.md and mock for PO decisions 19 and 20

Tool: Claude Code (Claude Opus 5.5). Committed before the work, verbatim. The text is the prompt the assistant proposed in its previous reply; Vy sent it unchanged.

> Việc cần làm: cập nhật payments.md và mock theo quyết định PO 19, 20 và chỗ Yến đã thêm vào mock.
> Đọc trước: docs/api/payments.md, docs/api/bookings-admin.md (đối tượng booking và khóa thanh toán), docs/team/PO-DECISIONS.md dòng 19–21, mock/server.mjs và mock/bookings-admin.mjs (phần thanh toán Yến đã sửa).
> Làm theo thứ tự, mỗi phần một commit:
> 1. payments.md: thêm expiresAt cho mỗi khoản thanh toán (15 phút từ lúc tạo); quá hạn thì tính là Thất bại và gửi kết quả bị từ chối 409; thêm lỗi 409 "Booking đã nhận tiền cọc. Không cần thanh toán lại." (đã có trong mock); ghi rõ cọc đã thu của booking còn Chờ cọc 30% được bảo lưu khi Admin đổi giờ; kết quả thành công đến sau khi booking đã hủy thì ghi Đã thanh toán, booking giữ Đã hủy. Thêm dòng ở ## Changes. Sửa ví dụ cho có expiresAt.
> 2. Mock: cấp expiresAt cho mỗi khoản mới, dùng chung với khóa đổi giờ và hủy của Yến; xử lý khoản quá hạn; booking đã hủy.
> Kiểm tra: contract-check trên mock mới (đủ mọi ví dụ), cả --strict-values; node --test mock/test/admin-workflow.test.mjs vẫn qua; thử quá hạn bằng bản sao tạm của mock; npm run check.
> Không làm: không sửa bookings-admin.md hay conversations-admin.md (của Yến); nếu ví dụ payments[] trong bookings-admin.md phải thêm expiresAt thì dừng lại báo để Yến sửa. Không thêm gói npm.

### 2026-11-27 — Vy — F1–F11 reference points to the course milestones file

Tool: Claude Code (Claude Opus 5.5)

> Việc cần làm: Chuẩn hóa tham chiếu F1–F11 theo yêu cầu của PO để các tài liệu dẫn đúng bảng F1–F11 trong file milestones tại docs/requires/.
>
> Đọc trước: AGENTS.md, README.md, HARNESS.md §1, file milestones trong docs/requires/, YEU-CAU.md và mô tả PR #14.
>
> Nhánh: Dùng vy/payments-contracts. Xác minh đây là nhánh nguồn của PR #14 trước khi sửa.
> Chỉ sửa: AGENTS.md, README.md, HARNESS.md và mô tả PR #14.
>
> Làm theo thứ tự, mỗi phần một commit:
> 1. AGENTS.md: Sửa link F1–F11 tại dòng 13 hoặc dòng tương ứng nếu số dòng đã thay đổi.
> 2. README.md: Sửa link F1–F11 tại dòng 64 hoặc dòng tương ứng.
> 3. HARNESS.md: Thêm một dòng trong §1 dẫn đến cùng file milestones.
>
> Yêu cầu cần đạt:
> - Hai link trong AGENTS.md và README.md dẫn đúng file milestones chứa bảng F1–F11.
> - Dòng mới trong HARNESS.md §1 dẫn đến cùng file.
> - Có thể thêm “YEU-CAU.md is a Vietnamese summary” nếu cần.
> - Có ba commit, mỗi commit chỉ sửa một file.
> - npm run check qua.
> - Mô tả PR #14 được bổ sung một dòng tóm tắt việc cập nhật tham chiếu.
>
> Kiểm tra: Xác minh các đường dẫn tương đối, xem diff và danh sách file của từng commit, chạy npm run check.
>
> Không làm: Sửa milestones, YEU-CAU.md, mã nguồn, thêm package, tạo PR mới, force-push hoặc merge.
>
> Nếu nhánh nguồn PR #14 khác vy/payments-contracts hoặc có nhiều file milestones khiến chưa xác định được đích thì dừng lại hỏi mình.
>
> Push/PR: Push ba commit lên vy/payments-contracts, thêm một dòng vào mô tả PR #14 và gửi lại link để Hằng duyệt.

### 2026-11-27 — Vy — Duplicate payment callback after the booking is cancelled

Tool: Claude Code (Claude Opus 5.5)

> **Việc cần làm:** Sửa lỗi xử lý callback thanh toán trong PR #14: khi một phần tiền đã được trả bằng khoản khác, callback của khoản còn lại phải trả 409 và giữ nguyên dữ liệu, kể cả sau khi booking bị hủy. Hằng đang chặn merge vì lỗi này trong commit `6ddfe33`.
>
> **Đọc trước:**
>
> - `AGENTS.md`, `brief.md`, mẫu và các entry liên quan trong `AI-LOG.md`.
> - `docs/api/payments.md`, nhất là các đoạn khoảng dòng 214, 229, mục `## Changes` và các tình huống PO 19, PO 20.
> - `docs/api/README.md`, `mock/server.mjs` và cấu hình lệnh kiểm tra trong `package.json`.
> - `mock/test/admin-workflow.test.mjs`, nhất là `startMock()` và test “a slot taken during payment…” khoảng dòng 170.
> - Review của Hằng và mô tả hiện tại của PR #14.
>
> **Chỉ sửa:**
>
> - `docs/api/payments.md`.
> - `mock/server.mjs`.
> - File test mới do bạn tạo: `mock/test/payments.test.mjs`.
> - `brief.md` và `AI-LOG.md` để ghi nhận đúng công việc này.
>
> Cho phép tạo bản sao mock tạm **ngoài repo** để kiểm tra PO 20. Không đưa bản sao này vào commit.
>
> **Nhánh:** Làm trên `vy/payments-contracts`, push vào PR #14 hiện có. Hai commit `brief.md` và `AI-LOG.md` đang chưa push cũng đi chung lần push này. Kiểm tra lịch sử và working tree trước khi bắt đầu để xác nhận đúng trạng thái.
>
> **Làm theo thứ tự, mỗi phần một commit:**
>
> 1. **`brief.md`: ghi nhận yêu cầu trước khi sửa.**
>    Kiểm tra commit brief chưa push đã bao gồm yêu cầu này chưa. Nếu thiếu, bổ sung bằng commit mới trước phần contract. Giữ nguyên các entry cũ và các commit đã có.
>
> 2. **`docs/api/payments.md`: sửa contract trước và commit riêng.**
>    - Bỏ câu “cannot happen with the PA#3 test gateway” ở đoạn khoảng dòng 214.
>    - Ở cả hai đoạn khoảng dòng 214 và 229, ghi rõ nhánh xử lý booking đã hủy chỉ áp dụng khi phần tiền tương ứng, cọc hoặc 70%, **chưa được trả bằng khoản khác**.
>    - Nếu phần tiền đó đã được trả bằng khoản khác, trả HTTP 409 với message chính xác: `Khoản thanh toán này đã được xử lý.`
>    - Trường hợp này không thay đổi trạng thái khoản thanh toán hoặc dữ liệu booking.
>    - Thêm một dòng vào `## Changes`, theo định dạng hiện có.
>
> 3. **Viết test mới và chạy trước khi sửa mock.**
>    - Tạo `mock/test/payments.test.mjs`, tham khảo cách khởi động mock bằng `startMock()` của Yến, dùng cổng `0`.
>    - Không sửa file test của Yến.
>    - Viết đủ hai đường tái hiện bên dưới, chạy trên mock chưa sửa và ghi lại lỗi thực tế. Test phải thất bại vì lỗi thanh toán đang cần sửa, không phải do lỗi thiết lập.
>    - Chưa commit file test ở bước này để giữ thứ tự commit contract → mock → test.
>
> 4. **`mock/server.mjs`: sửa mock và commit riêng.**
>    - Nhánh xử lý booking đã hủy chỉ chạy khi `!paid(booking, payment.type)`.
>    - Khi phần tiền đã được trả bằng khoản khác, trả đúng lỗi 409 nêu trong contract và không ghi nhận thêm khoản đã trả.
>    - Giữ nguyên ca thành công trễ hợp lệ PO 20.
>    - Chạy lại test mới để xác nhận lỗi đã được sửa, rồi chỉ commit phần thay đổi của mock.
>
> 5. **`mock/test/payments.test.mjs`: hoàn thiện kiểm tra và commit riêng.**
>    - Bao phủ đủ hai đường dưới đây.
>    - Kiểm tra cả HTTP, message và dữ liệu đọc lại qua API.
>    - Xác nhận callback lặp thêm một lần vẫn giữ nguyên dữ liệu.
>    - Ghi rõ bằng chứng test thất bại trước khi sửa mock và chạy qua sau khi sửa.
>
> 6. **`AI-LOG.md`: cập nhật sau cùng và commit riêng.**
>    - Thêm entry theo đúng mẫu, ghi công cụ và model thực tế, yêu cầu, file thay đổi, mã commit đã có và kết quả kiểm tra thực sự.
>    - Phân biệt rõ: người dùng đã chạy lại đường 1; đường 2 ban đầu mới được suy ra từ code và test của Yến. Ghi riêng kết quả bạn trực tiếp chạy.
>    - Ghi cách kiểm tra PO 20 bằng bản sao tạm ngoài repo và giới hạn của cách kiểm tra đó.
>    - Không sửa lại commit AI-LOG đã có bằng amend hoặc rebase.
>
> 7. **Ngoài repo: push và cập nhật PR #14.**
>    - Push các commit trên nhánh, gồm cả hai commit brief và AI-LOG đang chưa push.
>    - Trả lời review của Hằng bằng kết quả thực tế của hai đường tái hiện, kèm mã commit sửa lỗi và đề nghị Hằng review lại.
>    - Bổ sung vào mô tả PR #14 các commit sửa và thông tin cập nhật `brief.md` / `AI-LOG.md`.
>    - Kiểm tra CI sau khi push. Không tự merge hoặc tự đánh dấu review của Hằng đã được giải quyết.
>
> **Hai đường phải kiểm tra:**
>
> **Đường 1 — cọc đã trả bằng khoản khác, sau đó booking bị hủy:**
>
> 1. Thảo tạo GS-1024 từ `conv-linh-1024` → HTTP 201, booking `Chờ cọc 30%`.
> 2. Linh tạo hai khoản cọc, gọi là pay-1 và pay-2 → HTTP 201 cả hai. Dùng ID thực tế API trả về.
> 3. Gửi `success` cho pay-2 → HTTP 200, booking `Đã đặt lịch`.
> 4. Gửi `success` cho pay-1 → HTTP 409, message `Khoản thanh toán này đã được xử lý.`, pay-1 vẫn `Chờ thanh toán`.
> 5. Thảo hủy GS-1024 → HTTP 200, booking `Đã hủy`. Pay-1 không được làm khóa chặn hủy vì khoản này không còn thanh toán được.
> 6. Gửi lại `success` cho pay-1 → HTTP 409 với đúng message trên, dữ liệu không đổi.
> 7. Đọc `GET /api/admin/bookings/GS-1024`: booking `Đã hủy`, pay-1 vẫn `Chờ thanh toán`, chỉ pay-2 là khoản cọc `Đã thanh toán`. Tổng cọc đã trả là 540.000đ.
> 8. Gửi `success` cho pay-1 thêm lần nữa và đọc lại dữ liệu để xác nhận kết quả vẫn giữ nguyên.
>
> **Đường 2 — cọc được ghi nhận nhưng gặp `SLOT_CLASH` (PO 19):**
>
> 1. Thảo tạo GS-1024 → HTTP 201.
> 2. Linh tạo hai khoản cọc pay-1 và pay-2.
> 3. Thảo gọi `PATCH /api/admin/bookings/GS-1023/schedule`, dùng `items` của GS-1024 với ngày `2026-10-24` → HTTP 200. Tham khảo cách Yến làm trong test “a slot taken during payment…”.
> 4. Gửi `success` cho pay-2 → HTTP 409, code `SLOT_CLASH`; pay-2 `Đã thanh toán`, GS-1024 vẫn `Chờ cọc 30%`, cọc được giữ lại.
> 5. Gửi `success` cho pay-1 → HTTP 409, message `Khoản thanh toán này đã được xử lý.`, pay-1 vẫn `Chờ thanh toán`.
> 6. Thảo hủy GS-1024 → HTTP 200.
> 7. Gửi lại `success` cho pay-1 → HTTP 409 với đúng message trên.
> 8. Đọc `GET /api/admin/bookings/GS-1024`: booking `Đã hủy`, pay-1 vẫn `Chờ thanh toán`, chỉ pay-2 là khoản cọc `Đã thanh toán`, tổng cọc đã trả là 540.000đ.
> 9. Gửi `success` cho pay-1 thêm lần nữa và đọc lại để xác nhận dữ liệu không đổi.
>
> **Kiểm tra PO 20 — thành công trễ hợp lệ:**
>
> Booking bị hủy khi chưa có khoản cọc nào được trả. API hiện tại không tạo được tình huống này: khoản còn hạn thì khóa chặn hủy, hết hạn thì khoản chuyển thành `Thất bại`.
>
> Dùng bản sao mock tạm ngoài repo, chỉ tắt khóa chặn hủy cần thiết để tạo tình huống. Giữ nguyên phần xử lý callback đã sửa và điều kiện `paid`. Kiểm tra callback thành công trễ vẫn đi vào nhánh hợp lệ và trả đúng kết quả, dữ liệu theo contract PO 20.
>
> Không sửa mock chính để export handler hoặc thêm cơ chế phục vụ test. Báo rõ PO 20 được kiểm tra trên bản sao tạm, không gọi đây là test HTTP tự động trên mock nguyên bản.
>
> **Kiểm tra:**
>
> - Contract-check: 58/58 ở chế độ thường và với `--strict-values`, dùng lệnh được repository quy định.
> - Bộ test của Yến: 5/5.
> - Test mới: thất bại đúng lỗi trước khi sửa mock, chạy qua sau khi sửa.
> - PO 20: có kết quả thực tế từ bản sao tạm.
> - Chạy `npm test` theo cấu hình hiện có.
> - Chạy `npm run check` trước mỗi commit và chỉ commit khi qua.
> - Kiểm tra diff, thứ tự commit, trạng thái push và CI của PR #14.
>
> **Không làm:** Không sửa file test của Yến, entry lịch sử cũ, code ngoài phạm vi hoặc thêm dependency. Không viết lại lịch sử Git, tạo nhánh hay PR khác, hoặc tự merge PR #14. Bình luận Issue #15 về `pay-9004` để làm riêng, ngoài phạm vi lần này. Không ghi kết quả dự đoán thành kết quả đã kiểm tra.
>
> **Nếu** đường 2 có bước cho kết quả khác dự đoán, kể cả trước khi sửa mock, thì dừng lại báo bước đó cùng HTTP và dữ liệu thực tế; không tự sửa kịch bản để test chạy qua. Nếu working tree có thay đổi không thuộc việc này, thiếu hai commit chưa push đã mô tả, hoặc cần sửa ngoài danh sách cho phép thì dừng lại hỏi mình.
>
> Khi hoàn tất, báo bằng tiếng Việt các thay đổi, mã commit, kết quả trước và sau khi sửa, kết quả PO 20, trạng thái CI và liên kết PR #14. Cuối báo cáo kèm bản nháp entry AI-LOG dựa trên việc thực tế đã làm.

### 2026-11-27 — Hằng — Read the project before WG-12, WG-13 and WG-16

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code, model Claude Opus 5.5 (`claude-opus-5-5`). Read-only turn on `main` at `7f243c2`; no branch was created and no file changed in it.

> Bạn đọc đầy đủ tài liệu trong grad-studio và các context liên quan trong thư mục Project giúp tôi trước nhé. Tôi muốn bạn hiểu đồ án rồi mới bắt đầu làm. Đọc CLAUDE.md, AGENTS.md, README, brief hiện có, tài liệu yêu cầu của môn, KE-HOACH, YEU-CAU, PO-DECISIONS, docs/api và xem code client, mock, dữ liệu mẫu, cấu hình kiểm tra. Xem thêm Proposal, PA-2 và figma-make để hiểu nguồn gốc giao diện; tài liệu cũ cần đối chiếu với bản mới.
>
> Đầu tiên kiểm tra đang ở nhánh nào và commit nào. Nếu có thay đổi chưa commit thì báo tôi, không tự xóa hay ghi đè. Nếu tài liệu hoặc hình tham khảo không đọc được, nói rõ phần thiếu.
>
> Sau khi đọc, bạn tóm lại bằng lời của bạn: GradStudio giải quyết vấn đề gì, bốn vai trò làm gì, luồng GS-1024 đi thế nào, PA-3 cần nộp gì, nhóm đang dùng công nghệ nào, code hiện có đến đâu và những điểm tài liệu không còn khớp với code. Chỉ ra tôi đang phụ trách phần nào theo phân công mới nhất để tôi xem bạn hiểu dự án tới đâu.

### 2026-11-27 — Hằng — Propose the WG-12 design

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code, model Claude Opus 5.5 (`claude-opus-5-5`).

> Tôi đã đọc phần tóm tắt, bạn hiểu đúng phạm vi chính rồi. Lần này làm WG-12: bốn contract catalogue, conversations-customer, gallery, staff-jobs; WG-13: mock tương ứng; WG-16: F1, F3, F6 phía khách và F9. Màn staff do Vy làm, phần thanh toán dùng phần của Vy, Admin dùng phần của Yến.
>
> Có mấy điểm cần giữ rõ:
> - PR #14 chưa merge và đang được yêu cầu sửa một lỗi: tạo hai payment cọc, thanh toán lần thứ hai thành công, Admin hủy booking, rồi gửi success cho payment đầu thì mock lại ghi nhận thêm cọc. Đừng coi nhánh PR đó đã được duyệt.
> - Payment ID phải lấy từ response API; pay-1/pay-2 trong ví dụ không phải mã cố định của booking.
> - Fixture gallery mới cần thiết kế để không chiếm GS-1024, không làm lệch bộ đếm và không phá thứ tự ví dụ chung. Chưa tự bổ sung dữ liệu ở bước này.
>
> Bây giờ bạn lập bảng đề xuất cho WG-12: mỗi resource cần những thao tác API nào, dữ liệu dùng chung với Vy/Yến là gì, phần nào đã được contract hoặc PO chốt, phần nào tôi cần quyết định. Tập trung vào ID gói, cách tính giá kỷ yếu và headcount, định danh job, quyền upload, loại/kích thước file, selection và điểm nối thanh toán 70%.
>
> Với từng điểm chưa chốt, đưa phương án bạn đề xuất cùng lý do và ảnh hưởng đến phần của các bạn. Tôi chưa chốt các giới hạn chỉ vì chúng xuất hiện trong Figma hoặc kế hoạch mẫu.
>
> Bước này tiếp tục chỉ phân tích và trả lời, chưa viết contract, mock hoặc màn hình. Sau khi thống nhất phương án, tôi sẽ giao viết contract.

### 2026-11-27 — Hằng — Clarify five WG-12 design points

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code, model Claude Opus 5.5 (`claude-opus-5-5`).

> Tôi đã đọc bảng đề xuất. Hướng thiết kế nhìn chung phù hợp, nhưng bạn làm rõ các điểm sau trước khi tôi chốt:
>
> 1. Booking request cần thể hiện được việc gửi từ trang dịch vụ và từ một hội thoại cụ thể theo PO 24. Hiện bảng endpoint chưa rõ cách truyền hội thoại đang mở. Đề xuất request/path cụ thể và kết quả nối hoặc mở mới, không tạo endpoint dư nếu một thiết kế đơn giản đã đáp ứng.
>
> 2. Fixture GS-1020 không chỉ ảnh hưởng bộ đếm. Test Admin hiện có kiểm danh sách booking chính xác và danh sách nhắc của Linh trước/sau cọc; contract reminders cũng mong GS-1024 xuất hiện đầu tiên. Liệt kê đầy đủ các ví dụ/test bị ảnh hưởng, đề xuất fixture và cách phối hợp Yến/Vy để vẫn kiểm được ý nghĩa nghiệp vụ cũ. Chưa sửa fixture, contract hay test của các bạn.
>
> 3. Thiết kế ví dụ khách thực sự đồng ý và thực sự từ chối. Không lấy hội thoại đã seed từ chối làm bằng chứng endpoint trả lời chạy đúng. Xem có thể dùng dữ liệu của Linh mà không cần thêm customer2 ở PA-3 không.
>
> 4. Nếu cần dùng chung điều kiện trả 70%, đề xuất module helper riêng phù hợp với cấu trúc mock, tránh gallery import server.mjs vốn khởi động server. Làm rõ cách bảo đảm selection lưu gần nhất được khóa tại thời điểm payment thành công, và các ca cần test.
>
> 5. Phân biệt PNG giả của contract-check dùng kiểm upload với ảnh hợp lệ để hiển thị. Đề xuất nguồn preview thật chạy offline; có thể dùng JPEG thật trong repo để kiểm JPEG. Không sửa công cụ của thầy.
>
> Tách rõ quy định đã có với lựa chọn mới của tôi, đặc biệt quyền upload, giới hạn file, headcount và cách tính kỷ yếu. Với các lựa chọn mới, đưa một bảng ngắn gồm phương án đề xuất, lý do và người cần phối hợp để tôi chốt sau lượt này.
>
> Hiện tôi chưa chốt toàn bộ đề xuất và các giới hạn. Với năm điểm thiết kế trên, bạn chỉ phân tích và trả lời; chưa viết contract, sửa mock, test hoặc màn hình.

### 2026-11-27 — Hằng — Plan the gallery fixture and proposal examples

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code, model Claude Opus 5.5 (`claude-opus-5-5`).

> Về thiết kế, tôi muốn giữ các hướng sau:
> - Một endpoint ghi tin có kind và conversationId tùy chọn.
> - Job ID ghép bookingCode và loại việc.
> - Helper nghiệp vụ nằm ở module riêng, tránh import server.mjs.
> - File preview có bảo vệ quyền, dùng ảnh thật chạy offline.
> Các giới hạn giá, headcount và upload vẫn chưa chốt.
>
> Tôi chưa chọn phương án bỏ fixture gallery. Rubric yêu cầu mock có booking với ảnh để chọn, nên ưu tiên fixture riêng phục vụ direct route F9. Việc bổ sung fixture có thể cần cập nhật test và ví dụ của Yến/Vy; cần giữ ý nghĩa kiểm tra nghiệp vụ, không giữ nguyên dữ liệu mong đợi bằng mọi giá. Bạn chuẩn bị một phương án fixture cụ thể và bản bàn giao ngắn về thay đổi cần phối hợp, chưa sửa file của hai bạn.
>
> Chưa yêu cầu Yến đổi ID proposal sang tất định. Đề xuất cách dùng proposal ID seed đã biết cho ví dụ contract; kiểm các chuỗi thao tác có ID động bằng node:test lấy ID từ response. Không cần ép mọi nhánh thành công vào contract-check nếu phải thay thiết kế API hoặc ID chỉ để làm được điều đó.
>
> Với điểm PO 24 còn mâu thuẫn về nhiều hội thoại mở, soạn một câu hỏi ngắn để tôi tự gửi Vy xác nhận. Chưa tự chọn cách diễn giải mới.
>
> Trả lời ngắn thành:
> 1. Phương án fixture gallery và ảnh hưởng cần phối hợp.
> 2. Bộ ví dụ contract và test động cho phản hồi proposal.
> 3. Câu hỏi gửi Vy.
> 4. Bảng lựa chọn còn cần tôi chốt.
>
> Lượt này chỉ phân tích thiết kế; chưa sửa contract, mock, test hoặc màn.

### 2026-11-27 — Hằng — Settle the design choices for WG-12 and draft the handoffs

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code, model Claude Opus 5.5 (`claude-opus-5-5`).

> Tôi chốt phương án cho phần của mình như sau:
>
> - Giữ ID Premium pkg-tot-nghiep-premium; các gói dùng tiền tố pkg-, dịch vụ dùng svc-.
> - Kỷ yếu tính theo người, đơn giá 350.000đ/người, headcount là số nguyên 1–100. Khách phải nhập khi chọn gói tính theo người; Admin xác nhận khi đề xuất. Không làm endpoint sửa số người sau khi tạo booking.
> - Gói Chân dung CV: 690.000đ, 60 phút, 10 ảnh chỉnh.
> - Chọn fixture GS-1020 như bạn đề xuất, có 12 ảnh preview thật, đã cọc, chưa trả 70%, chưa lưu selection. Giới hạn lựa chọn lấy theo gói: CV thử biên 10/11, Premium thử 30/31.
> - Upload JPEG/PNG, kiểm byte đầu, tối đa 2 MiB/file, một file/request, field photo. Chỉ người được giao việc chụp được upload khi booking Đã đặt lịch và chưa trả 70%.
> - Chat dùng nút Tải tin mới; không tự poll.
> - Giữ proposal ID hiện tại. Dùng ID seed trong ví dụ contract và lấy ID động từ response trong node:test.
> - Đồng ý thêm request.packageId cạnh tên gói, nhưng phải khớp contract phía Admin.
>
> Đây là lựa chọn tôi chốt cho thiết kế phần mình, chưa có nghĩa Vy/Yến đã duyệt thay đổi ở phần của hai bạn. Quy tắc PO 24 còn mâu thuẫn thì tiếp tục chờ Vy xác nhận.
>
> Bạn chuẩn bị hai tin nhắn bàn giao ngắn để tôi tự gửi:
> 1. Cho Yến: catalogue/headcount/request.packageId, fixture GS-1020, loader và các test bị ảnh hưởng. Gói CV cũng cần được hai phía dùng thống nhất.
> 2. Cho Vy: fixture và reminders, giới hạn upload, mã lỗi, transport FormData/ảnh có token, điểm nối thanh toán và câu hỏi PO 24.
>
> Sau đó liệt kê phần contract nào có thể viết ngay, phần nào còn chờ xác nhận. Chưa sửa file của các bạn, chưa viết mock hoặc màn.

### 2026-11-27 — Hằng — Shorten the handoffs and mark the open points

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code, model Claude Opus 5.5 (`claude-opus-5-5`).

> Tôi đã đọc. Bạn chỉnh lại phần bàn giao để tôi gửi Vy/Yến:
>
> 1. Đề xuất catalogue có một nguồn dữ liệu chung cho Admin và khách, tránh hai bản giá/gói đồng bộ thủ công. Vị trí file cụ thể sẽ thống nhất khi làm mock.
>
> 2. Bỏ khẳng định “Code thanh toán của Vy không phải đổi gì”. Tách rõ cơ chế khóa selection theo khoản 70% đã thanh toán với trường hợp khoản thanh toán đã được tạo nhưng việc chụp bị chuyển ngược trước khi kết quả về. Trường hợp thứ hai cần Vy xác nhận cách xử lý; chưa tự kết luận phải từ chối hay vẫn ghi nhận tiền.
>
> 3. Đánh dấu rõ những chi tiết đang đề xuất, chưa được thống nhất: packageId có được null không, định danh job và mã lỗi FILE_TOO_LARGE. Phân biệt với các lựa chọn tôi đã chốt ở P03.
>
> 4. Với gói kỷ yếu còn thiếu thời lượng và số ảnh chỉnh: kiểm tra tài liệu hiện có, dẫn nguồn nếu đã quy định. Nếu chưa có, đề xuất một phương án cụ thể cùng lý do để tôi quyết định; chưa tự chốt.
>
> Rút gọn hai tin nhắn để các bạn thấy rõ cần xác nhận điều gì và ai sửa phần nào. Danh sách file/test chi tiết để riêng làm ghi chú kỹ thuật, không cần đưa hết vào tin nhắn.
>
> Contract và mock có thể tách commit nhưng cần thống nhất cách đưa vào PR để kiểm tra qua trước khi merge. Không sửa công cụ kiểm tra của thầy hoặc bỏ ví dụ để làm CI xanh.
>
> Lượt này chỉ chỉnh nội dung trả lời, chưa viết contract, mock hoặc màn hình.

### 2026-11-27 — Hằng — Write the catalogue contract

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before implementation.

> Bây giờ bắt đầu WG-12, trước mắt viết contract catalogue.
>
> Kiểm tra branch, HEAD và working tree trước khi làm. Dùng tiếp hang/customer-staff-contracts nếu đúng nhánh. Không ghi đè thay đổi đang có. Prompt này được chuẩn bị trong brief trước khi triển khai; kiểm tra tránh ghi trùng.
>
> Tôi chốt dữ liệu catalogue:
> - Dùng mock/data/studio.json → packages làm nguồn gói chung cho Admin và khách; không tạo bản giá/gói thứ hai.
> - Giữ pkg-tot-nghiep-premium: 1.800.000đ, 120 phút, 30 ảnh chỉnh.
> - pkg-chan-dung-cv: 690.000đ, 60 phút, 10 ảnh chỉnh.
> - pkg-ky-yeu: 350.000đ/người, headcount nguyên 1–100, 240 phút, 60 ảnh chỉnh cố định cho cả booking, không nhân số ảnh theo số người.
> - ID dịch vụ dùng tiền tố svc-, ID gói dùng pkg-.
> - Extras chỉ mô tả nhu cầu, không cộng giá riêng.
>
> Yến đã xác nhận:
> - Admin và khách dùng catalogue chung.
> - Gói tính theo người nhận headcount; gói cố định từ chối headcount.
> - Khách nhập số người, Admin xác nhận khi đề xuất.
> - request.packageId có thể null khi khách chưa chọn gói.
> - Khi tạo booking, server lấy gói và giá từ đề xuất đã được khách đồng ý.
> - Yến nhận sửa JSON seed dùng chung, loader và test Admin. Lượt này bạn không sửa các phần đó.
>
> Bạn đọc quy ước docs/api/README.md, contract Admin và cấu trúc packages hiện có, rồi viết docs/api/catalogue.md và cập nhật các dòng endpoint tương ứng trong docs/api/README.md.
>
> Catalogue phục vụ F1: khách chưa đăng nhập xem dịch vụ, danh sách và chi tiết gói, giá, extras, ảnh mẫu và đánh giá. Chọn số endpoint vừa đủ cho giao diện; không thêm endpoint không có nhu cầu sử dụng.
>
> Yêu cầu:
> 1. Schema nêu rõ kiểu dữ liệu, required/optional/null, đơn vị giá, thời lượng và giới hạn ảnh. Phân biệt giá theo người với giá cả gói; giá “từ” phải có đơn vị rõ.
> 2. Giữ các tên trường dùng chung tương thích với Admin. Nếu cần field mới, phân biệt schema response API với cấu trúc seed, chỉ rõ phần cần Yến phối hợp.
> 3. Contract viết tiếng Anh theo quy ước repo; thông báo lỗi cho khách bằng tiếng Việt.
> 4. Có ví dụ HTTP cho các endpoint, danh sách trống và ID không tồn tại; đúng error shape và dữ liệu đã chốt.
> 5. Ghi Changes theo quy định. Chưa viết mock hoặc React, chưa sửa contract/seed của Vy và Yến.
> 6. Chưa thêm FILE_TOO_LARGE ở lượt catalogue; để phần đó cùng contract upload sau.
>
> Chạy npm run check và git diff --check. Nếu kiểm tra thất bại, sửa trong phạm vi được giao và báo kết quả thực tế. Không ghi contract-check PASS khi mock chưa có handler.
>
> Cuối lượt, cho tôi xem:
> - Danh sách endpoint và schema chính.
> - Diff và những field cần phối hợp với Yến.
> - Các kiểm tra đã chạy, kết quả và phần chưa kiểm được.
>
> Cập nhật AI-LOG cho đúng việc thực sự làm và kết quả kiểm tra; không ghi đã có mock hay màn hình. Tôi sẽ review và tự thực hiện các thao tác Git; bạn chỉ chuẩn bị thay đổi và báo cáo kết quả.

### 2026-11-27 — Hằng — Refine the catalogue contract after review

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution. Base contract: `d84433d`; `catalogue.md` is tracked at this commit, so the request's untracked-file check is conditional on the actual working tree.

> Tôi đã review catalogue contract. Giữ thiết kế hai endpoint và các tên trường hiện tại, chỉnh các điểm sau:
>
> 1. Sửa phần mở đầu: khi tạo booking, server lấy snapshot gói và tổng giá từ đề xuất hiện hành đã được khách đồng ý, không lấy lại trực tiếp giá catalogue. Phân biệt đơn giá mỗi người trong catalogue với tổng giá trong proposal/booking.
>
> 2. Bỏ quy định ảnh mẫu không được dùng chung giữa các gói. Tôi chưa yêu cầu ràng buộc này.
>
> 3. Bỏ giới hạn cứng tối đa 6 highlights và 12 ảnh mẫu. Hai trường vẫn là mảng đúng kiểu, có thể rỗng; dữ liệu mẫu có số lượng vừa đủ cho giao diện.
>
> Đây là chỉnh tiếp trên diff catalogue đang có, không triển khai thêm tính năng. Giữ nguyên mock, seed, test và client.
>
> Cập nhật entry AI-LOG của công việc catalogue cho khớp thay đổi và kết quả kiểm tra thực tế, không tạo entry trùng. Chạy npm run check và git diff --check, kiểm tra riêng file catalogue chưa được theo dõi. Cho tôi xem diff cuối để review. Tôi tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Implement the catalogue mock

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; base contract 0a19483.

> Bạn triển khai mock catalogue theo docs/api/catalogue.md đã review, bản contract hiện ở commit 0a19483. Lượt này chỉ làm catalogue, chưa triển khai các resource khác hoặc màn React.
>
> Đầu tiên kiểm tra branch, HEAD, working tree và đọc lại AGENTS.md, contract catalogue, mock/server.mjs, mock/schedule.mjs cùng cấu trúc dữ liệu hiện tại. Dùng tiếp hang/customer-staff-contracts; giữ mọi thay đổi đang có, không tự stash/reset hoặc ghi đè. Prompt này đã có trong brief, không ghi trùng.
>
> Điểm cần kiểm tra trước khi code: Yến nhận sửa mock/data/studio.json, seed dùng chung, loader và test Admin. Catalogue phải dùng studio.json → packages làm nguồn gói duy nhất. Kiểm tra nguồn dữ liệu mà Yến đã bàn giao thực tế; nếu còn thiếu hai gói hoặc field/mảng catalogue, liệt kê phần thiếu để tôi gửi Yến xác nhận. Không tự sửa các JSON dùng chung, lấy code nhánh chưa merge vào workspace, hard-code một bảng giá thứ hai hoặc dùng fallback để che dữ liệu thiếu. Có thể làm phần handler độc lập, nhưng báo rõ phần bị chặn và không tuyên bố CI xanh khi seed chưa đủ.
>
> Phần triển khai:
> 1. Tạo module mock/catalogue.mjs cho GET /api/catalogue và GET /api/catalogue/packages/{packageId}, tích hợp vào registry route hiện có. Dùng Node built-in modules, không thêm dependency. Không import server.mjs từ module resource.
> 2. Trả đúng schema, thứ tự, đơn vị giá và dữ liệu trong contract. Tính fromPrice, serviceName, extras và reviews từ nguồn chung, không sửa seed hoặc trạng thái nghiệp vụ trong handler GET. Phân biệt đơn giá theo người với tổng giá proposal/booking; không sửa logic Admin/thanh toán ở lượt này.
> 3. Hai endpoint public, không phụ thuộc token, kể cả Authorization không hợp lệ. ID không tồn tại trả đúng 404 và message catalogue, không dựa vào 404 chung của route chưa tồn tại.
> 4. Dùng cơ chế normal/slow/error/empty hiện có. Empty trả bốn danh sách catalogue rỗng; chi tiết gói vẫn tồn tại với mọi danh sách bên trong rỗng. Error và delay theo quy tắc mock chung.
> 5. Ảnh catalogue là JPEG thật chạy offline, public, có alt và root-relative URL ngoài /api. Kiểm tra asset hợp lệ sẵn có trong repo để dùng lại. Chọn một nơi lưu ảnh, giải thích cách URL hoạt động qua cả mock trực tiếp và Vite dev/preview, không nhân đôi bộ ảnh. Chỉ phục vụ thư mục ảnh catalogue cần thiết, không mở truy cập file tùy ý trên máy. Nếu cần đổi URL hoặc hành vi contract thì báo trước, không tự sửa contract cho khớp code. Không làm upload hay ảnh gallery có bảo vệ quyền ở lượt này.
>
> Giữ route cũ và các mode hoạt động. Không sửa test Admin, contract của đồng đội hoặc công cụ contract-check. Nếu chưa thống nhất quyền sửa dữ liệu/ảnh nền thì nêu phần phụ thuộc, không tự mở rộng phạm vi.
>
> Kiểm tra khi dữ liệu đủ:
> - Chạy catalogue contract-check với --strict-values trên mock mới khởi động; chạy full contract-check trên một mock sạch khác để kiểm hồi quy. Không chạy lại suite trên mock đã bị suite trước thay đổi trạng thái.
> - Kiểm public với token thiếu/sai, ID sai, giá theo người, fromPrice, chi tiết gói và bốn mode. Kiểm ảnh tải được, content-type và URL khi đi qua Vite. Thêm HTTP test phù hợp nếu cần để giữ các hành vi quan trọng; không chỉ kiểm 404 ở endpoint chưa có handler.
> - Chạy test Admin hiện có, npm run check và git diff --check. Nếu sửa cấu hình client thì kiểm tra build tương ứng. Ghi đúng lệnh/kết quả; phân biệt chưa chạy, bị chặn bởi seed và lỗi triển khai.
>
> Cập nhật Changes của mock theo quy ước hiện có và thêm entry AI-LOG riêng cho lượt triển khai mock, đúng tool/model và bằng chứng thực tế. Không ghi trao đổi với trợ lý khác vào hồ sơ. Cuối lượt cho tôi xem diff, file đã sửa, phần cần phối hợp Yến/Vy, kiểm tra đã qua và phần còn thiếu. Tôi tự review và thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Write the customer conversations contract

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution.

> Tiếp tục WG-12: viết contract conversations-customer.md cho F3 và F6 phía khách. Lượt này chỉ viết contract, chưa làm mock hoặc màn hình.
>
> Đầu tiên kiểm tra branch, HEAD và working tree. Dùng tiếp hang/customer-staff-contracts. Hai checkpoint catalogue là 4ac039d và f74e98b; catalogue vẫn chờ seed của Yến, chưa hoàn tất tích hợp. Không sửa hoặc tiếp tục phần catalogue trong lượt này. Giữ các thay đổi có sẵn, không tự stash/reset hay ghi đè. Prompt đã có trong brief, không ghi trùng.
>
> Đọc docs/api/README.md, conversations-admin.md, bookings-admin.md, catalogue.md, PO-DECISIONS, mock/conversations-admin.mjs và dữ liệu hội thoại hiện có. Contract khách và Admin phải dùng chung conversation, proposal, message, trạng thái và tên field; không tạo cấu trúc khách riêng cần chuyển đổi tùy tiện.
>
> Các điểm đã chốt:
> - Khách đọc danh sách và chi tiết hội thoại của mình, gửi tin và yêu cầu đặt lịch, đồng ý/từ chối đề xuất hiện hành. Một endpoint ghi tin dùng kind và conversationId tùy chọn; giải thích rõ cách gọi từ trang dịch vụ và từ hội thoại đang mở. Không thêm endpoint trùng mục đích.
> - Yến đã đồng ý request.packageId cạnh tên gói và cho phép null khi khách chưa chọn gói. Gói theo người yêu cầu headcount nguyên 1–100 khi khách chọn gói; gói cố định không nhận headcount. Phân biệt trường hợp chưa chọn gói với trường hợp đã chọn gói tính theo người.
> - Gói/giá trong proposal là snapshot do server lập. Booking lấy snapshot từ đề xuất hiện hành đã được khách đồng ý, không lấy giá do khách gửi. Không tạo endpoint sửa số người sau khi có booking.
> - Vy đã giải thích PO 24: gửi yêu cầu mới trong B đã có booking mà có A chưa có booking thì nối vào A và trả conversationId của A để client chuyển sang A. Chỉ mở mới khi chưa có hội thoại chưa có booking. Đối chiếu PO 17 về chọn hội thoại và seed ngoại lệ; nếu văn bản local chưa được cập nhật, ghi rõ đây là xác nhận Vy tôi cung cấp, không tự sửa PO hay đoán rằng code đã hỗ trợ.
> - Chat dùng nút Tải tin mới, không polling.
> - Giữ proposal ID hiện có: ví dụ contract dùng ID seed đã biết, test động sau này lấy ID từ response; không yêu cầu Yến đổi ID sang tất định.
>
> Yêu cầu thiết kế:
> 1. Chọn bộ endpoint vừa đủ cho các thao tác trên. Nêu method/path, quyền customer, owner check, request, response, required/optional/null, validation và error shape. Các giới hạn chưa có nguồn phải nêu là đề xuất mới cùng lý do, không ghi thành PO đã chốt.
> 2. Dùng conversationId, conv-linh-1024 và conv-linh-pending đúng bàn giao của Yến. Phân biệt fresh seed với dữ liệu sau các ví dụ Admin. Không làm mất luồng GS-1024 hoặc thay ví dụ/test của đồng đội để phục vụ phía khách.
> 3. Với tin thường và bookingRequest, làm rõ field hợp lệ theo kind, cách kiểm packageId/headcount/extras và response chỉ ra hội thoại đích. Không tin package name, price hay owner do khách tự gửi. Dùng cấu trúc tên gói đang thống nhất với Admin; phần cần bổ sung phía Admin thì liệt kê để tôi phối hợp, không tự sửa.
> 4. Phản hồi proposal phải chỉ rõ conversationId và proposalId; chỉ owner được trả lời đề xuất hiện hành còn chờ. Tin nhắn thường nói đồng ý không thay cho thao tác xác nhận. Phân biệt proposal cũ/bị thay, đã phản hồi, không tồn tại và hội thoại đã gắn booking. Lỗi không được làm thay đổi dữ liệu. Đối chiếu quy tắc Admin thay đề xuất và booking creation dùng đúng proposal hiện hành.
> 5. Không cấm ngày quá khứ hoặc bắt ngày từ ngày mai. Giờ khách mong muốn là yêu cầu tư vấn, không phải lịch đã xác nhận để áp khóa giờ mở cửa. Áp dụng các PO liên quan sau khi đọc đúng nguồn.
> 6. Contract tiếng Anh, message cho người dùng bằng tiếng Việt. Ví dụ HTTP có request/response, token đúng quy ước, đủ ca thành công và lỗi quan trọng: thiếu token, sai vai trò, sai owner, validation, proposal sai/trạng thái sai. Không coi seed đã từ chối là bằng chứng endpoint từ chối chạy đúng. Nếu chuỗi cần ID động không biểu diễn được bằng công cụ của thầy, nêu kế hoạch HTTP test lấy ID response; không đổi công cụ hay thiết kế ID để ép ví dụ chạy.
> 7. Đọc thứ tự contract-check trước khi thiết kế ví dụ. Nêu rõ precondition và tác động của từng ví dụ; không sửa seed của Yến, thêm customer2 hoặc tạo booking GS-1024 lần nữa. Phân biệt mọi ca đã mô tả với ca có thể kiểm bằng mock hiện tại.
>
> Chỉ thêm docs/api/conversations-customer.md, các dòng endpoint/Changes liên quan trong docs/api/README.md và entry AI-LOG riêng cho việc viết contract này. Chưa sửa contract Admin, PO, mock, seed, test hoặc client. Các file/field cần Yến hay Vy cập nhật chỉ đưa vào danh sách bàn giao.
>
> Chạy npm run check, git diff --check và kiểm tra khoảng trắng của file mới. Nếu chạy contract-check để khảo sát thì ghi đúng kết quả và các handler còn thiếu; không báo PASS khi chưa triển khai. Không xử lý năm lỗi catalogue bằng cách mở rộng phạm vi lượt này.
>
> Cuối lượt cho tôi xem endpoint/schema chính, ví dụ và thứ tự trạng thái, lựa chọn mới cần tôi duyệt, điểm cần phối hợp đồng đội, diff và kết quả kiểm tra thực tế. Cập nhật AI-LOG đúng tool/model, không ghi đã triển khai tính năng. Tôi review và tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Write the staff jobs contract

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution.

> Tiếp tục WG-12: viết docs/api/staff-jobs.md cho phần việc nhân viên. Tôi phụ trách contract và mock tài nguyên này; Vy làm màn nhân viên và sẽ dùng contract. Lượt này chỉ viết contract, chưa làm handler, upload thật hoặc màn hình.
>
> Đầu tiên kiểm tra branch, HEAD và working tree. Dùng tiếp hang/customer-staff-contracts, giữ mọi thay đổi đang có, không tự stash/reset hoặc ghi đè. Prompt đã có trong brief, không ghi trùng. Catalogue đang chờ seed chung của Yến; conversations-customer là bản nháp còn chờ làm rõ tin gửi sau Hoàn thành. Không sửa hai phần đó trong lượt này.
>
> Đọc AGENTS.md, docs/api/README.md, bookings-admin.md, payments.md, catalogue.md, PO-DECISIONS, yêu cầu F8/F9 và mock/bookings-admin.mjs, server.mjs cùng dữ liệu hiện có. Đối chiếu các job/assignment/payment/finalLink hiện tại; không tạo một trạng thái thanh toán hoặc bản sao công việc riêng chỉ cho staff.
>
> Các điểm đã chốt:
> - ID việc job-<mã booking>-<loại việc>, ví dụ job-GS-1024-shoot. Một booking có tối đa một việc mỗi loại; booking hủy vẫn giữ ID. Yến nhận thêm ID vào nơi tạo việc, seed/loader và ví dụ Admin; hiện chưa coi thay đổi đó đã vào nhánh.
> - Loại việc makeup, shoot, edit và ba trạng thái Chưa bắt đầu, Đang làm, Hoàn thành. Nhân viên chỉ xem/cập nhật việc của mình. Thay trạng thái việc không tự đổi trạng thái booking.
> - Theo PO 26, không bắt chuyển trạng thái tuần tự. Việc trang điểm/chụp khóa khi đã trả 70%; việc chỉnh khóa khi Admin đã gắn link cuối. Booking hủy vẫn hiện việc và lý do, không được cập nhật, không tính lịch bận.
> - Theo PO 29, việc chỉnh chỉ được bắt đầu sau khi có lựa chọn ảnh đã lưu và đã trả đủ 70%. Kiểm cả chuyển thẳng sang Hoàn thành để không đi vòng qua điều kiện bắt đầu.
> - Upload: chỉ nhân viên được giao việc chụp, booking Đã đặt lịch và chưa trả 70%. JPEG/PNG, kiểm byte đầu, tối đa 2 MiB mỗi file, một file/request, field photo. Không tự thêm điều kiện việc chụp phải Hoàn thành nếu không có nguồn xác nhận.
> - Vy đã đồng ý quá cỡ trả 413 FILE_TOO_LARGE; sai loại file trả 400 VALIDATION_FAILED với details.fields.photo. Tôi nhận thêm FILE_TOO_LARGE vào bảng lỗi README và báo Yến; tách rõ thay đổi bảng lỗi trong báo cáo để tôi tổ chức commit.
> - Ảnh preview thuộc booking và có bảo vệ quyền, không phải ảnh public /catalogue/. Dùng ảnh thật chạy offline khi làm mock sau này.
>
> Điểm thanh toán cần phân biệt:
> Vy đã xác nhận: khi có remaining Chờ thanh toán còn hạn hoặc remaining Đã thanh toán, không được chuyển việc chụp khỏi Hoàn thành; trả 409 INVALID_STATUS, message có giờ mở khóa nếu còn hạn hoặc lý do đã trả đủ. Khóa tạm lúc chờ chỉ áp dụng cho việc chụp theo xác nhận này, không tự mở rộng sang trang điểm. Vy nhận tách readyForRemaining thành helper chung và bổ sung tài liệu.
> Tôi còn chờ Vy xác nhận đầy đủ điều kiện mở khóa tạm khi hết hạn/thất bại. Bạn ghi rõ phần đã được xác nhận và một mục Open decisions cho phần chưa rõ, không tự đặt thêm chính sách hoặc trình bày như đã có trong PO 26 local. Không khóa sửa selection trong lúc payment còn chờ; selection chỉ khóa sau thành công theo PO 28. Chưa sửa payments hoặc PO-DECISIONS ở lượt này.
>
> Thiết kế contract:
> 1. Chọn bộ endpoint vừa đủ để nhân viên xem danh sách/chi tiết cần thiết, cập nhật trạng thái và upload preview. Tránh endpoint dư, chỉ thêm chi tiết riêng nếu màn thực sự cần. Đưa method/path, role staff, owner check, required/optional/null, body/query, response và lỗi. Giải thích loại ID đang dùng với dữ liệu của Yến.
> 2. Response phải đủ cho Vy hiển thị booking, loại việc, trạng thái, thời gian/phòng liên quan, booking hủy và lý do không được thao tác. Phân biệt field có sẵn với field bạn đề xuất; không trả dữ liệu khách hoặc thanh toán thừa nhu cầu công việc. Chưa tự chốt phân trang, bộ lọc hoặc endpoint lịch mới.
> 3. Viết bảng điều kiện cho đổi trạng thái và upload: không tồn tại, sai owner, booking hủy, các khóa theo thanh toán/link cuối, edit chưa đủ điều kiện. Dùng error registry hiện có và message tiếng Việt. Lỗi phải giữ dữ liệu nguyên vẹn. Không suy ra việc được làm từ role staff mà bỏ assignee check.
> 4. Upload nêu multipart/form-data, field photo, 2 MiB = 2 × 1024 × 1024 byte của file, file thiếu/rỗng/sai loại/quá cỡ và response ảnh mới có ID/URL/alt cùng các field thực sự cần. Đề xuất rõ cách cung cấp alt thay vì thêm field request tùy ý. Mọi lựa chọn mới chưa có nguồn phải được đánh dấu để tôi review.
> 5. Chốt rõ đơn vị sở hữu API trả byte ảnh có token để không trùng với gallery.md tương lai. Nếu cần endpoint GET ảnh để màn staff hiển thị preview vừa upload, nêu ranh giới với gallery; không đổi thành đường dẫn public hoặc đưa token vào URL. Việc implement multipart và trả ảnh thuộc lượt mock sau, dùng Node built-in modules, không thêm thư viện.
> 6. Contract tiếng Anh, thông báo người dùng tiếng Việt, HTTP examples có request/response và token đúng quy ước. Đọc thứ tự chạy contract-check trước khi thiết kế chuỗi; sau payments/reminders thì GS-1024 có trạng thái gì phải kiểm từ ví dụ thật. Không sửa ví dụ/test của đồng đội, không dựa vào GS-1020 chưa được seed và không tự thêm fixture shared. Liệt kê ca cần HTTP test đọc ID động từ response thay vì ép static ID hay thay công cụ của thầy.
> 7. Phân biệt bytes giả do contract-check tạo để kiểm upload với JPEG/PNG thật để hiển thị. Không yêu cầu công cụ của thầy tạo ảnh hợp lệ để né giới hạn; nêu cách kiểm riêng ảnh thật, quyền tải ảnh và nội dung byte khi làm mock.
> 8. Mô tả normal/slow/error/empty theo quy ước chung, đặc biệt danh sách rỗng và object chi tiết; không ghi PASS khi chưa có handler.
>
> Chỉ sửa docs/api/staff-jobs.md, các dòng endpoint/bảng lỗi/Changes liên quan trong docs/api/README.md và thêm entry AI-LOG riêng cho lượt contract này. Ghi Changes ngay từ bản đầu. Không sửa mock, seed, test, client, contract Admin, payments hoặc tài liệu PO.
>
> Chạy npm run check, git diff --check và kiểm tra khoảng trắng file mới. Nếu khảo sát contract-check thì dùng mock sạch và báo đúng lỗi do endpoint chưa có, catalogue thiếu seed và conversations-customer chưa có handler; không mở rộng phạm vi để làm suite xanh.
>
> Cuối lượt cho tôi xem bộ endpoint/schema, bảng quyền/khóa, thứ tự ví dụ, lựa chọn mới và phần còn chờ Vy/Yến, diff cùng kiểm tra thực tế. AI-LOG ghi đúng tool/model và công việc đã làm, không ghi đã triển khai upload hoặc màn staff. Tôi review và tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Integrate the shared catalogue seed

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; seed integration authorised by Yến through Hằng.

> Bạn tích hợp seed catalogue để mock catalogue đã viết chạy được trên dữ liệu thật của nhánh, theo bàn giao mới của Yến. Không tiếp tục triển khai conversations-customer hoặc staff-jobs trong lượt này.
>
> Yến đã xác nhận với tôi:
> “Thống nhất theo catalogue.md: gói perPerson dùng price làm đơn giá, còn proposal/booking lưu tổng giá đã chốt. Hằng lấy bản seed hiện tại trên nhánh yen/admin-shared-data làm nền rồi bổ sung metadata catalogue, services, extras, reviews và URL ảnh. Giữ nguyên các booking, hội thoại, thanh toán và phân công đang có. Hằng làm trên nhánh của Hằng rồi gửi PR review. Yến sẽ sửa phần Admin đang đọc unitPrice và test giá gói cố định với gói tính theo người. Yến để Hằng sửa file seed chung trong lượt này.”
>
> Đây là quyền sửa seed mới, thay giới hạn không sửa seed trong prompt mock catalogue trước. Quyền này không giao bạn sửa code Admin Yến đang làm.
>
> Đầu tiên kiểm tra branch, HEAD và working tree. Dùng tiếp hang/customer-staff-contracts, không stash/reset hoặc ghi đè thay đổi đang có. Đọc contract catalogue, mock/catalogue.mjs, schedule.mjs, loader Admin, test catalogue/Admin và seed hiện tại. Các checkpoint catalogue là 4ac039d và f74e98b; prompt này đã có trong brief, không ghi trùng.
>
> Lấy thông tin mới nhất của origin/yen/admin-shared-data và xác định SHA thật sau fetch. Remote-tracking cũ từng thấy là 9e317a4, không coi đó là bản bàn giao mới nhất nếu chưa kiểm tra remote. Nếu không truy cập được thì báo phần chưa xác minh, không tự kết luận đã lấy bản mới. Đọc diff từ merge-base và đối chiếu với nhánh Hằng trước khi tích hợp.
>
> Tích hợp có chọn lọc:
> 1. Dùng bản seed Yến bàn giao làm nền, đối chiếu từng JSON liên quan với bản nhánh Hằng. Có thể đưa vào các thay đổi seed nghiệp vụ của Yến cần cho dữ liệu bàn giao, nhưng giữ nguyên nội dung booking/hội thoại/payment/assignments từ bản bàn giao đó và giữ thay đổi hợp lệ chỉ có ở nhánh Hằng. Không checkout đè toàn bộ mock/data, merge nguyên nhánh code Admin chưa được giao hoặc tự sửa giá snapshot proposal/booking để khớp catalogue. Nếu có xung đột không thể giải quyết từ xác nhận hiện có, báo diff cụ thể, không tự bỏ dữ liệu.
> 2. Trong mock/data/studio.json, packages là nguồn gói duy nhất. Thêm metadata cùng services, extras, reviews theo catalogue.md. Giữ các staff, payments, fixtureDeadlines và trường nghiệp vụ khác của bản seed nền. Không dùng seed thử nghiệm để thay cả studio.json. Seed thử trước chỉ được tham khảo nội dung catalogue sau khi đối chiếu; nếu file tạm không còn thì tự chuẩn bị metadata theo contract, không cần khôi phục đường dẫn scratchpad cũ.
> 3. Đúng ba gói đã chốt: Premium pkg-tot-nghiep-premium 1.800.000đ/120 phút/30 ảnh; CV pkg-chan-dung-cv 690.000đ/60 phút/10 ảnh; kỷ yếu pkg-ky-yeu pricing perPerson, price 350000/người, headcount 1–100, 240 phút/60 ảnh cố định cho cả booking. Dùng tên gói, shootType và serviceId đúng catalogue.md. Không đổi snapshot của booking/hội thoại cũ theo tên catalogue mới.
> 4. Nếu seed Yến có unitPrice, chuyển biểu diễn của gói catalogue theo schema đã thống nhất, không giữ hai trường giá cạnh tranh hoặc fallback ở handler. Yến vẫn nhận sửa Admin đọc unitPrice; không sửa code đó ở lượt này. Đọc phần Admin mới nhất để báo chính xác phụ thuộc còn lại và nguy cơ khi dùng seed mới với code Admin cũ.
> 5. URL ảnh dùng đúng JPEG thật đang có trong mock/public/catalogue, alt mô tả nội dung ảnh, đủ metadata cho giao diện. Không đưa ảnh mới từ mạng hay thêm dependency. Dữ liệu mô tả/đánh giá mẫu phải được nhận diện là nội dung demo, không trình bày như phản hồi khách thật đã được xác minh. fromPrice/serviceName và các dữ liệu dẫn xuất vẫn do handler tính, không lưu giá dẫn xuất song song.
> 6. Giữ GS-1020 và các mã/mốc giờ Yến đã bàn giao; kiểm tra counter không làm lệch luồng GS-1024. Không tự thêm GS-1020 nếu thiếu dữ liệu cần Yến bàn giao. Catalogue không cần fixture gallery để chạy; tách thiếu sót gallery khỏi kết quả catalogue.
>
> Test và xác minh:
> - Bỏ đánh dấu todo có điều kiện seed trong mock/test/catalogue.test.mjs để hai ca HTTP là kiểm tra bắt buộc. Giữ nguyên assertion, không bỏ/skip hoặc thay expected 200 thành 500. Nếu chưa đạt thì sửa dữ liệu đúng nguồn hoặc báo lỗi thật.
> - Chạy test catalogue và Admin trên seed thật đã tích hợp. Kiểm kê khác biệt fixture ảnh hưởng test Admin; không sửa test Admin hoặc loader để làm xanh trong lượt này. Nếu seed mới làm test cũ lệch, ghi assertion và nguyên nhân để phối hợp Yến.
> - Chạy catalogue contract-check --strict-values trên mock sạch. Mục tiêu đủ 6/6 với seed thật, không dùng bản sao seed riêng để báo hoàn tất. Chạy full contract-check trên mock sạch khác, phân loại lỗi catalogue, lỗi resource chưa có handler và lỗi hồi quy do seed thay đổi. Hiện còn contract conversations-customer và staff-jobs chưa có handler, nên không mặc định full suite sẽ xanh chỉ vì catalogue đạt.
> - Kiểm public với token thiếu/sai, bốn mode và ảnh qua mock/Vite theo test hiện có. Chạy npm run check và git diff --check. Ghi đúng lệnh, kết quả và điểm chưa kiểm; dừng và dọn các tiến trình tạm do bạn tạo.
>
> Phạm vi sửa: các JSON seed bàn giao thật sự cần tích hợp, metadata catalogue trong studio.json, bỏ todo trong test catalogue, Changes của mock và entry AI-LOG riêng cho tích hợp seed. Không đổi contract, không sửa handler để dung thứ seed sai, không sửa code/test Admin, payments, client hoặc công cụ contract-check. Nếu phát hiện cần mở rộng phạm vi, trình bày vấn đề trước, chưa tự sửa phần đó.
>
> Cuối lượt cho tôi xem SHA seed nguồn, danh sách JSON đã tích hợp, diff metadata riêng với dữ liệu nghiệp vụ giữ nguyên, kết quả test/contract-check thật, phần còn chờ Yến và phạm vi file để tôi chia commit. Không tự mở PR hoặc nhắn Yến; tôi review và thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Plan integration of the Admin loader and historical booking

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution.

> Catalogue seed và test đã commit tại 0ccde29 và c59c402. Bây giờ đối chiếu bàn giao loader/GS-1020 của Yến để chuẩn bị tích hợp đầy đủ, không làm lại metadata catalogue.
>
> Yến báo loader/seed ở 77eef65, test ở 17348ea trên yen/admin-shared-data và cho phép dùng phần đó để làm tiếp preview/selection. Tôi vẫn làm trên hang/customer-staff-contracts, không chuyển sang nhánh mới. Yến còn nhận sửa Admin từ unitPrice sang pricing/price. Lượt này chưa triển khai preview/selection hay các handler customer/staff.
>
> Kiểm tra branch, HEAD, working tree; fetch và đọc nhánh bàn giao mới nhất, ghi rõ SHA local/remote. Không coi SHA cũ là mới nhất khi chưa xác minh. Không stash/reset, merge, cherry-pick hay ghi đè seed/code. Tôi tự thực hiện các thao tác Git sau khi review phương án; prompt đã có trong brief, không ghi trùng.
>
> Đối chiếu merge-base, các commit Yến và nhánh Hằng, trả lời cụ thể:
> 1. Những commit cần lấy cho loader jobStatuses/reminder, job ID, GS-1020/conv-linh-1020/pay-9005, test Admin và contract liên quan; phụ thuộc nào nằm ở commit cha. Phân biệt phần đã có trên nhánh Hằng với phần chưa có.
> 2. Nhánh Yến mới nhất đã đổi propose sang pricing === 'perPerson' và price × headcount chưa? Đọc code thật và test, không chỉ commit message. Nếu chưa có, nêu đúng điểm đang chờ Yến; không tự sửa phần Admin hoặc thêm unitPrice vào seed để dung hòa.
> 3. Nếu merge nhánh Yến vào nhánh Hằng thì file nào xung đột và cách giữ metadata catalogue, assertion catalogue không còn todo, packageId trong hội thoại, snapshot cũ, các booking/payment/assignments của Yến. Không giải quyết xung đột bằng việc lấy toàn bộ một phía.
> 4. Test 17348ea có giả định unitPrice, tên gói, danh sách/nhắc lịch hoặc số lượng cố định nào cần đối chiếu với catalogue mới? Giữ ý nghĩa nghiệp vụ, không tự sửa assertion để xanh. Kiểm tra đặc biệt GS-1020 chỉ makeup/shoot Hoàn thành, edit Chưa bắt đầu, nhắc Đã gửi đúng mốc và pay-9005 có expiresAt.
> 5. Những ví dụ contract sẽ bị GS-1020 ảnh hưởng: reminders của Vy, danh sách customer conversations và staff jobs của Hằng. Liệt kê cụ thể file/ví dụ; chưa tự sửa contract hay seed trong lượt này. Không để snapshot lịch sử bị đổi tên/giá theo catalogue hiện tại.
>
> Nếu cần kiểm thử phương án, dùng bản sao hoặc worktree tạm tách biệt có ghi rõ patch đang thử; không thay working tree chính. Phân biệt kết quả bản thử với nhánh thật, giữ nguyên công cụ của thầy và dọn tiến trình/tài nguyên tạm do bạn tạo. Không kết luận catalogue hay full suite xanh chỉ dựa vào code inspection.
>
> Lượt này chỉ đọc và lập phương án tích hợp, không sửa file dự án, không cập nhật brief/AI-LOG, không thực hiện merge hay commit. Trả lời gọn: SHA nguồn; bảng commit/file cần tích hợp và phụ thuộc; điểm đang chờ Yến; cách kiểm tra sau tích hợp; đề xuất bước Git để tôi review. Nếu chưa có commit sửa pricing/price, soạn một câu hỏi ngắn để tôi tự gửi Yến.

### 2026-11-27 — Hằng — Write the gallery contract

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution.

> Tiếp tục WG-12: viết docs/api/gallery.md cho F9, gồm xem preview, lưu lựa chọn, điều kiện trả 70%, tiến độ chỉnh và Nhận ảnh. Lượt này chỉ viết contract, chưa làm handler, seed, test hoặc màn hình.
>
> Kiểm tra branch, HEAD và working tree trước. Dùng tiếp hang/customer-staff-contracts, giữ các thay đổi đang có, không stash/reset hay ghi đè. Prompt đã có trong brief, không ghi trùng. Catalogue đã có seed thật và test không còn todo. Loader/GS-1020 của Yến mới được xác minh trong bản thử, chưa merge vào nhánh Hằng; code Admin pricing/price và jobId vẫn đang chờ bàn giao. Không tự merge nhánh Yến hoặc sửa phần đó trong lượt này.
>
> Đọc AGENTS.md, docs/api/README.md, catalogue.md, staff-jobs.md, payments.md, bookings-admin.md, conversations-customer.md; yêu cầu F9/R5/R6/S4 và PO 4, 9, 11, 26–29. Đối chiếu mock/bookings-admin.mjs, server.mjs, seed hiện tại và commit Yến 77eef65/17348ea khi cần xác minh dữ liệu lịch sử. Nêu rõ điều nào từ contract/PO, điều nào là quyết định mới hoặc đang chờ đồng đội; không coi bản thử là trạng thái hiện tại của nhánh.
>
> Những điểm đã chốt:
> - Gallery dùng cùng booking, job và payment với Admin/Vy, không tạo payment endpoint, bảng giá hoặc cờ remainingPaid riêng. Tạo payment theo payments.md, lấy payment ID và redirectUrl từ response. Tổng tiền theo snapshot booking, không đổi theo số ảnh chọn hoặc giá catalogue hiện tại.
> - Khách chỉ xem/chọn/nhận ảnh của booking mình. Danh sách chọn gồm 1 đến giới hạn ảnh chỉnh của gói: CV 10, Premium 30, kỷ yếu 60 cố định cho cả booking. Rỗng trả 400, vượt giới hạn 422 PHOTO_LIMIT_EXCEEDED theo registry; kiểm ảnh thuộc đúng booking, ID không tồn tại và trùng lặp, không để lỗi lưu một phần.
> - Được thay lựa chọn tới khi remaining thanh toán thành công; payment Chờ thanh toán không khóa selection. Khóa bản lưu thành công gần nhất đúng lúc remaining thành công theo PO 28, không khóa bản lúc mở trang hoặc tạo payment. Nêu yêu cầu nhất quán khi lưu selection và nhận kết quả thanh toán xảy ra sát nhau.
> - canPayRemaining theo điều kiện dùng chung với API thanh toán: booking Đã đặt lịch, đã cọc, chưa trả remaining, shoot Hoàn thành và đã lưu selection hợp lệ. Không thay trạng thái việc bằng việc so đồng hồ. Response đủ để màn khóa nút và hiển thị lý do, nhưng server vẫn kiểm tra khi tạo payment.
> - Vy nhận tách readyForRemaining thành helper chung; gallery dùng lại khi implement, không tự viết helper trùng hoặc import server.mjs. Quy tắc khóa chuyển ngược shoot khi remaining đang chờ còn hạn đã được Vy xác nhận, chi tiết mở khóa tạm còn chờ; chỉ dẫn sang staff-jobs, không tự đặt quy tắc mới trong gallery.
> - Edit chỉ bắt đầu sau lựa chọn và trả đủ; Admin chỉ gắn link cuối sau trả đủ và edit Hoàn thành. Nhận ảnh chỉ thành công khi đã trả đủ và có link cuối, rồi booking và hội thoại liên quan cùng Hoàn thành. Không để trạng thái đổi một nửa. Không xử lý lại quy tắc gửi tin sau Hoàn thành đang hỏi Vy.
>
> Preview và ranh giới staff:
> - Staff-jobs đã đề xuất Preview photo gồm photoId, bookingCode, url, alt, uploadedAt và một endpoint GET /api/previews/{photoId} trả byte ảnh có Bearer do gallery sở hữu. Dùng cùng object, không tạo endpoint byte ảnh thứ hai. Dạng ph-<booking code>-<nnn> và alt server sinh vẫn là lựa chọn cần review, không phải PO.
> - Gallery đọc JSON cho khách, nhưng endpoint byte ảnh cần phục vụ cả owner customer và staff được phân công. Đọc yêu cầu vai trò để đề xuất chính xác quyền của shoot/edit staff và Admin; không mặc định mọi staff đều xem được, cũng không tự loại người chỉnh ảnh khỏi nguồn ảnh họ cần dùng mà không giải thích. Đánh dấu phần quyền mới chưa được nhóm chốt.
> - Byte ảnh là JPEG/PNG thật, đúng Content-Type, không trả JSON/base64 chỉ để hợp công cụ kiểm tra. Không public ảnh riêng, không đưa token vào query; client fetch với Bearer rồi tạo object URL. Phân biệt ảnh catalogue public với preview booking.
> - Đọc contract-check.mjs để biết giới hạn kiểm response nhị phân. Mô tả ví dụ HTTP đúng bản chất, nói rõ phần byte ảnh phải kiểm riêng bằng HTTP test nếu công cụ thầy không so được; không sửa công cụ hoặc ghi PASS giả. Đề xuất cách nêu ví dụ mà không khiến suite JSON thất bại chỉ vì minh họa dữ liệu nhị phân.
>
> Dữ liệu và thứ tự ví dụ:
> GS-1020 là fixture dự kiến đã được Yến/Vy đồng ý: Linh, CV 690.000đ, 10 ảnh chỉnh, cọc pay-9005 207.000đ đã trả, remaining 483.000đ chưa trả; ngày 17/10/2026, makeup/shoot Hoàn thành, edit Chưa bắt đầu, 12 preview thật, selection chưa lưu. Snapshot tên gói lịch sử là Chân dung CV, không đổi thành Gói Chân dung CV theo catalogue mới. Nhánh Hằng chưa có GS-1020, preview/selection seed vẫn chưa viết; trình bày các precondition và phần seed cần bàn giao, không tự thêm file dữ liệu lúc viết contract.
>
> Thiết kế các ví dụ gallery trên GS-1020 để không chiếm hoặc thay trạng thái GS-1024 và không phá ví dụ payments/reminders/staff-jobs chạy sau. Đọc thứ tự alphabet thực tế. Nếu ví dụ dùng endpoint payments/Admin/staff để tạo trạng thái thì tính cả tác động đến reminder và staff list. Giới hạn thành công tĩnh ở những ca không phá ví dụ sau; chuỗi trả 70%, edit, link cuối, Nhận ảnh có thể đưa thành kế hoạch HTTP test lấy ID response, không ép vào suite bằng sửa dữ liệu đồng đội. Không dùng 12 ảnh của CV để kiểm biên Premium 30/31; nêu fixture/test riêng cần thiết. Chưa dùng customer2 nếu PA-3 chưa thống nhất thêm.
>
> Đầu ra:
> 1. Bộ endpoint vừa đủ cho đọc gallery, thay toàn bộ selection, Nhận ảnh và đọc byte preview; không thêm chức năng quản lý ảnh/xóa ảnh không được yêu cầu. Nêu schema required/optional/null, quyền, validation, response, lỗi và mode normal/slow/error/empty. Phân biệt chưa lưu selection với đã khóa; mode empty phải giữ object và mọi list rỗng đúng quy ước, không được lưu danh sách rỗng để tạo trạng thái demo.
> 2. Bảng điều kiện và lỗi cho read/save/receive/bytes: thiếu token, sai vai trò/owner, ID sai, ảnh sai booking/trùng/vượt giới hạn, selection khóa, booking hủy, chưa trả đủ hoặc chưa có link. Những hành vi chưa có quyết định như Nhận ảnh lần hai, gallery sau hủy hoặc quyền Admin phải được ghi là lựa chọn cần tôi duyệt, không gán thành PO.
> 3. Ví dụ request/response HTTP, kế hoạch test động và danh sách phụ thuộc seed/loader/helper. Contract tiếng Anh, message người dùng tiếng Việt; không đổi error registry tùy tiện. Ghi Changes.
>
> Chỉ thêm docs/api/gallery.md, dòng endpoint/Changes liên quan trong docs/api/README.md và entry AI-LOG riêng. Không sửa staff-jobs, customer conversations, payments, Admin, PO, mock, seed, test hoặc client. Mâu thuẫn với contract khác thì ghi rõ để tôi review lượt sau.
>
> Chạy npm run check, git diff --check và kiểm tra khoảng trắng file mới. Nếu khảo sát contract-check, dùng mock sạch, phân loại ca chưa có handler/dữ liệu và giới hạn binary của công cụ; không chỉnh phần ngoài phạm vi để làm xanh. Cuối lượt cho tôi xem endpoint/schema, bảng điều kiện, thứ tự ví dụ, quyết định mới cần tôi chốt và kết quả kiểm tra thực tế. Tôi review và tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Align gallery and staff job contracts

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution.

> Bạn review và chỉnh liên kết giữa gallery.md và staff-jobs.md sau bản nháp gallery đã commit ở 99049bd. Lượt này chỉ chỉnh contract, chưa làm mock, seed, test hoặc màn hình.
>
> Kiểm tra branch, HEAD và working tree trước; dùng tiếp hang/customer-staff-contracts, không ghi đè thay đổi đang có hoặc tự stash/reset. Đọc hai contract, API README, PO 26–29 và contract Admin liên quan. Prompt đã có trong brief, không ghi trùng. Loader/GS-1020 của Yến chưa tích hợp; các quyền và snapshot mới chưa được đồng đội xác nhận thì vẫn phải ghi là đề xuất.
>
> Các điểm cần chỉnh:
> 1. Hiện nhân viên edit được đề xuất quyền đọc byte ảnh trong gallery, nhưng không có API nào cho họ biết selection đã khóa của khách. Đề xuất bổ sung dữ liệu cần thiết vào GET /api/staff/jobs/{jobId} khi type edit, không mở toàn bộ API gallery của khách cho staff và không lộ payment/contact details. Dùng chung selection/photo object và cùng nguồn dữ liệu với gallery; không tạo bản sao selection hoặc endpoint byte ảnh thứ hai. Phân biệt chưa lưu, đã lưu còn thay đổi được, và đã trả 70%/selection khóa. Nêu rõ khi nào editor được thấy dữ liệu, những field cần cho màn của Vy và các lựa chọn mới cần tôi duyệt. Chưa coi quyền edit/ảnh này là PO đã chốt.
> 2. Đồng bộ phần Photo bytes và Open decisions trong staff-jobs với gallery: một endpoint /api/previews/{photoId}, token trong Bearer, kiểm assignee theo loại việc, phân biệt shoot/edit với makeup. Giữ việc quyền đọc sau hủy/Hoàn thành và quyền Admin là các đề xuất cần review, không âm thầm coi toàn bộ bảng quyền đã được duyệt.
> 3. Sửa mâu thuẫn PATCH staff-jobs: câu đặt lại trạng thái hiện tại trả 200 không được bỏ qua quyền và các khóa. Ghi rõ token/role, owner, validation và khóa booking/việc được kiểm trước; chỉ khi các điều kiện đó cho phép thì no-op mới trả 200. Đồng bộ readOnly, allowedStatuses, bảng lỗi và ví dụ; không để rule pending payment chỉ chặn chuyển khỏi Hoàn thành nhưng lại vô tình chặn cả no-op không thay đổi trạng thái. Phân biệt khóa thao tác thật với yêu cầu không đổi dữ liệu.
> 4. Job ID dạng `job-<code>-<type>` đã được Vy đồng ý, nhưng tên field jobId và thay đổi loader chưa được Yến bàn giao. Sửa cách ghi nguồn xác nhận trong staff-jobs cho chính xác; liệt kê field cần Yến thống nhất, không khẳng định code đã có hoặc Yến đã duyệt tên field này.
> 5. Gallery hiện đọc photoLimit từ catalogue nên thay editedPhotos có thể làm lệch giới hạn booking cũ hoặc selection đã khóa. Giữ rõ đây là phương án chưa chốt, mô tả rủi ro và đề xuất snapshot editedPhotos vào proposal/booking cho Yến xác nhận. Không tự thêm field vào contract Admin, seed hoặc handler; không trình bày snapshot như đã triển khai. Soạn một tin nhắn ngắn để tôi tự gửi Yến hỏi tên field, thời điểm chụp snapshot và cách bổ sung dữ liệu lịch sử. Nếu cần giữ tạm cách đọc catalogue trong draft thì ghi điều kiện/phụ thuộc rõ, không hứa giới hạn booking cũ bất biến khi hiện chưa có cơ chế đó.
>
> Giữ endpoint hiện có, chỉ đề xuất endpoint mới nếu chứng minh không thể đáp ứng bằng detail staff hiện tại. Chưa chốt thay tôi các lựa chọn đọc gallery mọi trạng thái, Nhận ảnh lần hai, quyền xem sau hủy và quyền Admin. Giữ điều kiện selection khóa tại payment thành công, bản lưu gần nhất và giá theo snapshot booking.
>
> Chỉ sửa docs/api/gallery.md, docs/api/staff-jobs.md, và docs/api/README.md nếu thật sự có thay đổi cần đồng bộ. Thêm Changes ở từng contract đã sửa. Ghi tiếp diễn biến review trong các entry AI-LOG tương ứng và dẫn prompt này; giữ kết quả kiểm tra cũ đúng thời điểm, không biến thành test của handler chưa tồn tại. Không đưa cuộc trao đổi với trợ lý khác vào hồ sơ.
>
> Chạy npm run check, git diff --check; rà lại ví dụ JSON/schema và precondition suite. Nếu khảo sát contract-check thì dùng mock sạch, phân biệt handler/seed còn thiếu với lỗi do contract vừa sửa. Không đổi test hay công cụ để làm xanh. Cuối lượt cho tôi xem diff theo từng vấn đề, dữ liệu editor đọc được và quyền tương ứng, lựa chọn còn chờ xác nhận, tin hỏi Yến và kiểm tra thực tế. Tôi review và tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Align customer conversation routing and staff payment locks

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution.

> Vy vừa xác nhận lại quy tắc hội thoại và khóa việc chụp. Bạn cập nhật contract phần của tôi theo các xác nhận dưới đây, chưa làm mock, seed, test hoặc màn hình.
>
> Kiểm tra branch, HEAD và working tree trước; dùng tiếp hang/customer-staff-contracts, giữ thay đổi đang có. Đọc conversations-customer.md, staff-jobs.md, gallery.md và các contract Admin/payments liên quan.
>
> 1. Hội thoại Hoàn thành:
> - Xác nhận mới này thay lời giải thích trước rằng text ở lại hội thoại cũ.
> - Hội thoại cũ giữ Hoàn thành, chỉ đọc; không thêm tin hoặc đổi trạng thái của nó.
> - Khi khách gửi text hoặc bookingRequest với conversationId của hội thoại Hoàn thành: nối vào A chưa có booking, chưa Hoàn thành nếu có; nếu không có A thì tạo hội thoại mới.
> - Response trả conversationId của hội thoại thực sự nhận tin.
> - Đây là nhánh định tuyến riêng. Không fallback sang một hội thoại khác đã có booking khi không có A; không tự đổi quy tắc text gửi từ trang dịch vụ.
> - BookingRequest từ B đã có booking cũng nối A nếu có, không có thì tạo mới.
> - Ghi nguồn là xác nhận mới của Vy do tôi cung cấp; chỉ rõ PO 15/24 cần Vy đồng bộ, không tự sửa PO.
> - Contract Admin hiện đã ghi trả lời hội thoại Hoàn thành bị 409 INVALID_STATUS. Dẫn đúng quy định đang có; Yến vẫn là người phụ trách xác nhận/cập nhật phần Admin.
>
> 2. Khóa việc chụp:
> - Không được chuyển shoot khỏi Hoàn thành khi có ít nhất một remaining payment đang Chờ thanh toán còn hạn, hoặc có remaining đã thanh toán.
> - Chỉ mở khóa tạm khi không còn remaining đang chờ còn hạn và chưa có remaining thành công.
> - Một khoản thất bại không mở khóa nếu khoản khác vẫn đang chờ còn hạn.
> - Khoản hết hạn được xử lý theo payments.md. Khi đã có khoản thành công thì áp dụng khóa sau trả đủ.
> - Giữ no-op theo thiết kế hiện tại: pending chỉ chặn chuyển trạng thái, không chặn Hoàn thành → Hoàn thành; khóa cả việc sau trả đủ vẫn từ chối no-op.
> - Đồng bộ rule 7, notice, allowedStatuses và Open decisions; không còn ghi điều kiện mở khóa là đang chờ Vy.
>
> 3. Upload:
> - Vy xác nhận vẫn được upload trong lúc remaining đang chờ, theo điều kiện cũ: assigned shoot, booking Đã đặt lịch và chưa trả 70%.
> - Khi remaining thành công thì dừng upload.
> - Selection vẫn được đổi lúc payment đang chờ; khóa bản lưu thành công gần nhất tại thời điểm thanh toán thành công.
> - Bỏ mục đang chờ xác nhận upload lúc pending, đồng bộ các đoạn liên quan.
>
> 4. Sửa câu mô tả GET job detail còn thiếu: response có previews, selection và selectedPhotos theo The job object.
>
> Chỉ sửa conversations-customer.md, staff-jobs.md và gallery.md nếu cần đồng bộ. Giữ các lựa chọn quyền đọc ảnh/editor và snapshot editedPhotos chưa được xác nhận ở trạng thái đề xuất. Không sửa contract Admin/payments, PO, mock, seed, test hoặc client.
>
> Rà ví dụ và bổ sung kế hoạch kiểm thử cho định tuyến từ hội thoại Hoàn thành và nhiều remaining payment; không tạo fixture hoặc ép ví dụ tĩnh làm thay đổi luồng suite. Thêm Changes, cập nhật các entry AI-LOG tương ứng cho công việc Claude thực hiện, giữ kết quả cũ đúng thời điểm. Không ghi trao đổi Codex vào hồ sơ.
>
> Chạy npm run check, git diff --check. Báo diff, kết quả thực tế và phần còn chờ; không coi handler đã được kiểm chỉ vì contract hợp lệ. Tôi tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Clarify conversation test setup and cancelled job lock precedence

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; follows contract checkpoint `e2a1b3b`.

> Giữ nguyên các luật vừa sửa. Chỉnh kế hoạch test hội thoại để trên mỗi mock mới, tạo booking từ conv-linh-1024 trước khi coi conv-linh-pending là A duy nhất; ca không có A phải xử lý cả hai hội thoại và kiểm lại precondition. Ca gửi từ B phải bảo đảm B đã gắn booking. Không sửa seed.
>
> Trong bảng The shoot lock and remaining payments, ghi rõ bảng chỉ xét khóa do payment sau các kiểm tra trước đó; booking Đã hủy vẫn bị rule 5 khóa, không được trở thành readOnly false khi payment hết hạn/thất bại.
>
> Chạy lại npm run check và git diff --check, báo diff. Chưa triển khai handler hoặc test.

### 2026-11-27 — Hằng — Review the latest Admin handoff before integration

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution. Yến's confirmation of the editedPhotos snapshot and jobId handoff is still pending.

> Bây giờ đối chiếu bản bàn giao mới nhất trên yen/admin-shared-data để chuẩn bị tích hợp loader và GS-1020 vào nhánh Hằng.
>
> Kiểm tra branch, HEAD, working tree; dùng tiếp hang/customer-staff-contracts. Fetch nhánh bàn giao và ghi SHA thực tế. Lượt này chỉ đọc và đề xuất phương án, chưa merge, cherry-pick, sửa file hoặc cập nhật hồ sơ.
>
> Đọc diff từ merge-base, code và test thật để xác định:
> 1. Những thay đổi loader, seed GS-1020, trạng thái việc, nhắc lịch và payment cần tích hợp; phần nào đã có trên nhánh Hằng.
> 2. Admin đã dùng pricing/price và tính tổng perPerson đúng chưa. Ref local từng có 3c7e029 và 9cf2054; kiểm bản mới nhất, không coi SHA cũ là hiện trạng.
> 3. Job ID từng được thêm ở 24f479a rồi revert tại c2be072. Kiểm trạng thái mới nhất và phần còn chờ Yến, không tự khôi phục commit đã revert.
> 4. Đã có snapshot editedPhotos trong proposal/booking chưa; nếu chưa thì ghi còn chờ xác nhận.
> 5. File có nguy cơ xung đột và cách giữ metadata catalogue, packageId, snapshot lịch sử, dữ liệu nghiệp vụ cùng hồ sơ của cả hai phía.
> 6. Ví dụ/test nào bị GS-1020 ảnh hưởng và những kiểm tra phải chạy sau tích hợp.
>
> Trả lời bằng bảng commit/file cần lấy, phụ thuộc, điểm còn chờ và phương án merge commit để tôi review. Không thêm unitPrice để dung hòa, không lấy toàn bộ một phía khi có xung đột. Tôi tự thực hiện các thao tác Git.

### 2026-11-27 — Vy — Shared rule for paying the remaining 70%

Tool: Claude Code (Claude Opus 5.5)

> Việc cần làm: Tách readyForRemaining() thành hàm dùng chung để Hằng sử dụng khi làm gallery. Đây là thay đổi tổ chức code, phải giữ nguyên hành vi hiện tại.
>
> Đọc trước: AGENTS.md, brief.md, AI-LOG.md, hàm readyForRemaining() cùng các chỗ gọi trong mock/server.mjs, contract payments và các test payments, admin workflow hiện có.
>
> Chỉ sửa: Một file mới trong mock/, phần định nghĩa/import liên quan trong mock/server.mjs, brief.md và AI-LOG.md.
>
> Nhánh: Tạo nhánh mới vy/shared-payment-rules từ origin/main mới nhất. Không làm trên vy/availability hoặc sửa nội dung PR #20 đang chờ review. Giữ nguyên các thay đổi local không thuộc việc này.
>
> Tự tổ chức cách thực hiện và commit theo AGENTS.md. Giữ nguyên hành vi; hoàn tất khi contract-check 58/58, payments 2/2, test của Yến và npm run check đều qua. Báo lại tên file, tên hàm và cách import để Hằng dùng tiếp. Nếu cần sửa ngoài phạm vi thì hỏi mình trước.

### 2026-11-27 — Vy — Test script and tests in CI

Tool: Claude Code (Claude Sonnet 5.5)

> Việc cần làm: Thêm lệnh chạy test và đưa test vào CI để lỗi được phát hiện trước khi merge, đồng thời hoàn thiện gate tự động theo rubric PA#5.
>
> Đọc trước: AGENTS.md, package.json, .github/workflows/ci.yml, HARNESS.md §2 và các file trong mock/test/.
>
> Chỉ sửa: package.json, .github/workflows/ci.yml, HARNESS.md, brief.md và AI-LOG.md.
>
> Nhánh: Tạo nhánh mới vy/ci-tests từ origin/main mới nhất, không làm lẫn vào nhánh tính năng đang chờ review.
>
> Yêu cầu:
> - Thêm vào scripts của package.json:"test": "node --test mock/test/*.test.mjs"
> - Thêm bước npm test vào job CI đang có. Test thất bại phải làm job thất bại; không dùng continue-on-error. Giữ các gate hiện tại.
> - Trong HARNESS.md §2, thay <date added> ở dòng “Server tests” bằng ngày thực tế bổ sung gate này, theo định dạng của bảng.
> - Không thêm package hoặc sửa test chỉ để CI xanh.
> Tự tổ chức thực hiện và commit theo AGENTS.md: ghi brief trước, AI-LOG sau cùng. Chạy npm test để xác nhận toàn bộ file test hiện có được chạy và đều qua; chạy npm run check trước mỗi commit. Nếu có test lỗi, báo rõ nguyên nhân, không tự sửa ngoài phạm vi.
>
> Khi xong, báo các commit, số test thực tế đã chạy và kết quả kiểm tra. Phân biệt kết quả chạy local với CI; chỉ ghi CI xanh khi đã có run xác nhận. Cuối báo cáo kèm bản nháp AI-LOG.

### 2026-11-27 — Hằng — Integrate the Admin loader and GS-1020 handoff

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution. Hằng starts the merge after committing this brief; Claude resolves the reviewed conflicts and checks the result; Hằng stages and commits after review.

> Tích hợp bàn giao loader/seed GS-1020 và Admin pricing/price của Yến vào hang/customer-staff-contracts theo phương án đã review.
>
> Tôi đã tự bắt đầu merge bằng git merge --no-ff --no-commit c2be07270370885467175119dcd8a89d805c8f9a sau khi commit brief này. Bạn kiểm tra branch, HEAD, MERGE_HEAD, git status và các stage xung đột trước khi sửa. MERGE_HEAD phải đúng SHA trên. Nếu chưa có merge hoặc nguồn khác thì báo trạng thái, không tự bắt đầu/abort merge, stash, reset, chuyển nhánh, cherry-pick, stage, commit hay push. Các thay đổi merge sạch trong index là một phần của merge, phải giữ.
>
> Phạm vi là hoàn tất tích hợp phần đã bàn giao: loader jobStatuses/reminder, seed GS-1020/conv-linh-1020/pay-9005, Admin pricing/price, test và hồ sơ của Yến. Job ID từng thêm ở 24f479a rồi revert tại c2be072: giữ kết quả revert, không tự khôi phục. Tôi vẫn chờ Yến trả lời jobId và snapshot editedPhotos; không triển khai hai thay đổi đó.
>
> Giải xung đột có đối chiếu:
> 1. mock/data/studio.json: giữ packages cùng metadata catalogue phía Hằng, pricing/price, services/extras/reviews và URL ảnh. Nhận pay-9005 cùng dữ liệu nghiệp vụ của Yến; bỏ completedJobs theo loader mới. Không lấy toàn bộ ours/theirs hoặc thêm unitPrice để dung hòa.
> 2. Giữ snapshot lịch sử package “Chân dung CV” của GS-1020 và conv-linh-1020. Giữ giá 690000, cọc 207000, remaining 483000, lịch 17/10/2026, makeup/shoot Hoàn thành, edit Chưa bắt đầu và nhắc lịch Đã gửi 16/10 08:30. Đối chiếu mốc payment createdAt/settledAt/expiresAt của bản bàn giao. Không đổi snapshot theo tên catalogue hiện tại.
> 3. brief.md và AI-LOG.md: giữ đầy đủ prompt/entry của cả hai phía, đúng phần PA#3 và cấu trúc thực tế từng file. Giữ cả prompt tích hợp này. Không viết lại nội dung lịch sử, đổi model, xóa entry hay thêm trùng. Đọc file thật, không mặc định cả hai file đều có heading PA#4.
> 4. Rà cả file tự merge sạch, đặc biệt conversations.json có packageId và conv-linh-1020; bookings.json có jobStatuses; loader và test Admin khớp nhau. Nếu có xung đột ngoài phương án đã review, trình bày cụ thể trước khi mở rộng phạm vi.
>
> Chưa thêm 12 preview, selection seed, handler customer/staff/gallery hoặc màn hình. Chưa sửa ví dụ contract của Hằng/Vy hay PO trong lượt tích hợp. Ghi rõ các việc tiếp nối: danh sách conversations có conv-linh-1020; danh sách staff có việc GS-1020 đứng trước GS-1022; reminders của Vy đổi thứ tự; gallery còn thiếu preview. Giới hạn headcount 1–100 hiện khớp quyết định, không tự refactor code Yến để đọc headcountLimits.
>
> Kiểm tra trên bản tích hợp thật:
> - Parse các JSON đã thay đổi; kiểm conflict marker bằng mẫu đầu dòng trong các file merge. Kiểm unitPrice/completedJobs trong code và seed hiện hành, không yêu cầu các từ này biến mất khỏi brief/AI-LOG lịch sử.
> - Chạy npm run check, npm test và git diff --check. Đối chiếu cả thay đổi đã stage tự động bởi merge và thay đổi chưa stage; chưa báo sạch toàn bộ khi chỉ kiểm unstaged diff.
> - Chạy full contract-check thường và --strict-values trên hai mock mới riêng; catalogue strict trên mock sạch riêng. Bản thử trước Claude báo 22/22 test, full 70/126, strict 64/126; đây chỉ là mốc so sánh, không phải kết quả lần này. Strict còn nhiều lỗi; reminders là một lỗi tăng thêm, không phải lỗi duy nhất.
> - Kiểm giá trên seed catalogue thật: kỷ yếu 40 người = 14000000; thiếu headcount bị từ chối; CV có headcount bị từ chối. Kiểm GET Admin GS-1020 và nhắc lịch Linh. Không sửa expected, công cụ hoặc workflow để làm xanh.
> - Dừng và dọn tiến trình tạm của bạn. Báo lệnh/kết quả thực tế, hồi quy mới và phần thiếu handler/seed; chưa coi WG-12/13 hoàn tất hoặc đủ điều kiện merge main.
>
> Ghi entry AI-LOG cho lượt tích hợp Claude thực hiện, dẫn prompt này, đúng tool/model và kết quả; chưa ghi hash merge chưa tồn tại. Không ghi trao đổi Codex. Cuối lượt báo diff giải từng xung đột, dữ liệu giữ từ mỗi phía, kiểm tra đã chạy và các file tôi cần stage. Tôi sẽ review rồi tự stage và commit merge.

### 2026-11-27 — Vy — F11 Superadmin screens (S1 Admin accounts, S2 settings)

Tool: Claude Code (Claude Sonnet 5.5)

> Việc cần làm: Hoàn thiện F11 cho Superadmin gồm S1 — danh sách và tạo Admin, S2 — cài đặt. Contract trong admin.md và mock đã có; dùng các API hiện tại.
>
> Đọc trước: AGENTS.md, standing brief ngày 25/11, docs/api/admin.md, đặc tả S1/S2, FRONTEND.md, cùng cấu trúc route, phân quyền, API và component dùng chung trong client/.
>
> Chỉ sửa: Các file frontend cần thiết cho S1/S2, FRONTEND.md và AI-LOG.md. Tận dụng component, token CSS và cách tổ chức hiện có.
>
> Nhánh: Tạo nhánh riêng vy/f11-superadmin từ origin/main mới nhất. Standing brief đã dán ngày 25/11, chỉ tham chiếu lại, không dán nguyên văn lần nữa.
>
> Yêu cầu:
> - S1: Hiển thị danh sách Admin và tạo Admin theo contract.
> - S2: Hiển thị và lưu cài đặt đúng các trường, điều kiện trong contract; dữ liệu lưu thành công phải được phản ánh đúng khi tải lại.
> - Mọi dữ liệu đi qua client/src/api/, không hard-code dữ liệu hoặc giả lập thành công trong component.
> - Cả hai màn dùng được ở 360, 768 và 1280 px, không cuộn ngang; không dùng cách ẩn overflow để che lỗi layout.
> - Mỗi màn có đủ trạng thái loading, lỗi có nút Thử lại và rỗng, dùng component chung. Kiểm tra với mock mode slow, error, empty.
> - Form kiểm lỗi tại trình duyệt, hiển thị message của API cạnh đúng trường và khóa nút gửi trong lúc request đang chạy. Lỗi không gắn với trường cụ thể phải được hiển thị rõ trong form.
> - Chỉ Superadmin được vào. Người đã đăng nhập bằng vai trò khác thấy màn không có quyền; người chưa đăng nhập được chuyển tới đăng nhập và quay lại đúng đường dẫn sau đó.
> - Bảo đảm label, heading, landmark, thao tác bàn phím và focus theo AGENTS.md.
> - Thêm các route thực tế vào FRONTEND.md §4 và các dòng PO tương ứng bằng tiếng Anh vào §5.
> Tự tổ chức thực hiện và commit theo AGENTS.md, cập nhật AI-LOG sau cùng. Chạy npm run check, npm test nếu đã có script, và kiểm tra luồng bằng tài khoản Superadmin demo cùng tài khoản sai vai trò.
>
> Không làm: Không thêm dependency, tự mở rộng chức năng quản lý Admin ngoài yêu cầu, sửa contract/mock hoặc tính năng của người khác. Nếu API thiếu hoặc khác contract khiến không thể hoàn thành thì báo mình trước khi sửa ngoài phạm vi.
>
> Khi xong, báo route, commit và kết quả kiểm tra thực tế, gồm ba kích thước màn hình, các mock mode và phân quyền. Nêu rõ phần chưa kiểm được; cuối báo cáo kèm bản nháp AI-LOG.

Follow-up, after the F11 screens were built and Vy pointed to the folder of the Figma Make export:

> "D:\Nam4\Web\Project\grad-studio\GradStudio – Prototype hoàn chỉnh (Khách, Admin, Nhân viên, Superadmin)"
> bạn check xem vào được figma k nhé, nếu được thì kiểm tra và sửa lại nếu có gì khác với figma


### 2026-11-28 — Vy — Screen conventions in FRONTEND.md

Tool: Claude Code (Claude Sonnet 5.5)

> **Tên việc:** Viết quy định màn hình chung (Screen conventions) trong `FRONTEND.md` theo Figma.
>
> **Việc cần làm:** Thêm mục “Screen conventions” bằng tiếng Anh để cả nhóm thống nhất cách làm nội dung trang trước khi tiếp tục F7, F8. Đây là PR chỉ sửa tài liệu, không chỉnh giao diện.
>
> **Đọc trước:** `AGENTS.md`, `FRONTEND.md`, mã nguồn Figma Make (đặc biệt `index.css`), `tokens.css`, `superadmin.css` và các component dùng chung hiện có. Đọc phạm vi PR #17 để tránh quy định chồng lên phần `Layout` và `StudioHeader` của Yến.
>
> **Giới hạn:**
>
> - Chỉ sửa `FRONTEND.md`, `brief.md`, `AI-LOG.md`.
> - Tạo nhánh `vy/screen-conventions` từ `origin/main` mới nhất.
> - Không sửa CSS, component, contract, mock hoặc file Figma.
> - Quy định chỉ áp dụng cho nội dung trang, không thay đổi khung chung, header hoặc điều hướng thuộc PR #17.
> - Không mặc định mọi chi tiết trong `superadmin.css` là chuẩn chung; phải đối chiếu Figma, token và quy định repository.
>
> **Nội dung cần viết:**
>
> 1. **Token:** Ghi màu, kiểu chữ, khoảng cách, bo góc và bóng từ Figma; đối chiếu với token hiện có. Nêu rõ tên token và chỗ khác biệt, không tự quyết thay token hoặc thêm giá trị CSS mới.
> 2. **Khuôn màn hình:** Hướng dẫn tiêu đề và mô tả bằng `.page-head`, thẻ trên màn nhỏ và bảng từ 768 px khi phù hợp, dialog, thanh lưu, trạng thái tải/lỗi/rỗng và thông báo thành công. Nêu trường hợp áp dụng, không ép mọi màn dùng cùng một kiểu.
> 3. **Component dùng chung:** Kiểm tra thực tế rồi ghi khi nào dùng `Field`, `Avatar`, `Modal`, `AsyncView`. Nếu component chưa có hoặc khác tên thì ghi đúng hiện trạng. Cần component mới thì báo Vy; trước khi sửa `Layout`, `tokens.css`, `Modal` hoặc thành phần ảnh hưởng màn khác phải trao đổi với Yến và Hằng.
> 4. **Chữ trên màn:** Theo Figma khi phù hợp contract và PO. Phần ngoài phạm vi ghi vào §7 “Not done”, không tự triển khai.
> 5. **Cách kiểm:** Ghi checklist Chrome ở 360/768/1280 px, không cuộn ngang; kiểm mock mode `slow`, `error`, `empty`, bàn phím, focus, Accessibility pane và tương phản theo `AGENTS.md`.
>
> **Tiêu chí xong:**
>
> - Quy định có nguồn đối chiếu rõ ràng, dùng được cho màn tiếp theo và không mâu thuẫn `AGENTS.md`.
> - Các khác biệt giữa Figma và code hiện tại được ghi rõ; không mô tả phần chưa có như đã triển khai.
> - Diff chỉ gồm ba file cho phép. Brief ghi trước, một commit riêng cho `FRONTEND.md`, AI-LOG ghi sau cùng.
> - `npm run check` và `npm test` qua trước mỗi commit. Không ghi đã kiểm giao diện chỉ vì hoàn thành tài liệu.
>
> Mở PR vào `main`, gửi liên kết cho Yến và Hằng để họ đọc trước khi làm tiếp. **Riêng PR doc-only này, mình cho phép tự merge bằng merge commit khi CI xanh trên commit mới nhất và không có phản hồi chặn merge.** Ghi rõ ngoại lệ yêu cầu review tại `AGENTS.md` §7 trong AI-LOG; không ghi là đã được người khác review nếu chưa có.
>
> Nếu thiếu nguồn Figma hoặc cần sửa ngoài phạm vi thì dừng lại báo mình. Khi xong, gửi link PR, các commit, kết quả kiểm tra và bản nháp AI-LOG. Chưa làm tiếp F7 trong việc này.

### 2026-11-27 — Yến — Align Admin fixtures and shared package fields

Trần Kim Yến · OpenAI Codex (GPT-6) · `yen/admin-shared-data`

> Tôi cập nhật một việc cần xử lý trước khi tiếp tục màn React. Sau đợt merge vừa rồi, Vy mở issue #15 giao cho tôi đồng bộ `expiresAt`. Hằng cũng đang viết contract phía khách và nhân viên, cần tôi xác nhận vài chỗ dùng chung với Admin. Bạn đọc `main` mới nhất, issue #15, `payments.md` và các contract, fixture, loader, test liên quan để giúp tôi trả lời hai bạn và sửa đúng phần của Yến.
>
>
>
> **Trước hết kiểm tra nhánh.** Nếu đang làm A1, giữ nguyên công việc trên nhánh đó. Tách thay đổi API sang nhánh riêng từ `main` mới nhất. Đây là lượt làm chính thức: ghi nguyên văn prompt vào `brief.md` trước khi sửa, cập nhật `AI-LOG.md` theo rule hiện tại và commit thay đổi contract trước mock.
>
>
>
> **Việc của Vy — issue #15.** Kiểm tra thay đổi `payments.md` mà Vy nhắc đã vào `main` chưa. Nếu đã merge, bổ sung `expiresAt = createdAt + 15 phút` cho `pay-9001`, `pay-9002` trong ví dụ `GET /api/admin/bookings/GS-1022` và cho các khoản mẫu trong `mock/data/studio.json`. Với GS-1021, xem có thể dùng trực tiếp `expiresAt` thay `fixtureDeadlines` ở đâu, rồi thử lại hai trường hợp đổi giờ/hủy khi khoản thanh toán còn hạn và khi đã hết hạn. Kiểm tra trực tiếp giá trị timestamp; issue này có thể tồn tại ngay cả khi `contract-check` đang xanh. Mở PR riêng cho phần này, ghi `Closes #15` và để Vy merge. Nếu thay đổi của Vy chưa vào `main`, báo đúng phụ thuộc rồi tiếp tục phần rà soát cho Hằng.
>
>
>
> **Việc của Hằng — kiểm tra và trả lời đủ bốn điểm sau:**
>
> 1. **Catalogue dùng chung.** Tôi đồng ý Admin và khách đọc cùng nguồn dữ liệu gói, giá. Hằng chốt tiền tố `pkg-`, `svc-`; gói Premium là `pkg-tot-nghiep-premium`. Gói Chân dung CV giá 690.000đ, 60 phút, 10 ảnh chỉnh. Xem Admin hiện đọc gói ở đâu và chỉ ra chỗ cần nối với catalogue của Hằng. Nếu đường dẫn file chung chưa chốt, ghi rõ để hai bên thống nhất khi làm mock.
> 2. **Số người và giá.** Với gói kỷ yếu 350.000đ/người, khách nhập `headcount`, Admin xác nhận lại khi đề xuất; giá do máy chủ tính bằng đơn giá × số người. `headcount` là số nguyên từ 1 đến 100. Gói giá cố định phải từ chối trường này. Kiểm tra contract và mock Admin hiện tại, sửa cả hai và thử các giá trị biên. Không thêm endpoint đổi số người sau khi tạo booking. Thời lượng và số ảnh chỉnh của gói kỷ yếu vẫn chờ Hằng chốt.
> 3. **Gói trong tin yêu cầu.** Tôi đồng ý thêm `request.packageId` cạnh tên gói trong tin `bookingRequest`, cho phép `null` khi khách chưa chọn. Phân biệt với `packageId` trên **đề xuất của Admin mà khách đồng ý**: đó mới là gói máy chủ dùng để tạo booking và tính tiền. Đối chiếu tên trường, ví dụ và dữ liệu mock để phía Hằng đọc cùng cấu trúc.
> 4. **Fixture GS-1020.** Hằng đề xuất booking của Linh ngày 17/10/2026: `conv-linh-1020`, `prop-linh-1020` đã đồng ý; Mai trang điểm 08:30–09:00, Tuấn chụp Phòng B 09:00–10:00 và nhận việc chỉnh ảnh. Trang điểm và chụp đã hoàn thành, chỉnh ảnh chưa bắt đầu. Gói CV 690.000đ, đã cọc 207.000đ bằng `pay-9005`, chưa trả 70%; nhắc đã gửi ngày 16/10 lúc 08:30. Hằng phụ trách 12 ảnh preview thật và dữ liệu chưa lưu lựa chọn để mở màn chọn ảnh ngay trên mock mới. Trước khi thêm, đối chiếu mã, lịch người/phòng, tài khoản, thời gian thanh toán, nhắc lịch và bộ đếm ID với seed hiện có. Nếu thiếu `createdAt` để tính `expiresAt` cho `pay-9005`, nói rõ giá trị đề xuất hoặc điểm cần Hằng xác nhận. Kiểm tra loader có giữ đúng trạng thái **từng việc** và nhắc đã gửi sau khi khởi động lại không. Cập nhật test Admin để có GS-1020; các assertion dành riêng cho GS-1024 thì lọc đúng booking đó, vẫn giữ kiểm tra chống tạo hoặc gửi nhắc trùng.
>
> **Phân công tôi muốn trả lời Hằng:** Yến nhận contract Admin, phần seed/loader/test Admin liên quan; Hằng giữ catalogue, contract khách/nhân viên, preview và selection. Đừng sửa sang file Hằng đang làm. Nếu cả hai thực sự cần chạm cùng file, chỉ ra file, đề xuất một người sửa và người kia review. Tách phần phối hợp này khỏi PR đóng issue #15 để Vy có thể duyệt lỗi `expiresAt` độc lập.
>
>
>
> **Đầu ra tôi cần:** trước tiên soạn cho tôi **một tin nhắn ngắn có thể gửi Hằng ngay**, trả lời lần lượt bốn ý: đồng ý gì, mã/lịch đã kiểm có vướng gì, ai sửa file nào, còn chờ Hằng chốt gì. Phân biệt điều đã thống nhất với điều đã triển khai. Sau đó thực hiện phần của Yến đã đủ thông tin, chạy `npm run check`, `contract-check` trên mock mới và các test liên quan. Cuối lượt gửi tôi link PR, kết quả thực tế và một câu cập nhật cho Vy về issue #15. Tôi tự gửi tin cho hai bạn.

### 2026-11-27 — Yến — Record every prompt in this session

Trần Kim Yến · OpenAI Codex (GPT-6) · `yen/admin-shared-data`

> Ghi brief và log lại đi, sau này mọi prompt trong đoạn chat/session này đều ghi lại

### 2026-11-27 — Yến — Align Admin pricing with the shared catalogue schema

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/admin-shared-data`

> Tôi cập nhật việc vừa thống nhất với Hằng. Hằng đã viết mock catalogue và có seed thử, nhưng khi đối chiếu với nhánh `yen/admin-shared-data` thì thấy hai bên đang dùng hai tên trường cho đơn giá. Admin đang đọc `unitPrice`, còn contract `docs/api/catalogue.md` của Hằng quy định gói tính theo người có `pricing: "perPerson"` và `price` là đơn giá. Khi khách chốt lịch, `price` trên proposal và booking là **tổng giá đã chốt**.
>
> Tôi quyết định **để Hằng sửa file seed chung**. Hằng sẽ bổ sung `services`, `extras`, `reviews`, metadata của ba gói và các URL ảnh `/catalogue/<tên-file>.jpg`, đồng thời giữ dữ liệu booking, hội thoại, thanh toán và phân công đang có. Phần của mình là sửa **cách Admin đọc dữ liệu catalogue và tính giá**. Lượt này để nguyên file seed cho Hằng làm, kể cả khi seed hiện tại vẫn dùng `unitPrice`.
>
> Trước khi sửa, kiểm tra nhánh và trạng thái PR #16 để làm đúng trên phần Admin dùng chung, tránh trộn vào nhánh React hoặc issue #15. Đọc `docs/api/catalogue.md`, nhất là mục **“Seed data and the response”**, rồi tìm các chỗ Admin đang dùng `unitPrice`. Nếu contract đó mới có trên nhánh của Hằng, đọc đúng bản đã commit bên Hằng. Ghi prompt này vào `brief.md` và ghi `AI-LOG.md` theo rule của nhóm.
>
> Sửa mock Admin để tra gói bằng `packageId` và dùng schema catalogue đã chốt. Với gói tính theo người, dùng `price` làm đơn giá, kiểm tra `headcount` là số nguyên từ 1 đến 100 rồi tính tổng khi Thảo gửi đề xuất. Với gói giá cố định, lấy nguyên `price` và từ chối `headcount`. Khi tạo booking, giữ tổng tiền từ đề xuất khách đã đồng ý. **Đừng thay hàng loạt mọi trường `price`** vì giá trong catalogue và giá trong booking có ý nghĩa khác nhau. Rà lại contract và test Admin, chỉ sửa những chỗ thực sự bị ảnh hưởng.
>
> Kiểm giúp tôi ít nhất hai ca: gói kỷ yếu **350.000đ/người × 30 người = 10.500.000đ** trên cả đề xuất và booking; gói Premium giá cố định **1.800.000đ** vẫn giữ đúng giá. Nếu Hằng chưa gửi seed mới, có thể kiểm phần tính giá bằng dữ liệu test riêng theo schema đã chốt. Báo rõ phần nào đã chạy và phần nào còn chờ test tích hợp với seed thật của Hằng.
>
> Xong thì gửi tôi tên nhánh, danh sách file đã sửa, kết quả test và việc hai bên cần thử lại khi ghép seed. **Dừng để tôi xem diff trước khi push hoặc cập nhật PR.**

### 2026-11-27 — Hằng — Review the stable job ID handoff before integration

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; follows merge `0ca5392`. Remote verification was unavailable during preparation; the local source was `bbd5445`.

> Đối chiếu bản bàn giao jobId của Yến để chuẩn bị tích hợp tiếp vào hang/customer-staff-contracts. Loader/GS-1020 và Admin pricing/price đã merge tại 0ca5392; không làm lại phần đó.
>
> Kiểm tra branch, HEAD, working tree và trạng thái merge trước. Fetch và kiểm SHA thật của origin/yen/admin-shared-data; nếu không kết nối được thì báo rõ chỉ xác minh bản local. Ref local lúc chuẩn bị prompt là bbd544544cc8efb33f3ff5415fe3889c4cdc6962, sau 2578572; không mặc định đó là tip remote mới nhất.
>
> Tôi đã nhận xác nhận của Yến: dùng field jobId cho cả loader và việc của booking mới xác nhận; Yến báo 11/11 test Admin qua. Các commit đã thấy: e9aa045 ghi prompt, b90a637 thêm jobId, fb8f8d2 kiểm thử, 2578572 ghi kết quả, bbd5445 ghi hồ sơ push/review. Đọc code và diff thật từ c2be072 và từ merge-base hiện tại, không chỉ dựa vào báo cáo.
>
> Lượt này chỉ đọc, kiểm tra và chuẩn bị phương án:
> 1. Xác nhận jobId dạng `job-<code>-<type>` được gán cho việc seed và booking mới qua cùng luồng, giữ nguyên sau đổi lịch/hủy; không đổi snapshot gói/giá. Phân biệt assertion có trong test với hành vi đã tự chạy.
> 2. Liệt kê chính xác commit/file mới cần tích hợp so với 0ca5392. Ref local từng chỉ thay bốn file: mock/bookings-admin.mjs, mock/test/admin-workflow.test.mjs, brief.md, AI-LOG.md. Nếu nguồn mới mở rộng phạm vi thì nêu rõ, chưa tự lấy thêm.
> 3. Đối chiếu test loader qua process mới, xác nhận booking bằng cọc, xác nhận từ khoản cọc giữ lại, đổi lịch và hủy: test nào kiểm jobId, test nào chỉ đi qua code đó; không báo độ bao phủ lớn hơn assertion thực tế.
> 4. Xác định file có nguy cơ xung đột khi merge tiếp, đặc biệt brief và AI-LOG. Đề xuất giữ hồ sơ hai phía và prompt này; giữ metadata catalogue, GS-1020, payment và các contract hiện có.
> 5. Đề xuất SHA nguồn cố định và lệnh merge --no-ff --no-commit để tôi tự chạy sau review. Đưa danh sách kiểm tra trên bản tích hợp: npm run check, npm test, git diff --check cho staged/unstaged, loader jobId ổn định và kiểm hồi quy phù hợp. Không coi kết quả 22/22 cũ hay 11/11 Yến báo là kết quả bản tích hợp mới.
>
> Xác nhận editedPhotos là thiết kế đã chốt, không còn chờ chọn field: Yến sẽ snapshot proposal.editedPhotos lúc gửi đề xuất và chép đúng proposal khách đã đồng ý sang booking.editedPhotos; seed lịch sử bổ sung và loader đọc lại, GS-1020 là 10. Theo lời Yến lúc trả lời thì phần này chưa code. Kiểm nguồn mới nhất có thay đổi thêm không; chưa triển khai hoặc sửa contract gallery trong lượt này, không fallback catalogue để che thiếu snapshot.
>
> Trả lời gọn: SHA local/remote và phần chưa xác minh; bảng diff/commit; kết quả kiểm tra thực sự; xung đột dự kiến; lệnh Git và kiểm tra sau tích hợp để tôi review. Chưa merge, cherry-pick, stage, commit, sửa file hoặc cập nhật hồ sơ. Không tự nhắn đồng đội.

### 2026-11-27 — Hằng — Integrate the stable staff job ID handoff

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; follows the review request in `bcd0e9a`. Hằng starts the pinned merge after committing this brief and commits the merge after review.

> Hoàn tất tích hợp bản bàn giao jobId của Yến vào hang/customer-staff-contracts theo lượt đối chiếu vừa review.
>
> Sau khi commit brief này, tôi tự bắt đầu merge bằng git merge --no-ff --no-commit bbd544544cc8efb33f3ff5415fe3889c4cdc6962. Bạn kiểm tra branch, HEAD, MERGE_HEAD, working tree và index trước khi sửa. MERGE_HEAD phải đúng SHA trên; nếu chưa có merge hoặc khác nguồn thì báo, chưa tự bắt đầu hay abort merge. Không stash, reset, chuyển nhánh, cherry-pick, stage, commit hoặc push. Giữ các thay đổi merge sạch trong index.
>
> Phạm vi nguồn đã review so với c2be072: mock/bookings-admin.mjs thêm jobId trong assignJobs; mock/test/admin-workflow.test.mjs bổ sung assertion và test loader; brief.md và AI-LOG.md nhận hồ sơ của Yến. Giữ jobId dạng `job-<code>-<type>` cho việc seed và booking mới, ổn định qua đổi lịch/hủy. Loader/GS-1020 và Admin pricing/price đã tích hợp tại 0ca5392, không làm lại hoặc lấy toàn bộ seed từ nhánh Yến.
>
> 1. Giải xung đột dự kiến ở brief.md và AI-LOG.md bằng cách giữ khối Hằng trước, rồi khối Yến, đúng phần PA#3 và cấu trúc từng file. Giữ cả prompt này, không đổi nội dung lịch sử, model, mất entry hoặc ghi trùng. Kiểm nội dung hai phía đầy đủ, không chỉ dựa vào số dòng. Nếu có xung đột ngoài hai file dự kiến, báo cụ thể trước khi mở rộng phạm vi.
> 2. Kiểm hai file code/test tự merge sạch đúng bản bbd5445. Metadata catalogue, GS-1020, pay-9005, snapshot lịch sử và các contract hiện có phải giữ nguyên.
> 3. Chưa sửa staff-jobs.md hoặc các ví dụ contract bị GS-1020 ảnh hưởng. Việc cập nhật nguồn xác nhận jobId và ví dụ sẽ thành lượt contract riêng. Chưa thêm handler, preview, selection hoặc màn hình.
> 4. editedPhotos đã chốt thiết kế: proposal.editedPhotos lúc gửi đề xuất, chép đúng proposal đã đồng ý sang booking.editedPhotos; seed lịch sử và loader do Yến bổ sung, GS-1020 = 10. Phần đó chưa thuộc nguồn merge này; không tự triển khai hoặc fallback catalogue.
>
> Kiểm tra trên bản tích hợp thật:
> - Không còn conflict marker đầu dòng trong mọi file merge; giữ đủ hồ sơ cả hai phía.
> - Chạy npm run check, npm test và git diff --check cho unstaged, staged và HEAD tới working tree. Bản thử trước Claude báo 23/23 (Admin 11, catalogue 10, payments 2); đây là mốc so sánh, phải báo kết quả mới.
> - Kiểm loader qua process mới có ID duy nhất và ổn định, GS-1020/GS-1022 đủ ba ID đúng loại việc.
> - Kiểm booking mới GS-1024 chưa có việc trước cọc, sau cọc thành công có đủ ba ID, ID giữ nguyên qua đổi lịch/hủy và snapshot gói/giá giữ nguyên. publicBooking không trả jobs: nếu kiểm qua harness đọc dữ liệu nội bộ, ghi rõ phương pháp đó, không gọi là response HTTP có jobs. Không mở rộng API Admin chỉ để kiểm.
> - Chạy contract-check thường, strict-values và catalogue strict trên ba mock mới riêng. Mốc bản thử là 70/126, 64/126 và 6/6; strict có 62 FAIL, trong đó reminders.md:38 là hồi quy thứ tự đã biết, các phần customer/staff/gallery chưa có handler. Không đổi expected, công cụ, workflow hoặc contract để làm xanh. Phân biệt hồi quy mới với lỗi đã tồn tại.
> - Dừng đúng tiến trình mock/harness do bạn tạo theo PID/cổng; không dừng mọi node.exe hoặc tiến trình người khác.
>
> Thêm entry AI-LOG cho lượt tích hợp Claude thực hiện, dẫn prompt này, đúng tool/model và kiểm tra có thật. Giữ báo cáo cũ đúng thời điểm; không ghi hash merge chưa tồn tại hoặc trao đổi Codex. Cuối lượt báo cách giải xung đột, diff, kết quả kiểm tra, phần chưa kiểm và các file tôi cần stage. Tôi review rồi tự stage và commit merge.

### 2026-11-27 — Hằng — Finalize the customer and staff API contracts after integration

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; Hằng approved the draft access and interaction choices before this request. Snapshot design is confirmed by Yến; its implementation remains pending.

> Hoàn thiện phần contract WG-12 của tôi bằng một lượt rà soát tổng hợp sau tích hợp GS-1020 và jobId. Kiểm tra branch, HEAD, working tree trước, dùng tiếp hang/customer-staff-contracts. Mốc lúc chuẩn bị là 5527f13, working tree sạch. Đọc AGENTS.md, bốn contract catalogue, conversations-customer, staff-jobs, gallery, API README và contract Admin/payments/reminders cùng code/seed/helper liên quan.
>
> Lượt này chỉ sửa contract và hồ sơ, chưa triển khai mock, seed, test hoặc màn.
>
> Các xác nhận dùng làm nguồn:
> - JobId đã được Yến bàn giao và tích hợp qua merge 5527f13: field jobId trong assignJobs, dùng cho loader và booking mới, dạng `job-<code>-<type>`. Bỏ mô tả hiện tại còn proposed/pending Yến; giữ lịch sử Changes đúng thời điểm.
> - Loader/GS-1020 và Admin pricing/price đã tích hợp tại 0ca5392. GS-1020 giữ snapshot Chân dung CV, 690000, cọc 207000, remaining 483000, makeup/shoot Hoàn thành, edit Chưa bắt đầu; chưa có 12 preview và selection seed.
> - Yến đã chốt editedPhotos: snapshot vào proposal.editedPhotos khi Thảo gửi đề xuất, chép từ đúng proposal khách đã đồng ý sang booking.editedPhotos lúc tạo booking. Booking lịch sử bổ sung vào seed và loader đọc lại; GS-1020 là 10. Phần này Yến chưa triển khai theo bàn giao hiện có, không ghi đã chạy.
> - Vy đã xác nhận định tuyến hội thoại Hoàn thành và khóa shoot trên tất cả remaining payment, upload lúc pending như các contract vừa sửa. Giữ nguyên các luật này.
>
> Tôi chốt các lựa chọn của draft cho phần contract mình:
> 1. Khách đọc gallery của booking mình ở mọi trạng thái; sau hủy/Hoàn thành chỉ đọc. Nhận ảnh lần hai trả 409.
> 2. Byte preview chỉ cho owner customer và đúng staff được giao shoot/edit của booking; makeup-only, staff khác không được xem; Admin và superadmin không được xem theo phạm vi hiện tại. Quyền đọc giữ sau hủy/Hoàn thành.
> 3. Editor thấy selection đã lưu và selectedPhotos cả trước khi khóa, nhưng chỉ bắt đầu chỉnh sau lưu selection và trả đủ. Detail dùng cùng bản ghi selection với gallery, không tạo bản sao nghiệp vụ.
> 4. Giữ Bearer, private,no-store, 404 cho preview không tồn tại hoặc không được phép đọc theo thiết kế hiện tại; giữ mã lỗi, giới hạn field, ID/alt server sinh, photoIds[n] và no-op như draft. No-op vẫn qua quyền/validation/khóa cả việc; pending chỉ chặn chuyển khỏi Hoàn thành.
> Đây là lựa chọn Hằng duyệt cho contract của mình, không gán thành PO hoặc xác nhận Vy/Yến. Những lựa chọn kỹ thuật draft hiện có khác, kể cả giới hạn text/shootType và headcount khi chưa chọn gói, giữ thiết kế hiện tại nếu không mâu thuẫn nguồn; nếu còn quyết định nghiệp vụ chưa được bao phủ thì báo riêng, không tự mở rộng.
>
> Các việc cần làm:
> A. staff-jobs: cập nhật nguồn jobId, field origin và Open decisions. Bổ sung GS-1020 vào Order and data; sửa ví dụ danh sách theo sort thật (shoot GS-1020 đứng trước GS-1022). Giữ trạng thái và snapshot đúng thời điểm suite; tính cả selection mà ví dụ gallery đã lưu trước đó. Không làm lệch ví dụ GS-1024.
> B. conversations-customer: danh sách Linh có conv-linh-1020, sửa câu two threads và response/thứ tự theo contract. Rà setup test có/không có A trên seed đã tích hợp. Schema proposal dùng cùng editedPhotos với phía Admin theo xác nhận Yến, ghi rõ phần contract Admin cần Yến cập nhật nếu chưa có.
> C. gallery: photoLimit đọc từ booking.editedPhotos, không đọc lại catalogue hoặc fallback khi snapshot thiếu. Loại phương án tạm đọc catalogue khỏi luật hiện hành và Decisions for review. Ghi snapshot đã chốt nhưng code/seed Admin còn phụ thuộc Yến; chưa tự đặt chính sách lỗi cho snapshot thiếu nếu cần Yến thống nhất. Giữ photoLimit trong response gallery và giá theo snapshot booking. Cập nhật dependencies: loader/GS-1020/jobId/pricing đã có; 12 preview, selection và editedPhotos còn phần triển khai tương ứng.
> D. catalogue: rà mô tả snapshot để khớp proposal/booking; chỉ sửa nếu cần đồng bộ, không đổi schema/giá hay metadata đã review.
> E. Chuyển các mục Hằng vừa duyệt từ proposed/new choice/open decisions sang quyết định thiết kế có nguồn Hằng; đồng bộ giữa các file, không để câu hiện hành mâu thuẫn với bảng quyền hoặc schema. Không sửa các dòng Changes lịch sử để giả như đã chốt từ trước.
> F. API README: rà endpoint table, role, error registry và ngoại lệ response nhị phân. Quy ước hiện chỉ ngoại lệ multipart nhưng GET preview trả JPEG/PNG cũng phải được mô tả. Không tạo endpoint byte ảnh thứ hai.
> G. Rà cả bốn file như người sẽ viết handler và người làm màn: required/optional/null, trạng thái chưa có việc/selection, lỗi không đổi dữ liệu, empty mode, quyền owner/assignee, điều kiện thanh toán/nhận ảnh và thứ tự ví dụ trên cùng mock mới. Bổ sung Changes từng file thực sự sửa.
>
> Phạm vi sửa: bốn contract của Hằng, các dòng liên quan trong docs/api/README.md và AI-LOG cho công việc Claude thực hiện. Không sửa contract Admin/payments/reminders, PO, helper, mock, seed, test hoặc client. readyForRemaining hiện đã ở mock/payment-rules.mjs nhưng còn đọc photosChosen; ghi đúng điểm nối selection còn phải triển khai, không báo helper chưa tồn tại.
>
> Kiểm tra: npm run check, git diff --check; rà JSON/schema, link nội bộ, Markdown (placeholder có dấu ngoặc nhọn phải bọc backtick ngoài code fence), endpoint coverage và precondition ví dụ. Nếu chạy contract-check dùng mock sạch riêng cho thường/strict, báo đúng lỗi thiếu handler/preview/snapshot và lỗi reminders đã biết; không đổi công cụ/ví dụ để che lỗi. Không hứa toàn suite xanh hoặc handler đã hoạt động chỉ nhờ sửa tài liệu.
>
> Thêm entry AI-LOG riêng cho lượt hoàn thiện contract, dẫn prompt này, đúng tool/model, phân biệt quyết định Hằng, xác nhận đồng đội, kết quả cũ và kiểm tra mới. Không ghi trao đổi Codex, không ghi hash commit chưa tồn tại.
>
> Cuối lượt báo bảng nghiệm thu bốn contract, schema giao nhau, diff chính, kiểm tra thực tế, phần cần Yến/Vy cập nhật và tin bàn giao ngắn để tôi tự gửi. Phân biệt phần tài liệu đã hoàn thiện với phụ thuộc chưa triển khai; chỉ đề xuất trạng thái WG-12 theo điều kiện thật, không tự đánh dấu Done. Tôi review rồi tự stage/commit/push.

### 2026-11-27 — Yến — Add stable staff job IDs

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/admin-shared-data`

> Hằng đang nối phần công việc nhân viên với loader booking của Admin. Bên Hằng dùng `jobId` dạng `job-<booking code>-<type>` để mở đúng việc, ví dụ `job-GS-1020-shoot`. Phần tính giá `pricing`/\`price\` đã có trên nhánh `yen/admin-shared-data`. Việc tôi giao lần này chỉ là bổ sung `jobId`.
>
> Trước tiên, đọc `AGENTS.md`, kiểm tra đúng nhánh `yen/admin-shared-data` và đối chiếu mục **Job IDs** trong `docs/api/staff-jobs.md` trên nhánh của Hằng. Trên nhánh Yến từng có một thay đổi `jobId` đã được hoàn tác. Lấy trạng thái hiện tại làm điểm bắt đầu. **Ghi nguyên văn prompt này vào `brief.md`, chạy `npm run check` và commit riêng phần brief trước khi sửa code.** Chỉ ghi yêu cầu chính thức tôi đang gửi ở phiên này.
>
> Tìm chỗ Admin tạo việc từ phân công và bổ sung ID theo định dạng đã thống nhất. Kiểm tra cả hai đường: việc được loader dựng từ booking có sẵn như GS-1020 và việc mới sinh khi booking được xác nhận. Mỗi loại `makeup`, `shoot`, `edit` cần có ID riêng; cùng một việc phải giữ nguyên ID sau khi đổi lịch hoặc hủy. Giữ nguyên tên gói và giá đã chốt của các booking cũ.
>
> Bổ sung kiểm tra vào test Admin, chạy test và các gate liên quan. Commit code và test theo quy định, rồi ghi `AI-LOG.md` ngay trong ngày với tên việc, commit và kết quả thực sự đã kiểm. **Dừng ở local** và gửi tôi diff, SHA các commit cùng một ví dụ `jobId` để tôi xem. Đợi tôi xác nhận rồi mới push và cập nhật PR #16.

### 2026-11-27 — Yến — Push the approved job IDs to PR 16

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/admin-shared-data`

> Tôi đã kiểm tra và đồng ý phần `jobId`. Bạn push bốn commit đã duyệt lên nhánh `yen/admin-shared-data` lên origin ngay nhé. Giữ nguyên phần mô tả hiện có của PR #16 và bổ sung ngắn phần `jobId`: commit code `b90a637`, ví dụ `job-GS-1020-shoot`, dùng cho cả loader và booking mới xác nhận, có test kiểm mã giữ nguyên sau đổi lịch và hủy.
>
> Sau khi push, kiểm tra PR #16 đã nhận `2578572`, xem kết quả CI và yêu cầu Vy review nếu GitHub chưa có yêu cầu đang chờ. Gửi tôi link PR và một câu ngắn để tôi báo Hằng lấy bản mới. Phạm vi lượt này chỉ là push và cập nhật PR #16; phần `editedPhotos` tôi sẽ giao riêng. Để Vy quyết định merge.

### 2026-11-27 — Yến — Defer PR 16 re-review until the fixes are ready

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/admin-shared-data`

> Vy đã review cái này rồi, mà tôi chưa có thời gian fix, nhắn lại Vy, cái này k cần review lại, nào fix rồi review 1 lượt

Context: Yến referred to the pending review request added in the previous turn.

### 2026-11-27 — Yến — Publish the pending session records

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/admin-shared-data`

> push luôn đi chứ để local chi

### 2026-11-27 — Hằng — Clarify gallery job statuses and preview availability

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution; follows contract checkpoint `b8d2773`.

> Sửa gallery.md: không xác định việc tồn tại hay danh sách preview bằng thời điểm trước/sau buổi chụp. shootStatus/editStatus chỉ null khi chưa có việc; khi booking Đã đặt lịch thì trả trạng thái việc thực tế. Preview rỗng khi chưa upload.
>
> Giữ nguyên các luật khác. Chính sách booking thiếu editedPhotos còn chờ Yến xác nhận; không tự triển khai hoặc fallback catalogue.
>
> Thêm Changes và ghi tiếp kết quả vào entry AI-LOG của lượt hoàn thiện contract. Chỉ sửa gallery.md và AI-LOG.md. Chạy npm run check, git diff --check và báo diff. Chưa sửa mock, seed, test hay client; tôi tự thực hiện các thao tác Git.

### 2026-11-27 — Hằng — Implement the customer conversation mock for WG-13

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/customer-staff-mock`, branched from contract checkpoint `43832c6`.

> Bắt đầu WG-13 trên nhánh hang/customer-staff-mock: triển khai mock conversations-customer theo contract đã commit. Catalogue đã có handler và seed, không làm lại catalogue. Lượt này chưa làm staff/upload/gallery hoặc màn React.
>
> Kiểm tra branch, HEAD, working tree và AGENTS.md trước khi sửa. Nhánh mock được tạo từ hang/customer-staff-contracts tại 43832c6, mang theo các contract và bàn giao Admin/GS-1020/jobId đã tích hợp; đây là nhánh phụ thuộc, không tự đổi gốc về main hoặc merge nhánh khác. Giữ mọi thay đổi có sẵn; không stash/reset, chuyển nhánh, stage, commit hay push. Prompt đã có trong brief, không ghi trùng.
>
> Đọc conversations-customer.md, API README, conversations-admin.md, bookings-admin.md, catalogue.md, PO 15/17/18/22/23/24, mock/server.mjs, schedule.mjs, conversations-admin.mjs, admin-route.mjs, bookings-admin.mjs và test/seed liên quan. Các xác nhận Vy ghi trong contract khách ưu tiên hơn câu PO cũ còn chờ đồng bộ; không tự sửa tài liệu đồng đội.
>
> Triển khai bốn endpoint:
> - GET /api/conversations
> - GET /api/conversations/{conversationId}
> - POST /api/conversations/messages
> - POST /api/conversations/{conversationId}/proposal-answers
>
> Tách module mock/conversations-customer.mjs và nối vào registry hiện có. Dùng Node built-ins, dữ liệu RAM chung data.conversations, catalogue packages và cùng nguồn currentProposal của Admin; không tạo bản sao hội thoại/proposal/booking hoặc import server.mjs vào resource. Nếu summary/detail/append cần dùng chung, được phép tách helper nhỏ vào module dùng chung hoặc export helper hiện có, chỉ đổi import/export và cách gọi cần thiết của Admin, giữ nguyên hành vi Admin. Nêu rõ diff phần này để tôi review, không refactor rộng hoặc sửa pricing/snapshot của Yến.
>
> Luật quan trọng:
> 1. Customer chỉ đọc/ghi hội thoại của mình; auth/role, owner, ID/query/body và error shape theo contract. Sai request không thêm message/thread hoặc đổi proposal/status. Từ chối field lạ cả nested request. Lấy sender/customer từ token; server lấy package name/shootType từ catalogue, không tin giá/owner/status khách gửi.
> 2. Dùng đúng bảng định tuyến trong contract: text trực tiếp vào hội thoại chưa Hoàn thành ở lại đó; bookingRequest từ B có booking nối A chưa có booking/chưa Hoàn thành hoặc mở mới. Text/bookingRequest từ hội thoại Hoàn thành cũng nối A hoặc mở mới, giữ nguyên hội thoại cũ, không fallback B. Text không chọn hội thoại từ trang dịch vụ giữ nhánh riêng của nó. Response trả conversationId đích. Chọn A theo tin cuối khi gặp ngoại lệ seed có nhiều A.
> 3. Gói perPerson yêu cầu headcount nguyên trong headcountLimits, fixed từ chối headcount; packageId null theo contract; extras đúng catalogue, không cộng giá. Thời gian mong muốn đúng định dạng/offset và ngày hợp lệ; không cấm ngày quá khứ hoặc áp giờ mở cửa cho yêu cầu tư vấn.
> 4. Chỉ owner phản hồi proposal hiện hành còn pending, kiểm đúng thứ tự lỗi. Đồng ý text không thay proposal-answer. Accepted cho phép Admin tạo booking qua API Admin; không tự tạo booking trong handler khách. Declined giữ Đang tư vấn. Proposal cũ/đã trả lời/booking đã có/Hoàn thành bị từ chối và không đổi dữ liệu. Tin thường hoặc bookingRequest không tự xóa sự đồng ý cũ.
> 5. Giữ normal/slow/error/empty qua cơ chế chung; empty rỗng mọi array lồng nhau nhưng không ghi rỗng vào dữ liệu. Restart reset seed, token vẫn hợp lệ; reload browser không reset.
> 6. editedPhotos đã chốt thiết kế nhưng code/contract Admin hiện còn chờ Yến. Dùng shape proposal chung đang có, không tự thêm snapshot hoặc fallback catalogue. Ghi rõ giới hạn kiểm thử snapshot, không che thiếu field bằng dữ liệu giả.
>
> Test hành vi bằng node:test/HTTP trên mock riêng:
> - Khách gửi rồi Admin đọc thấy, Admin trả lời rồi khách đọc thấy; owner/role/token/unknown ID và validation không ghi một phần.
> - Các nhánh định tuyến text/bookingRequest từ trang dịch vụ, A, B, hội thoại Hoàn thành; có A và không A. Dựng trạng thái kiểm thử riêng nếu cần vì chưa có receive handler: giữ seed chung, không coi harness đặt trạng thái Hoàn thành là đã chạy luồng Nhận ảnh.
> - Thực sự accept/decline proposal tạo qua Admin, ID đọc từ response; lặp phản hồi, thay proposal rồi trả lời ID cũ; Admin chỉ tạo booking sau đồng ý. Giữ GS-1024 chỉ được tạo một lần, fixture pending chưa đồng ý trả NOT_AGREED. Mỗi ca dùng mock sạch hoặc dữ liệu riêng để không giả định sai trạng thái seed.
> - Kỷ yếu/headcount, fixed, package null, ngày quá khứ, extras và field lạ; bốn mode, Retry sau error, restart với token cũ. Fixture kiểm owner khác nếu cần chỉ ở harness riêng, không thêm tài khoản seed chung.
>
> Chỉ sửa module/registry/helper thật sự cần, test mới, Changes của mock và entry AI-LOG cho lượt Claude thực hiện. Không đổi JSON seed, contract, PO, client, workflow, công cụ contract-check hoặc test expected cũ để làm xanh. Phát hiện lỗi contract hoặc phần Yến/Vy cần sửa thì báo cụ thể, không tự sửa ngoài phạm vi.
>
> Kiểm tra: test mới, npm test đầy đủ, npm run check, git diff --check. Chạy full contract-check thường và strict trên hai mock mới riêng; catalogue strict trên mock sạch riêng. Contract khách có ví dụ phụ thuộc ví dụ Admin chạy trước nên không mặc định chạy riêng file trên seed là đúng precondition. Mốc trước triển khai là 70/127 thường, 64/127 strict; kỳ vọng các ví dụ customer chuyển sang đúng response, gallery/staff vẫn thiếu handler và reminders có lỗi thứ tự đã biết. Báo từng nhóm, không hứa CI xanh chỉ từ phần hội thoại. Không sửa workflow để bỏ gate.
>
> Dừng đúng mock/harness bạn tạo theo PID/cổng, không dừng tiến trình người khác. AI-LOG ghi đúng tool/model, source/thay đổi và kiểm tra thực tế, không ghi trao đổi Codex hoặc hash commit chưa có. Cuối lượt đưa diff, kiểm tra, điểm còn chờ snapshot và danh sách file để tôi review, chia commit implementation/test phù hợp. Tôi tự stage/commit/push.

### 2026-11-28 — Hằng — Correct customer conversation examples and ID validation

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution after implementation `e9e01af`, tests `41e9e75` and record `f6776d1`.

> Sửa contract conversations-customer sau khi mock hội thoại đã triển khai và review. Bản implementation e9e01af, test 41e9e75, hồ sơ f6776d1; có 18 test hội thoại mới và full 41/41 tại lượt kiểm trước. Kiểm tra branch, HEAD và working tree trước khi sửa, dùng tiếp hang/customer-staff-mock. Prompt đã có trong brief, không ghi trùng. Lượt này chỉ sửa contract và hồ sơ, không sửa handler hoặc test.
>
> Đọc docs/api/conversations-customer.md, quy ước ví dụ README, code so sánh mảng trong docs/requires/contract-check.mjs, mock/conversations-customer.mjs, helper Admin và test hội thoại. Không sửa công cụ của thầy.
>
> 1. Sửa bốn ví dụ đang FAIL ở mốc contract trước: GET conv-linh-pending, POST text vào conv-linh-1024, POST bookingRequest Premium từ trang dịch vụ, POST decline proposal (dòng cũ 245/289/325/411).
> - Công cụ so list theo vị trí, không hiểu dấu … ở giữa là nhảy tới phần tử cuối. Viết chuỗi messages đúng thứ tự và precondition của cả suite, với từng kind có shape phù hợp. Có thể dùng … bên trong object cho field không cần so, nhưng không thay toàn bộ messages bằng […] hoặc bỏ dữ liệu cần chứng minh.
> - Giữ kiểm tra cụ thể tin vừa gửi/decision mới ở đúng vị trí: kind, senderId, text, proposalId/decision hoặc request tương ứng. Những timestamp/ID động dùng wildcard theo quy ước. Không chỉnh hành vi, trạng thái seed hoặc số message để khớp ví dụ sai.
> - GET pending cần so được cả bookingRequest và proposal khác shape. Các ví dụ gửi sau phải tính cả message đã được ví dụ trước thêm vào.
> - currentProposal phải cho phép field bổ sung bằng wildcard object phù hợp để khi Yến thêm editedPhotos không gây lỗi chỉ vì example đóng; vẫn giữ các field đang cần kiểm. Không thêm editedPhotos giả vào mock.
>
> 2. Ghi rõ các điểm validation còn thiếu trong contract, theo thiết kế hiện tại đã review:
> - conversationId tùy chọn trong body phải là string không rỗng sau trim, tối đa 100 ký tự khi có mặt; null không có nghĩa omitted và bị từ chối. Path ID không hợp lệ/sai decode và body ID sai kiểu/giới hạn trả 400 VALIDATION_FAILED, details.fields.conversationId: Mã hội thoại không hợp lệ.
> - Không tự thay đổi cách tra ID hoặc trim ID để tìm record; phân biệt validation với ID hợp lệ nhưng không tồn tại (404), rồi owner (403).
> - Extras được kiểm theo danh sách extras chung của catalogue, không thêm ràng buộc phải nằm trong extras riêng của gói. Fixed vẫn từ chối headcount; perPerson kiểm headcountLimits. Thông báo 1 đến 100 hiện theo ba gói đã chốt, không tự thiết kế việc cập nhật catalogue hoặc refactor message ở lượt này.
> - Đây là thiết kế Hằng duyệt cho contract khách, không ghi thành PO hay xác nhận của đồng đội.
>
> 3. Giữ editedPhotos là thiết kế đã chốt nhưng triển khai Admin còn chờ; không tự sửa contract Admin hoặc thêm fallback. Thêm Changes đúng phạm vi, không viết lại lịch sử.
>
> Chỉ sửa docs/api/conversations-customer.md và AI-LOG.md. Không sửa contract khác, mock, seed, test, client, workflow hoặc công cụ. Nếu xác minh cho thấy lỗi handler mới thì báo bằng chứng để tách lượt, không âm thầm đổi contract cho khớp code sai.
>
> Chạy full contract-check thường và strict-values trên hai mock mới riêng, vì ví dụ Admin phải chạy trước customer. Mốc trước sửa: thường 80/127, strict 76/127; bốn ví dụ customer là lỗi đã xác minh. Mục tiêu không còn FAIL hay value mismatch của resource conversations-customer; PASS/FAIL ngoài resource giữ nguyên. Giữ tổng số ví dụ trừ khi có lý do rõ để thêm; gallery/staff thiếu handler và reminders thứ tự vẫn là lỗi đã biết. Không hứa CI xanh toàn bộ.
>
> Chạy npm run check, git diff --check; test hội thoại 18/18 để xác nhận code đang dùng làm căn cứ vẫn đúng. Rà JSON/anchor và placeholder có ngoặc nhọn phải bọc inline backtick ngoài code fence. Dừng mock do bạn tạo theo PID/cổng.
>
> Thêm entry AI-LOG riêng cho lượt sửa ví dụ contract này, dẫn prompt, đúng tool/model, mô tả lỗi so mảng theo vị trí và kết quả thực tế. Không ghi trao đổi Codex hoặc hash chưa có. Cuối lượt báo diff bốn ví dụ, validation mới được ghi rõ, kiểm tra và phần còn chờ. Tôi tự stage/commit/push.

### 2026-11-28 — Hằng — Align catalogue extras wording with customer requests

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/customer-staff-mock`, after contract `462d846` and record `6ca55a4`.

> Đồng bộ mô tả extras trong catalogue với conversations-customer đã chốt tại 462d846.
>
> Kiểm tra Git và đọc AGENTS.md trước khi sửa. Dùng tiếp hang/customer-staff-mock. Chỉ sửa docs/api/catalogue.md và AI-LOG.md.
>
> Làm rõ extras trong chi tiết gói là danh sách hiển thị của gói, không phải giới hạn bổ sung khi gửi bookingRequest. Yêu cầu đặt lịch kiểm extras theo danh sách chung của catalogue; Thảo chốt extras trong đề xuất. Đối chiếu conversations-customer.md và handler hiện có, không đặt luật mới.
>
> Giữ nguyên schema, dữ liệu trả về, thứ tự catalogue, giá, snapshot, endpoint và các ví dụ HTTP. Không sửa mock, seed, test, client, workflow hoặc contract khác. Thêm Changes đúng phạm vi.
>
> Chạy npm run check và git diff --check. Vì chỉ sửa diễn giải, nếu không đổi ví dụ thì không cần chạy lại contract-check; ghi rõ phần đã kiểm và chưa chạy.
>
> Thêm entry AI-LOG cho công việc thực tế, dẫn prompt và ghi đúng tool/model phiên này. Báo diff cùng kết quả kiểm tra. Tôi tự stage/commit/push.

### 2026-11-28 — Hằng — Implement staff jobs and private preview uploads for WG-13

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/customer-staff-mock`, after catalogue `3ab75ff` and record `ad7a72f`.

> Triển khai mock staff/upload và dữ liệu ảnh dùng chung cho WG-13 trên hang/customer-staff-mock, sau checkpoint catalogue 3ab75ff và hồ sơ ad7a72f. Chưa triển khai ba endpoint gallery đọc gallery, lưu selection và nhận ảnh; chưa làm màn React.
>
> Kiểm tra branch, HEAD, working tree và AGENTS.md trước khi sửa. Giữ thay đổi có sẵn; không chuyển nhánh, stash/reset, merge, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Đọc toàn bộ staff-jobs.md và gallery.md, API README, bookings-admin.md, payments.md, PO liên quan, mock/server.mjs, schedule.mjs, bookings-admin.mjs, payment-rules.mjs, seed và test hiện có. Phân biệt contract đã chốt với code thực tế. Xác nhận mới ghi trong contract ưu tiên hơn đoạn PO cũ còn chờ đồng bộ; không tự sửa tài liệu đồng đội.
>
> Phạm vi endpoint:
> - GET /api/staff/jobs
> - GET /api/staff/jobs/{jobId}
> - PATCH /api/staff/jobs/{jobId}
> - POST /api/staff/jobs/{jobId}/photos
> - GET /api/previews/{photoId} theo contract gallery, để ảnh upload đọc lại được.
>
> 1. Staff dùng chính booking.jobs, assignments, users/resources và payments hiện có. Không tạo bản sao jobs/booking/payment; không thay assignJobs, jobId, pricing hoặc snapshot Admin. List chỉ việc của caller, đúng thứ tự; detail đủ trường, không lộ contact hoặc payment. Tính readOnly/notice/allowedStatuses từ cùng luật dùng cho PATCH, không lưu cờ quyết định riêng. Giữ nguyên booking status khi đổi job status.
>
> 2. Thực thi đúng thứ tự lỗi trong contract: auth/role, validation, existence, assignment và các khóa nghiệp vụ. Booking hủy ưu tiên hơn khóa payment; makeup/shoot khóa khi remaining thành công; chỉ shoot Hoàn thành bị khóa chuyển ngược khi còn bất kỳ remaining pending chưa hết hạn. Dùng expiresAt thực tế, thông báo lấy hạn muộn nhất; một payment thất bại không mở khóa nếu còn khoản khác live. No-op vẫn bị chặn bởi khóa toàn việc; pending chỉ chặn thay đổi, no-op hợp lệ trả 200. Edit chỉ sang Đang làm/Hoàn thành khi có selection thực sự đã lưu và remaining thành công; finalFileUrl khóa edit. Không suy ra savedAt/photoIds từ boolean photosChosen.
>
> 3. Tạo module dữ liệu preview/selection dùng chung để staff đọc và gallery sau này sử dụng, không hai kho riêng. Preview có metadata và bytes; selection giữ photoIds theo thứ tự cùng savedAt, locked suy ra từ payment chung. Booking chưa có bản lưu dùng photoIds [] và savedAt null; không tự tạo lựa chọn cho GS-1022 chỉ vì seed photosChosen=true. Nếu thiếu dữ liệu lịch sử gây bất nhất, báo rõ giới hạn, không bịa ID hoặc timestamp để khớp test. Không thêm API nội bộ/debug để seed hoặc đổi selection. Chỉ harness test riêng được dựng selection/payment/trạng thái chưa có đường HTTP, ghi rõ đó chưa phải luồng khách lưu ảnh và thanh toán tích hợp.
>
> 4. Bổ sung 12 preview thật cho GS-1020, ID ph-GS-1020-001 tới ph-GS-1020-012, selection chưa lưu. Dùng JPEG/PNG có sẵn, có nguồn/quyền sử dụng rõ trong workspace; kiểm ảnh đọc được, chạy offline và ghi nguồn khi tái sử dụng. Không dùng file chỉ có signature làm ảnh demo. Nếu không tìm được nguồn phù hợp thì báo thiếu asset, không tự tải nguồn ngoài không rõ quyền. Metadata/asset seed mới đặt trong cấu trúc mock hiện có; không sửa seed booking/conversation/payment/studio/users của đồng đội. Upload mới chỉ lưu RAM, restart trở về seed; không public hóa ảnh trong đường static catalogue. ID/alt do server tạo, không dùng filename client làm đường dẫn hoặc metadata hiển thị. selectedPhotos lấy từ cùng preview store theo thứ tự selection.
>
> 5. Multipart dùng Node built-ins, đúng một file photo. Giữ nguyên bytes, không chuyển file qua UTF-8; xử lý boundary/CRLF, thiếu boundary, body lỗi, thiếu file, nhiều file, field lạ. Kiểm JPEG/PNG bằng signature đúng contract, không tin MIME/filename. File đúng 2 MiB được nhận; vượt 2 MiB trả 413 FILE_TOO_LARGE với details đúng. Body limit phải tính overhead multipart, không dùng giới hạn JSON 1 MB để từ chối ảnh hợp lệ. Giữ giới hạn nhận dữ liệu hữu hạn; không phá thứ tự auth/owner/booking/payment trước lỗi file. Request thất bại không lưu một phần, không tạo photo mồ côi. Upload được khi shoot chưa Hoàn thành và khi remaining pending, nhưng không được sau remaining thành công hoặc booking không Đã đặt lịch.
>
> 6. Trả ảnh qua duy nhất GET /api/previews/{photoId}, Bearer header; không token trong URL. Đúng bảng quyền: customer owner, assigned shoot/edit được đọc kể cả sau hủy/hoàn tất; makeup-only hoặc người khác nhận 404, admin/superadmin 403, thiếu/sai token 401. Trả bytes thật cùng Content-Type, Content-Length, Cache-Control private, no-store và X-Content-Type-Options nosniff. Lỗi vẫn JSON. Mode slow trì hoãn, error trả JSON 500, empty không đổi bytes. JSON mode empty phải rỗng mọi array lồng nhau mà không đổi dữ liệu.
>
> 7. Chỉ mở rộng transport/registry của server ở mức cần thiết cho multipart và binary response, giữ hành vi JSON và auth/mode các route cũ. Tách module hợp lý, Node built-ins, không dependency mới hoặc refactor rộng. Được sửa mock/server.mjs, thêm module staff/preview/store/parser và test/assets/metadata liên quan, cập nhật Changes của mock/README.md và AI-LOG.md. Không sửa contract, PO, client, workflow, công cụ contract-check hoặc test cũ để làm xanh. Nếu cần sửa shared helper ngoài transport thì báo cụ thể trước, không âm thầm đổi nghiệp vụ đồng đội.
>
> Phụ thuộc giữ nguyên:
> - proposal.editedPhotos -> booking.editedPhotos do Yến bàn giao; không tự thêm, không fallback catalogue, không tự đặt lỗi cho booking thiếu snapshot.
> - readyForRemaining của Vy hiện đọc photosChosen. Không sửa helper/payment callback hoặc đồng bộ photosChosen để che việc chưa tích hợp selection. Bàn giao API/module selection mới và việc Vy cần nối; chưa tuyên bố luồng gallery/payment hoàn tất.
> - Ba endpoint GET gallery, PUT selection, POST receive để lượt sau. Không thêm endpoint tạm hoặc ghi sẵn selection để các ví dụ phụ thuộc chúng pass.
>
> Kiểm thử:
> - HTTP trên mock/harness riêng: list/detail đúng assignee, thứ tự, không lộ dữ liệu; role/token/unknown/foreign ID/query/body; Admin và staff thấy cùng job record; jobId giữ nguyên sau đổi lịch/hủy.
> - PATCH: các chuyển trạng thái/no-op; hủy ưu tiên; pending nhiều khoản, failure một khoản, hết hạn với clock kiểm soát, paid; makeup không khóa bởi pending; edit cần cả saved selection và paid, final link khóa. Detail và PATCH thống nhất.
> - Upload: JPEG và PNG thật, MIME/filename giả không quyết định loại; đúng 2 MiB và vượt biên; sai signature, multipart lỗi, nhiều file/field lạ; request bị từ chối không đổi store. Upload liên tiếp/đồng thời không trùng ID.
> - Đọc lại bytes bằng HTTP và so byte-for-byte, đủ headers; mọi nhánh quyền, quyền sau hủy/hoàn tất. Test assigned shoot và edit bằng người khác nhau trong harness để không bỏ sót quyền edit vì Tuấn đang giữ cả hai.
> - Selection trong harness: chưa lưu, đã lưu chưa khóa, đã trả tiền; selectedPhotos đúng thứ tự, thay đổi cùng record; không coi harness dựng trạng thái là đã chạy PUT selection/receive. Các test payment tích hợp dùng API thật khi precondition đã có, nếu phải dựng photosChosen cho helper cũ thì công khai trong kết quả, không ghi đó là đã kiểm saved choice với payment.
> - Bốn mode, Retry sau error, restart xóa upload và khôi phục 12 preview seed; token cũ vẫn dùng được. Hồi quy JSON/Admin/catalogue/conversations/payments hiện có.
>
> Chạy test mới, npm test đầy đủ, npm run check, git diff --check. Chạy full contract-check thường và strict trên hai mock mới riêng; lấy baseline trước sửa nếu cần đối chiếu. Checkpoint hiện tại: thường 84/127, strict 80/127; customer 17/17 cả hai chế độ. Không chạy riêng staff rồi giả định precondition suite đã có. Staff ở sau gallery/payments; ví dụ detail GS-1020 trông đợi selection do gallery lưu, nên có thể còn FAIL vì PUT selection chưa triển khai. Liệt kê chính xác FAIL còn lại, phân biệt phụ thuộc chưa có với lỗi handler mới; không sửa/bỏ ví dụ, giảm assertion hoặc seed sẵn selection để làm xanh. Các resource không liên quan phải giữ kết quả; không hứa CI xanh toàn bộ.
>
> Dừng đúng mock do bạn tạo theo PID/cổng. AI-LOG ghi đúng tool/model phiên thực tế, thay đổi và kiểm tra thật, không ghi trao đổi Codex hoặc hash chưa có. Cuối lượt báo diff theo phần transport/store/staff/upload/bytes/test/assets, nguồn ảnh, kết quả kiểm tra, giới hạn harness, phần còn chờ Yến/Vy và module cần bàn giao. Tôi review rồi tự stage/commit/push.

### 2026-11-28 — Hằng — Correct multipart file validation and closing delimiters

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/customer-staff-mock`, after implementation `1e3979b`, tests `8f848df` and record `acdf329`.

> Sửa hai lỗi upload sau checkpoint implementation 1e3979b, test 8f848df và hồ sơ acdf329. Dùng tiếp hang/customer-staff-mock. Kiểm tra Git, AGENTS.md và prompt trước khi sửa; giữ thay đổi có sẵn, không chuyển nhánh, stash/reset, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Đọc phần multipart/upload của docs/api/staff-jobs.md, mock/multipart.mjs, mock/staff-jobs.mjs và mock/test/staff-jobs.test.mjs. Lượt này sửa implementation theo contract hiện có, không đặt luật nghiệp vụ mới.
>
> Hai ca cần tái hiện trên mock riêng:
> 1. POST /api/staff/jobs/job-GS-1020-shoot/photos bằng token Tuấn, Content-Type multipart/form-data; boundary=b. Part có Content-Disposition: form-data; name="photo", không có filename, nội dung bắt đầu FF D8 FF, closing delimiter hợp lệ. Hiện trả 201 và lưu ảnh dù đây là part thường. Phải từ chối 400 VALIDATION_FAILED với details.fields.photo theo contract. Việc bỏ qua giá trị filename/MIME để xác định loại ảnh không đồng nghĩa nhận part thường như file.
> 2. File photo có filename và signature hợp lệ, nhưng body kết thúc bằng CRLF--b--NOT-A-DELIMITER rồi CRLF, không có dấu đóng hợp lệ. Hiện parser nhận dấu đóng và trả 201. Phải từ chối multipart sai bằng 400. Đồng thời, nếu chuỗi giống dấu đóng sai này nằm trong bytes ảnh và có closing delimiter hợp lệ phía sau, phải giữ toàn bộ bytes ảnh, không cắt tại chuỗi giả.
>
> Kiểm đầy đủ cú pháp delimiter thường và closing delimiter. Giữ multipart hợp lệ với boundary có/không có nháy, transport padding hợp lệ, preamble/epilogue và cách kết thúc hợp lệ; không giải quyết bằng cách từ chối mọi file chứa chuỗi giống boundary. Parser làm việc trên Buffer. Nếu cần đối chiếu cú pháp multipart, dùng nguồn chuẩn và báo quy tắc đã áp dụng.
>
> Giữ nguyên thứ tự auth/role, job existence, assignment, job type, booking/payment lock rồi lỗi file; signature JPEG/PNG, giới hạn file đúng 2 MiB, error shape và trạng thái theo contract. Request bị từ chối không lưu preview hoặc tiêu thụ số ID; filename và MIME không quyết định loại ảnh, không trở thành đường dẫn lưu.
>
> Chỉ sửa mock/multipart.mjs, mock/staff-jobs.mjs nếu cần, mock/test/staff-jobs.test.mjs và AI-LOG.md. Không sửa transport ngoài phạm vi này, store, contract, seed/assets, gallery/payment, client, workflow hoặc công cụ contract-check. Nếu phát hiện cần thay đổi ngoài phạm vi, báo bằng chứng và phần phụ thuộc trước.
>
> Thêm test hồi quy qua HTTP:
> - Part photo không có filename nhưng có signature ảnh: 400, đúng lỗi photo.
> - Multipart chỉ có closing delimiter sai: 400.
> - File chứa chuỗi giống closing delimiter sai, sau đó có dấu đóng thật: 201; đọc lại bằng GET /api/previews/{photoId}, so byte-for-byte và Content-Length.
> - Với mỗi request bị từ chối, so danh sách preview trước/sau; upload hợp lệ kế tiếp vẫn nhận ID liên tiếp, không có khoảng trống do lỗi.
> - Giữ và chạy các ca hợp lệ/malformed hiện có, filename/MIME giả, giới hạn 2 MiB và thứ tự lỗi. Test mới phải bắt được lỗi trên implementation checkpoint, rồi pass với bản sửa.
>
> Chạy test staff, npm test đầy đủ, npm run check và git diff --check. Chạy full contract-check thường và strict-values trên hai mock mới riêng để kiểm hồi quy multipart, không chạy riêng staff với precondition thiếu. Mốc Claude ghi tại checkpoint: thường 114/127, strict 111/127; staff 28/29. Báo kết quả thật và từng thay đổi PASS/FAIL nếu có. Những lỗi gallery chưa triển khai, staff cần selection từ gallery, body nhị phân ở strict và reminders đã biết không được che bằng sửa ví dụ hoặc seed.
>
> Thêm entry AI-LOG riêng cho lượt sửa này, dẫn prompt, ghi đúng tool/model phiên thực tế, hai lỗi tái hiện, phạm vi sửa và kiểm tra đã chạy. Giữ entry checkpoint cũ như lịch sử; không ghi trao đổi hay hoạt động Codex, không ghi hash chưa có. Dừng đúng mock do bạn tạo theo PID/cổng. Cuối lượt báo diff, kết quả tái hiện trước/sau, test và phần chưa kiểm. Tôi tự stage/commit/push.

### 2026-11-28 — Hằng — Clarify the upload filename policy and RFC attribution

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/customer-staff-mock`, after code `a55ee90`, tests `5e8b006` and record `b786e39`.

> Làm rõ yêu cầu filename của endpoint upload sau checkpoint code a55ee90, test 5e8b006 và hồ sơ b786e39. Dùng tiếp hang/customer-staff-mock; kiểm Git và AGENTS.md trước khi sửa. Giữ thay đổi có sẵn, không chuyển nhánh, stash/reset, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Hằng chốt giữ hành vi hiện tại: endpoint POST /api/staff/jobs/{jobId}/photos yêu cầu part photo có tham số filename. Đây là quy tắc riêng của endpoint (Hằng's decision), không phải yêu cầu bắt buộc của RFC 7578. Giá trị filename vẫn bị bỏ qua; server xác định loại ảnh bằng signature và tự tạo tên/ID. Không thêm yêu cầu filename phải khác rỗng, không dùng filename* thay filename và không bổ sung kiểm tra tên/đuôi file trong lượt này.
>
> Đọc docs/api/staff-jobs.md, các comment liên quan trong mock/staff-jobs.mjs và mock/test/staff-jobs.test.mjs, entry AI-LOG của lượt sửa multipart. Đối chiếu nguồn chuẩn https://www.rfc-editor.org/rfc/rfc7578.html#section-4.2: filename là SHOULD và có trường hợp được bỏ qua; filename* không được dùng. Không diễn giải mọi part thiếu filename là field thường theo RFC.
>
> 1. Cập nhật mô tả request upload, bảng lỗi/field message và phần Design decisions của staff-jobs.md ở nơi cần thiết: part photo thiếu filename bị endpoint này từ chối 400 VALIDATION_FAILED, details.fields.photo là Chọn một ảnh JPEG hoặc PNG. Ghi rõ phân biệt yêu cầu có tham số với việc bỏ qua giá trị tên. Thêm Changes ngày thực hiện, nêu đây là quyết định được chốt sau implementation; không dựng lại lịch sử như contract đã yêu cầu điều này trước a55ee90.
> 2. Sửa comment sai trong mock/staff-jobs.mjs và mock/test/staff-jobs.test.mjs để mô tả chính sách riêng của endpoint. Chỉ sửa comment, giữ nguyên logic handler, assertion, tên/kết quả test và parser delimiter.
> 3. Thêm entry AI-LOG riêng cho lượt làm rõ này, đúng tool/model phiên thực tế, dẫn prompt và nguồn chuẩn. Đính chính cách diễn giải RFC trong entry multipart trước bằng ghi chú correction rõ ràng, giữ các kết quả tái hiện và kiểm tra lịch sử. Nêu việc từ chối part thiếu filename là chính sách ứng dụng đã chốt, không phải bằng chứng request vi phạm RFC. Không ghi trao đổi hoặc hoạt động Codex, không ghi hash chưa có.
>
> Chỉ sửa docs/api/staff-jobs.md, comment trong mock/staff-jobs.mjs và mock/test/staff-jobs.test.mjs, cùng AI-LOG.md. Giữ nguyên schema response, error shape/message, ví dụ HTTP, code thực thi, test assertions, multipart.mjs, transport/store/seed/assets, gallery/payment, client và workflow. Không mở rộng luật upload.
>
> Chạy npm run check và git diff --check. Rà diff để xác nhận phần code/test chỉ đổi comment và ví dụ HTTP giữ nguyên; nếu đúng thì không cần chạy lại npm test hoặc contract-check, phải ghi rõ chưa chạy lại thay vì dùng kết quả cũ làm kết quả lượt này. Cuối lượt báo diff theo file, câu dẫn RFC đã sửa và kiểm tra thực tế. Tôi tự stage/commit/push.

### 2026-11-28 — Vy — F11 layout comparison with Figma

Tool: Claude Code (Claude Sonnet 5.5)

> Tên việc: Đối chiếu layout F11 với Figma trước khi chỉnh giao diện.
>
> Việc cần làm: Chạy bản export Figma và F11 cạnh nhau ở cùng kích thước, xác định những chỗ lệch của S1/S2 rồi báo mình trước khi sửa. Figma là chuẩn giao diện, nhưng vẫn phải tuân thủ contract, PO và AGENTS.md.
>
> Đọc trước: AGENTS.md, FRONTEND.md §9 “Screen conventions”, contract Admin, mã nguồn Figma, superadmin.css và hai trang S1/S2.
>
> Nhánh: Dùng vy/f11-superadmin, tiếp tục trong PR #22. Kiểm tra working tree trước, rồi merge origin/main mới nhất vào nhánh, không rebase. Nếu xung đột ở FRONTEND.md, đối chiếu để giữ đầy đủ nội dung hợp lệ hai phía và kiểm tra lại số mục, liên kết; không chọn máy móc toàn bộ một phía.
>
> Cho phép chạy Figma:
> - Chạy export Figma trong thư mục riêng ngoài repo, được cài thư viện cần thiết tại đó.
> - Không thêm dependency, thay lockfile hoặc chép cấu hình Figma vào dự án.
> - Nếu không tìm thấy export hoặc không chạy được thì báo lỗi thực tế, không tự dựng bản thay thế rồi coi đó là Figma.
>
> Cách đối chiếu:
> - Chạy Figma và ứng dụng thật, chụp cùng màn ở 360, 768 và 1280 px, chiều cao và mức zoom tương ứng.
> - S1: So bề rộng nội dung, tiêu đề, khoảng cách, bảng/thẻ, nút Tạo Admin và dialog đang mở.
> - S2: So hai thẻ cài đặt và trạng thái có thay đổi chưa lưu; kiểm vị trí thanh lưu khi cuộn xuống cuối trang.
> - So thêm kiểu chữ, màu, viền, bo góc và bóng. Không coi khác biệt dữ liệu mẫu là lỗi layout.
> - Không kết luận giống Figma chỉ dựa vào việc đọc mã nguồn.
>
> Báo cáo trước khi sửa: Gửi ảnh đối chiếu và bảng ngắn gồm vị trí — khác biệt — cách sửa dự kiến — file cần sửa. Chia rõ:
> - Phần sửa được trong superadmin.css và S1/S2.
> - Phần cần đổi token, Layout, header/footer hoặc component dùng chung.
> - Phần Figma ngoài contract/PO hoặc mâu thuẫn quy định hiện tại, chẳng hạn cỡ chữ.
>
> Giới hạn: Trong bước này chưa chỉnh giao diện. Phạm vi layout sau khi mình chốt chỉ gồm superadmin.css và hai trang S1/S2. Không tự đổi token, thành phần dùng chung, thêm tính năng hoặc hạ cỡ chữ trái quy định. Các khác biệt thuộc phần chung vẫn phải báo đầy đủ, không bỏ qua vì chưa được phép sửa.
>
> Ghi brief trước khi thực hiện, cập nhật AI-LOG đúng việc thực tế; giữ nguyên các sự kiện Rejected/Went wrong đã ghi. Chạy gate phù hợp cho thay đổi trong repo, không ghi kết quả chạy Figma thành kết quả kiểm thử ứng dụng.
>
> Dừng sau báo cáo đối chiếu để mình chốt các chỗ sửa. Chưa push hoặc merge PR #22 trong bước này.

Follow-up, after the comparison report (Vy chose the fixes of group A and left group B for a separate pull request):

> Cho làm tiếp trên vy/f11-superadmin, trong PR #22. Chốt phần sửa như sau:
> 1. Đổi giãn chữ tiêu đề cột S1 và nhãn tiêu đề thẻ S2 sang 0.12em.
> 2. Tăng chiều rộng tối đa dialog lên 560 px như Figma, nhưng vẫn co vừa màn 360 px. Chỉ áp dụng cho F11, không sửa .modal dùng chung hoặc token toàn dự án.
> 3. Đổi thanh lưu S2 theo Figma: nằm sát đáy cửa sổ, trải ngang và chỉ có viền trên. Phải bảo đảm ô cuối, thông báo lỗi, nút và chân trang vẫn xem được đầy đủ. Không hard-code chiều cao 105/69 px từ ảnh đo vì thanh có thể đổi chiều cao khi chữ xuống dòng hoặc zoom. Nếu không thể đáp ứng trong phạm vi S2 thì báo mình trước khi mở rộng.
> 4. Giữ cỡ chữ và viền ô nhập đang đáp ứng quy định hiện tại. Không thêm tính năng ngoài contract/PO. Không sao chép các lỗi hiển thị của bản Figma.
> 5. Chưa sửa nhóm B. Giữ danh sách khác biệt để xử lý bằng PR riêng có trao đổi với Yến và Hằng; Figma vẫn là chuẩn đích, các khác biệt này chưa được giải quyết.
> 6. Ghi chỉ dẫn bổ sung vào brief trước khi sửa. Sau đó kiểm lại 360/768/1280 px, dialog, thanh lưu, bàn phím/focus, mock mode và các gate. Chụp ảnh đối chiếu mới; báo rõ phần đã khớp và phần còn lệch. Chưa tự merge.
> Với entry đối chiếu trong AI-LOG, dùng hai dòng sau và bổ sung bằng commit mới, không sửa lịch sử:
>
> - **Rejected:** None recorded for the comparison task.
> - **Went wrong → caught by → told it:** Figma's dev server returned 403 on the first run because it was started from a short Windows path → caught in the captured screenshot → updated the script to resolve the full path before starting the server.

Second follow-up, after the report on the layout fixes (Vy allowed the repair of the sideways scroll found in S2):

> Mình cho phép sửa lỗi S2 cuộn ngang khi chữ gốc phóng 200% ở 360 px. Chỉ sửa superadmin.css, cho hai ô giờ xuống hàng khi không đủ chỗ; không dùng ẩn overflow để che lỗi. Kiểm lại ở 360/768/1280 px với chữ thường và chữ 200%, bảo đảm nhãn, giá trị và thông báo lỗi không bị cắt. Ghi brief trước khi sửa, chạy các gate và cập nhật AI-LOG bằng kết quả thực tế; chỉ bỏ ghi chú chưa kiểm sau khi đã xác nhận đạt.



### 2026-11-28 — Hằng — Audit F1 catalogue screens and prototype sources

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution for `hang/f1-catalogue`, to be created by Hằng from `hang/customer-staff-mock` at `70020e9`.

> Chuẩn bị WG-16 F1: rà nguồn giao diện trang chủ, danh mục và chi tiết gói trước khi triển khai. Lượt này khảo sát và lập phương án cụ thể, chưa sửa code giao diện.
>
> Kiểm tra AGENTS.md, branch, HEAD và working tree. Nhánh dự kiến hang/f1-catalogue do Hằng tự tạo từ hang/customer-staff-mock tại 70020e9, mang theo catalogue contract/mock và lịch sử WG-13. Đây là nhánh phụ thuộc; không tự chuyển gốc về main, tạo/chuyển nhánh, merge, stash/reset, stage, commit hoặc push. Nếu nhánh thực tế khác thì báo lại trước khi sửa hồ sơ. Prompt đã có trong brief, không ghi trùng.
>
> Đọc FRONTEND.md, docs/team/KE-HOACH.md, yêu cầu F1 và hướng dẫn frontend của repo; docs/api/catalogue.md, API README; client/src/App.jsx, pages/public/PublicHome.jsx, layout, tokens/styles, API client, useApi và AsyncView. Đọc mock/catalogue.mjs, metadata catalogue và nguồn ảnh hiện có để biết dữ liệu thật API trả.
>
> Rà nguồn prototype trong ../figma-make/ và docs/design/: xác định file thực tế của K1 Dịch vụ/trang chủ, K2 danh mục gói, K3 chi tiết gói, component/style và ảnh liên quan. Bản Figma gộp là nguồn tham khảo thiết kế, nhưng local có thể cũ hoặc thiếu ảnh; ghi rõ file nào thực sự đọc được, file nào chỉ có ghi chú. Không coi chuỗi ảnh rỗng, tên file hoặc ảnh screenshot là bằng chứng đã có asset dùng được. Không tự truy cập/sửa Figma hoặc tải thêm thư viện, ảnh/font từ bên ngoài.
>
> Báo phương án triển khai F1 gồm:
> 1. Hiện trạng app và route thực tế; phần tái sử dụng từ khung React 19/Vite/BrowserRouter hiện tại và phần cần thêm. Đề xuất route công khai cho danh mục/chi tiết gói, phân biệt route đã tồn tại với route mới đề xuất; khách vãng lai phải xem được.
> 2. Bảng ánh xạ từng khối UI K1/K2/K3 sang dữ liệu GET /api/catalogue hoặc GET /api/catalogue/packages/{packageId}. Bao gồm services, packages, extras, reviews, highlights, samples, giá fixed/perPerson và headcountLimits. Giá/metadata lấy từ API; không mang dữ liệu nghiệp vụ hard-code từ prototype sang. Extras của chi tiết gói là danh sách hiển thị theo quyết định đã chốt, không tự dựng luật đặt lịch mới.
> 3. Danh sách file dự kiến sửa/thêm, component dùng chung vừa đủ, CSS theo token hiện có. Prototype chỉ tham khảo bố cục/trải nghiệm; không mang nguyên dependency, router hoặc state giả vào repo.
> 4. Kiểm kê asset/font: đường dẫn thật, khả năng dùng offline, nguồn/quyền sử dụng và nội dung còn thiếu. Ảnh catalogue phải dùng URL API cung cấp; không dùng ảnh private preview GS-1020 làm ảnh public. Không dùng ảnh AI gắn danh tính khách đánh giá như ảnh thật.
> 5. CTA của F1: đối chiếu route chat/yêu cầu/đăng nhập đang có, nêu rõ đích nào chưa triển khai và cách bàn giao sang F3. Không đề xuất href="#", nút giả thành công hoặc route tưởng tượng như đã tồn tại. Phụ thuộc CTA chưa có không đồng nghĩa phải chờ editedPhotos hoặc helper thanh toán mới làm được nội dung catalogue.
> 6. Kế hoạch kiểm tra khi triển khai: loading/error/Retry/empty và package không tồn tại; normal/slow/error/empty; API request không lặp vô ích; direct route/reload/Back; mobile 360/768/1280 không tràn; keyboard, focus, heading/landmark/alt, vùng bấm, reduced-motion; build và preview offline với mock vẫn chạy; W3C trên HTML render thực tế. Liệt kê rõ phần chỉ là kế hoạch, chưa được kiểm.
>
> Phạm vi F1 là trang chủ/dịch vụ, danh mục và chi tiết gói. Không triển khai chat, booking, gallery, payment, staff, Admin A7 hoặc các màn ngoài phân công. editedPhotos của proposal/booking, readyForRemaining và selection GS-1022 vẫn là các việc WG-13 đang chờ; không tự sửa để mở rộng lượt này.
>
> Chỉ được thêm entry AI-LOG cho công việc khảo sát thực tế của Claude, đúng tool/model phiên này, dẫn prompt, ghi file đã đọc, kết luận và kiểm tra thực sự đã chạy. Không sửa client, mock, seed/assets, contract, workflow, brief hoặc tài liệu đồng đội. Không ghi trao đổi/hoạt động Codex. Nếu cập nhật AI-LOG thì chạy npm run check và git diff --check; không gọi build/browser/test là đã pass nếu chưa chạy. Cuối lượt báo phương án, những quyết định cần Hằng chốt, phần thiếu bằng chứng và diff AI-LOG. Tôi review rồi tự commit checkpoint trước khi giao triển khai.


### 2026-11-28 — Hằng — Reassess F1 against the full prototype export

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/f1-catalogue`, after audit checkpoint `4076757`.

> Rà bổ sung phương án WG-16 F1 trên bản prototype full mới, sau checkpoint khảo sát 4076757. Kiểm tra AGENTS.md và Git, dùng tiếp hang/f1-catalogue; giữ thay đổi có sẵn, không chuyển nhánh, stash/reset, merge, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng. Lượt này chưa triển khai màn.
>
> Nguồn tham khảo chính: ../figma-make-full-20261128/, giải nén từ figma-make-full.zip do Hằng tải. Đọc src/app/routes.tsx, src/pages/customer/ServicesPage.tsx, PackagesPage.tsx, PackageDetailPage.tsx, các component/hooks/data customer được import, src/index.css, src/styles/theme.css, guidelines và package.json. Không sửa bản export. Các hướng dẫn Tailwind/hash router/dependency của prototype chỉ thuộc prototype, không thay quy tắc React/Vite/BrowserRouter/plain CSS của grad-studio.
>
> Đọc lại báo cáo/entry khảo sát trước và đối chiếu client, catalogue contract/mock hiện tại. Bản full có các component trước đó thiếu (HashLink, Reveal, Process, YearbookGravity, FacesGrid, Testimonials, ChatSection, HeroSlideshow), CSS/theme và ảnh nhúng thật. Kiểm nội dung và import thực tế; không mặc định mọi ảnh/module đều dùng được chỉ vì có file. Bản figma-make cũ chỉ dùng khi cần so lịch sử, không tiếp tục lấy thiếu sót của nó làm kết luận về bản full.
>
> Đầu ra:
> 1. Bảng cập nhật kết luận khảo sát cũ: điều nào giữ, điều nào đã được nguồn full giải quyết, điều nào còn thiếu. Giữ báo cáo cũ như lịch sử, không viết lại thành đã đọc bản full từ trước.
> 2. Rà từng khối K1/K2/K3, xác định bố cục, component, tương tác và asset thật; lập bảng ánh xạ sang API catalogue. Phân biệt dữ liệu nghiệp vụ (dịch vụ, gói, giá, extras, đánh giá, ảnh catalogue từ API) với nội dung/asset trang trí tĩnh được phép theo quy tắc repo. Không mặc định bỏ banner ảnh, Gallery, FacesGrid hoặc hiệu ứng chỉ vì API không có trường trùng tên. Nếu một khối cần metadata/ảnh mới hoặc endpoint chưa có, báo cụ thể phương án và phạm vi contract/mock riêng; chưa tự sửa.
> 3. Đề xuất giữ thiết kế phù hợp trong stack hiện có: font/token, responsive, motion và reduced-motion. Không mang Tailwind, matter-js, lucide-react, hash router hoặc dependency khác sang repo theo bản export. Với hiệu ứng cần thư viện, đề xuất cách đơn giản bằng công cụ hiện có hoặc đánh dấu cần quyết định, không tự thêm dependency.
> 4. Kiểm kê ảnh nhúng và font liên quan F1: nguồn file/module, dữ liệu thật hay rỗng, nội dung và thông tin nguồn có thể xác minh, cách xuất thành asset offline ở lượt triển khai được duyệt. Không coi ảnh AI có mặt là ảnh khách thật hoặc dùng làm avatar đánh giá. Không tái sử dụng preview riêng tư GS-1020 làm ảnh public. Không tự kết luận mọi ảnh Gemini đều bị cấm vì thiếu file licence cạnh ảnh; ghi đúng bằng chứng và điều chưa biết.
> 5. Cập nhật phương án route /, /goi, /goi/:packageId, xử lý loading/error/Retry/empty/404 và đổi packageId. Đây vẫn là phương án để duyệt, chưa coi route mới đã có. Đánh giá tác động Layout/nav dùng chung và file cần phối hợp; không tự sửa phần đồng đội.
> 6. Rà CTA theo khả năng thực tế. Không dùng nhãn Đăng nhập để hỏi studio nếu đăng nhập xong chỉ quay về chi tiết gói mà chưa hỏi được. Đề xuất CTA có đích hoạt động ở F1 và phần cần nối F3 sau, không route tưởng tượng/nút giả. Khi nói về gửi bookingRequest, ghi chính xác packageId nằm trong request.packageId của POST /api/conversations/messages, không ở top-level.
> 7. Báo danh sách file dự kiến sửa/thêm cho implementation, thay đổi contract/mock/asset nào cần tách checkpoint trước client, các quyết định thực sự cần Hằng chốt và kế hoạch kiểm tra. Không bắt Hằng chốt lại quyết định nghiệp vụ đã có; không đưa cả tám câu hỏi cũ nếu nguồn full đã giải quyết. F1 độc lập với snapshot booking và helper payment đang chờ Yến/Vy.
>
> Chỉ thêm entry AI-LOG cho công việc khảo sát bổ sung thực tế của Claude, dẫn prompt, đúng tool/model phiên này và kết quả đã kiểm; giữ entry khảo sát cũ. Không sửa client, mock, seed/assets, contract, workflow, brief, tài liệu đồng đội hoặc nguồn prototype. Không ghi trao đổi/hoạt động Codex. Không cài dependency hay chạy script của export trong lượt này. Phân biệt đọc source với đã render/kiểm trình duyệt.
>
> Chạy npm run check và git diff --check sau cập nhật AI-LOG. Cuối lượt đưa phương án cập nhật, các điểm cần quyết định, diff AI-LOG và phần chưa kiểm. Tôi review, tự commit checkpoint rồi mới giao triển khai.


### 2026-11-28 — Hằng — Prepare F1 assets while preserving prototype interactions

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/f1-catalogue`, after reassessment checkpoint `72ae20c`.

> Chuẩn bị asset và phương án chuyển F1 sang app thật sau checkpoint khảo sát 72ae20c. Dùng tiếp hang/f1-catalogue; kiểm Git, AGENTS.md và brief trước khi sửa. Giữ thay đổi có sẵn, không chuyển nhánh, stash/reset, merge, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Yêu cầu thiết kế Hằng chốt: giữ nguyên giao diện, hiệu ứng và tương tác F1 của prototype full. Không tự bỏ khối, giảm tương tác hoặc thay hiệu ứng bằng bản tĩnh. Đặc biệt YearbookGravity phải giữ kéo thả, rơi và va chạm; không thay bằng polaroid xếp tĩnh. Giữ slideshow/chấm chọn, parallax, Reveal/MaskHeading/FocusReveal, tương tác Gallery/FacesGrid và các hành vi F1 khác thực sự có trong source. Đây là yêu cầu về kết quả tương tác, không phải cho phép chép cả stack prototype vào repo.
>
> Nguồn thiết kế: ../figma-make-full-20261128/, tập trung K1/K2/K3 và các import customer liên quan. Không dùng bản figma-make cũ làm nguồn chính. Giữ bản export nguyên trạng. Đối chiếu catalogue contract/mock và client framework hiện có. Bản prototype là chuẩn về giao diện/tương tác; contract là chuẩn dữ liệu và nghiệp vụ: ba gói, giá fixed/perPerson, extras không cộng giá, request.packageId, lịch chỉ giữ sau cọc hợp lệ. Không giữ dữ liệu giả hoặc câu trả lời chat tự sinh để giả làm chức năng thật.
>
> Lượt này làm phần chuẩn bị cụ thể, chưa sửa màn:
> 1. Chuẩn bị asset trang trí F1 trong client/src/assets/home/ từ data URI thật của export, giữ bố cục/crop/chất lượng phù hợp và dấu nhận diện AI hiện có; không tạo lại ảnh bằng AI, không tự tải ảnh khác. Bao gồm các ảnh hero, Gallery, FacesGrid và ảnh polaroid cần cho các khối đã chốt giữ. Ảnh AI có mặt được phép dùng làm minh họa có ghi chú, không gắn danh tính khách thật hoặc dùng như avatar người viết đánh giá. Không lấy ảnh đang làm preview riêng tư GS-1020 hoặc bộ linh-* cho trang public. Nếu khối đang dùng các ảnh đó, chọn ảnh minh họa public phù hợp từ export và báo mapping thay ảnh; giữ nguyên khối và tương tác.
> 2. Chỉ xuất asset thực sự dùng hoặc cần cho phương án F1, không chép toàn bộ 180 ảnh vào client. Lập README nguồn theo từng file: module/key gốc, AI hay Commons, tác giả/giấy phép có bằng chứng, khối dự kiến sử dụng, kích thước/dung lượng và biến đổi đã làm. Không gán giấy phép CC0 cho ảnh Gemini, không bịa quyền sử dụng. Giữ nguồn/chú thích Commons nếu dùng. Kiểm file decode được, xem contact sheet của toàn bộ ảnh được chọn và kiểm các ảnh nghi ngờ riêng; ghi rõ ảnh nào chưa xem.
> 3. Ảnh bìa dịch vụ/gói/samples vẫn phải lấy URL từ API. Với ảnh catalogue muốn thay để sát prototype, lập mapping đề xuất tới ba service/packageId hiện có, gồm cover/samples/alt và nguồn ảnh; chưa sửa mock/public/catalogue, studio.json hoặc contract trong lượt này. Không nhúng ảnh catalogue trực tiếp trong component để vượt API. Đề xuất checkpoint seed/asset riêng nếu cần.
> 4. Lập bảng giữ hiệu ứng/tương tác: component nguồn, hành vi cụ thể, dependency đang dùng, cách chuyển sang React/plain CSS của repo và cách kiểm tương đương. Với YearbookGravity, nêu rõ matter-js đang đảm nhiệm kéo thả/vật lý và phạm vi cần dùng. Nếu giữ hiệu ứng cần dependency mới, đề xuất package/version, mục đích, giấy phép, tác động bundle và phương án tích hợp riêng để Hằng quyết định theo quy tắc repo; chưa cài dependency, chưa sửa package.json/lockfile. Không coi chưa duyệt dependency là lý do tự làm bản tĩnh hoặc cắt tính năng.
> 5. Giữ bố cục full-width trang chủ. Đề xuất thay đổi Layout giới hạn ở route public/F1, giữ container/hành vi các màn khác; liệt kê phạm vi cần thông báo Vy/Yến. Không sửa Layout trong lượt này. Giữ font local hiện có; nếu cần Playfair Italic thì xác minh file và OFL trong docs/pa2, nêu đường dẫn và checkpoint bổ sung, chưa tự sửa font/CSS.
> 6. Các bổ sung accessibility phải giữ trải nghiệm mặc định: nút tạm dừng slideshow, keyboard/focus và chế độ giảm chuyển động khi người dùng bật prefers-reduced-motion. Không tắt hiệu ứng cho mọi người để đạt kiểm tra. Với kéo thả, đề xuất thao tác bàn phím tương đương và cách tránh cản cuộn trên mobile.
> 7. ChatSection và CTA: giữ ý đồ giao diện, nhưng không mang timer trả lời giả sang app. Nêu phần cần nối F3/API và đích hoạt động thực tế trong F1; không tự xóa thiết kế hoặc tạo nút giả. FacesGrid là minh họa riêng, đánh giá đọc reviews từ API; không gán ảnh chân dung AI vào tên người đánh giá.
>
> Phạm vi file được sửa/thêm: asset ảnh và README nguồn trong client/src/assets/home/, AI-LOG.md. Có thể ghi các bảng mapping/phương án chuẩn bị trong README này để lượt implementation dùng lại. Không sửa màn/component/hooks/styles, App/Layout, dependency/lockfile, mock/seed/contract, workflow, brief, tài liệu đồng đội hoặc prototype. Không triển khai gallery/payment/staff hay mở rộng ngoài F1.
>
> Chạy npm run check và git diff --check; kiểm dung lượng, khả năng decode và nguồn của asset được xuất. Không dùng git add -N/reset để kiểm file mới, không thay đổi index. Ghi rõ không chạy build/browser nếu chưa chạy; đọc source hoặc contact sheet không chứng minh hiệu ứng đã hoạt động trong app.
>
> Thêm entry AI-LOG cho công việc Claude thực tế, đúng tool/model phiên này, dẫn prompt, file/asset đã chuẩn bị, biến đổi ảnh và kiểm tra thật, các dependency còn chờ. Không ghi trao đổi/hoạt động Codex hoặc hash chưa có. Cuối lượt báo mapping asset, bảng giữ hiệu ứng, các quyết định dependency/seed/Layout thực sự cần chốt và diff. Không hỏi lại có muốn giữ kéo thả hay không: Hằng đã chốt giữ. Tôi review rồi tự commit checkpoint trước khi giao phần tiếp theo.


### 2026-11-28 — Hằng — Add the approved physics dependency and local italic font for F1

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/f1-catalogue`, after assets `3628f5d` and record `b6b47e1`.

> Chuẩn bị dependency vật lý và font Italic cho F1 sau checkpoint asset 3628f5d và hồ sơ b6b47e1. Kiểm tra AGENTS.md, branch, HEAD, working tree; dùng tiếp hang/f1-catalogue, giữ thay đổi có sẵn. Không chuyển nhánh, stash/reset, merge, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Thêm matter-js 0.20.0 để giữ nguyên kéo thả, rơi, va chạm của YearbookGravity và bổ sung Playfair Display Italic từ nguồn local. Đây là lượt chuẩn bị riêng trước code màn; không thay hiệu ứng bằng bản tĩnh. Bố cục public full-width đã được tôi đồng ý về hướng thiết kế, nhưng chưa sửa Layout trong lượt này.
>
> 1. Thêm matter-js phiên bản chính xác 0.20.0 vào dependencies của client/package.json bằng package manager/lockfile hiện có. Cập nhật client/package-lock.json tương ứng. Không cài vào root, không thêm @types hoặc package khác, không nâng cấp các dependency không liên quan, không dùng npm audit fix. Kiểm metadata/license của đúng phiên bản và dependency tree thực tế; nếu lockfile có thay đổi ngoài phạm vi, giải thích và giữ diff tối thiểu. Tôi duyệt dependency này theo AGENTS.md §2; không cần hỏi lại việc giữ vật lý.
> 2. Chép nguyên bytes docs/pa2/assets/fonts/PlayfairDisplay-Italic.ttf sang client/src/assets/fonts/. Kiểm font thực tế và giấy phép OFL hiện có, không sửa tài liệu PA#2. Thêm @font-face vào client/src/styles/tokens.css với font-family Playfair Display, font-style italic, font-weight 400 900, font-display swap và URL local. Giữ nguyên token/màu/khoảng cách/font-face khác. Cập nhật README font với nguồn và giấy phép đúng, không dùng Google Fonts/CDN.
> 3. Cập nhật FRONTEND.md mục Libraries để ghi matter-js đã thêm cho YearbookGravity, chưa có component sử dụng; giữ hướng dẫn và phân công khác. Trong client/src/assets/home/README.md, cập nhật trạng thái hai đề xuất dependency/font thành đã được tôi duyệt và đã chuẩn bị theo kết quả thực tế. Không ghi hiệu ứng đã chạy hoặc hứa kết quả giống prototype chỉ vì cài cùng thư viện. Việc lazy-load engine khi khối vào viewport và kiểm tương tác thuộc lượt implementation sau.
>
> Chỉ sửa client/package.json, client/package-lock.json, file font mới, client/src/assets/fonts/README.md, phần @font-face cần thêm trong client/src/styles/tokens.css, FRONTEND.md mục Libraries, trạng thái dependency/font trong client/src/assets/home/README.md và AI-LOG.md. Không sửa màn, component, route, Layout, mock, seed, contract, workflow, ảnh hoặc bản export. Không thêm code demo để ép matter-js vào bundle.
>
> Kiểm tra:
> - Xác nhận phiên bản matter-js được resolve là 0.20.0 và đọc được package từ client; kiểm engine tối thiểu trong tiến trình kiểm tra riêng nếu cần, không tạo tính năng.
> - So hash font nguồn/đích, kiểm @font-face và giấy phép.
> - Chạy npm run check, git diff --check ở root repo; npm run build trong client. Kiểm build output và chỉ báo size engine nếu thực sự được bundle; chưa import trong app thì không dùng kích thước build hiện tại làm size của matter-js.
> - Không commit node_modules hoặc build output ngoài phạm vi. Nếu build thay artifact đã track, báo rõ, không tự reset/stash hoặc stage chúng.
> - Chưa chạy browser/drag/physics/font render thì ghi chưa kiểm; build pass không thay thế kiểm giao diện. Không cần chạy mock HTTP tests hoặc contract-check khi không đổi các phần đó.
>
> Thêm entry AI-LOG cho công việc thực tế bạn thực hiện: đúng tool/model, dẫn prompt, sự đồng ý của tôi, file thay đổi, kiểm tra đã chạy và phần chưa tích hợp; không ghi trao đổi/hoạt động Codex hoặc hash chưa có. Báo diff tách phần dependency và font để tôi tự chia commit phù hợp, dependency riêng trước feature. Tôi review rồi tự stage/commit/push.

### 2026-11-28 — Hằng — Prepare catalogue photos from the full F1 prototype

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared before execution on `hang/f1-catalogue`, after checkpoint `bccab6d`.

> Chuẩn bị ảnh catalogue cho F1 trên hang/f1-catalogue sau checkpoint dependency/font 720c743, a318ff4 và hồ sơ bccab6d. Đọc AGENTS.md, brief, contract catalogue, mock/catalogue.mjs và các test liên quan; kiểm branch, HEAD, working tree thực tế trước khi sửa. Giữ thay đổi có sẵn, kể cả client/dist/ chưa track; không xóa, stage hoặc đưa build output vào phạm vi. Không chuyển nhánh, stash/reset, merge, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Tôi đồng ý dùng mapping ảnh catalogue từ prototype full đã đề xuất trong client/src/assets/home/README.md. Đây là checkpoint asset/seed trước implementation F1. Tôi vẫn yêu cầu giữ giao diện, hiệu ứng và tương tác prototype, gồm kéo thả/vật lý polaroid; lượt này chỉ chuẩn bị ảnh, không triển khai hoặc giản lược hiệu ứng.
>
> Nguồn: ../figma-make-full-20261128/src/data/customer/ và các component/trang customer thực sự dùng ảnh. Đọc bảng Catalogue photos trong README, đối chiếu module và key để tránh trùng tên giữa các module. Không sửa export hoặc docs/pa2/. Xuất JPEG nguyên byte từ data URI, không tải ảnh thay thế, không dùng ảnh riêng tư linh-* hoặc xem-truoc-* của GS-1020. Kiểm trực quan mọi ảnh sẽ đưa vào catalogue, đặc biệt gallery-ky-yeu-1 và gallery-chan-dung-3 chưa được xem ở lượt trước; nếu ảnh không phù hợp, báo đúng ảnh và lý do, không tự đổi sang ảnh không liên quan.
>
> Mapping giữ đúng thứ tự:
> - Service cover: svc-ky-yeu-lop → dich-vu-ky-yeu; svc-tot-nghiep → dich-vu-tot-nghiep; svc-chan-dung → dich-vu-chan-dung.
> - pkg-ky-yeu: cover photosK3.ts key ky-yeu-co-ban; samples ky-yeu-outdoor-2, ky-yeu-stair-1, ky-yeu-class-2, ky-yeu-stair-4, gallery-ky-yeu-1, mau-ky-yeu-1.
> - pkg-tot-nghiep-premium: cover photosK3.ts key tot-nghiep-premium; samples grad-creative-4, grad-family-3, grad-ceremony-3, grad-creative-1, grad-family-2, mau-tot-nghiep-1.
> - pkg-chan-dung-cv: cover photosK3.ts key chan-dung-cv; samples portrait-m-1, mat-11, portrait-f-4, mat-13, gallery-chan-dung-3, mat-5.
>
> Đặt file trong mock/public/catalogue/, tên rõ nghĩa khớp regex hiện có của static handler. Một file có thể được tham chiếu nhiều lần nếu cùng ảnh; ghi mapping source module/key → file → service/package/field, kích thước, dung lượng và SHA-256. Giữ các ảnh catalogue cũ vì test hoặc nguồn khác có thể còn dùng; không ghi đè byte ảnh cũ dưới tên cũ để che thay đổi mapping.
>
> Trong mock/data/studio.json, chỉ thay services[].cover và packages[].cover/samples theo mapping trên, với Photo vẫn chỉ có url và alt. URL /catalogue/... trỏ tới file mới; alt tiếng Việt mô tả đúng nội dung, dựa trên source và ảnh thật đã xem. Không đổi ID, thứ tự service/package, giá, pricing, headcountLimits, durationMinutes, editedPhotos, highlights, extras, reviews, description hoặc bất kỳ dữ liệu nghiệp vụ/snapshot nào khác. Không gán chân dung AI làm avatar hoặc danh tính của người đánh giá.
>
> Ghi nguồn ảnh Gemini là ảnh minh họa do AI tạo theo bằng chứng export; không tự gán CC0 hoặc tên tác giả thật. Cập nhật mock/public/catalogue/README.md để tách rõ nguồn/licence các ảnh cũ với ảnh mới, bỏ khẳng định bao trùm rằng tất cả ảnh không có gương mặt hoặc chỉ là CC0/public domain. Tôi chọn hiển thị chú thích nhìn thấy được “Ảnh minh họa, tạo bằng AI” cho nhóm ảnh AI khi triển khai F1; alt không thay cho chú thích này. Lượt này ghi yêu cầu đó trong README để implementation nối tiếp, chưa sửa UI. Không thêm aiGenerated hoặc field contract chỉ để phục vụ chú thích; không coi ảnh minh họa là ảnh khách hàng thật.
>
> Cập nhật riêng mục Catalogue photos trong client/src/assets/home/README.md từ proposal sang kết quả thực tế: mapping, file đã xuất, seed đã nối và yêu cầu chú thích nhìn thấy được ở F1. Sửa nhận định cũ rằng chỉ có hai cách là thêm field contract hoặc ghi trong alt. Giữ nguyên asset trang trí và các mục hiệu ứng/Layout/font/CTA khác.
>
> Phạm vi chỉ gồm ảnh mới và README trong mock/public/catalogue/, các trường ảnh nêu trên của mock/data/studio.json, mục Catalogue photos trong client/src/assets/home/README.md và AI-LOG.md. Không sửa handler, test, transport/store, contract/ví dụ HTTP, client code/styles/routes/Layout, dependency, workflow, brief hoặc tài liệu đồng đội. Nếu phát hiện cần đổi schema/endpoint hay file ngoài phạm vi, báo bằng chứng và phần cần tách lượt, không tự mở rộng.
>
> Kiểm tra:
> - So byte/hash ảnh nguồn và đích, decode JPEG, thống kê số file duy nhất và tổng dung lượng. Xem ảnh/contact sheet, phân biệt rõ đã xem ảnh với đã kiểm màn trong trình duyệt.
> - So studio.json trước/sau bằng dữ liệu parse: chỉ các trường ảnh được phép khác; mọi giá trị còn lại giữ nguyên.
> - Trên mock riêng mới khởi động, GET /api/catalogue và chi tiết cả ba package: đúng mapping/thứ tự, mỗi package đủ sáu samples, metadata nghiệp vụ giữ nguyên. Fetch mọi URL ảnh mới không token: 200, Content-Type image/jpeg, byte response khớp file và độ dài đúng. Giữ cách chặn path traversal hiện có.
> - Chạy npm test, npm run check và git diff --check. Không sửa test hoặc giảm assertion để pass.
> - Chạy contract-check thường và --strict-values trước/sau trên mock mới riêng cho mỗi lượt, theo thứ tự checker thật. Catalogue phải giữ PASS; so từng PASS/FAIL ngoài catalogue với baseline, báo rõ lỗi có sẵn và lỗi mới nếu có. Không bỏ ví dụ, đổi checker hoặc tắt CI. Dừng đúng tiến trình mock bạn tạo, không tắt server của người khác.
> - Chưa triển khai màn nên không coi asset/HTTP pass là đã kiểm responsive, font, kéo thả, physics, browser hoặc W3C.
>
> Thêm entry AI-LOG cho công việc thực tế bạn làm, dẫn prompt, đúng tool/model phiên này, file thay đổi, kiểm tra đã chạy và phần chưa kiểm. Không ghi trao đổi/hoạt động Codex, không đoán hash commit tương lai. Cuối lượt báo diff theo file, mapping ảnh, số file/dung lượng, kết quả kiểm trước/sau và phần còn lại để triển khai F1. Tôi review rồi tự stage/commit trước khi giao làm màn.

### 2026-11-28 — Hằng — Implement F1 screens with the full prototype interactions

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f1-catalogue` after checkpoint `a580b47`.

> Triển khai F1 để tôi mở trình duyệt review đủ ba màn: trang chủ /, danh sách gói /goi và chi tiết /goi/:packageId. Dùng tiếp hang/f1-catalogue sau checkpoint ảnh 4b45c15 và hồ sơ a580b47. Đọc AGENTS.md, kiểm branch/HEAD/working tree thực tế; giữ thay đổi có sẵn và client/dist/. Không chuyển nhánh, stash/reset, merge, stage, commit hoặc push. Prompt đã có trong brief, không ghi trùng.
>
> Nguồn thiết kế là ../figma-make-full-20261128/: ServicesPage, PackagesPage, PackageDetailPage và toàn bộ component/hooks/CSS customer được dùng. Đọc client/src/assets/home/README.md, README font, README ảnh catalogue và docs/api/catalogue.md. Bảng phương án trong README phải được đối chiếu với yêu cầu dưới đây; không coi đề xuất cũ là lý do bỏ tương tác. Dùng React 19, BrowserRouter, plain CSS và token của repo, API client/useApi/AsyncView hiện có; không mang Tailwind/hash router hoặc thêm dependency.
>
> Tôi yêu cầu giữ bố cục, hình ảnh, typography, hiệu ứng và tương tác của prototype. Đã duyệt matter-js 0.20.0 và Playfair Display Italic local. Triển khai hoàn chỉnh:
> - Hero đủ năm slide, cross-fade/zoom, dots/progress, parallax; FocusReveal, MaskHeading, Reveal, hiệu ứng card và Process theo source.
> - Gallery trang trí đủ nhóm ảnh/filter, chuyển ảnh, mở rộng slice, hover/tap/focus và hiệu ứng con trỏ. Đây là gallery trang trí, không phải luồng chọn ảnh booking. Giữ FacesGrid phóng to/đẩy ô và dialog ảnh; tách khỏi danh tính người đánh giá, không gán mặt AI vào tên review.
> - YearbookGravity đủ 18 polaroid theo danh sách đã chuẩn bị: rơi, nảy, va chạm, xếp chồng, kéo bằng chuột/cảm ứng, đưa thẻ đang kéo lên trên, Thả lại và xử lý resize. Không thay bằng polaroid tĩnh ở chế độ mặc định. Lazy-load matter-js khi khối cần hiển thị, chạy mô phỏng khi nhìn thấy, dọn engine/listener/rAF/observer khi unmount; tránh tạo hai engine dưới StrictMode. Kiểm kéo cả hai hướng trên touch và cuộn trang; không coi chỉ đặt touch-action: pan-y là đã giải quyết.
> - Giữ chuyển động mặc định. Chế độ prefers-reduced-motion có thể tắt autoplay/parallax và bố trí polaroid ổn định; vẫn dùng được nội dung và điều khiển. Thêm pause/play cho chuyển động tự chạy, thao tác bàn phím tương đương, focus rõ, dialog quản lý focus/Escape/trả focus đúng. Không dùng bổ sung accessibility để cắt hiệu ứng cho mọi người.
>
> Dữ liệu dịch vụ, gói, giá, extras, reviews, cover/samples lấy từ catalogue API qua client/src/api/. Trang chủ/danh sách dùng GET /api/catalogue; chi tiết dùng GET /api/catalogue/packages/{packageId}. Không hard-code tên/ID/giá gói để thay dữ liệu API, không lấy dữ liệu booking hoặc ảnh riêng tư. Ảnh trang trí dùng asset local đã chuẩn bị. Hiện chú thích nhìn thấy được “Ảnh minh họa, tạo bằng AI” cạnh nhóm ảnh AI; không chỉ ghi trong alt, không gọi đó là khách hàng thật. Các nhóm gia đình/cặp đôi trong Gallery chỉ là nội dung trang trí, không biến thành dịch vụ đặt lịch mới.
>
> K2 có link chi tiết cho từng gói; K3 hiển thị đúng tên, dịch vụ, giá/đơn vị, thời lượng, số ảnh chỉnh, mô tả/highlights, extras, ảnh mẫu và reviews. Giá perPerson phải rõ theo người, editedPhotos là số ảnh của booking, extras không tự cộng giá. Giữ tương tác ảnh của K3 theo source. API là nguồn duy nhất, không tính lại hoặc bịa dữ liệu thiếu.
>
> Tôi đã duyệt bố cục public full-width. Được sửa App.jsx và Layout.jsx tối thiểu để ba route public có bố cục phù hợp và nav có Gói chụp cho khách chưa đăng nhập/customer; giữ auth, điều hướng vai trò, đăng xuất và màn khác hoạt động. Scope CSS F1 để không làm lệch login/Admin/role homes. Báo rõ diff phần dùng chung để tôi thông báo Vy/Yến. Không tự gửi tin cho đồng đội. Chuyển trang có scroll đúng; anchor trên trang chủ phải tới section thật, không bị scroll-to-top ghi đè. Chi tiết gói đổi packageId không hiện dữ liệu cũ do response đến muộn; direct URL/reload hoạt động.
>
> Mỗi phần tải API có loading, error và Thử lại, empty qua cơ chế chung; không làm biến mất toàn bộ thiết kế trang chủ chỉ vì một list rỗng. Không request lặp trong lúc chờ; Retry không reload trang. K3 ID không tồn tại có thông báo và đường quay lại. Mỗi màn/trạng thái có đúng một h1, heading đúng cấp.
>
> CTA trong F1 phải có đích hoạt động: hero tới section dịch vụ hoặc /goi; card tới chi tiết gói lấy từ API; các CTA chat chưa có route dùng lời mời xem gói phù hợp. Giữ thiết kế ChatSection với lời chào tĩnh và link /goi, chưa có form gửi/timer trả lời giả. F3 sẽ nối chat và bookingRequest sau. Không tạo route /chat, /yeu-cau hoặc đăng ký giả, không hứa đăng nhập xong chat được. Với nút Xem toàn bộ thư viện đang disabled trong prototype, không tạo link # hoặc thư viện giả; dùng lời chú thích không tương tác nếu chưa có đích, giữ bố cục khối. Đây không phải lý do bỏ tương tác Gallery/FacesGrid.
>
> Phạm vi: client/src/pages/public/ cho F1; component/hook/style F1 mới trong cấu trúc client/src/; module catalogue trong client/src/api/; App.jsx, Layout.jsx và CSS dùng chung chỉ phần tối thiểu cần cho public layout/nav. Có thể sửa cơ chế chung useApi/AsyncView nếu thực sự cần, giải thích và kiểm hồi quy màn đang dùng. Dùng ảnh/font/dependency đã có. Cập nhật trạng thái implementation và nhận định cũ “candidates” trong client/src/assets/home/README.md, hướng dẫn route/chạy F1 liên quan trong FRONTEND.md, AI-LOG.md; screenshot/check artifact trong thư mục quy định nếu tạo. Không đổi mock, seed, docs/api, test mock, dependency/lockfile, workflow, tài liệu PA#2 hoặc export. Không triển khai F3/gallery booking/payment/staff/Admin. Nếu thiếu endpoint/dữ liệu thật, báo cụ thể để tách task, không sửa server trong lượt màn.
>
> Kiểm tra và bàn giao:
> - npm run check, npm test, npm run build trong client và git diff --check. Build output client/dist/ có thể được tạo lại nhưng không stage; báo trạng thái. Không bỏ assertion/ví dụ hay sửa CI để xanh.
> - Chạy mock và vite preview riêng, mở trực tiếp /, /goi, chi tiết cả ba gói, ID sai và URL không tồn tại; thử reload và chuyển nhanh giữa gói. Kiểm 360/768/1280, không cuộn ngang, không dùng overflow hidden ở trang để che lỗi. Dùng breakpoint/token repo, ảnh không vỡ, giá/đơn vị đúng, sticky card phù hợp màn rộng.
> - Kiểm slow/error/empty, Retry về normal, request log; chặn mạng ngoài nhưng vẫn cho localhost để kiểm ảnh/font offline. Kiểm sơ bộ login, đăng xuất, role home và Admin conversation sau thay Layout.
> - Trong browser kiểm từng hiệu ứng, chuột/bàn phím/touch, slideshow pause, Gallery filter/slice, FacesGrid dialog, polaroid kéo/thả/va chạm/reset/resize, rời và quay lại route, reduced-motion. Phân biệt touch giả lập với điện thoại thật. Đo chunk matter-js sau import thực tế, không lấy size build trước làm kết luận.
> - Kiểm landmarks/heading/label/alt/focus, tương phản, vùng bấm; W3C trên HTML đã render. Chụp màn F1 ở ba chiều rộng vào screenshots/ và ghi đúng trạng thái đã kiểm. Nếu môi trường không có browser/validator, báo rõ hạn chế và checklist tôi cần kiểm, không ghi đã pass.
> - Báo diff theo file, kết quả kiểm thực tế, điểm khác prototype và lý do, phần còn thiếu. Không đánh dấu F1/WG-16 hoàn tất chỉ vì build pass. Đưa lệnh chạy mock/client và URL cụ thể để tôi mở review.
> - Thêm AI-LOG đúng công việc của bạn, tool/model phiên thực tế, dẫn prompt, kiểm tự chạy và phần tôi chưa kiểm; không ghi hoạt động Codex hoặc hash chưa có. Tôi tự review, stage/commit/push.

### 2026-11-28 — Hằng — Plan the preview store and gallery handoff for payment integration

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after F1 checkpoint `df24f2d`.

> Rà soát để chuẩn bị nhánh/PR bàn giao store ảnh và gallery cho Vy theo nội dung Issue #24 tôi đã cung cấp. Lượt này khảo sát, chưa triển khai hoặc chuyển nhánh. F1 đã có checkpoint dbe2e9e và hồ sơ df24f2d trên hang/f1-catalogue; còn các lỗi review riêng, chưa coi F1 hoàn tất. Kiểm AGENTS.md, Git thực tế, giữ client/dist/ chưa track. Không stage, commit, push, merge, cherry-pick, reset/stash, tạo/chuyển nhánh hoặc worktree. Prompt đã có trong brief, không ghi trùng.
>
> Yêu cầu phối hợp: Vy muốn readyForRemaining trong mock/payment-rules.mjs dùng hasSavedSelection(booking) thay booking.photosChosen. Vy nhận sửa payment và test của phần đó sau khi store/phụ thuộc vào main. Tôi cần bàn giao store hợp lệ, hoàn thiện API gallery cần thiết và seed selection cho GS-1022. Chưa tự sửa payment của Vy hoặc xóa photosChosen trong dữ liệu/phần của Yến.
>
> Đọc lịch sử và diff của hang/customer-staff-mock, hang/f1-catalogue và origin/main. Kiểm SHA remote bằng thao tác chỉ đọc nếu truy cập được; phân biệt main local, origin/main cache và HEAD thật trên remote. Không lấy main local đang cũ làm nền. Nếu cần fetch để có object mới, báo lệnh chính xác để tôi chạy trước khi chốt phương án; không tự cập nhật ref. Không khẳng định 4076757 là commit triển khai store: kiểm commit thêm mock/previews.mjs (đã thấy 1e3979b), các sửa multipart/filename sau đó và checkpoint nhánh mock 70020e9.
>
> Đầu ra cụ thể:
> 1. Bảng nhánh/SHA, mức độ mới của ref và chênh lệch với main; xác nhận F1 đã có checkpoint, không cần kéo client F1 vào bàn giao.
> 2. Đồ thị phụ thuộc thực tế của mock/previews.mjs: import, loader/data, ảnh byte, schema booking/jobs/payment được đọc, helper được staff/gallery dùng. Liệt kê file/commit cần lấy, nội dung nào đã ở main, nội dung nào còn thiếu và vì sao. Không chỉ sao chép một file để import chạy; không tự gom toàn bộ 93 commit theo báo cáo cũ.
> 3. Đề xuất một phương án nhánh riêng từ main mới nhất, tên nhánh và danh sách thao tác/commit có thứ tự để tôi review và tự chạy. So sánh ngắn với PR từ nhánh mock hiện có; chọn phương án ít kéo phần không liên quan nhưng vẫn đủ phụ thuộc, giữ truy vết lịch sử/hồ sơ. Chỉ đề xuất cherry-pick nếu đã xem diff commit và phụ thuộc; không khuyên rebase/squash hoặc sửa lịch sử cũ. Nếu chưa đủ object mới thì kết luận có điều kiện, không đưa chuỗi lệnh tích hợp đoán.
> 4. Rà docs/api/gallery.md và handler hiện có: endpoint nào còn thiếu, điều kiện validate/lưu selection, quyền đọc byte, liên hệ staff selectedPhotos, editedPhotos proposal/booking đang chờ Yến. Phân biệt store đã có với API lưu lựa chọn chưa có. Chỉ ra phần nào có thể bàn giao trước cho Vy import, phần nào cần xong để Vy test chọn ảnh qua API; không gộp hai mốc thành một.
> 5. GS-1022: đối chiếu booking, payment, jobs, ảnh preview và selection thực tế. Đề xuất seed nhất quán với timeline và contract, ID ảnh thật thuộc đúng booking, số lượng trong giới hạn; không lấy ảnh GS-1020 gắn lại booking khác hoặc tự tạo selection ID giả. Nếu thiếu nguồn ảnh/editedPhotos hoặc quyết định, nêu đúng dữ liệu cần phối hợp; không suy ra đã được Yến bàn giao chỉ vì thiết kế đã chốt.
> 6. Kế hoạch kiểm trên nhánh bàn giao: startup từ seed, HTTP store/gallery/staff liên quan, restart, quyền truy cập, selection hợp lệ/không hợp lệ và dữ liệu GS-1022; npm test/check, contract-check theo baseline của main mới. Xác định lỗi nào có sẵn, lỗi nào thuộc PR, tránh làm xanh bằng giảm assertion hoặc tắt CI.
> 7. Soạn bản trả lời ngắn cho Issue #24 để tôi tự gửi: nhánh/SHA đã xác minh, phạm vi dự kiến, phần còn thiếu, thứ tự bàn giao. Không tự gửi comment, mở PR hoặc hứa đã merge.
>
> Chỉ được thêm entry AI-LOG cho công việc khảo sát thực tế của bạn, đúng tool/model, dẫn prompt, bằng chứng Git/code và phần chưa kiểm. Không sửa code, seed, ảnh, contract, client F1, workflow, brief hoặc tài liệu đồng đội. Không ghi hoạt động Codex. Chạy npm run check và git diff --check sau khi ghi log. Cuối lượt báo phương án có thể thực hiện, các bước tôi cần chạy và diff AI-LOG; chưa yêu cầu tôi duyệt lại quyết định đã chốt. Tôi review rồi tự commit checkpoint khảo sát, sau đó mới tạo nhánh và giao triển khai theo phạm vi đã xác định.

### 2026-11-28 — Hằng — Restore the prototype public header and footer and correct F1 review issues

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoint `464c98a`.

> Sửa F1 theo review giao diện của tôi trên hang/f1-catalogue, sau checkpoint F1 dbe2e9e/df24f2d và khảo sát bàn giao 464c98a. Kiểm AGENTS.md, branch/HEAD/working tree thực tế; giữ client/dist/ chưa track. Không chuyển nhánh, stage, commit, push, merge hoặc stash/reset. Prompt đã có trong brief, không ghi trùng. Lượt này sửa F1, không làm phần bàn giao store/gallery cho Vy.
>
> Tôi muốn giao diện giữ đúng prototype, đặc biệt:
> 1. Bỏ nút nổi “Dừng” trên hero mà bản F1 đã thêm. Giữ đủ slideshow năm ảnh, dots/progress, cross-fade, zoom và parallax; không tắt autoplay mặc định hoặc thay bằng ảnh tĩnh. Giữ reduced-motion và dừng khi focus tương tác. Nếu cần điều khiển pause bằng bàn phím, có thể dùng điều khiển chỉ hiện khi focus, tên truy cập rõ, không để nút pill nổi thường trực như cũ. Báo chính xác cơ chế còn lại và giới hạn accessibility, không tự tuyên bố đạt chỉ vì ẩn nút. Yêu cầu này chỉ nhắm nút hero, không tự xóa nút Thả lại hay điều khiển khác.
> 2. Header public phải theo ../figma-make-full-20261128/src/components/customer/Header.tsx và ảnh prototype tôi đã gửi: logo Grad + Studio italic, nav “Dịch vụ”, “Gói chụp” giữa, tài khoản bên phải; active underline thay nền pill. Trang chủ header phủ lên hero, trong suốt khi ở đầu, chuyển nền kem khi cuộn qua ngưỡng 40px của source. K2/K3 có nền/header phù hợp theo source. Giữ responsive/menu mobile, mở/đóng, Escape và focus; đọc toàn bộ source thay vì chỉ dựng theo ảnh chụp desktop.
> 3. Footer public theo Footer.tsx của export: nền kem, logo/mô tả studio, cột Dịch vụ, Tài khoản, Liên hệ và dòng bản quyền. Khôi phục tỷ lệ, spacing, font và đường phân cách, không giữ footer một dòng. Dịch vụ lấy từ catalogue API hiện có, tận dụng dữ liệu đã tải nếu phù hợp, không tạo request trùng do render. Thông tin liên hệ/giới thiệu studio tĩnh có thể dùng đúng nội dung prototype như nội dung demo, không invent thông tin mới. Link tài khoản phải đúng khả năng hiện có.
> 4. Chỉ áp dụng header/footer mới cho ba route F1 public; không làm lệch layout Admin/staff/superadmin/login. Dùng auth thật hiện có, giữ đăng xuất và điều hướng vai trò. Chưa có route đăng ký, lịch chụp/chat thì không tạo nút/link giả để giống ảnh. Giữ bố cục thiết kế và ghi rõ các mục chưa thể nối; dùng nhãn/đích thật, ví dụ Trang của tôi thay Lịch chụp của tôi nếu chỉ có role home. Đăng nhập từ chi tiết gói phải giữ next đúng. Không triển khai chức năng mới ngoài F1.
>
> Đồng thời sửa các lỗi review kỹ thuật:
> - useApi.js: reload gọi run nhưng bỏ cleanup; request Retry A còn sống khi chuyển loader B, nếu A về sau B nó ghi đè state làm màn B loading mãi. Tái hiện bằng response trì hoãn có kiểm soát rồi sửa để chỉ request hiện hành được cập nhật state, kể cả Retry, đổi loader và unmount. Không chỉ che dữ liệu cũ ở render. Kiểm cả màn Hội thoại Admin đang dùng hook.
> - ScrollManager.jsx: decodeURIComponent(hash) có thể throw với /#% hoặc chuỗi mã hóa sai. Xử lý an toàn; hash không hợp lệ không làm crash app. Kiểm lại anchor thật, đổi route/query, Back/Forward.
> - FacesGrid: nâng tương phản chữ viết tắt ở trạng thái nghỉ và tương tác theo yêu cầu repo, giữ hiệu ứng phóng to/đẩy ô/ảnh/dialog. Không chuyển cả khối thành tĩnh. Đổi “Khách đã ghé / Những gương mặt đã ghé GradStudio” thành lời giới thiệu ảnh minh họa phù hợp, không khẳng định người AI là khách thật. Giữ đánh giá thật từ API riêng với chân dung AI.
>
> Đọc implementation hiện tại, Header/Footer/CustomerLayout, ServicesPage và theme của export để đối chiếu. Giữ React/plain CSS/token/breakpoint repo, font và matter-js đã duyệt. Không thêm dependency. Các hiệu ứng Gallery, FacesGrid và vật lý/kéo thả polaroid đã có phải giữ nguyên ngoài sửa cần thiết.
>
> Phạm vi được sửa: client/src/components/Layout.jsx, component header/footer public mới nếu cần, ScrollManager.jsx, api/useApi.js, HomeHero.jsx, FacesGrid.jsx và CSS F1 liên quan; App.jsx, trang F1 hoặc cách chia sẻ dữ liệu catalogue chỉ nếu cần nối layout/footer. Giữ API/contract hiện có; không sửa mock, seed, docs/api, dependency/lockfile, workflow hoặc export. Không đụng logic Admin ngoài kiểm hồi quy hook chung. Cập nhật đúng phần liên quan trong client/src/assets/home/README.md, FRONTEND.md, AI-LOG.md, screenshot/check artifact. Không thêm test runner; có thể dùng công cụ kiểm browser sẵn có và ghi cách tái hiện.
>
> Kiểm tra:
> - npm run check, npm test, build client, git diff --check. Báo diff phần dùng chung; không stage dist.
> - Preview + mock ở 360/768/1280: header đầu trang/trạng thái cuộn/menu mobile, footer đủ cột, font/logo, không cuộn ngang, không che tiêu đề/anchor. So song song với source/prototype, ghi điểm khác có lý do. Kiểm route trực tiếp/reload K1/K2/K3, đăng nhập/next/đăng xuất, màn Admin.
> - Hero không còn nút Dừng nổi mặc định; slide/dots/zoom/parallax vẫn chạy, reduced-motion đúng. Kiểm bàn phím và cơ chế pause còn lại; không dùng aria-hidden để che một nút vẫn focus được.
> - Tái hiện race Retry A → B → B trả trước → A trả sau, màn vẫn giữ B; thử Retry liên tiếp/unmount. Hash sai không throw; hash thật vẫn cuộn.
> - Đo lại tương phản FacesGrid ở trạng thái nghỉ/focus/dialog; axe và HTML validator nếu công cụ có sẵn. Kiểm nhanh Gallery/FacesGrid/polaroid chuột, bàn phím, touch giả lập để bảo đảm hiệu ứng còn nguyên.
> - Ghi rõ tự kiểm gì, chưa kiểm gì; không lấy build pass làm browser pass. Cập nhật screenshot bị thay đổi, kết quả W3C/axe đúng phiên bản và trạng thái thật. Dừng chỉ các tiến trình bạn tự tạo.
>
> Thêm AI-LOG cho công việc thực tế của bạn, tool/model thực tế, dẫn prompt, quyết định bỏ nút hero của tôi, lỗi đã tái hiện và kết quả kiểm. Không ghi hoạt động Codex, không tạo hash commit tương lai. Cuối lượt báo diff, ảnh so sánh header/footer, kiểm tra đã chạy và lệnh/URL tôi mở review. Tôi tự review rồi stage/commit; chưa đánh dấu F1/WG-16 xong.


### 2026-11-28 — Hằng — Correct F1 footer retry, typography, touch overflow and scroll restoration

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoints `6fd751c` and `14770d3`.

> Tiếp tục sửa F1 trên hang/f1-catalogue sau checkpoint code 6fd751c và hồ sơ 14770d3. Đọc AGENTS.md, prompt P13b và entry AI-LOG tương ứng; kiểm branch/HEAD/working tree thực tế trước khi làm. Prompt này đã có trong brief, không ghi trùng. Không stage, commit, push, merge, stash/reset hoặc tạo/chuyển nhánh. Giữ client/dist/ chưa track; tôi tự review và commit.
>
> Lượt này xử lý bốn điểm:
> 1. Footer khi catalogue lỗi: PublicFooter.jsx hiện chỉ báo “Chưa tải được danh sách dịch vụ.” Trên K3 request chi tiết gói độc lập nên Retry của gói không tải lại catalogue footer. Thêm hành động Thử lại truy cập được bằng bàn phím, dùng reload của catalogue hiện có, giữ loading/error/empty rõ ràng. Retry footer chỉ tải catalogue, không reload trang hoặc tải lại chi tiết gói; khi đang tải không gửi trùng. K1/K2 tiếp tục dùng chung state catalogue với footer, không thêm request tự động trùng. Kiểm cả catalogue lỗi nhưng gói thành công và ngược lại.
> 2. Chữ header/footer: tăng chữ nội dung và điều hướng đang 14px lên ít nhất 16px theo repo, dùng token phù hợp. Giữ logo Grad + Studio italic, tỷ lệ/cấu trúc prototype, nền beige footer và header trong suốt ở đầu trang chủ, ngưỡng 40px, underline active. Kiểm lại 360/768/1280, đặc biệt header 768px sau đăng nhập với tên dài và các vai trò: không tràn, chồng hoặc mất nút/menu. Không đổi breakpoint ngoài 48rem/80rem.
> 3. FacesGrid touch 360px: tái hiện chạm ô → mở dialog → đóng → focus trả về khiến ô vẫn lớn, đẩy ô bên cạnh ra ngoài khoảng 16px. Sửa nguyên nhân hoặc giới hạn hình học của tương tác để trang không cuộn ngang sau mở/đóng nhiều lần, đổi ô và resize. Giữ phóng to/đẩy ô/dialog, focus trả đúng ô và bàn phím arrow keys; không biến lưới thành tĩnh, không xóa tương tác, không dùng overflow hidden/clip trên html/body/wrapper trang để che lỗi. Kiểm cả chế độ reduced-motion. Báo cách xử lý focus cho touch so với bàn phím và bằng chứng đo document.scrollWidth/clientWidth.
> 4. Back/Forward: tái hiện K2 cuộn xuống → mở K3 → Back K2 không về vị trí cũ. Bổ sung phục hồi cuộn theo từng history entry, chờ nội dung cần thiết sẵn sàng nếu cần. Giữ URL/direct reload hoạt động, path mới bắt đầu đầu trang, query-only của inbox Admin giữ cuộn, anchor thật dừng dưới header và hash sai không throw. Kiểm Back/Forward qua nhiều gói và nhiều vị trí cùng path; tránh một vị trí dùng chung cho mọi entry, tránh khôi phục sớm rồi bị chiều cao nội dung kẹp về đầu. Nếu quản lý history.scrollRestoration thì có cleanup phù hợp. Không thêm dependency hoặc thay BrowserRouter.
>
> Giữ nguyên slideshow/dots/progress/cross-fade/zoom/parallax, Reveal/MaskHeading/FocusReveal, Gallery filter/slice, FacesGrid và vật lý/kéo thả/reset polaroid. Giữ nút hero chỉ hiện khi focus như quyết định trước, autoplay mặc định và reduced-motion riêng. Không tự thêm lại pill Dừng thường trực. Ghi giới hạn pause chuột/touch chính xác, không kết luận toàn bộ WCAG đạt từ axe 0 vi phạm.
>
> Phạm vi: client F1/public, ScrollManager và phần chia sẻ state/scroll cần thiết; sửa nhỏ nhất đủ giải quyết. Không sửa mock/seed/contract, dependency/lockfile, CI, export, chức năng chat/gallery/payment hoặc logic Admin. Nếu phát hiện cần đổi contract hay logic đồng đội thì báo riêng. Không chạy assistant khác cùng sửa repo.
>
> Kiểm tra thực tế: npm run check, npm test, build client, git diff --check. Preview + mock ở 360/768/1280; direct/reload K1/K2/K3, unknown package, slow/error/empty và Retry; request log cho footer; Back/Forward/anchor/hash sai; menu, đăng nhập next/đăng xuất và hồi quy inbox Admin. Kiểm chuột/bàn phím/touch giả lập, reduced-motion và không cuộn ngang cả sau tương tác, không chỉ lúc tải trang. Tái kiểm nhanh race Retry A → loader B → B trả trước → A trả sau. Không bỏ assertion/ví dụ hoặc chỉnh checker để xanh.
>
> Cập nhật README asset, FRONTEND, screenshot/check artifact liên quan theo kết quả thật; W3C/axe nếu công cụ có sẵn, ghi rõ giới hạn và công cụ/phiên bản. Giữ log kiểm lịch sử, phân biệt kết quả mới. AI-LOG chỉ ghi công việc thực tế của bạn, tool/model phiên thực tế, dẫn prompt, lỗi đã tái hiện và kết quả tự kiểm; không ghi hoạt động Codex, không tạo hash tương lai. Cuối lượt báo diff theo file, cách tái hiện trước/sau bốn điểm, kiểm đã chạy/chưa chạy và lệnh/URL mở review. Dừng chỉ tiến trình bạn tự tạo. Không đánh dấu F1/WG-16 hoàn tất chỉ vì các gate qua.


### 2026-11-28 — Hằng — Align Gallery and polaroid visuals and preserve catalogue return position

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoints `0da0d7b` and `bce53cf`.

> Tiếp tục tinh chỉnh F1 trên hang/f1-catalogue sau checkpoint code 0da0d7b và hồ sơ bce53cf. Đọc AGENTS.md, brief gần nhất, entry AI-LOG và Git thực tế. Không stage, commit, push, merge, stash/reset, tạo/chuyển nhánh hoặc worktree. Giữ client/dist/ chưa track. Prompt đã ghi trong brief, không ghi trùng; tôi tự review rồi commit. Lượt trước là P13c trong kế hoạch, dù báo cáo gọi nhầm P13b.
>
> Tôi đã review giao diện và chốt các yêu cầu sau:
>
> 1. Gallery: chỉ đường trắng dọc ở giữa (f1-gallery-line, chạy xuyên phần tiêu đề và vùng ảnh) phải ẩn khi rê chuột vào vùng ảnh, hiện lại khi rời vùng ảnh. Giữ viền trắng quanh ảnh mở rộng, focus indicator, nút Xem và hiệu ứng mở rộng slice/filter/autoplay/pause. Di chuyển qua các slice không làm đường nháy lại; rê lên vùng tiêu đề thì đường hiện lại. Touch/bàn phím không để trạng thái kẹt hoặc mất focus indicator.
>
> 2. Khối polaroid: xóa toàn bộ phần hướng dẫn nhìn thấy “Kéo thả ảnh thử xem … Trên điện thoại … Bàn phím …” và nút “Thả lại”, dọn khoảng trống của hàng đó. Đây là quyết định mới thay yêu cầu trước giữ nút reset. Giữ rơi/nảy/va chạm/xếp chồng/kéo thả, thao tác bàn phím và reduced-motion. Có thể giữ hướng dẫn truy cập dạng visually hidden gắn với vùng tương tác nếu cần, không tự dựng hàng hướng dẫn/nút reset nhìn thấy khác để thay thế.
>
> 3. Sửa hình thức polaroid giống prototype: các thẻ có cùng kích thước và tỷ lệ tại cùng viewport (có thể đổi kích thước đồng bộ theo responsive). Ảnh nằm gọn trong khung trắng, có viền trên/hai bên và phần trắng dưới dày hơn, bóng đổ giống source. Ảnh hiện tại có tấm tràn khỏi khung, mất viền hoặc lệch so với nền trắng và nhìn không đều; phải tìm nguyên nhân từ DOM/CSS/transform thay vì chỉ đoán. Đọc YearbookGravity.tsx và component/CSS/asset nó import trong ../figma-make-full-20261128/, so với YearbookGravity.jsx/catalogue.css hiện tại. Khung và ảnh là một thẻ thống nhất khi xoay/rơi/kéo, không xoay hoặc di chuyển ảnh riêng khỏi khung. Ảnh được crop nhất quán, không méo; kích thước body vật lý và hộp DOM khớp để không va chạm theo hộp khác kích thước. Giữ hiệu ứng vật lý mặc định, không chuyển thành lưới tĩnh; reduced-motion riêng vẫn hợp lệ. Không mang Tailwind/dependency/router của export vào repo.
>
> 4. Header thiếu Đăng ký: tôi muốn có “Đăng ký” cạnh “Đăng nhập” như prototype, cả desktop và menu mobile khi chưa đăng nhập. Trước tiên kiểm route/contract/API và phần F2 của Vy thực sự có sẵn, kể cả bằng chứng ở các ref local liên quan nếu có; phân biệt code trên nhánh khác với code hiện hành. Nếu đã có chức năng hợp lệ trong app thì nối đúng đích, không tạo request trùng hay thay auth. Nếu route/API chưa có như checkpoint hiện tại, báo rõ blocker, file/SHA đã kiểm và phần bàn giao cần Vy cung cấp; không invent endpoint, dựng form giả thành công, link tới route 404 hoặc nút trông bấm được nhưng không làm gì. Không tự merge/cherry-pick nhánh khác hay triển khai F2 thay Vy. Tiếp tục hoàn thành các mục độc lập, không dừng cả lượt vì phụ thuộc này. Kiểm header 360/768/1280, trạng thái auth, các vai trò/tên dài khi có thể nối; giữ 16px, ngưỡng 40px, underline và logo italic.
>
> 5. Quay về danh sách đúng chỗ vừa xem: từ /goi cuộn tới một thẻ → mở chi tiết → bấm “Tất cả gói” hoặc “Xem các gói khác” phải trở về vị trí danh sách đã rời, có thẻ gói vừa xem trong ngữ cảnh, không về đầu trang. Áp dụng cả Back của trình duyệt. Hai Link hiện nay tới /goi tạo điều hướng mới nên chỉ phục hồi POP chưa đủ. Lưu nguồn/vị trí cần thiết khi mở chi tiết; nếu mở trực tiếp chi tiết, chưa có nguồn/vị trí danh sách, thì trở về thẻ gói tương ứng trong /goi, dưới header, không đặt scroll theo số pixel đoán. Giữ Link/router semantics; không gọi navigate(-1) mù vì có thể về trang ngoài app. Kiểm mở nhiều gói liên tiếp, nhiều entry /goi ở vị trí khác nhau, reload K3, Back/Forward và gói sai ID; nếu không tìm thấy thẻ thì có fallback hợp lý. Dùng lại state/logic cuộn chung vừa đủ, không tạo hai cơ chế tranh nhau kéo màn.
>
> Hoàn thiện thêm hai giới hạn của ScrollManager trong cùng phạm vi mục 5:
> - Entry mở trực tiếp có key default hiện bị loại khỏi sessionStorage nên cuộn rồi reload không giữ vị trí. Cần nhận diện đúng entry để lưu/khôi phục qua reload mà không dùng chung key default cho URL/entry khác hoặc kéo URL mới tới vị trí cũ không liên quan.
> - Restore hiện dừng sau 3 giây. Với request trả thành công sau hơn 3 giây, màn có thể bị giữ ở vị trí skeleton ngắn. Phối hợp với trạng thái render/tải nội dung để khôi phục khi nội dung sẵn sàng; không chỉ tăng timeout tùy ý hoặc polling vô hạn. Loading/error/empty phải kết thúc hợp lý, hủy khi unmount/đổi route và ưu tiên người dùng nếu họ đã chủ động cuộn/tương tác.
> Giữ path mới thông thường ở đầu trang (trừ luồng quay lại danh sách đã chốt), query-only inbox Admin giữ cuộn, anchor dưới header, hash sai không throw, history.scrollRestoration có cleanup. Không thay BrowserRouter hoặc thêm dependency.
>
> Giữ các phần đã chốt: hero slideshow/dots/progress/zoom/parallax/cross-fade và nút pause chỉ hiện khi focus; Gallery, Reveal/MaskHeading/FocusReveal, FacesGrid tương phản và chống tràn sau touch. Không tự thêm lại pill Dừng hero thường trực hoặc biến hiệu ứng mặc định thành tĩnh. Không sửa mock/seed/docs/api, dependency/lockfile, CI, export, payment/gallery nghiệp vụ hay logic Admin. Không chạy hai assistant cùng sửa repo.
>
> Kiểm tra:
> - npm run check, npm test, build client, git diff --check; không bỏ assertion/ví dụ hoặc sửa checker để xanh.
> - Preview + mock: 360/768/1280, direct/reload K1/K2/K3; normal/slow/error/empty, Retry footer và gói độc lập. Request log không lặp.
> - Gallery line trước/trong/sau hover, chuyển slice/filter; polaroid khi nghỉ/rơi/xếp chồng/kéo thả/resize/reduced-motion: đo kích thước thẻ, viền ảnh và body, chụp cận cảnh đối chiếu source. Kiểm chuột, bàn phím, touch giả lập, focus/dialog và không tràn ngang sau tương tác.
> - Mục 5: đo vị trí ngay trước điều hướng thực tế, tránh kết luận sai vì Playwright click tự cuộn link vào tầm nhìn; phân biệt vị trí lúc scrollTo với lúc thực sự rời trang. Kiểm nút trong trang lẫn Back/Forward, direct K3 và reload, nội dung trễ hơn 3s, người dùng cuộn trong lúc chờ, lỗi/empty. Hồi quy inbox Admin và race Retry A → B → B trả trước → A trả sau.
> - axe/W3C trên HTML render nếu công cụ có sẵn, ghi phiên bản/kết quả/giới hạn thật; không suy ra toàn bộ WCAG đạt từ axe 0.
>
> Cập nhật phần liên quan trong README asset, FRONTEND, screenshot/check artifact và AI-LOG, đúng tool/model phiên thực tế. Sửa nhãn P13b bị gọi nhầm ở hồ sơ lượt 31ea4e2 thành P13c hoặc đính chính rõ mà giữ nguyên kết quả lịch sử; không đổi các mục P13b thật về header/footer. Giữ lịch sử đính chính phép đo Back của lượt trước. Chỉ ghi công việc thực tế của bạn, không ghi hoạt động Codex hoặc hash tương lai. Báo diff theo file, trước/sau từng mục, phần đăng ký còn chờ nếu có, kiểm tự chạy/chưa kiểm và URL/lệnh mở review. Dừng chỉ tiến trình bạn tự tạo. Chưa đánh dấu F1/WG-16 hoàn tất.


### 2026-11-28 — Hằng — Survey customer chat and booking request implementation

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoints `a191adf` and `859943d`.

> Chuẩn bị WG-16 F3: khảo sát chat khách và yêu cầu đặt lịch để chốt phương án triển khai. Lượt này đọc code/prototype/API và báo phương án; chưa triển khai giao diện. Sau checkpoint P13d code a191adf và hồ sơ 859943d trên hang/f1-catalogue. Kiểm AGENTS.md, branch/HEAD/working tree thực tế; giữ client/dist/ chưa track. Không stage, commit, push, merge, stash/reset, tạo/chuyển nhánh hoặc worktree. Prompt đã có trong brief, không ghi trùng. Tôi tự thực hiện các thao tác Git.
>
> Đọc nguồn mới nhất tôi đã cung cấp ở ../figma-make-full-20261128/: pages/customer/ChatPage.tsx, BookingRequestPage.tsx, ServicesPage.tsx, PackageDetailPage.tsx, Header/Footer/CustomerLayout, các component/data/style/hook được import. Đọc đầy đủ phần liên quan, không dùng thiếu sót của bản figma-make partial làm kết luận về bản full. Đối chiếu repo: App, PublicLayout, Layout, RequireRole/auth/roles, ScrollManager, AsyncView/useApi, client API, các CTA catalogue và ChatSection; docs/api/conversations-customer.md, conversations-admin.md, catalogue.md, auth.md, README; mock/conversations-customer.mjs, handler Admin, server và test tương ứng. Giữ React/plain CSS/BrowserRouter/token/font; không bê store giả, timer trả lời hoặc dependency của export sang app.
>
> Báo phương án cụ thể:
> 1. Bảng route F3: /chat và URL mở trực tiếp một hội thoại (chọn một quy ước path hoặc query thống nhất), /yeu-cau và ngữ cảnh gói chọn từ K3. Xác định link/guard/next khi chưa đăng nhập, wrong role và 404; cách xử lý không có conversationId. Query UI không tự động đưa nguyên vào API vì contract từ chối query ngoài mode. Đề xuất shell khách tái sử dụng để F1, chat và form nhất quán mà không làm đổi login/Admin/staff/superadmin. Nêu route nào đã có, route nào dự kiến.
> 2. Ánh xạ từng khối UI và thao tác sang GET list/detail, POST messages, catalogue. Danh sách hội thoại, message text/bookingRequest/proposal hiển thị từ API, trạng thái, timestamp và snapshot; không dùng catalogue hiện tại ghi đè giá/gói của proposal. F3 chỉ hiển thị proposal, hành động đồng ý/từ chối để P15 riêng; không tạo booking từ tin “em đồng ý”. Thiếu editedPhotos không chặn chat/form; không bịa snapshot hay fallback catalogue cho dữ liệu booking/gallery.
> 3. Phân tích gửi text và bookingRequest: conversationId có thể bị server đổi, phải chuyển URL/workspace theo response và cập nhật list; thread Hoàn thành giữ chỉ đọc nhưng thao tác gửi yêu cầu/tin tiếp phải đúng nhánh routing của contract. Phân biệt text từ trang dịch vụ, text trong thread có booking và bookingRequest từ thread có booking. Không tự chọn thread bằng heuristic trái server. Không polling, dùng Tải tin mới theo contract; tránh request lặp, race khi đổi hội thoại/Retry và mất draft không cần thiết.
> 4. Form: packageId null hoặc gói thật, shootType chỉ gửi khi chưa chọn gói, extras từ catalogue, headcount theo pricing/headcountLimits; preferredStart là mong muốn ISO +07:00, không cấm quá khứ/hôm nay hoặc tự đặt giờ mở cửa. Validation theo contract, details.fields, giữ dữ liệu khi lỗi, chống gửi đôi. Nêu schema payload chính xác và cách xử lý CTA từ gói không tồn tại/đã ngừng. Không tự tính giá chốt hay tạo slot giữ chỗ.
> 5. CTA F1: liệt kê nơi cần nối Chat với studio/Yêu cầu đặt lịch từ hero, gói, banner, khối chat, header/footer; phân biệt thay link có route thật và thay nội dung ChatSection bằng dữ liệu API. Đề xuất phạm vi triển khai vừa đủ, không tự dựng chat giả trên trang chủ. Giữ mọi hiệu ứng F1 và các quyết định P13d (không đường dọc Gallery, không hàng hướng dẫn/nút Thả lại, polaroid khung trắng). Đăng ký vẫn chờ F2 của Vy; không triển khai ngoài phạm vi.
> 6. Nhánh: kiểm lịch sử/ref local xem hang/f3-customer-chat đã tồn tại chưa, base nào có đủ contract/mock/catalogue/auth/F1 hiện tại. Phân biệt main local, origin/main cache và remote thật; nếu chưa xác minh remote thì ghi rõ. Đề xuất SHA nền và quan hệ PR phụ thuộc, kể cả phương án nối tiếp checkpoint F1 nếu cần, nhưng chưa coi tôi đã chốt base và không tự tạo/chuyển nhánh. Không đưa lệnh có thể ghi đè nhánh đã tồn tại. Không mang kế hoạch bàn giao store/gallery chưa chốt thành việc đã tích hợp.
> 7. Kế hoạch triển khai theo phần API helper, screen/form, shell/CTA, bằng chứng; liệt kê file dự kiến và thứ tự checkpoint phù hợp. Kiểm GET/POST tối thiểu trên mock riêng mới khởi động để chứng minh F3 sẵn sàng nếu môi trường cho phép: khách gửi text/request → Admin đọc đúng hội thoại, quyền/ownership, routing sang conversationId đích. Không làm đổi instance người dùng đang demo. Có thể kiểm trên cổng riêng, không sửa seed/code chỉ để test xanh. Báo lỗi/phụ thuộc chính xác; không sửa contract/mock trong lượt khảo sát.
> 8. Kế hoạch kiểm khi triển khai: normal/slow/error/empty, Retry, form errors, rapid switch/race, direct/reload/Back, 360/768/1280, keyboard/touch/focus/landmarks/heading/contrast, W3C HTML render, network ngoài bị chặn; thử Linh gửi → Thảo đọc và trả lời → Linh Tải tin mới, không reload trang. Phân biệt kết quả tự chạy với checklist tương lai; không ghi browser pass nếu chưa triển khai.
>
> Chỉ được thêm entry AI-LOG cho công việc khảo sát thực tế của bạn, tool/model phiên thực tế, dẫn prompt, file/SHA đã đọc, phương án và kiểm đã chạy/chưa chạy. Không ghi hoạt động Codex. Không sửa client/mock/seed/contract, dependency/lockfile, brief, screenshot của F1 hoặc tài liệu đồng đội. Sau ghi log chạy npm run check và git diff --check. Không cần build/browser lại F1 chỉ vì khảo sát này. Dừng chỉ tiến trình bạn tạo. Cuối lượt báo route/API/component map, khoảng trống thật, nhánh đề xuất và danh sách file dự kiến, diff AI-LOG. Tôi review/commit khảo sát rồi chốt nhánh và brief triển khai; chưa đánh dấu F3 hay WG-16 hoàn tất.


### 2026-11-28 — Hằng — Implement customer chat and booking request screens

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after survey checkpoint `dcf7b0b`. Intended branch: `hang/f3-customer-chat`, created by Hằng from that checkpoint before committing this brief.

> Triển khai WG-16 F3: chat khách và form yêu cầu đặt lịch theo khảo sát đã commit dcf7b0b. Tôi tự tạo nhánh hang/f3-customer-chat từ checkpoint đó và commit brief này trước khi gửi bạn. Kiểm branch/HEAD/working tree thực tế; nếu chưa ở nhánh F3 thì báo lại, không tự chuyển. Đây là nhánh phụ thuộc F1, mang theo contract/mock/F1 chưa merge; không coi đã có trên main. Không stage, commit, push, merge, stash/reset, tạo/chuyển nhánh hoặc worktree. Giữ client/dist/ chưa track. Prompt đã có trong brief, không ghi trùng.
>
> Đọc AGENTS.md, khảo sát F3 trong AI-LOG, docs/api/conversations-customer.md và các contract Admin/catalogue/auth liên quan, client API/auth/shared components, mock và test khách. Đọc FRONTEND.md §9 Screen conventions tại ref origin/main đã kiểm trong khảo sát (a463ecb); không chép đè hồ sơ nhánh này. Dùng bản full ../figma-make-full-20261128/src/pages/customer/ChatPage.tsx, BookingRequestPage.tsx và component/CSS được import để chuyển đúng bố cục, font, màu và tương tác phù hợp. Không bê store/timer giả, hash router, Tailwind hoặc dependency của export.
>
> Route và shell đã chốt:
> - /chat: danh sách hội thoại và composer Nhắn studio, gửi text không kèm conversationId để server chọn thread.
> - /chat?conversationId=<id>: mở thread cụ thể, direct/reload hoạt động. Query rỗng coi như chưa chọn thread; ID không hợp lệ/404/403 báo trong workspace, không hiện dữ liệu thread cũ. Chỉ dựng path/body API từ query đã đọc, không chuyển location.search nguyên sang API.
> - /yeu-cau với packageId và conversationId tùy chọn. Cả hai màn dùng RequireRole customer, next giữ đúng path/query qua đăng nhập; wrong role không gửi request API hội thoại. Catalogue public của shell có thể tải như hiện có.
> - Tái sử dụng PublicLayout/header/footer của Hằng; login/Admin/staff/superadmin giữ layout hiện hành. Không sửa Layout.jsx, auth/roles.js hoặc logic auth của Vy chỉ để thêm nav khách.
> - Mobile: /chat hiện danh sách và composer mới; khi chọn thread hiện workspace cùng nút về danh sách. Desktop có danh sách cạnh workspace theo prototype. Giữ draft khi chuyển thread/Back, focus hợp lý khi đổi màn, không dùng overflow trang để che lỗi.
>
> API và dữ liệu:
> Tạo helper client/src/api/conversations.js dùng client API hiện có. Dùng GET list/detail và POST /api/conversations/messages; chưa gọi proposal-answers (P15 riêng), chưa tạo booking. List chỉ hiện field thật trong summary, không tự tạo lastMessage/time. Message dùng snapshot chính message; proposal so proposalId với currentProposal để phân biệt hiện hành/đã thay và trạng thái pending/accepted/declined. Không đè package/price snapshot bằng catalogue. editedPhotos thiếu thì không bịa số. resources là key chưa có endpoint tra tên thì không dựng tên Mai/Phòng B. Tin ngoài loại hiển thị chuyên biệt dùng text an toàn, không render HTML raw.
>
> Tải tin mới là hành động rõ ràng GET detail, không polling. Chỉ một request cho dữ liệu cần tải; loading/error/Retry/empty qua AsyncView. Cache chỉ phục vụ tránh GET trùng sau POST và điều hướng response, không giữ detail cũ mãi: khi người dùng mở lại thread phải revalidate phù hợp và luôn có Tải tin mới. Phản hồi trễ từ thread A không ghi đè B; điều phối GET và POST để GET cũ không xóa message vừa gửi. Tách draft theo thread/ngữ cảnh mới, không giữ dữ liệu user trước khi sign-out/đổi tài khoản.
>
> Gửi text đúng contract: text trim 1–2000; conversationId bỏ hẳn khi gửi mới, không null; thread đang mở gửi ID của thread đó. Thread Hoàn thành giữ lịch sử chỉ đọc, composer đặt rõ ngữ cảnh tiếp tục tư vấn sang hội thoại khác, không khiến người dùng tưởng đang ghi vào thread đã hoàn thành. Server quyết định thread đích. Sau 201 cập nhật detail/list bằng response, không GET lại ngay để thay response. Khi server đổi ID, chuyển URL bằng replace và thông báo role=status; nội dung thông báo phải đúng cả trường hợp thread đang mở lẫn thread mới. Nếu người dùng đã chuyển thread khi request gửi còn chờ, chỉ cập nhật cache/list phù hợp, không kéo họ về. Chống gửi đôi và không làm mất draft mới gõ trong lúc gửi; chỉ xóa draft đã gửi thành công.
>
> Form yêu cầu:
> - Dùng catalogue của PublicLayout. packageId thật hoặc null, shootType chỉ gửi khi null; extras là tên theo catalogue, không giá extra. headcount bắt buộc theo headcountLimits với perPerson, optional 1–100 nếu null, không gửi với fixed.
> - Ngày/giờ là mong muốn, ghép ISO +07:00 đúng contract, không cấm hôm nay/quá khứ hoặc giới hạn giờ tự đặt. Bỏ đại diện, tạm tính, tối thiểu 20 và danh sách loại chụp hard-code của prototype. Có thể hiện giá tham khảo đúng fixed/perPerson, không tính giá chốt/giữ slot.
> - Lời nhắn bắt buộc theo contract, có label/hint rõ; sau lần submit đầu validate từng field, giữ dữ liệu khi lỗi. details.fields.text hiện cạnh ô lời nhắn; request.* cạnh control tương ứng; conversationId hoặc lỗi không có control phù hợp ở thông báo chung. aria-describedby, focus lỗi hợp lý, disabled và guard chống gửi đôi.
> - Gói từ query không còn trong catalogue: thông báo rõ, cho chọn lại hoặc Chưa chọn gói; không âm thầm gửi ID sai. Gói bị gỡ khi submit thì xử lý 400 field và cho tải lại catalogue.
> - Thành công chuyển /chat?conversationId=<id response>, hiển thị response thật, xử lý mode empty trả messages=[] trung thực; không tự thêm message giả để che empty.
>
> Component form: Field/Select của PR #17/#22 chưa có trên base. Không tự merge/cherry-pick hay tạo bản trùng dùng chung. Lượt này được dùng markup .field có label cho input/textarea, checkbox cho extras và nhóm radio có fieldset/legend cho danh sách gói nhỏ từ catalogue, chỉ trong F3; không dùng bare select trái quy ước §9. Nếu component chính thức đã được tích hợp vào nhánh thực tế thì dùng nó sau khi đọc API. CSS mới đặt trong components/customer/customer.css với scope riêng, không đổi tokens/styles dùng chung/AsyncView. Phần cần shared mới hoặc thay code đồng đội ngoài phạm vi thì báo cụ thể, tiếp tục phần độc lập.
>
> CTA:
> - K3 thêm Gửi yêu cầu đặt lịch tới /yeu-cau?packageId=… và Chat với studio tới /chat. Nhãn chat dùng chung, không hứa mang ngữ cảnh gói khi URL chưa mang ngữ cảnh. Form giữ packageId qua next.
> - Header/footer thêm Tin nhắn cho customer; không thêm đăng ký/lịch chụp/thông báo chưa có route.
> - ChatSection giữ lời chào giới thiệu tĩnh, đổi CTA sang Chat với studio cho khách hoặc người chưa đăng nhập; vai trò khác giữ đường xem gói. Không dựng hội thoại giả. Testimonials band nối /chat phù hợp role.
> - Hero và Yearbook giữ CTA hiện tại. Giữ đầy đủ hiệu ứng F1, không đường dọc Gallery, không hàng hướng dẫn/nút Thả lại, polaroid khung trắng và hành vi quay lại danh sách. Đăng ký tiếp tục chờ F2.
>
> Phạm vi file dự kiến: client API conversations, pages/customer/ChatPage.jsx và BookingRequestPage.jsx, components/customer và CSS riêng, App.jsx, PublicHeader/PublicFooter/PublicLayout nếu cần, ChatSection/Testimonials/PackageDetailPage cho CTA. Không sửa mock/seed/contract, dependency/lockfile, CI, export hoặc logic Admin. Không thêm runner/dependency. Nếu API thật trái contract thì báo bằng request/response, không tự sửa server trong task màn.
>
> Kiểm và bàn giao:
> - npm run check, npm test, build client, git diff --check; đọc diff docs/api mock để xác nhận không đổi ngoài phạm vi.
> - Mock riêng cho kiểm, không dùng instance đang demo làm seed sạch. Linh gửi text/request → Thảo đọc/trả lời → Linh Tải tin mới thấy response không reload. BookingRequest từ thread có booking đi đúng ID server trả. Thread Hoàn thành có thể kiểm bằng harness riêng theo test hiện có, không sửa seed chính; ghi rõ đây là fixture kiểm, chưa phải luồng Nhận ảnh thật.
> - normal/slow/error/empty, Retry; field errors và giữ draft, gửi đôi, đổi A→B khi GET/POST đang chờ, quay lại thread lấy tin mới; ownership/wrong role/401; direct/reload/Back, next; không giữ dữ liệu sau đổi tài khoản.
> - 360/768/1280: mobile list/workspace, header sau thêm Tin nhắn, form radio/checkbox/tên dài không tràn. Keyboard/touch giả lập, focus, landmarks/h1/heading/alt/label, body >=16px, tap >=44px, contrast. W3C HTML render và axe nếu công cụ sẵn có; ghi rõ giới hạn, không kết luận WCAG đầy đủ từ axe 0. Chặn mạng ngoài vẫn dùng mock/local asset. Hồi quy F1 return-position, footer Retry, menu và Admin.
> - Cập nhật FRONTEND routes/walkthrough/Not done, screenshots/chat-* và yeu-cau-* ở ba chiều rộng, checks/validator-f3.txt và AI-LOG đúng tool/model thực tế, dẫn prompt, diff và kiểm tự chạy/chưa chạy. Không ghi hoạt động Codex hoặc hash tương lai, không đánh dấu F3/WG-16 hoàn tất nếu chưa kiểm.
> - Cuối lượt báo diff theo phần API helper/chat/form/shell-CTA/hồ sơ để tôi tự chia commit, khác prototype và lý do, phụ thuộc còn thiếu, lệnh/URL để tôi review. Dừng chỉ tiến trình bạn tạo. Không chạy hai assistant cùng sửa repo.


### 2026-11-28 — Hằng — Fix F3 late responses and match the prototype hero text

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoints `9cfce05`, `65e1236` and `e81d9f1`.

> Sửa các lỗi review F3 và hai chi tiết hero tôi đã chốt trên hang/f3-customer-chat, sau checkpoint API 9cfce05, màn 65e1236, hồ sơ e81d9f1. Kiểm AGENTS.md, branch/HEAD/working tree thực tế; giữ client/dist/ chưa track. Không stage, commit, push, merge, stash/reset hoặc tạo/chuyển nhánh/worktree. Prompt đã có trong brief, không ghi trùng. Tôi tự review và commit. F1 đã nằm trong lịch sử nhánh F3 nên sửa hero tại đây, không tự quay về nhánh F1.
>
> 1. Race GET/POST khi server chuyển tin sang thread khác:
> Đọc ChatPage.send/live.current.apply và ThreadWorkspace.load/registerLive. Tình huống: gửi text từ thread A đã Hoàn thành, POST còn chờ → người dùng mở thread B đang nhận GET → server định tuyến POST vào B → POST response được live.apply vào B trước → GET B cũ trả sau vẫn setState bằng snapshot chưa có tin vừa gửi. busy.current không đánh dấu initial GET và load chỉ kiểm alive nên không loại response cũ khi live.apply thay dữ liệu. Có thể tái hiện bằng snapshot GET B chụp trước lúc tin được lưu, giữ response rồi thả sau POST.
> Tái hiện trước khi sửa, rồi điều phối phiên bản/request của workspace để mọi nguồn cập nhật (initial GET, Retry, Tải tin mới, gửi tại chỗ, response POST từ workspace khác) không ghi đè dữ liệu mới bằng response cũ. Không chỉ khóa composer hoặc che message ở render. Phải kiểm cả hai thứ tự GET trước POST và POST trước GET; nếu đang refresh thì có chính sách rõ, không âm thầm bỏ mất response mới. Cập nhật summary/list nhất quán, không thêm GET trùng để giải quyết bằng may rủi; không dựng tin nhắn giả ngoài response API. Giữ không polling và revalidate khi mở lại thread.
>
> 2. Response muộn sau khi rời form hoặc đổi phiên:
> BookingRequestPage.handleSubmit hiện luôn handOff rồi navigate sau await. Gửi yêu cầu với response trì hoãn → rời /yeu-cau sang /goi hoặc thread khác → response trả về kéo người dùng sang chat. Nếu đăng xuất/đổi tài khoản lúc request đang chờ, callback cũng có thể handoff/điều hướng từ phiên cũ.
> Tái hiện và sửa để response chỉ điều hướng/thông báo/ghi state cho đúng trang, đúng ngữ cảnh gửi và đúng phiên còn hiện hành. Rời trang hoặc đổi phiên thì không kéo người dùng về, không lộ/đưa response người trước vào trang người sau, không để một lần đăng nhập lại cùng user vô tình kích hoạt callback phiên cũ. Nếu POST đã được server nhận thì không giả vờ hủy nghiệp vụ; khi mở lại phải đọc trạng thái thật. Giữ draft lúc lỗi và chống gửi đôi.
> Rà cùng rủi ro trong ChatPage.send/sendNew và handoff memory: rời chat/đăng xuất khi POST text còn chờ không được điều hướng trở lại hay prime dữ liệu phiên cũ. Chỉ sửa những nhánh cùng nguyên nhân, không viết lại auth của Vy. Với query thay đổi trong cùng component form, response phải gắn với lần gửi/ngữ cảnh gốc; không dùng alive boolean đơn giản nếu nó cho callback cũ sống lại sau mount/effect kế tiếp.
>
> 3. Hero trang chủ: prototype trên desktop có đúng ba dòng “Lưu lại ngày” / “ra trường” italic / “theo cách của bạn”. Hiện chữ “bạn” bị rớt riêng thành dòng thứ tư. Đối chiếu HomeHero/MaskHeading/catalogue.css với ServicesPage và CSS/component của ../figma-make-full-20261128/ ở cùng viewport/font thực tế; chỉnh độ rộng khối chữ/cỡ chữ responsive vừa đủ để dòng cuối liền trên desktop tương ứng prototype. Giữ font Playfair local, italic và chuyển động; không ép nowrap toàn bộ trên mobile gây tràn, không overflow hidden trên wrapper trang để che. Kiểm 360/768/1280 và desktop rộng như ảnh review; mobile được xuống dòng phù hợp. Báo số dòng trước/sau khi font tải xong, không lấy ảnh chụp ở hai viewport khác nhau làm bằng chứng khớp.
>
> 4. Đổi nguyên văn đoạn mô tả nhỏ bên dưới hero thành:
> “Kỷ yếu lớp, tốt nghiệp, chân dung CV — tư vấn ngay trên web, chốt lịch rõ ràng, chọn ảnh trong tài khoản của bạn.”
> Đây là câu tôi chủ động chốt, gồm dấu em dash, thay câu hiện dùng dấu hai chấm và “xem gói và giá”. Giữ nguyên dấu câu và nội dung này dù quy ước cũ tránh dấu nối; ghi quyết định thực tế này trong AI-LOG của lượt sửa. Không tự thay CTA Hero/Yearbook, không đổi yêu cầu Đăng ký đang chờ Vy.
>
> Phạm vi: ChatPage, ThreadWorkspace, BookingRequestPage, chatHandoff và helper F3 liên quan nếu cần; HomeHero/catalogue.css/heading liên quan chỉ để sửa hai mục hero. Giữ thiết kế chat/form, payload/routing theo contract, field validation, draft và guards; không triển khai F6 proposal-answers, gallery, payment hoặc store. Không sửa mock/seed/docs/api, dependency/lockfile, CI, export, logic Admin/auth của đồng đội; nếu cần thay shared component cho hero thì kiểm mọi nơi sử dụng và chỉ sửa nhỏ nhất. Không chạy assistant thứ hai cùng sửa repo.
>
> Kiểm và bàn giao:
> - npm run check, npm test, build client, git diff --check. Không bỏ assertion/ví dụ hoặc chỉnh checker/CI để xanh.
> - Browser preview + mock riêng: điều khiển response tái hiện rõ hai lỗi trước/sau; bảo đảm dữ liệu GET cũ và POST mới thật sự khác nhau. Thread Hoàn thành dùng fixture kiểm riêng giống test hiện có, không sửa seed chính và không nói là luồng Nhận ảnh thật.
> - Race: A→B khi GET/POST chờ, POST đích B tới trước GET cũ, refresh B đang chờ; draft mới gõ trong khi gửi vẫn giữ, gửi đôi chỉ một POST, không GET trùng sau POST; lỗi/Retry và normal/slow/error/empty trung thực.
> - Gửi request/text rồi rời trang, Back/Forward, đổi query, đăng xuất/đăng nhập khác user và đăng nhập lại cùng user khi response còn chờ; màn hiện tại không bị kéo đi, response cũ không prime phiên mới.
> - Hồi quy Linh gửi → Thảo đọc/trả lời → Linh Tải tin mới; form fixed/perPerson/null và lỗi theo field; next/wrong role, footer Retry, menu/header 768px, F1 quay lại danh sách gói và hiệu ứng Gallery/FacesGrid/polaroid.
> - Hero 360/768/1280 và desktop rộng: ba dòng desktop, không tràn ngang, mô tả đúng nguyên văn; autoplay/dots/parallax/zoom, focus-only pause và reduced-motion vẫn đúng. Kiểm bàn phím/touch giả lập phù hợp, axe/W3C phần bị đổi nếu công cụ sẵn có; ghi rõ tự kiểm/chưa kiểm và giới hạn.
> Cập nhật FRONTEND/README asset đúng phần thay đổi, screenshot/check artifact liên quan và AI-LOG công việc thực tế của bạn, tool/model thực tế, dẫn prompt, lỗi đã tái hiện và cách kiểm. Giữ kết quả lịch sử và ghi đính chính nếu phát hiện phép kiểm trước thiếu ca; không bịa hash, không ghi hoạt động Codex. Cuối lượt báo diff theo phần sửa F3, hero và hồ sơ để tôi chia checkpoint, kết quả trước/sau, phần chưa kiểm, lệnh/URL mở review. Chưa đánh dấu F3/WG-16 hoàn tất. Dừng chỉ tiến trình bạn tạo.
### 2026-11-28 — Hằng — Survey customer photo selection and delivery

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoint `88b1c42`. F3 review is deferred while F9 is surveyed.

> Chuyển ưu tiên sang WG-16 F9: chọn ảnh và nhận ảnh. Lượt này chỉ khảo sát và đề xuất phương án, chưa triển khai mock hoặc giao diện. Tôi review F3 sau; không sửa chat, hero hoặc coi F3 đã hoàn tất. Đọc AGENTS.md; kiểm branch/HEAD/working tree thực tế. Mốc chuẩn bị là hang/f3-customer-chat tại 88b1c42; client/dist/ chưa track. Không stage/commit/push/merge, stash/reset, tạo/chuyển nhánh hoặc worktree. Tôi tự làm Git. Prompt đã có trong brief, không ghi trùng.
>
> Đọc đầy đủ phần liên quan trong ../figma-make-full-20261128/src/pages/customer/ChoosePhotosPage.tsx, ReceivePhotosPage.tsx, BookingDetailPage.tsx, PaymentPage.tsx và component/layout/style/data được import. Đối chiếu App, PublicLayout, RequireRole, API client, AsyncView/useApi và cách bảo vệ ảnh riêng tư. Giữ React/plain CSS và font/token hiện có; không bê dữ liệu giả, timer, store, dependency hoặc giới hạn 30 ảnh cố định của prototype vào app.
>
> Đọc docs/api/gallery.md, staff-jobs.md, payments.md, bookings-admin.md, conversations-admin.md, auth.md, README; PO-DECISIONS và phân công mới nhất. Đối chiếu mock/server.mjs, previews.mjs, payment-rules.mjs, booking/proposal/staff handlers, seed/loader và test. Báo bảng contract → handler/store/seed → client cho GET gallery, PUT selection, POST receive và GET byte preview; ghi rõ đã có/chưa có, không suy ra endpoint đã chạy chỉ vì có contract hoặc helper.
>
> Phụ thuộc cần kiểm chứng:
> - editedPhotos phải đi từ catalogue vào proposal snapshot rồi booking snapshot, gồm booking lịch sử; gallery không lấy giới hạn từ catalogue hiện tại và không tự fallback khi thiếu snapshot. Xác minh nhánh/SHA bàn giao thực tế của Yến và cách xử lý booking thiếu field đã được chốt hay chưa.
> - readyForRemaining là helper chung của Vy; kiểm việc chuyển photosChosen sang hasSavedSelection, nơi khóa lựa chọn lúc payment thành công, quyền upload/đổi trạng thái shoot trong lúc pending. Không viết điều kiện thanh toán thứ hai.
> - Kiểm GS-1020 có 12 preview, giới hạn 10, chưa lưu lựa chọn; GS-1022 đã trả 70% phải có lựa chọn seed thật và khóa đúng. Đối chiếu dữ liệu thực tế, không đổi seed/ownership để khớp dự kiến hoặc chiếm mã GS-1024.
> - Tôi đã quyết định để Yến làm phần phối hợp rồi bàn giao Vy ở Issue #24. Lượt này chỉ đọc tình trạng, không nhận làm thay, không đăng comment, nhắn đồng đội hay mở PR. Tại lúc chuẩn bị, Issue #24 chưa có comment và PR #16 vẫn mở ở bbd5445; đây không phải bằng chứng code đã tích hợp. Nếu có quyền truy cập, kiểm read-only trạng thái remote mới nhất, ghi SHA và nội dung liên quan; nếu không thì nói rõ chỉ kiểm local/cache. Không tự fetch/merge hay sửa ref.
>
> Đề xuất UI/API cụ thể cho hai route /lich-chup/:code/chon-anh và /lich-chup/:code/nhan-anh (route dự kiến, phải đối chiếu quy ước F7 của Vy):
> 1. Map từng khối prototype sang field API; shell/header, đường đi từ chi tiết booking của Vy, customer guard/next, direct/reload, code sai, 403/404 và booking hủy/hoàn thành. Liệt kê phần thiếu route của Vy để chờ tích hợp, không tạo link giả hoặc sửa màn đồng đội.
> 2. Grid ảnh và xem lớn: ảnh private lấy qua API với bearer bằng cách nào, loading/error/retry riêng ảnh, thu hồi object URL, tránh request lặp và rò ảnh khi đổi booking/user/đăng xuất. Keyboard, checkbox/label, dialog/focus và thao tác mobile.
> 3. Tách lựa chọn đang chỉnh khỏi bản đã lưu; giới hạn từ photoLimit, đếm ảnh, validation theo field, giữ draft khi save lỗi, chống gửi đôi. Sau save dùng gallery response; reload đọc lại bản lưu. Báo phương án khi đổi booking, GET cũ tới sau PUT, save còn chờ khi rời trang hoặc đổi phiên. Không áp dụng quy tắc số ảnh/tin chỉ tăng để bác bỏ dữ liệu mới sau restart mock hoặc empty mode.
> 4. Thanh toán 70% dùng flow/API của Vy và cờ/notice của gallery, không dựng payment UI mới hay tự đánh dấu đã trả. Nêu xử lý draft chưa lưu, payment pending/thất bại/hết hạn/thành công, quay về gallery, cập nhật khóa selection từ server; phân biệt chưa lưu với đã lưu rồi sửa draft.
> 5. Nhận ảnh: hiển thị editStatus, finalFileUrl và canReceive/receiveNotice; POST receive chỉ khi đúng điều kiện contract, cập nhật từ response. Phân biệt mở/tải link với xác nhận nhận; đối chiếu tác động booking và conversation Hoàn thành. Không tự tạo final link hoặc thành công giả.
>
> Báo phương án triển khai theo thứ tự contract đã chốt → mock + test → UI + kiểm; tách phần độc lập khỏi phần chờ Yến/Vy. Nêu file dự kiến, test quyền/ownership, giới hạn 1/N/N+1, trùng/ảnh ngoài booking, khóa sau trả đủ, nhận sai điều kiện, restart, normal/slow/error/empty và hồi quy payment/staff/Admin. Khi triển khai màn phải kiểm 360/768/1280, direct/reload, keyboard/focus, W3C HTML render và ảnh offline; đây là kế hoạch, không ghi như đã pass.
>
> Kiểm nhánh hang/f9-gallery đã tồn tại chưa và đề xuất base SHA/PR phụ thuộc từ lịch sử thực tế; phân biệt main local, origin/main cache và remote thật. Không mặc định main đã có store hoặc tự tạo nhánh. Có thể kiểm endpoint hiện có trên mock riêng nếu cần, không sửa code/seed và không dùng instance người dùng đang demo. Chỉ dừng tiến trình tự tạo.
>
> Chỉ thêm entry AI-LOG cho khảo sát thực tế, tool/model thật, dẫn prompt và nguồn/SHA đã đọc, kiểm đã chạy/chưa chạy; không ghi hoạt động Codex. Không sửa client/mock/seed/contract, brief, dependency/lockfile, screenshot hoặc tài liệu đồng đội. Chạy npm run check và git diff --check sau ghi log. Cuối lượt báo map UI/API, khoảng trống/phụ thuộc có bằng chứng, phần có thể bắt đầu ngay, nhánh đề xuất và diff AI-LOG. Tôi review kết quả rồi chốt brief triển khai; chưa đánh dấu F9/WG-16 hoàn tất.

### 2026-11-28 — Hằng — Port the F9 prototype presentation components

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after survey checkpoint `cd1c784`.

> Tôi chốt chuyển giao diện F9 từ prototype Figma sang dự án trước, trong lúc chờ API và dữ liệu dùng chung. Triển khai các component trình bày thật bằng React/CSS, không khảo sát lại toàn bộ và không tự nhận triển khai backend thay Yến/Vy. Đọc AGENTS.md, entry khảo sát F9 ở brief/AI-LOG, kiểm branch/HEAD/status. Checkpoint đã kiểm là hang/f3-customer-chat tại cd1c784; tôi tự tạo/chuyển nhánh hang/f9-gallery từ checkpoint có brief này trước khi gửi bạn. Nếu nhánh thực tế khác thì báo rõ. Không stage/commit/push/merge, fetch, stash/reset hoặc tạo/chuyển nhánh/worktree. Giữ client/dist/ chưa track.
>
> Đọc đầy đủ ../figma-make-full-20261128/src/pages/customer/ChoosePhotosPage.tsx và ReceivePhotosPage.tsx cùng component, CSS, asset, layout được import; đối chiếu BookingDetailPage/PaymentPage chỉ để hiểu ngữ cảnh. Chuyển thiết kế từ bản full này: bố cục, thứ bậc chữ, màu, khoảng cách, thẻ ảnh, bộ lọc/chế độ xem, vùng đếm/chọn/lưu/thanh toán, tiến trình nhận ảnh và vùng link cuối. Giữ cảm giác thị giác của prototype, kể cả cách xem ảnh dạng lưới/xòe và chuyển động nếu có thể chuyển bằng React/CSS thuần; không tự thay bằng thiết kế tối giản khác. Chụp so sánh ở cùng viewport. Sai khác bắt buộc do contract/accessibility phải liệt kê rõ. Không bê Tailwind, router, dependency, font mạng hoặc store giả của export vào app. Dùng font local, token và nền phong cách .cu hiện có; CSS riêng của F9 được scope, tránh đổi F1/F3 hoặc màn đồng đội.
>
> Ranh giới lượt này là component nhận props/callback, chưa nối thành màn nghiệp vụ. Dự kiến đặt ở client/src/components/customer/gallery/ với stylesheet riêng; chọn tên/file theo cấu trúc thực tế. Hai view chọn ảnh và nhận ảnh phải tái sử dụng được khi có page container sau này. Không thêm route F9 vào App, CTA vào màn booking, client API gallery hoặc request gọi ba endpoint chưa có handler. Không đưa fixture, booking mẫu, ảnh riêng tư hay công tắc demo vào production component. Không tạo route preview/demo trong app nộp bài. props do container tương lai cung cấp; thiếu dữ liệu thì trạng thái loading/empty/unavailable rõ ràng, không fallback số ảnh/giá/trạng thái/link từ prototype. Không tự giả lập lưu, trả tiền, nhận ảnh hoặc chuyển booking Hoàn thành.
>
> Chọn ảnh: component nhận gallery theo docs/api/gallery.md, draft photoIds, trạng thái đang lưu/lỗi và callback thay đổi/lưu/thanh toán. Giới hạn từ photoLimit; dùng photoId thay chỉ số ảnh. Tách draft và bản đã lưu, hiện số ảnh chọn và thay đổi chưa lưu. Khóa thao tác thay đổi lựa chọn trong lúc lưu để response sau này không xóa draft mới; khóa theo trạng thái booking và selection.locked, kèm lý do. Có trạng thái vượt giới hạn, lỗi field/422, lưu thất bại giữ draft; không tự gọi saveSelection hoặc ghi localStorage. Chưa có callback nghiệp vụ thì không để nút báo thành công. Nút thanh toán phản ánh canPayRemaining/notice và draft chưa lưu; integration sau này dùng POST /api/payments với cả bookingCode và type remaining, theo flow Vy, không dựng payment flow thứ hai.
>
> Ảnh: component nhận trạng thái ảnh và object URL từ bên ngoài, cùng callback Retry; không gán trực tiếp preview.url vào img vì endpoint cần bearer, không đưa token lên URL. Chưa viết transport/cache ảnh trong lượt này. Có giao diện đang tải, ảnh lỗi và thử lại riêng từng ảnh, ảnh lớn, checkbox/label, lọc Tất cả/Đã chọn và đếm đúng. Container tích hợp sau chịu trách nhiệm fetch bearer, hủy request và revokeObjectURL theo booking/phiên đăng nhập. Preview test có thể cấp object URL thật từ fixture riêng qua harness; không đóng gói private preview thành asset public.
>
> Nhận ảnh: hiển thị editStatus, trạng thái booking, finalFileUrl, canReceive/receiveNotice và trạng thái submit qua props. Tiến trình chỉ suy ra từ field có trong contract; bỏ số ảnh đã chỉnh, ngày dự kiến và phần trăm giả. Phân biệt mở link cuối với callback xác nhận nhận ảnh, không thay status tại client khi bấm. Không chuyển phần đánh giá F11 hoặc store/timer/preset ?state= của prototype. Chuyển động trang trí nếu giữ phải có reduced-motion, không dùng hiệu ứng làm bằng chứng nghiệp vụ thành công.
>
> Ngữ nghĩa/accessibility: heading levels phù hợp một h1 khi lắp page, chữ cần đọc >=16px, target >=44px, tương phản >=4.5:1; 360/768/1280 không tràn ngang, không che overflow wrapper để giấu lỗi. Checkbox thật có label; nút xem ảnh riêng, không lồng button vào label hoặc input tương tác khác. Loading/error/empty theo cách dùng AsyncView hiện có; thông báo khóa/lỗi gắn aria-describedby. Phím Tab/Esc/mũi tên, focus trả đúng chỗ và touch phải hoạt động. Modal của PR #22 chưa có trong nhánh hiện tại: kiểm component dùng lại hợp lệ có sẵn trước, không import file từ ref chưa tích hợp hoặc sao chép một Modal shared thứ hai. Nếu chưa có cách xem lớn dùng lại phù hợp thì giữ component ảnh lớn inline ở lượt này, ghi rõ dialog chờ tích hợp. Không tự sửa shared API/auth/token/style hoặc phần Vy/Yến.
>
> Để tôi review hình thức ngay, tạo harness preview cô lập ngoài repo tại ../PA-3/f9-ui-preview/, dùng component thật vừa viết với fixture tổng hợp chỉ cho kiểm giao diện. Dùng tooling đã cài, không thêm dependency/lockfile hoặc chỉnh Vite config/App để phục vụ harness. Harness không phải màn F9 tích hợp; hiện nhãn bên ngoài component rằng đây là preview giao diện với dữ liệu kiểm thử. Không dùng instance preview/mock tôi đang chạy và chỉ dừng tiến trình bạn tự tạo; bàn giao lệnh chạy/URL preview để tôi mở lại. Fixture chỉ ở harness: loading, error/Retry, empty, có ảnh, có draft, đang lưu, lỗi lưu, trả đủ/khóa, đang chỉnh, có link và hoàn thành. Nếu tooling hiện tại không hỗ trợ harness an toàn thì báo giới hạn và bàn giao component, không tạo demo route trong app để lách.
>
> Kiểm npm run check, npm test, build client và git diff --check. Dùng harness đo/chụp 360/768/1280 và so prototype cùng kích thước, keyboard/touch, reduced-motion, các trạng thái trên. Kiểm axe/W3C HTML render khi công cụ sẵn có, ghi kết quả thật và giới hạn; dữ liệu fixture không chứng minh API, quyền ảnh, race hay payment đã pass. Không ghi direct/reload route F9, bốn mock mode hoặc luồng nghiệp vụ đã đạt khi chưa tích hợp. Không thêm test chỉ soi lại markup; ưu tiên kiểm trực quan và tương tác có bằng chứng.
>
> Chỉ cập nhật AI-LOG cho công việc Claude thực tế (tool/model thật, dẫn prompt, file, kiểm và phần chờ); FRONTEND ghi gọn component đã chuyển và chưa có route/API nếu cần. Không sửa brief, contract/mock/seed, payment/auth/Admin, dependency/lockfile, CI, prototype hoặc xử lý Issue #24. Không sửa F3. Cuối lượt báo file/diff theo component, CSS, hồ sơ; preview URL/lệnh, ảnh so sánh, khác biệt với Figma, kiểm đã chạy/chưa chạy và chỗ nối API sau. Chưa đánh dấu F9/WG-16 hoàn tất. Tôi tự review và chia commit; không bịa hash tương lai hoặc ghi hoạt động Codex vào hồ sơ.

### 2026-11-28 — Hằng — Refine F9 photo interactions and delivery states

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after component checkpoint `7669686` and records checkpoint `ef1b219`.

> Trong lúc tôi chỉnh prototype chat để duyệt lại bố cục, sửa ba điểm F9 dưới đây trên hang/f9-gallery. Đọc AGENTS.md, kiểm HEAD/status thực tế; mốc chuẩn bị ef1b219. Không sửa F3, không khảo sát lại toàn bộ F9. Tôi tự stage/commit/push/tạo hoặc chuyển nhánh; không thực hiện Git mutation, fetch, stash/reset hoặc mở PR. Giữ client/dist/ chưa track. Prompt đã có trong brief, không ghi trùng.
>
> 1. Chế độ Từng ảnh: nhấp/chạm trực tiếp ảnh trên cùng phải chọn hoặc bỏ chọn như ChoosePhotosPage.tsx trong ../figma-make-full-20261128/. PhotoStack hiện chỉ cho chọn bằng checkbox phía dưới. Giữ checkbox/nút chọn phía dưới cho bàn phím và đồng bộ một nguồn draft: mỗi nhấp chỉ đổi một lần, vòng tròn/dấu chọn/bộ đếm/lưới cùng cập nhật. Dùng semantics phù hợp, không thêm div onClick hoặc lồng control tương tác. Phân biệt click/tap với drag/swipe bằng độ dịch chuyển trong cả gesture; kéo rồi quay về gần điểm đầu vẫn không được vô tình chọn. Pointer cancel/lost capture không chọn và không coi là swipe hoàn tất. Chặn click phát sinh sau drag; chỉ xử lý primary pointer, không để multi-touch gây chọn nhầm. Ảnh phía sau chỉ trang trí. Đang lưu, đã trả đủ, booking không cho sửa hoặc thiếu photoLimit thì không đổi lựa chọn; vẫn xem/chuyển ảnh được. Giữ giới hạn ảnh và báo lỗi, filter Đã chọn, mũi tên, Esc/focus, reduced-motion. Kiểm bỏ chọn ảnh cuối trong filter Đã chọn, đổi ảnh khi animation còn chờ và vuốt thật bằng touch giả lập; không chỉ kiểm mouse drag.
>
> 2. K12: galleryModel.receiveStage đang gom mọi booking trả đủ nhưng chưa có finalFileUrl vào editing, ReceivePhotosView luôn ghi “Studio đang chỉnh ảnh”. Phải phản ánh editStatus: Chưa bắt đầu → chờ studio chỉnh ảnh; Đang làm → đang chỉnh; Hoàn thành nhưng chưa có link → đã chỉnh xong, chờ link cuối. editStatus null không được nói đang chỉnh. Thanh tiến trình và nội dung phải nhất quán, không đánh dấu công đoạn đã xong chỉ vì trả đủ. Hiện receiveNotice từ server khi chưa thể nhận ảnh. Giữ các trạng thái chưa trả, hủy, có link, đã nhận; nhận ảnh vẫn chỉ callback và chỉ cập nhật thành công từ props server. Không tạo số ảnh đã chỉnh, ngày dự kiến hoặc phần trăm giả. Bổ sung fixture ba trạng thái chỉnh cùng ca null; tái hiện trước/sau bằng component thật trong harness.
>
> 3. PreviewFrame: kiểm và xử lý trường hợp image.status ready có object URL nhưng img giải mã/tải thất bại. Hiện thông báo và Thử lại cho đúng ảnh trong cả lưới và stack; giữ selection. Retry gọi callback container, không tự fetch/token/cache trong view. Lỗi gắn với đúng photoId/src hiện tại; src mới hoặc đổi ảnh có thể hồi phục, lỗi/load muộn của src cũ không đánh hỏng ảnh mới. Không tự retry vô hạn hoặc lặp callback khi render/remount. Cấp blob ảnh hỏng có chủ đích trong harness rồi thay bằng blob hợp lệ để kiểm đường lỗi/retry; giữ ảnh lỗi do transport đang có. Không rò object URL trong harness.
>
> Phạm vi: component/helper/CSS F9 liên quan, harness ../PA-3/f9-ui-preview/, hồ sơ FRONTEND và AI-LOG đúng phần thực tế. Giữ bố cục đã chuyển, chưa nối App/route/API/mock/seed/contract/thanh toán. Không sửa shared component, phần Vy/Yến, dependency/lockfile, CI hoặc export Figma; Issue #24 vẫn theo phân công đã chốt. Harness chỉ dùng fixture tổng hợp, không chứng minh luồng nghiệp vụ. Dùng instance riêng khi kiểm tự động, không dừng preview người dùng đang review; chỉ dừng tiến trình tự tạo.
>
> Chạy npm run check, npm test, build client, build harness và git diff --check. Browser kiểm 360/768/1280: nhấp/tap chọn và bỏ chọn đúng một lần; drag/swipe/cancel không đổi lựa chọn; bàn phím, focus, khóa/đang lưu/giới hạn, filter; các trạng thái K12 và ảnh decode lỗi/retry. Kiểm axe/W3C phần đổi khi công cụ có sẵn; phân biệt kiểm tự chạy với chưa kiểm. Cập nhật bằng chứng harness và AI-LOG tool/model thực tế, dẫn prompt, lỗi trước/sau; không ghi hoạt động Codex hoặc hash tương lai. FRONTEND đính chính việc trước đây chỉ chọn bằng checkbox dưới stack. Báo diff theo phần code/hồ sơ, kiểm đã chạy/chưa chạy, URL/lệnh mở review. Chưa đánh dấu F9 hoàn tất.

### 2026-11-28 — Hằng — Match the prototype photo stack controls

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after checkpoints `fd92ae7` and `2aeab07`.

> Chốt chỉnh F9 thêm đúng phần điều khiển dưới ảnh ở chế độ Từng ảnh cho giống prototype, rồi dừng lượt chỉnh giao diện này. Đọc AGENTS.md, kiểm branch/HEAD/status; mốc hiện tại hang/f9-gallery tại 2aeab07. Đối chiếu SwipeStack trong ../figma-make-full-20261128/src/pages/customer/ChoosePhotosPage.tsx và ảnh review: hai nút mũi tên hai bên, nút giữa gọn, dòng số ảnh rồi một câu hướng dẫn bên dưới.
>
> Nút giữa chưa chọn ghi “Chọn ảnh”, đã chọn ghi “Bỏ chọn”; giữ kiểu filled/outline theo prototype. Bỏ vòng tròn checkbox và số ảnh khỏi phần nhìn thấy của nút. Giữ checkbox thật, liên kết label trên ảnh và thao tác bàn phím đang hoạt động; có thể ẩn checkbox bằng cách visually hidden hợp lệ, không display:none, và giữ focus indicator rõ trên control nhìn thấy. Accessible name vẫn nhận diện được ảnh đang chọn. Căn kích thước/khoảng cách/bo góc theo prototype bằng token, target >=44px. Giữ dòng “Ảnh 004 (4/36)” với số thực tế từ dữ liệu, không dùng cố định 120. Hướng dẫn nguyên văn: “Kéo ảnh sang bên hoặc dùng phím mũi tên để xem ảnh tiếp. Chạm vào ảnh để chọn.” Không hiện thêm câu Esc thành dòng riêng; Esc vẫn hoạt động. Trạng thái khóa chỉ hướng dẫn xem/chuyển ảnh, không mời chọn khi không được phép. Mobile được xuống dòng tự nhiên, không ép nowrap hoặc che tràn để giống ảnh desktop.
>
> Phạm vi PhotoStack.jsx và CSS F9 liên quan, hồ sơ Claude thực tế; không mở rộng các phần khác. Giữ nhấp/chạm ảnh chọn/bỏ chọn đúng một lần, phân biệt drag/swipe/cancel/multi-touch, giới hạn, trạng thái đang lưu/khóa, filter và focus/keyboard/reduced-motion vừa sửa. Không đổi K12, ảnh lỗi, API/mock/seed/contract/App, F3, shared component, dependency/lockfile, CI hoặc prototype. Lỗi focus của lưới Đã chọn đã ghi nhận vẫn để lượt hoàn thiện F9 sau. Không stage/commit/push/chuyển nhánh hoặc thao tác Git mutation; giữ client/dist/ chưa track.
>
> Làm xong trọn phần này rồi kiểm một lượt: npm run check, git diff --check, build client và harness; browser 360/768/1280 so phần điều khiển với prototype, nhấp ảnh và control giữa, Tab/Space, focus, kéo không chọn, đang lưu/khóa, Esc về lưới. Chỉ kiểm accessibility/HTML phần đổi nếu công cụ sẵn có; không lặp toàn bộ ma trận fixture/K12/ảnh lỗi hoặc full browser audit sau mỗi chỉnh CSS nhỏ. Nếu sửa tiếp sau kiểm thì chạy lại phần bị tác động và gate cuối trước bàn giao, tuân thủ check trước commit. Không thêm test soi markup. Dùng harness fixture ngoài repo, không dừng preview của tôi, chỉ dừng tiến trình tự tạo. Ghi AI-LOG tool/model và kiểm thực tế; FRONTEND chỉ sửa nếu mô tả hiện tại không còn đúng. Báo diff, ảnh trước/sau và lệnh/URL review. Chưa đánh dấu luồng F9 hoàn tất.

### 2026-11-29 — Hằng — Connect the F9 presentation views to the gallery API

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared on `hang/f9-gallery` at `80ae982`.

> Tôi chuyển sang nối F9 thật với API vừa hoàn thành. Giữ thiết kế ChoosePhotosView/ReceivePhotosView và tương tác đã chốt theo prototype full; không thiết kế lại, không lấy fixture từ harness vào production. Đọc AGENTS.md, contract gallery/payments, view props, API/auth/router hiện có và FRONTEND. Kiểm branch/HEAD/status; client/dist/ giữ nguyên. Không chạy thêm agent.
>
> Trước tiên tích hợp checkpoint hang/customer-staff-mock b0d7673 (contract 68fe5de, handler 6bc5734, test c0ed807, đã có helper #29 qua 442a640). Xác minh SHA/ancestry và các commit mới thực tế, không lấy một bản mock cũ hoặc chép đè UI bằng toàn bộ nhánh khác. Riêng tích hợp nền, tôi cho phép fetch, merge bằng merge commit, giải conflict, stage đúng file và commit sau check/test đạt; không đổi nhánh, stash/reset/rebase/amend, push hoặc mở PR. Giữ UI F9 và lịch sử brief/AI-LOG hai phía, các thay đổi catalogue/chat đang có; nếu có thay đổi ngoài phạm vi chưa commit thì giữ nguyên và báo. Rà phần auto-merge và ghi AI-LOG quyền tích hợp, nguồn SHA, kiểm thực tế. Không commit sửa client trong merge nền. Sau nền ổn, triển khai client dưới đây, để chưa commit cho tôi review.
>
> Thêm API module và page container cho K11/K12, route bảo vệ customer có booking code trong URL, mở trực tiếp/reload được. Dùng RequireRole/AuthContext/API client hiện có, giữ đăng nhập quay lại next và màn sai quyền. Chọn đường dẫn phù hợp với route F7 thực tế đã có, ghi rõ trong FRONTEND; không bịa link booking/payment chưa tồn tại. Container đọc GET gallery, truyền đúng props vào view; loading/error/Retry/empty dùng cơ chế chung, không lấp empty bằng ảnh giả. Dữ liệu gói, tiền, giới hạn, selection và trạng thái đều từ API. Khi chuyển booking, đăng xuất hoặc request cũ trả muộn, không để dữ liệu/ảnh của booking trước xuất hiện hoặc ghi đè booking mới.
>
> Tải byte ảnh bằng Bearer header rồi tạo object URL, không đặt token trong URL hoặc gọi img src trực tiếp vào ảnh private thiếu header. Tái sử dụng ảnh đã tải theo ID/booking, hủy request và revoke URL khi không còn dùng hoặc đổi tài khoản; không tải lại mọi ảnh do mỗi lần tick chọn. Giữ loading/lỗi ảnh và Retry, ảnh lớn/stack/grid, bàn phím và reduced-motion của view. Rà lỗi focus của lưới Đã chọn đã ghi nhận nếu nối dữ liệu thật làm mất focus khi bỏ chọn ảnh. Chỉ sửa component/CSS F9 khi cần để nối hành vi, không mở lại chỉnh giao diện F1/F3 hoặc prototype.
>
> Phân biệt draft với selection đã lưu. Khởi tạo draft từ API, PUT thay cả photoIds; thành công dùng gallery response, thất bại giữ draft và hiển thị lỗi field/limit/locked theo contract. Không ghi “đã lưu” trước response, không gửi hai lần khi đang chờ. Khi refresh dữ liệu do payment hoặc Retry, xử lý draft còn thay đổi rõ ràng, không âm thầm mất lựa chọn. API trả locked/read-only thì cập nhật ngay và giải thích; không dùng số ảnh tick trên màn để suy ra đã đủ điều kiện thanh toán.
>
> Thanh toán dùng POST /api/payments type remaining và redirectUrl đúng contract/cổng test của Vy, không tạo flow thứ hai. Kiểm route/cổng và màn quay về thực tế trước khi bật CTA hoặc tạo payment. Nếu F7 chưa có trên nền tích hợp, vẫn hoàn thiện gallery độc lập, ghi rõ phần chờ, không điều hướng 404 hoặc giả thanh toán thành công. Khi có cổng, tiền/điều kiện lấy từ API; sau quay lại đọc lại gallery/payment, không tin query success trên URL. Không tự sửa helper/payment mock của Vy. Nhận ảnh gọi POST receive, cập nhật response rồi mới hiển thị Hoàn thành/chạy hiệu ứng; lỗi giữ trạng thái thật và cho thử lại. Link ảnh cuối lấy từ API, không nhận đã tải thành công chỉ vì URL mẫu mở được tab.
>
> Chỉ sửa client API/container/router/F9 component cần thiết và FRONTEND/AI-LOG. Không sửa contract/mock/seed cho vừa UI; thiếu endpoint/field thật thì báo phụ thuộc cụ thể. Ưu tiên preview sớm trên cổng riêng, không dùng/dừng instance người dùng. Kiểm nhanh trong lúc làm rồi gom một lượt cuối: npm run check, client build, diff-check; browser trên build 360/768/1280 với direct route/reload, login next/sai role/khác chủ/không tồn tại, normal/slow/error/empty và Retry; chọn/lưu/reload, lỗi lưu giữ draft, khóa sau trả tiền, K12 chờ chỉnh/link/nhận ảnh và lỗi, chuyển booking khi request còn chờ, tải ảnh có quyền và cleanup. Smoke keyboard/focus/label/không tràn phần F9; ghi rõ ca payment/F7 chưa chạy vì thiếu nền, không coi harness là nghiệm thu API. Test mock nền chạy một lần sau tích hợp; không lặp full mock/contract/browser matrix sau mỗi sửa CSS nhỏ, không thêm test soi markup.
>
> Cập nhật FRONTEND đúng route/cách chạy/fixture/giới hạn thực tế. AI-LOG chỉ ghi việc Claude thực sự làm, tool/model và kiểm có thật; thay mô tả F9 “chỉ view/chưa API/snapshot/helper” theo code hiện có, giữ lịch sử cũ có nhãn. Cuối lượt báo merge nền SHA, diff client, URL preview, bằng chứng kiểm và phần chờ; đưa lệnh stage theo nhóm client → hồ sơ. Tôi tự commit phần client sau review, chưa push/mở PR/đóng Issue #24 hoặc nhận F9 hoàn tất nếu payment chưa được kiểm xuyên luồng.

### 2026-11-28 — Hằng — Match customer chat to the approved prototype

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> Làm trọn giao diện chat khách theo prototype mới tôi đã duyệt, gồm lịch sử, khung chat, Chi tiết, mobile và Đồng ý/Từ chối đề xuất bằng API hiện có. Đọc AGENTS.md và kiểm branch/HEAD/status. Thực hiện trên hang/f3-customer-chat sau khi tôi chuyển nhánh và commit brief này. Không tự stage/commit/push/merge, fetch, stash/reset hoặc đổi nhánh/worktree. Không sửa F9. Giữ client/dist/ chưa track. Không chạy assistant thứ hai; không ghi lại prompt đã có.
>
> CHUẨN THIẾT KẾ: ../figma-make-full-20261128/src/pages/customer/ChatPage.tsx bản mới có danh sách nhiều hội thoại, thu gọn sidebar, drawer Chi tiết và hai màn danh sách/chat trên điện thoại. Đọc toàn bộ file, component/style/data nó import. Đây là thiết kế tôi đã chốt, không phải nguồn cảm hứng để bạn tự thiết kế lại. Bám đúng bố cục, tỷ lệ chiều rộng, padding/gap, kích thước và kiểu chữ, màu nền, bo góc, bubble, thẻ đề xuất/booking, trạng thái đang chọn, vị trí nút và hành vi responsive. So prototype với app cùng viewport, cùng font và cùng trạng thái; điều chỉnh tới khi khớp phần có dữ liệu tương đương. Không tự đổi thành ba cột, thẻ lịch sử to, tiêu đề/khối giải thích khác hoặc nút/nhãn mới chỉ vì thấy hợp lý hơn. Không làm lại hero, header/footer, form yêu cầu hay màn khác. Giữ React/plain CSS, BrowserRouter, font local và token; không mang Tailwind/dependency/store giả của export sang app.
>
> Khác biệt chỉ khi nghiệp vụ/API hoặc accessibility bắt buộc, và phải giữ cách trình bày gần prototype nhất. Ghi rõ nguồn ràng buộc, phần khác và ảnh so sánh; không tự coi sở thích thiết kế của bạn là ngoại lệ. Chữ cần đọc >=16px, target >=44px, đúng breakpoint 48/80rem, không che overflow trang để giấu tràn. Không giảm dữ liệu thật hoặc tạo dữ liệu giả để làm ảnh giống mẫu.
>
> Bố cục phải hoàn thành trong lượt này: danh sách lịch sử gọn bên trái, nhóm Đang mở/Đã hoàn thành, nhận diện cuộc đang xem, nút thu/mở lại; chat rộng bên phải, header gọn, nội dung cuộn, ô soạn ở đáy; Chi tiết chỉ mở theo yêu cầu, đóng bằng nút/Esc và trả focus. Trên mobile danh sách và thread là hai màn dễ quay lại, drawer không tràn và bàn phím nhập không che thao tác. Đo cả viewport thấp, tin dài, danh sách dài; tránh phải cuộn cả trang mới tìm thấy composer. Giữ footer/PublicLayout phù hợp, không sửa global layout để riêng chat đẹp. Drawer phải có semantics/focus phù hợp với phạm vi overlay, không để bàn phím tương tác phần nền bị che.
>
> Dùng dữ liệu thật từ client/src/api/conversations.js và docs/api/conversations-customer.md, conversations-admin.md. Đối chiếu ThreadList, ThreadWorkspace, MessageItem, Composer, ChatPage, chatHandoff, useViewToken và freshness trước khi sửa. Giữ /chat, /chat?conversationId=... và /yeu-cau?packageId=...&conversationId=...; không bê query hoi-thoai/moi/state của prototype. Giữ customer guard/next, direct/reload/Back/Forward, sai role/403/404 và URL sai. Danh sách hiện tại không có đủ trường như preview tin cuối/thời gian/tư vấn viên của prototype thì dùng field thật đã có, giữ cấu trúc thị giác; không GET chi tiết mọi thread để lấp trường, không bịa Thảo luôn là người tư vấn. Đếm và nhóm theo response, không hard-code bốn hội thoại/gói nhóm/thuê áo từ export. Có loading/error/Retry/empty của list và thread, không request trùng/polling. Giữ Tải tin mới ở vị trí gọn phù hợp header: đây là khác biệt cần thiết vì app không realtime.
>
> + Mới mở ngữ cảnh soạn phù hợp; server quyết định hội thoại đích khi gửi, không tự sinh conversationId hay ép tạo mới. Gửi text/bookingRequest, yêu cầu từ thread có booking hoặc Hoàn thành phải theo routing contract và điều hướng theo response. Thread Hoàn thành chỉ xem lại; thao tác tiếp tục không ghi vào thread cũ. Không sao chép mẫu “Thảo đánh dấu hoàn thành” hoặc tự đóng hội thoại. Nối Gửi yêu cầu đặt lịch vào form hiện có, giữ context; không làm lại form. Text dài giữ xuống dòng; Enter gửi, Shift+Enter xuống dòng như mẫu, không gửi khi IME đang composition; giữ draft khi lỗi, chống gửi đôi. Đang đọc tin cũ thì không tự kéo xuống khi refresh; lần gửi của mình và mở thread có hành vi cuộn rõ, không nhảy khi ảnh/font/nội dung đổi.
>
> Hoàn thiện Đồng ý/Từ chối ngay trong thẻ đề xuất (phần F6 khách): endpoint POST /api/conversations/{conversationId}/proposal-answers đã có contract và handler, kiểm lại trước khi nối. Payload đúng proposalId và decision accepted/declined. Chỉ currentProposal pending, chưa booking, chưa Hoàn thành mới thao tác; disable cả hai khi chờ, lỗi hiện tại chỗ, 409 đề xuất thay thế/đã trả lời phải đọc lại đúng thread và phản ánh trạng thái thật. Cập nhật từ response, không timer/tin giả/auto-reply. Thẻ hiển thị đủ snapshot gói, tổng giá, headcount khi có, lịch/nguồn lực và lý do; không tính lại bằng catalogue. Đồng ý chưa tạo booking hay giữ lịch. Chỉ hiển thị booking khi response có bằng chứng; không suy giá cọc/tình trạng thanh toán từ proposal. Nếu route/API F7 của Vy chưa có, ghi rõ phần chờ và không dựng CTA tới 404 hoặc payment flow mới. Giữ tên/giá snapshot, không nhập dữ liệu demo prototype vào mock.
>
> Giữ và hoàn thiện an toàn async trong cùng lượt: GET cũ không ghi đè kết quả gửi/đồng ý/từ chối mới; chuyển A→B, Retry, rời trang hoặc đổi phiên thì callback cũ không kéo về/prime dữ liệu người trước. Đăng nhập lại cùng user vẫn là phiên mới. Sửa giới hạn đã biết của freshness.js: số messages lớn hơn không được dùng làm chân lý khiến dữ liệu mới sau restart mock/empty bị từ chối. Phân biệt lần đọc hiện hành và mutation đang chạy bằng thứ tự/generation hợp lý; không chỉ bỏ bảo vệ GET/POST hoặc tăng timeout. Khi thay đổi phiên/ngữ cảnh, draft và handoff không rò sang người khác. Không sửa auth của Vy.
>
> Làm xong trọn phần chat rồi chạy một lượt nghiệm thu. Trong lúc làm chỉ smoke check phần đang sửa; không lặp bộ browser/axe/W3C sau từng thay đổi nhỏ. Cuối lượt npm run check, npm test, build client, git diff --check; browser preview + mock riêng ở 360/768/1280 và desktop cùng kích thước mẫu: so sánh hình ảnh, sidebar/drawer/mobile/composer, bàn phím/focus/IME, loading/error/empty/slow và Retry, direct/reload/auth/Back. Kiểm gửi Linh→Thảo→Linh Tải tin mới, request đổi thread, proposal accept/decline/replaced/already answered, race GET/POST và rời trang/đổi phiên, restart/empty ít tin hơn. Fixture test riêng cho Hoàn thành nếu API Nhận ảnh còn thiếu; không sửa seed chính hoặc nói đã nghiệm thu F9. Kiểm axe/W3C HTML render các trạng thái đại diện đã đổi khi công cụ sẵn có; ghi giới hạn thật. Nếu sửa sau kiểm, chỉ chạy lại ca bị ảnh hưởng và gate cuối; không thêm test soi markup. Hồi quy ngắn form yêu cầu/F1/guard/shared style do vùng CSS thay đổi có thể tác động. Không thay checker/CI hoặc bỏ assertion cho xanh.
>
> Phạm vi client F3 và API wrapper proposal-answers, helper liên quan cùng hồ sơ/bằng chứng. Không sửa contract/mock/seed, phần Admin/auth/payment của đồng đội, dependency/lockfile hoặc prototype. Nếu phát hiện API chưa đáp ứng, báo bằng chứng và hoàn thành phần độc lập, không tự sửa backend. Cập nhật FRONTEND và AI-LOG công việc Claude thực tế, đúng tool/model, dẫn brief; không ghi chat/review Codex, không bịa hash hoặc pass. Báo diff, ảnh prototype/app cùng viewport, từng khác biệt bắt buộc, kiểm tự chạy/chưa chạy, phần phụ thuộc và lệnh/URL review. Chỉ dừng tiến trình tự tạo; không đụng instance người dùng. Chưa đánh dấu toàn F3/F6/WG-16 hoàn tất nếu còn phụ thuộc hoặc ca chưa kiểm.

### 2026-11-28 — Hằng — Align chat colours, details and header for visual review

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after code `1028961` and records `fc76979`.

> Sửa nhanh trọn các điểm dưới đây trên hang/f3-customer-chat, rồi mở preview để tôi tự review hình thức ngay. Đọc AGENTS.md và kiểm HEAD/status, mốc chuẩn bị fc76979. Không khảo sát lại toàn dự án hoặc tự thiết kế lại. Chuẩn là ChatPage.tsx, Header/layout và styles/theme.css cùng các import liên quan trong ../figma-make-full-20261128/. So cùng viewport và cùng trạng thái; ảnh khác booking/chưa booking không phải lý do bịa dữ liệu. Tôi muốn giống prototype, không chỉ “tương đương do đã dùng token”.
>
> 1. Màu chat hiện quá chìm: lấy đúng màu source prototype cho nền trắng của khung lịch sử/chat/drawer/thẻ trên nền trang kem, bubble studio beige, bubble khách và nút chính màu nâu, viền/chữ phụ/status/selected row. Đối chiếu computed style khi cần; đừng tự pha màu gần giống. Nếu token hiện tại khác source, dùng biến có phạm vi chat cho đúng màu, không đổi giá trị token toàn app gây tác động màn đồng đội. Hằng cho phép bổ sung màu riêng của chat theo prototype trong lượt này; ghi rõ quyết định thực tế trong AI-LOG, vẫn giữ ngưỡng tương phản và chữ >=16px.
>
> 2. Chi tiết desktop phải là panel liền cạnh phải khung chat, cao suốt khung, sát trên/phải/dưới, không phải hộp nổi thấp hơn khung với bóng đổ lớn và góc bo dưới riêng như hiện tại. Nền trắng, chiều rộng/padding/gap theo source. Tiêu đề gọn; dấu × không nền tròn thường trực, vẫn đủ target/focus. Các hàng nhãn trái/giá trị phải như mẫu, “Mong muốn” không tự tách thành hai hàng toàn chiều rộng trên desktop. Lớp phủ chỉ che vùng chat, lịch sử bên trái vẫn rõ. Mobile giữ sheet và cách đóng/focus phù hợp. Giữ semantics dialog/inert/Esc, không hy sinh bàn phím để giống ảnh. Khối booking/đặt cọc chỉ hiện dữ liệu và CTA khi API/route thật hỗ trợ; không lấy proposal suy cọc hoặc thêm link 404.
>
> 3. Header public: đối chiếu Header của prototype ở cùng viewport, khớp chiều cao, khối nội dung, logo italic, khoảng cách menu và cụm avatar/tên/đăng xuất. Được sửa phần public header/CSS liên quan tối thiểu trong lượt này; giữ đúng menu mobile, underline active, font local và auth/role. Prototype có “Lịch chụp của tôi” và chuông: kiểm route/F7 thực tế trước khi nối. Nếu chưa có chức năng thì ghi phần chờ, giữ đích đang hoạt động với nhãn đúng chức năng; không đổi “Trang của tôi” sang lịch chụp khi vẫn dẫn tới trang placeholder, không tạo chuông giả. Không mở rộng F2/F7 hoặc sửa auth/header Admin/staff.
>
> 4. Sửa ba điểm nghiệp vụ cùng lượt: (a) phục hồi Gửi yêu cầu đặt lịch từ thread đã có booking, truyền conversationId/context vào form hiện có rồi để server quyết định đích theo response; hiện composer và Chi tiết đều ẩn mất lối này. (b) continueTo từ thread Hoàn thành phải là thread chưa booking và chưa Hoàn thành; seed có nhiều thread phù hợp thì tôn trọng thứ tự API, không tự chuyển sang thread đã booking. Không có đích phù hợp thì dùng hành động gửi theo nhánh routing từ hội thoại Hoàn thành của contract, không lách qua gửi text không conversationId vì nhánh đó có fallback khác. (c) sửa giải thích ở Nhắn studio: text không conversationId ưu tiên thread mở, nếu không có còn có thể vào thread chưa Hoàn thành đã booking rồi mới tạo mới; dùng lời ngắn đúng contract, không hứa luôn mở mới. Giữ response conversationId là nguồn quyết định, không tự tạo hội thoại ở client.
>
> Giữ toàn bộ phần F6, snapshot, draft, freshness mới, chống gửi đôi/IME và guards. Không sửa mock/seed/contract, F9, payment/auth/Admin, dependency/lockfile, CI hoặc export. Tôi tự stage/commit/push/chuyển nhánh; không Git mutation. client/dist/ vẫn untracked. Không sửa hoặc ghi đè công việc khác đang chạy.
>
> Lượt này tôi yêu cầu bàn giao nhanh để tôi tự xem giao diện: kiểm trong lúc làm chỉ phần vừa sửa. Cuối lượt chạy npm run check, build client và git diff --check một lần; mở preview kiểm nhanh desktop/mobile, màu/panel/header, đóng/mở drawer, link yêu cầu từ booked và đích tiếp tục từ completed. Smoke hồi quy header ở trang chủ và form yêu cầu. Không chạy lại full 91 ca, npm test toàn bộ, ma trận mock mode/race, full axe/W3C hoặc chụp hàng chục ảnh cho lượt sửa này; đây là kiểm có phạm vi hẹp theo yêu cầu của tôi, chưa phải nghiệm thu cuối theo AGENTS §10. Nếu phát hiện vấn đề thực sự mới thì kiểm đúng ca đó. Hai ảnh desktop app/prototype cùng viewport là đủ cho review hình thức, thêm mobile khi cần. Không bịa pass cho phần đã bỏ qua.
>
> Bàn giao sớm URL app/prototype còn chạy và tài khoản/lệnh mở để tôi xem. Kiểm tiến trình thực tế trước khi nói đang chạy, giữ instance tôi đang dùng; chỉ dừng tiến trình tự tạo nếu không cần bàn giao. Cập nhật FRONTEND phần khác biệt còn thật, AI-LOG công việc Claude thực tế với tool/model, dẫn brief, kiểm đã chạy/chưa chạy và quyết định giảm phạm vi kiểm của Hằng. Không ghi hoạt động Codex hoặc hash tương lai. Báo diff theo UI/logic/hồ sơ; chưa đánh dấu F3/F6/WG-16 hoàn tất.

### 2026-11-28 — Hằng — Match the conversation list typography and content hierarchy

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Supplemental request for the ongoing chat visual review.

> Bổ sung vào cùng lượt sửa màu/Chi tiết/header: danh sách cuộc trò chuyện cũng phải giống prototype mới trong ../figma-make-full-20261128/src/pages/customer/ChatPage.tsx. Nhìn ảnh review: prototype có tên gói vừa phải, dòng phụ gọn, status/chip bên dưới và khoảng cách cân đối; app đang chữ lớn/dày hơn và mọi dòng đều lặp “Đề xuất lịch: Thứ Bảy, 24/10/202...” khiến danh sách rối. Đối chiếu font-family, size, weight, line-height, padding/gap, độ cao hàng, nhóm Đang mở/Đã hoàn thành và selected row với source ở cùng viewport. Giữ chữ cần đọc >=16px và target >=44px; không phóng các cỡ lên đồng loạt, không tự đổi hierarchy. Tên gói là chính, dòng phụ và trạng thái nhẹ hơn như mẫu.
>
> Nội dung dòng phụ phải theo ngữ cảnh bằng dữ liệu thật: có booking → “Booking GS-xxxx đã được tạo”; pending → “Đang chờ bạn trả lời đề xuất”; accepted chưa booking → “Bạn đã đồng ý đề xuất”; declined → “Bạn đã từ chối đề xuất”; không đề xuất thì một câu ngắn phù hợp như “Chưa có đề xuất lịch”, thread Hoàn thành thể hiện đã hoàn thành. Không mặc định nhồi thứ/ngày/tháng/năm đầy đủ vào mọi hàng rồi ellipsis. Nếu ngày đề xuất thật sự cần xuất hiện thì rút gọn dd/MM, không nối thêm cả trạng thái thành câu dài, ngày đầy đủ vẫn ở Chi tiết/thẻ đề xuất. Ellipsis dành cho nội dung dài bất thường, không dùng để che một câu ngày tháng thừa được lặp có chủ đích. Prototype có tin cuối và giờ ở góc phải, nhưng summary API chưa có: không bịa timestamp/unread/tin cuối, không lấy ngày đề xuất giả làm thời gian tin cuối, không GET chi tiết từng hội thoại để lấp dữ liệu. Giữ vị trí/nhịp trình bày gần mẫu bằng thông tin sẵn có.
>
> Chỉ sửa ThreadList/helper liên quan và CSS scope chat, giữ thứ tự API/routing, grouping, keyboard/focus. Không đụng các file khác đang sửa ngoài phần cần thiết; tiếp tục cùng lượt và bàn giao preview sớm, không mở thêm một vòng kiểm đầy đủ. Chỉ smoke danh sách desktop/mobile, tên dài, booked/pending/accepted/completed và gate cuối đã giao trong brief trước. Ghi phần khác prototype còn do API trong FRONTEND và AI-LOG công việc Claude thực tế, không bịa dữ liệu hoặc kết quả kiểm; tôi tự Git, không tự stage/commit.

### 2026-11-28 — Hằng — Refine the chat composer, badges and details typography

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after list code `3c010d0` and records `85daf88`.

> Gom sửa nhanh phần review F3 còn lại theo prototype full trong ../figma-make-full-20261128/, không tự thiết kế lại. Đọc AGENTS.md và kiểm branch/HEAD/status, mốc chuẩn bị hang/f3-customer-chat tại 85daf88. Danh sách vừa sửa đã commit; không giao lại hoặc ghi đè lịch sử. Tôi tự Git; không stage/commit/push/chuyển nhánh, không sửa F9/mock/seed/contract/phần đồng đội hoặc prototype trong lượt UI này. Chưa cần gửi/paste ảnh vào chat.
>
> 1. Cả khối soạn tin giống phần form dưới ChatPage.tsx prototype: bỏ nhãn nhìn thấy “Tin nhắn cho studio”, giữ label visually hidden có liên kết thật với textarea; placeholder “Nhắn cho studio…”. Ô nhập/nút Gửi cùng hàng, chiều cao, bo góc, padding/gap và nền/viền theo mẫu. Giảm chiều cao tổng thể và khoảng trống thừa, hàng dưới link “+ Gửi yêu cầu đặt lịch” trái, hướng dẫn Enter/Shift+Enter phải, đúng cỡ chữ/độ đậm và khoảng cách mẫu. Mobile được xuống dòng tự nhiên. Vòng focus dùng bàn phím vẫn rõ nhưng hài hòa, không tắt focus indicator; phân biệt ảnh prototype chưa focus với app đang focus khi so. Giữ text/draft, Enter/Shift+Enter/IME, chống gửi đôi, validation/error và autosize. Quyết định trực tiếp của Hằng thay yêu cầu label nhìn thấy của brief/AGENTS §5 riêng composer chat; không áp dụng việc ẩn label sang form khác.
>
> 2. Giảm tag trạng thái và mã booking theo prototype: font 14px cho nhãn phụ này, line-height, padding, chiều cao, radius và chấm tròn đúng source, không ép badge thành chữ body 16px hoặc target 44px vì badge không tương tác. Áp dụng nhất quán badge trong danh sách/header chat/thẻ đề xuất/Chi tiết qua CSS scope chat; không đổi tag toàn app. Hằng chủ động cho phép badge 14px theo mẫu, thay quy tắc >=16px riêng nhãn phụ này, ghi quyết định thật trong AI-LOG. Body/ô nhập vẫn giữ >=16px, control tương tác vẫn >=44px. Không tự thu nhỏ toàn bộ chữ hoặc nội dung quan trọng để mọi thứ vừa.
>
> 3. Chi tiết: căn đều hai lề các đoạn giải thích dài (khối chưa có booking và ghi chú cuối panel) bằng text-align:justify; dòng cuối căn trái tự nhiên. Giữ hàng nhãn trái/giá trị phải, không justify tiêu đề, badge, nút, URL hoặc tất cả text toàn chat. Giữ panel desktop liền cạnh phải/cao hết khung, sheet mobile và focus/Esc đã sửa.
>
> 4. Viền thẻ: ảnh Hằng gửi có BookingCard viền nâu đậm hơn ProposalCard hiện tại. Đọc và đối chiếu riêng ProposalCard (border-line) với BookingCard (border-caramel) trong prototype trước, không kết luận chúng dùng cùng viền. Tôi muốn thẻ đề xuất hiện tại nổi rõ hơn một chút như cảm giác thẻ mẫu: dùng màu nâu prototype cho viền ngoài thẻ đề xuất, ưu tiên độ dày source, chỉ tăng nhẹ nếu so cùng viewport còn nhạt; báo giá trị trước/sau. Đây là tinh chỉnh Hằng yêu cầu, không tăng viền toàn màn hoặc đường phân cách bên trong. Không thêm thẻ booking giả hoặc suy cọc vì API/F7 chưa có.
>
> 5. Tôi chốt không cần thời gian góc phải danh sách vì summary API chưa có timestamp tin cuối. Bỏ yêu cầu khảo sát/bổ sung contract, mock và vị trí chờ cho tính năng này. Giữ dòng phụ gọn theo trạng thái đã commit, không thêm ngày đề xuất thay giờ tin cuối, dữ liệu giả hoặc GET chi tiết từng thread. Đây là khác biệt với prototype tôi chấp nhận; thời gian tin nhắn và ngày trong thẻ đề xuất/Chi tiết vẫn giữ như hiện có.
>
> Kiểm gọn để tôi xem ngay: sau khi sửa xong chạy npm run check, build client, git diff --check một lượt; smoke desktop/mobile khối soạn, nhấp Gửi/Enter/IME, label/focus, tag, justify/viền và không tràn ngang. Không full npm test, 91 ca, race/mock modes, axe/W3C hoặc hàng chục ảnh cho lượt này; ghi rõ chưa phải nghiệm thu cuối. So cặp ảnh cùng viewport và cùng trạng thái, báo khác biệt API còn thật. Bàn giao URL preview đang chạy/lệnh mở sớm, không dừng instance của tôi. FRONTEND và AI-LOG chỉ cập nhật việc Claude thực tế, tool/model thật, nguồn prompt, ngoại lệ nhãn ẩn/badge 14px, kiểm đã chạy/chưa chạy; không ghi hoạt động Codex hoặc hash tương lai. Chưa đánh dấu F3/F6/WG-16 hoàn tất.

### 2026-11-29 — Hằng — Add hover and press feedback to the booking request link

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared after code `512666c` and records `9f02831`.

> Chỉnh thêm đúng link “+ Gửi yêu cầu đặt lịch” dưới ô soạn chat trên hang/f3-customer-chat, rồi bàn giao preview để tôi xem. Đọc AGENTS.md, kiểm HEAD/status; mốc chuẩn bị 9f02831. Link hiện mới đổi màu khi hover. Thêm hover chữ đậm màu hơn theo màu nâu prototype, gạch chân hiện nhẹ; press dịch xuống 1px, thả ra trở lại. Transition khoảng 150ms, không làm đổi kích thước hoặc đẩy các phần xung quanh. Hover chỉ trên thiết bị hỗ trợ hover; mobile chạm có phản hồi press, không kẹt trạng thái hover. Focus-visible rõ bằng bàn phím; prefers-reduced-motion bỏ chuyển động dịch/transition nhưng vẫn có phản hồi màu/gạch chân. Giữ Link/router, URL/context và target >=44px.
>
> Chỉ CSS scope composer chat và class nhỏ trên Link nếu cần, không áp hiệu ứng hàng loạt sang link khác. Giữ khối soạn/badge/Chi tiết/viền vừa chốt, nút Gửi và hướng dẫn vẫn 16px; không tự đổi về 14px vì chưa được tôi chốt. Không thêm thời gian danh sách/gửi ảnh, không sửa API/mock/contract, F9, header, dependency/CI hoặc prototype. Tôi tự stage/commit/push/chuyển nhánh; không Git mutation, giữ client/dist/ chưa track.
>
> Kiểm nhanh một lượt: npm run check, build client, git diff --check; browser hover/press/release, Tab/Enter mở đúng form với context, mobile tap và reduced-motion, không lệch layout. Không chạy full npm test, 91 ca, axe/W3C hoặc ma trận mock/race cho thay đổi này. Cập nhật AI-LOG công việc Claude thật/tool/model/kiểm đã chạy và chưa chạy, không ghi hoạt động Codex/hash tương lai; FRONTEND chỉ sửa nếu mô tả không còn đúng. Bàn giao URL preview đang chạy và diff ngắn, không dừng instance người dùng. Chưa đánh dấu nghiệm thu cuối F3/F6/WG-16.

### 2026-11-29 — Hằng — Integrate the F1 review checkpoint and prepare the F3 and F6 customer PR

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f3-customer-chat` at `8adda3c`.

> Tôi chuẩn bị PR chat và phản hồi đề xuất phía khách (F3/F6), giữ UI đã duyệt theo prototype full. Kiểm AGENTS.md, branch/HEAD/status và diff thật trước; không khảo sát lại toàn dự án hoặc chạy thêm agent. Nguồn nền: hang/f1-catalogue ở 80d8eb0, gồm merge mock 7c1163c, hero 6753cdb và fix tương phản số bước 79a70c2. Nhánh mock b0d7673 đã có contract/API gallery và helper #29. #31 mock và #33 F1 đang chờ review; xác minh trạng thái thực tế khi làm, không nói đã vào main nếu chưa merge.
>
> Tôi cho phép fetch và merge nền bằng merge commit, tự giải conflict, stage đúng file và commit tích hợp sau khi check/test đạt. Giữ nhánh hang/f3-customer-chat; không stash/reset/rebase/amend, đổi nhánh, push/mở PR hoặc merge PR trên GitHub. Nếu #31/#33 còn chờ, tích hợp checkpoint F1 đã xác minh làm nền, chuẩn bị PR F3 phụ thuộc F1; nếu đã vào main thì dùng main chứa đủ checkpoint. Không merge F9 hoặc PR typography #32 chưa merge để mở rộng phạm vi. client/dist/ để nguyên, build vào scratch; không dùng/dừng preview người dùng hoặc các preview F1/F9 trước.
>
> Khi giải conflict, giữ cả lịch sử brief/AI-LOG và FRONTEND hai phía. Giữ CTA /chat, /yeu-cau và context package/conversation của F3 trong ChatSection, Testimonials, PackageDetailPage và public header/footer; giữ customerAccess và route guards. Đồng thời giữ hero mới và fix tương phản quy trình của F1, không lấy nguyên catalogue.css một phía. Header public của F3 giữ breakpoint drawer 80rem đã chốt với prototype; Layout dùng StudioHeader chung của Yến. Không sửa component chung để khôi phục link Gói chụp trên màn đăng nhập/role home. Body, nút Gửi, hướng dẫn và form khách giữ 16px; ngoại lệ badge/status/mã booking 14px không mở rộng sang toàn bộ form.
>
> Rà chat/F6 trên nền mock mới: các route /chat, /yeu-cau, lịch sử nhiều hội thoại, sidebar/drawer Chi tiết, gửi tin và yêu cầu, đồng ý/từ chối proposal. Dữ liệu và routing dùng contract thật: response conversationId quyết định thread đích, hội thoại Hoàn thành giữ nguyên/chỉ đọc và nội dung mới nối thread đang mở chưa có booking hoặc tạo mới theo contract. Không dùng ID proposal cũ để mở khóa booking, không tự tạo booking ở phía khách. Giữ bảo vệ async/session và draft khi lỗi, gửi một lần khi double click; không thêm gửi ảnh/timestamp summary hoặc link lịch/chuông/payment giả. Nếu gặp lệch contract hoặc lỗi mock/Admin thì báo diff và bằng chứng trước, không sửa phần đồng đội cho vừa UI.
>
> Sau tích hợp kiểm một lượt phù hợp: check, npm test nền và diff-check trước merge commit; client build scratch. Browser trên build 360/768/1280 cho chat/request: direct/reload/login next/sai role/khác chủ/không tồn tại, loading/error/empty/Retry, gửi tin/yêu cầu rồi Admin đọc, Admin gửi proposal rồi khách đồng ý/từ chối và Admin đọc lại; request từ thread đã booking/Hoàn thành, đổi thread khi request còn chờ, lỗi giữ input và chặn gửi kép. Smoke keyboard/focus/composer/sidebar/drawer, reduced-motion/không tràn; so phần UI đã chốt cùng viewport. Ưu tiên URL preview sớm, không lặp toàn bộ test sau mỗi sửa nhỏ hoặc kiểm F9/payment không thuộc lượt này. Ghi rõ test thật, dữ liệu mô phỏng và phần chưa kiểm; nghiệm thu cuối W3C/Accessibility còn thiếu phải ghi đúng.
>
> Chỉ sửa phần UI F3/F6 hoặc chỗ tích hợp bắt buộc, FRONTEND và AI-LOG công việc Claude thực tế. Commit nền riêng, giữ sửa UI mới chưa commit cho tôi review; nếu không có sửa UI cần thiết thì không tạo diff giả. Chuẩn bị ../PA-3/f3-ui-handoff/PR-DRAFT-F3.md với title/body tiếng Anh, base theo phụ thuộc F1 thực tế, diff so với base và phần chờ F7. Nêu các sửa F1 đã có trên nền, không nhận chúng là tính năng F3 mới. Cuối lượt báo merge SHA, conflict/cách giải, kiểm và URL preview, file mới sửa và lệnh stage nhóm client → hồ sơ. Dừng để tôi review, chưa push/mở PR hoặc đánh dấu toàn bộ F3/F6 hoàn tất khi chưa đủ kiểm.

### 2026-11-29 — Hằng — Prepare the F1 catalogue branch for review without importing F3 or F9

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f1-catalogue` at `dcf7b0b`.

> Tôi chuẩn bị PR giao diện F1 trong lúc PR contract/mock đang chờ review. Dùng hang/f1-catalogue, kiểm HEAD/status và AGENTS.md trước. Nguồn đối chiếu UI mới là hang/f9-gallery tại 2fb8dad và hang/f3-customer-chat tại 8adda3c; không merge/cherry-pick nguyên hai nhánh đó vào F1. Không chạy thêm agent. Giữ client/dist/ untracked, không đụng instance người dùng. Prompt này tôi commit trước khi giao bạn.
>
> Phân loại diff thật trước khi sửa: nhiều khác biệt ở ChatSection, Testimonials, PackageDetailPage và PublicHeader/Footer là nối CTA /chat, /yeu-cau của F3, không phải UI F1 bị mất. Giữ chúng để PR F3, không thêm link tới route chưa có hoặc kéo customerAccess/chat/request page vào F1 chỉ để giống nhánh mới. Chỉ đưa sang các chỉnh F1 độc lập đã chốt, ví dụ câu hero của prototype được tôi duyệt ngày 28/11 và CSS/asset documentation thực sự tương ứng. Giữ hiệu ứng, khung polaroid, Gallery và hành vi quay lại danh sách gói đã duyệt; không tự mở lượt thiết kế lại. Báo rõ những diff để F3 tiếp nhận sau khi F1 thay đổi.
>
> Tích hợp nền cần thiết từ checkpoint mock hang/customer-staff-mock b0d7673 và main mới, kiểm remote/ref thực tế trước. Tôi cho phép fetch, merge nền bằng merge commit, tự giải conflict, stage đúng file và commit tích hợp khi check/test đạt; không đổi nhánh, stash/reset/rebase/amend, push/mở PR/merge PR từ xa. Nếu PR mock đã merge, ưu tiên main chứa checkpoint đó; nếu còn mở, có thể merge b0d7673 làm nền và chuẩn bị PR F1 phụ thuộc nhánh mock, chưa ghi rằng mock đã vào main. Giữ đủ lịch sử brief/AI-LOG, UI F1 và các cập nhật shared header/layout của Yến; không sửa component chung để khôi phục link ngoài F1. Không gộp sửa UI F1 mới vào merge commit nền. Nếu có thay đổi chưa commit ngoài prompt thì giữ lại và báo trước khi tích hợp.
>
> Sau tích hợp, kiểm F1 trên mock thật: trang chủ, /goi và chi tiết ba gói, dữ liệu/ảnh từ catalogue API, fixed/perPerson và 60 ảnh Kỷ yếu đúng contract, back/scroll restore của danh sách gói. Không sửa mock/seed/contract cho vừa UI. Chỉ sửa phần F1 độc lập cần thiết, FRONTEND và AI-LOG công việc thực tế; mọi sửa client để tôi review/commit. Nếu không có chỉnh độc lập nào cần làm thì báo đúng như vậy, không tạo diff cho có.
>
> Chạy npm run check, diff-check, client build vào thư mục scratch ngoài repo để không thay client/dist/. Test nền một lần sau merge nếu cần kiểm tích hợp; không lặp full mock test/contract-check vì đổi câu chữ UI. Preview cổng riêng, bàn giao URL sớm. Smoke F1 ở 360/768/1280: direct/reload, catalogue loading/error/empty và Retry, ảnh offline, bàn phím/focus/không tràn và quay lại danh sách gói; kiểm đúng phần thay đổi, không kéo ma trận F3/F9 vào lượt này. Phân biệt kết quả mới với bằng chứng F1 lịch sử, không bịa nghiệm thu toàn bộ.
>
> Chuẩn bị ngoài repo tại ../PA-3/f1-ui-handoff/ bản nháp PR tiếng Anh: base theo trạng thái mock thực tế, chỉ mô tả F1, nguồn/phụ thuộc, diff so với base dự kiến, kiểm và phần chờ F3/F7. Nếu mock chưa merge thì ghi draft/phụ thuộc rõ, không mở PR sai base để kéo lại cả mock. AI-LOG ghi tool/model thật và nguồn SHA; không ghi hoạt động Codex, không bịa commit UI tương lai. Cuối lượt báo merge SHA, diff F1 đã chuyển/để lại, URL preview và lệnh stage nhóm client → hồ sơ. Dừng để tôi review và tự commit phần UI; chưa push hoặc sửa các nhánh F3/F9.

### 2026-11-29 — Hằng — Prepare the preview store handoff for Issue 24

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Verified remote main base: `a463ecb4ffb169a848e282576e4b4a1096b1e4fc`.

> Ưu tiên gỡ phần Hằng cần bàn giao cho Vy ở Issue #24: store preview/selection vào main cùng selection seed thật cho GS-1022. Triển khai code và test cho một PR nhỏ, không khảo sát vòng nữa. Tôi sẽ tự tạo nhánh hang/issue-24-preview-store từ origin/main, nối prompt này vào brief.md và commit trước khi giao bạn. Đọc AGENTS.md, kiểm branch/base/HEAD/status và khác biệt với main; base remote vừa xác minh là a463ecb. Nếu main đổi thì báo phạm vi thích nghi thực tế. Không Git mutation, fetch, tạo/chuyển nhánh/worktree, stage/commit/push/merge hoặc gửi comment/nhắn đồng đội. client/dist/ vẫn untracked. Không sửa F3/F9 UI. Quyết định mới của tôi: Hằng làm phần store/selection seed tối thiểu để gỡ chờ cho Vy, thay việc chờ Yến tích hợp toàn bộ phần này; snapshot proposal/booking vẫn của Yến, helper/payment vẫn của Vy.
>
> Nguồn store thật: git show hang/customer-staff-mock:mock/previews.mjs (được thêm ở 1e3979b; Issue nhắc checkpoint cũ 4076757). Đọc các import và consumer ở nhánh nguồn; không cherry-pick/merge cả nhánh hoặc mang hàng chục file catalogue/staff/chat/UI vào PR này. main đã có schedule.data/vnParts và bookings-admin.paid mà module cần; xác minh import chạy được nguyên trên main, không kéo thêm loader/seed Yến chỉ vì nhánh nguồn có chúng. Giữ các export publicPreview/findPreview/previewsOf/addPreview/selectionOf/hasSavedSelection/selectedPhotos/saveSelection/imageType/MAX_PHOTO_BYTES tương thích consumer hiện có. Một store RAM dùng chung; không tạo bản selection thứ hai, không tạo vòng import với payment-rules khi Vy chuyển sang hasSavedSelection sau này. Node built-ins only.
>
> Bổ sung metadata và byte preview thật dành riêng GS-1022, kèm seed selection có photoIds/savedAt vào store khi khởi động. Dùng file seed riêng thuộc store (ví dụ mock/data/previews.json mở rộng), không sửa mock/data/bookings.json, conversations.json, studio.json, users.json hoặc handler Admin. GS-1022/payment đã có trên main. Không mang metadata GS-1020 vào main nếu booking GS-1020 chưa có ở base; PR không tự tích hợp toàn bộ dữ liệu Yến. Khi sau này ghép vào nhánh Hằng có 12 GS-1020, dữ liệu phải cộng thêm, không xóa hoặc đổi ID ảnh/lựa chọn cũ; báo các điểm merge cần giữ trong bàn giao.
>
> GS-1022 cần ít nhất một preview và một lựa chọn không rỗng thuộc đúng booking; không mượn photoId của GS-1020 hoặc chọn ID không có byte ảnh. Được tái sử dụng byte từ ảnh AI có nguồn/licence đã ghi của Hằng ở nhánh nguồn dưới ID GS-1022 mới; ghi rõ đây là ảnh seed minh họa tái sử dụng, không phải upload thật hoặc ảnh khách An thật. Không tạo ảnh mới bằng dịch vụ ngoài hoặc thêm dependency. Metadata uploadedAt <= selection.savedAt < thời điểm tạo remaining pay-9002, đối chiếu timestamp từ seed thật (đang là createdAt 22/10/2026 18:00 +07, paid 18:01); không sửa payment để khớp seed mới. SelectionOf(GS-1022) phải có savedAt, ID hợp lệ và locked:true do payment thật. Booking khác chưa có selection vẫn false/[]/null. Không tạo tài khoản u-an chỉ để kiểm store nội bộ.
>
> Loader seed store phải kiểm shape/ID trùng/booking có thật/photo thuộc đúng booking/file bytes và savedAt hợp lệ, fail rõ khi dữ liệu hỏng thay vì âm thầm dựng saved selection. Không tự fallback catalogue cho photoLimit hoặc thêm editedPhotos vào seed/booking/proposal. Thiếu snapshot không chặn việc đọc record selection tối thiểu này; gallery API khi triển khai sau vẫn phải dùng snapshot và quyết định thiếu snapshot của Yến. Không coi hasSavedSelection=true chỉ vì photosChosen=true. saveSelection tiếp tục là primitive nội bộ, handler tương lai phải kiểm quyền/giới hạn/trạng thái trước khi gọi; đừng biến primitive thành API công khai bỏ qua validation.
>
> Không sửa mock/payment-rules.mjs hoặc các payment handlers; không xóa photosChosen lúc này vì Vy chưa đổi helper. Để tránh hiểu lầm, ghi rõ PR chỉ gỡ import store và seed; chưa cung cấp PUT gallery/selection/receive hoặc kiểm payment sau lưu qua HTTP. Các endpoint đó chờ contract/snapshot và lượt F9; không invent endpoint hoặc HTTP control route phục vụ test. Tài liệu store chỉ mô tả đúng phần nội bộ đã có trên nhánh, không chép README nguồn khẳng định endpoint byte ảnh/gallery đã chạy khi main chưa có handler. Không sửa API contract hoặc field nghiệp vụ mới trong PR store-only.
>
> Viết test Node có giá trị cho handoff: import module trên base main; GS-1022 selection thực, từng ID/byte thuộc đúng booking, locked từ payments; booking chưa lưu không bị coi đã chọn; sao chép mảng khi đọc/lưu không cho caller sửa store; save thay thế record và selectedPhotos đúng thứ tự; restart bằng process mới phục hồi seed và bỏ thay đổi RAM; seed lỗi bị từ chối. Kiểm import theo thứ tự mà payment-rules có thể dùng sau này để tránh vòng phụ thuộc. Không ghi test giả “API gallery đã hoạt động”. Chạy npm run check, npm test (các test main cũ và test store mới), git diff --check; khởi động mock riêng để chắc server main không hỏng. Đây là thay đổi dữ liệu/store nên cần test logic, không cần browser/axe/W3C/UI build hoặc full ma trận giao diện. Không dùng/dừng mock đang demo, chỉ dừng process tự tạo. Contract-check dùng công cụ có sẵn nếu khả dụng; ghi thật phần chưa chạy, không sửa checker/CI.
>
> Cập nhật AI-LOG công việc Claude thật, tool/model, dẫn prompt, nguồn SHA, file và kiểm; không bịa commit tương lai hoặc ghi hoạt động Codex. Tạo bàn giao ngoài repo tại ../PA-3/issue-24-handoff/ gồm danh sách file/nguồn phụ thuộc, draft title/body PR và draft trả lời Issue để tôi tự đăng sau review/merge. PR title/body bằng tiếng Anh, nêu “store + GS-1022 seed”, không nhận đã hoàn thành F9/payment integration; sau merge tôi cung cấp SHA thật, không dùng placeholder như hash đã tồn tại. Ghi thứ tự commit đề xuất module/data/test/hồ sơ theo AGENTS; không tự thực hiện Git. Không Close #24, không nhận thay helper của Vy. Cuối lượt báo diff và bằng chứng test, phần API/editedPhotos còn chờ, lệnh stage đúng file. Dừng để tôi review.

### 2026-11-29 — Hằng — Correct preview seed validation after review

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> Tôi đã review bản store + seed GS-1022 chưa commit. Bạn sửa tiếp trên hang/issue-24-preview-store, giữ các thay đổi hiện có và phạm vi store-only của brief trước. Kiểm branch/HEAD/status trước khi làm; không Git mutation (kể cả git add -N), không chạy thêm agent. Tôi tự stage và commit.
>
> Bỏ hai ràng buộc bạn thêm vào loader chung: selection chỉ thuộc booking Đã đặt lịch/Hoàn thành, và savedAt phải trước mọi khoản remaining. Trạng thái hiện tại không xác định tính hợp lệ của lựa chọn lịch sử; selection mới nhất có thể được lưu lại sau một lần thanh toán thất bại. Giữ validation cấu trúc, ID, booking tồn tại, ảnh đúng booking/có byte, savedAt hợp lệ và không trước uploadedAt. Giữ kiểm tra riêng trong test fixture GS-1022 rằng uploadedAt <= savedAt < pay-9002.createdAt; không sửa seed hoặc payment để né kiểm tra này. Quyền lưu theo trạng thái/thanh toán vẫn thuộc handler tương lai.
>
> Thay các test đang yêu cầu từ chối vì hai ràng buộc trên bằng ca hồi quy có ý nghĩa: seed selection hợp lệ vẫn import được khi khoản remaining trước đó đã thất bại, và khi booking hiện đã hủy nhưng còn lựa chọn lịch sử. Chạy các ca thay đổi trong process riêng bằng dữ liệu RAM như bộ test hiện có, không sửa seed dùng chung hay thêm HTTP control route. Giữ các test seed hỏng và store khác.
>
> Sửa comment và tài liệu đang nói seed hỏng sẽ làm mock dừng lúc khởi động: hiện server chưa import previews.mjs, nên chỉ store từ chối seed hỏng khi được import. Không thêm import vào server hay sửa payment-rules chỉ để khớp lời mô tả. Đồng bộ mock/README.md, mock/data/previews/README.md và ba file trong ../PA-3/issue-24-handoff/ theo hành vi thực tế.
>
> Chỉ sửa mock/previews.mjs, mock/test/previews.test.mjs, hai README trên và entry AI-LOG nháp của lượt này; bộ bàn giao ở ngoài repo. Cập nhật AI-LOG bằng công việc và kiểm tra bạn thực sự làm, dẫn thêm prompt này; không ghi hoạt động review của Codex thành việc Claude. Không sửa brief lịch sử, handler, dữ liệu booking/payment, contract hoặc client/dist/.
>
> Chạy npm run check, npm test và diff-check cả file tracked lẫn file văn bản mới bằng cách không đổi index. Đây là lượt sửa loader/test/tài liệu; không cần browser, build hoặc lặp contract-check nếu server/contract không đổi. Báo số test thực tế, diff còn lại và lệnh stage theo thứ tự seed → module/tài liệu → test → AI-LOG. Tôi sẽ điền SHA thật của các commit code/test vào AI-LOG trước commit hồ sơ; không cần SHA của chính commit AI-LOG. Chưa push, mở PR hoặc đăng Issue; dừng để tôi review.

### 2026-11-29 — Hằng — Clarify preview seed reading in the handoff docs

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> Tôi cần sửa một chi tiết tài liệu trước khi mở PR Issue #24. Kiểm lại nhánh hang/issue-24-preview-store và trạng thái Git; lúc chuẩn bị prompt, HEAD đã là c1129b7 (AI-LOG), sau 251af75 (seed), e8e5286 (module), be6cd96 (test). Tracked tree sạch, chỉ client/dist/ untracked. Tôi tự commit; không Git mutation, không chạy thêm agent.
>
> Trong mock/data/previews/README.md, sửa câu “starting the mock does not read them” thành “starting the mock does not validate the preview seed or load its image bytes”. Phân biệt chính xác: schedule.mjs vẫn đọc previews.json cùng các JSON khác lúc khởi động; validation nội dung seed và nạp byte ảnh chỉ chạy khi import previews.mjs. Rà câu tương đương trong mock/README.md và ba file ../PA-3/issue-24-handoff/, sửa đúng chỗ đang gộp việc đọc JSON với validation; không đổi code hoặc test.
>
> Cập nhật README bộ bàn giao theo bốn SHA thật trên, bỏ trạng thái “chưa stage, chưa commit” đã cũ và chuyển hướng dẫn điền SHA thành kết quả đã có. Chưa có số PR hoặc SHA merge thì giữ chỗ trống có nhãn trong draft Issue, không ghi như đã merge. Giữ các mốc kiểm tra cũ đúng lượt, không biến kết quả cũ thành kiểm mới.
>
> Thêm ghi nhận ngắn cho công việc tài liệu thực tế của bạn vào AI-LOG, đúng tool/model và dẫn prompt này; không sửa lại lịch sử commit cũ. Chỉ sửa hai README nói trên, AI-LOG và bộ bàn giao ngoài repo. Chạy npm run check và git diff --check; không cần npm test, mock startup, contract-check, browser hoặc build cho lượt chỉ sửa câu chữ này. Báo diff và lệnh stage đúng file để tôi review, tự commit. Chưa push, mở PR hoặc đăng Issue.

### 2026-11-29 — Yến — Resolve PR #16 review and snapshot photo limits

Xử lý PR #16 trên đúng yen/admin-shared-data ở worktree riêng. Đọc toàn bộ review của Vy ở c2be072 và diff hiện tại. Merge main vào nhánh giữ lịch sử. Chốt phần catalogue theo nguồn của Hằng: đối chiếu b8d2773 và seed thực tế trên nhánh mock/catalogue, kiểm nguồn f74e98b đã vào main chưa. Nếu chưa có thỏa thuận nhập metadata của Hằng, báo chính xác dữ liệu còn thiếu và tách phụ thuộc; không để contract hứa gói Kỷ yếu dùng được khi seed thật trả 500. Kiểm với seed thực cả pricing perPerson 350.000đ/người, 240 phút, 60 ảnh cho cả booking. Chuẩn bị nội dung cập nhật mô tả PR và lời nhờ Vy review lại.

Cập nhật conversations-admin và bookings-admin: lúc Thảo gửi đề xuất, lấy editedPhotos từ catalogue vào proposal, currentProposal và message; lúc tạo booking chỉ chép từ đúng đề xuất đã đồng ý. Người dùng không tự đặt giới hạn. Đồng bộ seed đề xuất, booking lịch sử và loader: prop-linh-afternoon/GS-1024 là 30, GS-1020 là 10, prop-studio-1022/GS-1022 là 30 theo gói Premium; rà cả các booking còn lại theo lịch sử. Loader giữ giá trị đã lưu. Gallery thiếu snapshot trả 500 INTERNAL và không lưu selection là phần Hằng phụ trách. Trong bảng trạng thái Admin, đồng bộ với conversations-customer ở b8d2773 cho cả text và bookingRequest từ hội thoại Hoàn thành: chọn A chưa có booking, chưa Hoàn thành của cùng khách; nếu không có thì tạo mới, trả conversationId nhận tin, hội thoại cũ chỉ đọc. Rà luôn dòng bookingRequest từ hội thoại đã có booking còn hoạt động theo xác nhận PO 24, giữ quy tắc riêng của text từ trang dịch vụ.

Test thay catalogue sau khi gửi proposal và sau khi tạo booking, khởi động lại để kiểm seed lịch sử, kiểm Kỷ yếu không nhân số ảnh theo sĩ số, GS-1024 tạo đúng một lần, jobId/trạng thái job và nhắc GS-1020 còn nguyên. Chạy test Admin, payment và contract-check; phân biệt kết quả thường với strict-values, nhắc Vy phần reminders thuộc Vy. Bàn giao diff, branch, SHA từng phần, các giá trị đã thấy ở response và tin nháp gửi Hằng/Vy. Chỉ gọi là SHA bàn giao cho Hằng khi SHA đã có trên remote.

### 2026-11-29 — Yến — Confirm the Premium seed scope

Bổ sung riêng Premium `editedPhotos: 30` để giữ luồng A1; để Hằng nhập metadata Kỷ yếu.

### 2026-11-29 — Vy — Order of the reminders example after PR #16

Tool: Claude Code (Claude Opus 5.5)

> Việc cần làm: Sửa ví dụ reminders để đúng thứ tự dữ liệu sau khi PR #16 đã merge.
>
> Tạo nhánh vy/reminders-order từ origin/main mới nhất. Đọc AGENTS.md, contract reminders, dữ liệu GS-1020/GS-1024 và logic sắp xếp hiện tại.
>
> Chỉ sửa docs/api/reminders.md, brief.md, AI-LOG.md. Kiểm tra đoạn khoảng dòng 38; đưa nhắc GS-1020 trước GS-1024 nếu đúng thứ tự thời gian API thực sự trả về. Không đổi logic mock chỉ để khớp ví dụ.
>
> Ghi brief trước, commit contract riêng, AI-LOG sau cùng. Chạy contract-check thường và --strict-values trên các mock mới, cùng npm run check và npm test.
>
> Nếu API trả thứ tự khác dự đoán thì báo dữ liệu thực tế trước khi sửa. Mở PR vào main, nhờ thành viên khác review; chưa tự merge.

### 2026-11-29 — Vy — Remaining payment reads the saved photo choice

Tool: Claude Code (Claude Opus 5.5)

> Việc cần làm: Sau khi #25 merge, đổi readyForRemaining() từ cờ booking.photosChosen sang lựa chọn ảnh khách đã lưu.
>
> Tạo nhánh vy/remaining-saved-selection từ origin/main mới nhất. Đọc AGENTS.md, mock/payment-rules.mjs, mock/previews.mjs, contract payments/gallery và test hiện có.
>
> Chỉ sửa module quy tắc thanh toán, test mới của mình, brief và AI-LOG. Import hasSavedSelection(booking) từ kho của Hằng, giữ nguyên các điều kiện khác và kiểm tra không tạo vòng import. Không tự xóa photosChosen trong file của Hằng/Yến.
>
> Test phải chứng minh: khi các điều kiện khác đã đủ, chưa lưu lựa chọn thì không trả 70% được dù cờ mẫu là true; lưu lựa chọn hợp lệ rồi thì được dù cờ mẫu là false. Kiểm cả dữ liệu, không chỉ HTTP.
>
> Ưu tiên kiểm qua API gallery. Nếu API lưu chưa có thì báo rõ, không tự mở rộng làm endpoint hoặc giả lập thành công. Nếu cần đổi contract thì viết và commit contract trước code.
>
> Brief trước, mock và test tách commit, AI-LOG cuối. Chạy các gate, test payments và contract-check thường/strict. Mở PR, nhờ review, báo branch/SHA trong Issue #24. Chưa tự merge.

### 2026-11-29 — Yến — Sample payment expiry for issue #15

> Làm issue #15 riêng trên yen/payment-expiry từ main mới nhất. #14 đã merge. Đồng bộ ví dụ GS-1022 pay-9001/pay-9002 trong bookings-admin.md trước, rồi rà mọi khoản thanh toán mẫu trong studio.json: expiresAt = createdAt + 15 phút, đúng múi giờ. Kiểm khóa đổi/hủy GS-1021 khi thanh toán còn hiệu lực và khi hết hạn; rà fixtureDeadlines trước khi thay. Giữ nguyên dữ liệu Hằng/Yến mới ghép, tránh sửa đồng thời cùng seed với #16. Chạy contract-check và regression payment/Admin. Bàn giao SHA, diff, kết quả, mô tả PR riêng ghi Closes #15. Có thể giao lúc đang chờ Vy nếu đã điều phối phần seed.

### 2026-11-29 — Yến — Publish issue #15

> Ok publish và mở PR đi

### 2026-11-29 — Vy — Shared typography (base.css, layout.css) and the F11 typography follow-up

Tool: Claude Code (Claude Sonnet 5.5)

> Mình chọn hướng B, chia thành hai phần:
>
> 1. Typography dùng chung — PR riêng
>
> - Tạo nhánh vy/shared-typography từ main mới nhất.
> - Báo Yến và Hằng trước khi sửa base.css, layout.css.
> - Đối chiếu Figma rồi chỉnh độ đậm, line-height của tiêu đề và typography của label, hint, error. Không mặc định mọi heading đều có cùng kích thước hoặc line-height.
> - Không đổi token, font family, chức năng hoặc cấu trúc layout trong lần này.
> - Kiểm ảnh hưởng tới các màn đang dùng các quy tắc đó, đặc biệt đăng nhập, A1 và form hiện có. Kiểm ba độ rộng, chữ 200%, tương phản và focus.
> - Ghi brief trước, AI-LOG cuối, chạy các gate, mở PR và nhờ Yến/Hằng review. Chưa tự merge.
>
> 2. Phần riêng F11 — tiếp tục PR #22
>
> Sau khi PR typography chung được duyệt và merge, ghép main vào vy/f11-superadmin, rồi sửa các dòng 3–5 trong bảng: nhãn cột, nhãn thẻ, e-mail và “Ngày tạo”, theo Figma. Không thêm các override cho phần đã sửa chung.
>
> Kiểm lại S1/S2 và dialog ở 360/768/1280 px, chữ thường/200%, kèm ảnh đối chiếu. Thay đổi chữ có thể làm nội dung xuống dòng khác; phải kiểm lại tràn, chồng và cắt chữ.
>
> Chưa sửa kerning hoặc lining-nums trong đợt này. Không mở rộng sang các khác biệt ngoài typography.

Follow-up order (2026-11-29, before acting):

> Riêng PR #32, mình cho phép merge khi các gate và CI xanh trên SHA mới nhất, không cần chờ Yến/Hằng duyệt. Ghi rõ ngoại lệ do Vy quyết định trong AI-LOG, không ghi là đã có review độc lập nếu chưa có.
>
> Thông báo quyết định trong PR rồi merge bằng merge commit. Không coi các lỗi có sẵn được liệt kê là đã sửa.
>
> Sau đó ghép main vào vy/f11-superadmin, xử lý .field-hint theo typography mới và làm tiếp phần riêng F11 theo Figma. Kiểm lại ba độ rộng, chữ thường/200%, chạy các gate rồi cập nhật PR #22. Chưa tự merge #22.

Second follow-up order (2026-11-29, before acting):

> oke chọn cách 1, nma nói rõ với Hằng là trong rubic k quy định + với mình sẽ theo Figma làm chuẩn khi làm

### 2026-11-29 — Vy — Review PR #16 (Admin package pricing and GS-1020)

Tool: Claude Code (Claude Opus 5.5)

> Review PR #16 của Yến, đối chiếu với AGENTS.md, brief, contract và các test liên quan đến giá gói Admin, GS-1020.
>
> Kiểm tra diff mới nhất, lịch sử review và đúng SHA Yến nhờ xem lại. Chạy npm run check, test liên quan và contract-check thường/`--strict-values`. Báo kết quả thực tế, không lấy kết quả lần trước thay cho lần này.
>
> Không sửa tính năng của Yến. Nếu có lỗi hoặc yêu cầu sửa chưa xử lý thì bình luận cụ thể và chưa merge. Nếu đạt, CI xanh trên đúng SHA đã review và không còn yêu cầu sửa thì đăng review rồi merge vào main bằng merge commit.
>
> Nếu nhánh cần cập nhật main, báo trong PR trước khi làm hộ; chỉ giải quyết phần tích hợp. Xung đột liên quan logic chưa rõ thì dừng hỏi.
>
> Khi xong, báo link PR, SHA đã review, kết quả kiểm tra và merge SHA nếu đã merge. Không kèm chữ ký “Generated by Claude Code”.

### 2026-11-29 — Vy — Review PR #25 (preview and selection store)

Tool: Claude Code (Claude Opus 5.5)

> Review PR #25 về kho ảnh của Hằng trên main mới nhất, theo AGENTS.md, contract và phạm vi PR.
>
> Nếu cần ghép main, báo trong PR trước khi cập nhật nhánh Hằng. Chỉ gỡ xung đột tích hợp; đọc kỹ để giữ đúng nội dung brief và AI-LOG, không mặc định chọn toàn bộ hai phía.
>
> Kiểm tra kho ảnh, kho lựa chọn, quyền truy cập và các hàm hasSavedSelection, selectionOf, saveSelection. Xác nhận dữ liệu seed GS-1022 hiện ra sao và API lưu lựa chọn đã có hay chưa; báo rõ để mình làm bước thanh toán 70%.
>
> Chạy test liên quan, contract-check thường/strict, npm run check và npm test. Nếu có lỗi thì yêu cầu sửa, chưa merge. Nếu đạt, CI xanh trên SHA đã review và không còn yêu cầu sửa thì review rồi merge bằng merge commit.
>
> Báo link PR, kết quả, merge SHA và cập nhật tình trạng bàn giao trong Issue #24. Không kèm chữ ký tự động.

### 2026-11-29 — Vy — Review PR #26 (payment expiry, Issue #15)

Tool: Claude Code (Claude Opus 5.5)

> Kiểm tra PR #26 của Yến về hạn thanh toán 15 phút và toàn bộ yêu cầu trong Issue #15.
>
> Đọc trạng thái mới nhất. Nếu nhánh chưa cập nhật theo main, bình luận báo Yến rồi ghép main và xử lý xung đột trên chính nhánh PR. Không tạo PR thay thế, không force push hoặc viết lại lịch sử.
>
> Kiểm tra contract, mock, dữ liệu mẫu và test: expiresAt đúng quy tắc 15 phút, các khoản mẫu đáp ứng Issue #15, khóa hủy/đổi giờ dùng đúng hạn thanh toán.
>
> Nếu phát hiện lỗi rõ ràng trong phạm vi này, được sửa luôn: báo Yến trong PR trước khi sửa, ghi brief trước, tạo commit mới theo từng phần và cập nhật AI-LOG sau cùng. Contract thay đổi phải được commit trước code. Nếu cần mở rộng phạm vi hoặc quyết định nghiệp vụ chưa rõ thì hỏi mình.
>
> Chạy test liên quan, toàn bộ test, contract-check thường/strict và npm run check. Push các commit vào chính PR #26, báo rõ phần đã sửa và nhờ Yến hoặc Hằng kiểm lại phần bổ sung.
>
> Nếu không sửa code, review đạt thì được merge. Nếu có sửa code, chờ người khác xác nhận phần sửa trước khi merge. Cả hai trường hợp đều cần CI xanh trên SHA cuối và không còn yêu cầu sửa; dùng merge commit.
>
> Chỉ đóng Issue #15 khi mọi yêu cầu đã xử lý. Báo SHA đã kiểm tra, các thay đổi, kết quả test và merge SHA nếu đã merge. Không kèm chữ ký “Generated by Claude Code”.

### 2026-11-29 — Vy — Review PR #17 (A1 and the shared header)

Tool: Claude Code (Claude Opus 5.5)

> Review PR #17 của Yến theo phạm vi thực tế của PR, brief, contract và Figma.
>
> Kiểm tra nhánh đã cập nhật theo main mới nhất chưa. Nếu cần làm hộ phần tích hợp, báo trong PR trước; không tự sửa chức năng của Yến. Đọc kỹ các thay đổi Layout và StudioHeader để xác định F11 cần tích hợp thế nào sau khi merge.
>
> Chạy các gate và kiểm luồng A1, phân quyền, lỗi form, loading/error/empty, bàn phím và giao diện 360/768/1280 px. Đối chiếu Figma đang chạy nếu có bản export, không kết luận chỉ từ mã nguồn.
>
> Nếu có lỗi thì bình luận và chưa merge. Nếu đạt, CI xanh trên đúng SHA đã review và không còn yêu cầu sửa thì review rồi merge bằng merge commit.
>
> Báo kết quả, merge SHA và những điểm F11 cần ghép vào header mới. Không kèm chữ ký tự động.

Follow-up order (2026-11-29, before acting):

> Khoan yêu cầu Yến nâng cả 21 chỗ lên 16 px. Mình vừa đối chiếu rubric: PA#2 ghi “Body text 16 px or larger”; PA#3 dẫn lại yêu cầu responsive/semantic nhưng không nhắc rõ ngưỡng này và không nói mọi chữ đều phải ≥16 px.
>
> Quy định “mọi chữ người dùng cần đọc đều từ 16 px” nằm trong FRONTEND.md §9.2 của nhóm, rộng hơn nguyên văn rubric. Vì vậy, hãy kiểm lại nhận xét cỡ chữ:
>
> - Phân loại từng chỗ là chữ nội dung, nhãn, badge, chú thích hay thành phần khác; đối chiếu với Figma.
> - Phân biệt rõ yêu cầu của thầy và quy định nhóm. Chưa kết luận mọi chữ dưới 16 px đều vi phạm rubric.
> - Báo đề xuất cỡ chữ phù hợp và câu cần chỉnh trong quy định nhóm. Chưa sửa code hoặc quy định cỡ chữ trong lần này.
>
> Nếu review đã ghi quy định nhóm thành yêu cầu trực tiếp của thầy, thêm bình luận đính chính trong PR, không xóa lịch sử.
>
> Về chuông Admin: mình chấp nhận tạm thời việc chưa nối API, không yêu cầu Yến làm thêm trước khi merge. Tạo Issue theo dõi để xử lý sau, ghi rõ hiện nút chưa có chức năng thông báo thật.
>
> Riêng PR #17, mình cho phép merge trước, chấp nhận các điểm cỡ chữ và chuông đang chờ xử lý. Đây là ngoại lệ do Vy quyết định, cần ghi trong AI-LOG; không ghi các điểm đó đã được sửa. Kiểm tra SHA mới nhất, các gate và CI; nếu không có lỗi chặn khác thì merge bằng merge commit. Báo merge SHA và link Issue.
>
> Về AI-LOG: hai dòng “None recorded…” / “No assistant errors…” trước đó áp dụng cho cả PR #29 và review PR #26, mỗi entry riêng. Entry review #17 phải ghi các lỗi script đã báo, không dùng “No assistant errors”. Thư mục wt26 đang khóa thì để nguyên.

Second follow-up order (2026-11-29, before acting; the assistant is now Claude Sonnet 5.5):

> Chốt entry review PR #17 như sau:
>
> - **Rejected:** Did not require all small text to be raised to 16 px or the Admin bell to be removed before merging. Vy explicitly accepted these outstanding items for PR #17; the bell is tracked in Issue #30, and the typography convention will be discussed separately.
> - **Went wrong → caught by → told it:** The browser script produced false failures for three menu interactions and the native date-picker focus → caught by a second probe → corrected the verification and distinguished script faults from application faults. The review also counted 21 font-size rules instead of 20 and applied the body-text rule to every small-text element → caught after Vy requested a rubric comparison and recheck → corrected the count and scope in a PR comment.
>
> Bổ sung bằng commit mới, không sửa lịch sử. Làm tiếp lần lượt:
>
> 1. Push nhánh F11: Kiểm tra các commit chưa push, bảo đảm không có thay đổi ngoài ý muốn; chạy các gate rồi push vy/f11-superadmin. Báo SHA cuối và CI.
> 2. Gỡ xung đột PR #29: Trên vy/remaining-saved-selection, merge origin/main mới nhất, không rebase. Giữ điều kiện hasSavedSelection(booking), các test hồi quy và đầy đủ entry tài liệu. Nếu xung đột logic chưa rõ thì báo trước, không tự chọn một phía. Chạy lại toàn bộ test, test payments, test remaining-selection, contract-check thường/strict và npm run check. Push, đợi CI trên SHA mới nhất rồi cập nhật branch/SHA trong Issue #24 và nhờ Hằng review lại. Chưa merge PR #29.
> 3. Chưa đổi quy định typography hoặc thêm token. Câu §9.2 và các token mới hiện chỉ là đề xuất, chưa được mình chốt.
>
> Có một điểm cần sửa cách diễn đạt trong báo cáo: bảng ghi “AGENTS.md không vi phạm”, nhưng phía dưới lại phân loại tên khách 15 px là chữ nội dung cần 16 px. Hãy làm rõ trường hợp đó, không kết luận toàn bộ PR đều phù hợp quy định cỡ chữ. Việc merge đã dựa trên ngoại lệ, không phải xác nhận mọi điểm đều đạt.

### 2026-11-29 — Vy — Update F11 in PR #22 (shared header, 200 % text, text-size rule)

Tool: Claude Code (Claude Sonnet 5.5)

> Làm tiếp **bước 7 trên `vy/f11-superadmin`, cập nhật PR #22**, chưa làm #20.
>
> **Chốt lại quy định cỡ chữ:** Mình quyết định không áp ngưỡng tối thiểu 16 px cho mọi chữ hoặc tiếp tục giữ nó như quy định bắt buộc của nhóm trong PA#3. Không tự suy rộng yêu cầu PA#2 thành yêu cầu PA#3 khi rubric không ghi rõ.
>
> - Figma là chuẩn typography; vẫn phải kiểm chữ dễ đọc, tương phản, không cắt/chồng và dùng được khi phóng chữ 200%.
> - Đây là chỉ dẫn thay thế quy định cỡ chữ liên quan trong `AGENTS.md` §5 và `FRONTEND.md` §9.2. Cập nhật hai tài liệu cho nhất quán bằng commit tài liệu riêng, ghi quyết định của Vy trong AI-LOG.
> - Không sửa rubric của thầy, không viết lại entry lịch sử hoặc tự đổi toàn bộ cỡ chữ của các màn. Chưa thêm token mới trong việc này.
>
> **Phần F11:**
>
> 1. Ghi brief trước, rồi merge `origin/main` mới nhất vào nhánh, không rebase. Giữ đầy đủ nội dung hợp lệ khi giải quyết xung đột.
> 2. Báo Yến trước khi sửa phần header dùng chung. Tích hợp “Tài khoản Admin” và “Cài đặt” cho Superadmin vào `StudioHeader`, dùng `/he-thong/tai-khoan` làm trang chủ vai trò. Giữ nguyên điều hướng và chức năng của các vai trò khác.
> 3. Tái hiện và sửa hai lỗi S1 khi chữ 200%: cuộn ngang và nút Đóng vượt mép. Không tăng chữ đồng loạt lên 16 px hoặc ẩn overflow để né lỗi.
> 4. Kiểm lại S1/S2, dialog, thanh lưu, footer, focus và phân quyền ở 360/768/1280 px, chữ thường/200%, cùng các mock mode và gate.
> 5. Bổ sung ghi chú có ngày về việc PR #29 đã được Hằng review và merge; không sửa lời ghi nhận đúng ở thời điểm entry cũ.
>
> Không cần đăng thêm nhận xét yêu cầu nâng tên khách lên 16 px theo quy định nhóm đã bỏ. Nếu cần làm rõ review cũ, ghi rằng quyết định typography của nhóm đã thay đổi, không khẳng định rubric PA#2 chưa từng có yêu cầu này.
>
> Commit từng phần, AI-LOG cuối; push vào PR #22, theo dõi CI trên SHA mới nhất và nhờ Yến re-review. Chưa tự merge.

### 2026-11-29 — Vy — F11 typography against the running Figma export

Tool: Claude Code (Claude Sonnet 5.5)

> Mình kiểm tay thấy typography F11 vẫn khác Figma. Hãy đối chiếu riêng phần chữ trên hai bản đang chạy: tiêu đề trang, mô tả, nhãn, bảng/thẻ, nút, dialog và cài đặt.
>
> Kiểm tra font thực tế được trình duyệt render, file font có tải thành công không, có dùng fallback hoặc tự tạo nét đậm không. Đối chiếu từng thuộc tính: font-family, font-weight, font-size, line-height và letter-spacing. Không kết luận khớp chỉ vì CSS ghi cùng tên font.
>
> Chụp cùng vị trí, cùng kích thước và zoom; báo bảng khác biệt cùng file gây ra. Figma là chuẩn typography, không còn áp ngưỡng 16 px của nhóm.
>
> Lần này tập trung vào chữ, không sửa lan sang bố cục hoặc chức năng. Chưa chỉnh code trước khi báo rõ nguyên nhân và phạm vi, nhất là phần thuộc base.css, token hoặc component dùng chung.


### 2026-11-29 — Vy — Typography rule in AGENTS.md and FRONTEND.md on main

Tool: Claude Code (Claude Sonnet 5.5)

> oke merge rồi cập nhật AGENTS.md và FRONTEND.md trên main
> k cần ghi chú gì thêm cho Hằng âu

### 2026-11-29 — Hằng — Integrate the shared foundation and implement the F9 mock API

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Request prepared on `hang/customer-staff-mock` at `70020e9`.

> Tôi tiếp tục F9 trên hang/customer-staff-mock: tích hợp nền đã bàn giao, chốt contract rồi làm API gallery, lưu lựa chọn, nhận ảnh và trả byte preview. Đọc AGENTS.md, gallery.md, staff-jobs.md, các module store/payment/Admin liên quan và bộ bàn giao ../PA-3/issue-24-handoff/. Giữ checkpoint mock hiện có, không khảo sát lại toàn dự án. Tôi tự fetch, merge, stage, commit và push; bạn không Git mutation (kể cả add -N), không đổi nhánh/worktree, không chạy thêm agent. client/dist/ giữ nguyên. Lượt này chưa làm client/UI.
>
> Trước khi sửa, kiểm branch/HEAD/status và so với main mới. #16 đã merge ở 5d178f3, chứa snapshot editedPhotos từ nhánh Yến bàn giao a7d9df7; #25 đã merge ở 97ad374, chứa store/selection seed GS-1022. #29 của Vy chuyển readyForRemaining sang hasSavedSelection, đang được review riêng; xác minh trạng thái/SHA mới nhất, không tự review lại hoặc viết helper thay Vy. origin/main local có thể cũ. Trước tiên đưa tôi lệnh Git cụ thể để tích hợp nền cần thiết vào nhánh này và danh sách conflict dự kiến; nếu thiếu nền thì dừng ở checkpoint đó để tôi thực hiện. Không chép đè file Admin từ SHA cũ hoặc viết lại phần snapshot đã có. Sau khi tôi tích hợp và báo tiếp tục, kiểm diff thật rồi làm các bước dưới.
>
> Khi ghép store, giữ loader và selection GS-1022 của #25, cộng đủ 12 preview GS-1020 đang có trên nhánh này với 3 preview GS-1022; không đổi ID, byte, uploadedAt hay lựa chọn seed. Chỉ có một store RAM. Giữ lịch sử cả hai bên trong brief/AI-LOG, các cải tiến multipart và filename đã chốt. Sửa test staff “seed locks” đang giả định GS-1022 chưa chọn ảnh cho đúng seed mới; giữ một ca riêng kiểm chưa có lựa chọn vẫn khóa bắt đầu chỉnh. Không xóa photosChosen hoặc tự sửa payment-rules của Vy. Xác nhận snapshot GS-1020 = 10, GS-1022 và proposal tạo GS-1024 = 30; catalogue Kỷ yếu vẫn theo dữ liệu thật của nhánh Hằng (60 ảnh), không ghi đè seed chung để ghép cho qua test. Báo SHA nguồn catalogue dùng trong bàn giao cho Yến, không tự gửi tin.
>
> Cập nhật contract gallery.md trước code: Yến đã xác nhận gallery đọc photoLimit từ booking.editedPhotos, không fallback catalogue. Sau kiểm xác thực/quyền và tìm booking, thiếu snapshot thì trả 500 INTERNAL theo error shape chung và message “Có lỗi xảy ra, vui lòng thử lại.” cho các thao tác gallery cần snapshot, kể cả PUT selection; không ghi một phần hoặc đổi lựa chọn cũ. Ghi rõ thứ tự kiểm và phạm vi lỗi này trong từng endpoint liên quan, không kéo snapshot thành điều kiện truy cập byte ảnh nếu contract không yêu cầu. Thay ghi chú snapshot “chưa triển khai” bằng nguồn bàn giao đã kiểm; cập nhật Dependencies/Changes và ví dụ lỗi cần thiết. Giữ các quyết định nghiệp vụ khác đã chốt. Chỉ sửa docs/api/gallery.md và mục index liên quan nếu thực sự cần; không sửa contract Admin/payment của đồng đội. Chạy check/diff-check và dừng để tôi commit contract trước khi bạn viết handler.
>
> Sau khi tôi commit contract và báo tiếp tục, triển khai đủ GET /api/bookings/{code}/gallery, PUT /api/bookings/{code}/selection, POST /api/bookings/{code}/receive và GET /api/previews/{photoId} theo contract. Tách module gallery, nối server/transport tối thiểu bằng Node built-ins. Dùng booking/jobs/payments và store chung; canPayRemaining gọi readyForRemaining đã tích hợp từ Vy, không nhân đôi điều kiện. Kiểm quyền owner và staff theo đúng assignment/job type trong contract; byte ảnh có Content-Type và cache policy đúng, không public static. Handler PUT kiểm body, ID trùng/sai/khác booking, giới hạn snapshot và khóa trước khi gọi primitive saveSelection. Pending remaining vẫn được đổi lựa chọn; thành công khóa bản lưu gần nhất. Nhận ảnh chỉ khi đủ điều kiện contract, cập nhật booking và hội thoại chung, lần hai trả lỗi đúng; không tạo payment flow hoặc trạng thái riêng. Normal/slow/error/empty dùng cơ chế mock hiện có, empty chỉ đổi response và không ghi selection rỗng vào store.
>
> Viết test HTTP có giá trị cho quyền, lỗi và dữ liệu: lưu 0/1/đúng giới hạn/vượt giới hạn, ID sai/trùng/khác booking, reload/read lại, lỗi giữ lựa chọn cũ, thiếu snapshot trả 500 mà không đổi dữ liệu, đổi catalogue không đổi photoLimit. Kiểm biên 10/11, 30/31, 60/61 bằng fixture cô lập; không nhồi ảnh/test data vào seed dùng chung. Kiểm chưa chọn thì trả 70% bị từ chối, lưu qua API rồi tạo payment được, pending/failure vẫn đổi selection, success khóa bản mới nhất; kiểm save/payment result đồng thời không ghi sau khóa. Kiểm nhận ảnh thiếu tiền/link, thành công và lần hai, trạng thái hội thoại; kiểm byte thật, quyền ảnh và restart phục hồi seed. Dùng dữ liệu RAM hoặc mock riêng cho fixture lỗi, không thêm HTTP control route phục vụ test và không sửa handler Admin chỉ để mở đường test.
>
> Phạm vi code: module gallery mới, server/transport cần thiết, store/seed preview khi tích hợp, test gallery và test staff bị ảnh hưởng; tài liệu mock liên quan và AI-LOG công việc thực tế. Nếu phải sửa logic Admin/payment/shared loader ngoài tích hợp đã thống nhất thì báo nguyên nhân và diff đề xuất trước. Chạy npm run check, npm test, git diff --check và contract-check thường/strict trên các mock mới do bạn tạo; giữ thứ tự ví dụ toàn bộ contract, ghi lỗi baseline riêng nếu có, không sửa checker hoặc contract đồng đội để xanh. Không dùng/dừng mock người dùng; không cần browser, axe/W3C hoặc client build ở lượt mock này. Bổ sung AI-LOG đúng tool/model, nguồn SHA và kiểm thực tế, không bịa hash hoặc ghi hoạt động Codex. Cuối lượt báo diff, bằng chứng test, phần còn chờ, lệnh stage tách mock → test → hồ sơ; chưa push/mở PR/đóng Issue #24. Tôi review trước khi nối route/container với UI F9.

### 2026-11-29 — Hằng — Merge the shared foundation and resolve mock integration conflicts

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> Tôi giao bạn tự tích hợp main vào hang/customer-staff-mock và giải conflict, không chuyển việc sửa từng file sang tôi. Riêng lượt tích hợp này, tôi cho phép bạn fetch origin, merge origin/main bằng merge commit, stage đúng các file liên quan và commit merge sau khi kiểm tra đạt. Quyền này thay checkpoint “tôi tự fetch/merge/stage/commit” trong brief F9 trước, chỉ áp dụng việc tích hợp nền; chưa cho phép push, mở PR, merge PR trên GitHub, đổi nhánh, rebase/amend/reset/stash hoặc sửa config. Không chạy thêm agent. Ghi ngoại lệ quyền Git này vào AI-LOG.
>
> Kiểm branch/HEAD/status và merge đang dở trước khi làm. Nếu tôi đã bắt đầu merge thì tiếp tục giải nó, không khởi động merge thứ hai. Giữ mọi thay đổi ngoài phạm vi; client/dist/ để nguyên untracked, không add/xóa/ignore. Prompt này tôi commit trước khi giao bạn. Fetch origin để lấy main mới; kiểm #29, nếu đã merge thì lấy luôn qua main, nếu còn mở thì tích hợp main hiện có và ghi rõ helper còn chờ, không tự sửa payment-rules hoặc nhập head PR chưa merge. Không cần đợi #29 để giải conflict nền hiện tại.
>
> Tự giải toàn bộ conflict và rà cả phần auto-merge: lấy store của #25 trên main làm nền, giữ loader/selection seed và export tương thích; gộp 12 preview GS-1020 với 3 GS-1022, giữ nguyên ID/byte/timestamp và thứ tự lựa chọn GS-1022. Hai phiên bản store khác cả loader và khởi tạo selection, không chỉ comment. Giữ catalogue đầy đủ của nhánh tôi (Kỷ yếu 60 ảnh, pricing/headcount/alt và metadata), đồng thời giữ snapshot editedPhotos và mọi cập nhật payment/expiry từ main; không chọn nguyên ours/theirs cho studio.json. Giữ staffRoutes, MAX_PHOTO_BYTES, transport/multipart và các sửa filename hiện có. Giữ đủ các entry brief/AI-LOG hai phía, không xóa hoặc viết lại lịch sử.
>
> Sửa test staff “seed locks” theo selection GS-1022 đã có, giữ ca độc lập chứng minh chưa lưu lựa chọn vẫn khóa bắt đầu chỉnh. Rà test preview/payment được đưa vào, điều chỉnh fixture/assertion thật sự thay đổi do gộp seed, không bỏ kiểm nghiệp vụ để xanh. Cập nhật comment/README theo nhánh tích hợp: server hiện import store nên validation/nạp byte chạy lúc khởi động; schedule vẫn parse JSON. Giữ phân biệt các endpoint đã có với gallery/selection/receive chưa triển khai. Chưa viết handler F9 ở lượt này.
>
> Kiểm đủ 15 preview, selection GS-1022 đúng và locked theo payment, snapshot GS-1020 = 10, GS-1022 = 30 và proposal tạo GS-1024 = 30. Chạy npm run check, npm test, diff-check cả working tree/index và kiểm không còn conflict marker hoặc unmerged entry. Khởi động mock riêng, chạy contract-check thường/strict trên các instance mới; chỉ dừng process bạn tạo. Nếu gate lỗi thì tìm và sửa đúng lỗi tích hợp; không commit khi check/test còn đỏ, không tự sửa checker hoặc logic đồng đội ngoài phạm vi để qua gate. Nếu có lỗi nền ngoài phạm vi thì báo bằng chứng và giữ checkpoint chưa commit.
>
> Khi kiểm đạt, stage danh sách file cụ thể (không git add .), ghi AI-LOG công việc tích hợp thực tế cùng quyền Git, nguồn SHA và kết quả, rồi hoàn tất merge commit với message tiếng Anh. Không bịa SHA của chính commit đó trong nội dung nó. Nếu main đã là ancestor và không cần merge, báo đúng trạng thái; chỉ commit sửa tích hợp thực sự cần thiết, không tạo merge giả. Cuối lượt báo merge SHA, file conflict/cách giải, kết quả kiểm, git status và phụ thuộc #29 còn chờ hay đã có. Dừng để tôi review trước checkpoint sửa contract F9 của brief trước; chưa push hoặc triển khai API/UI.

### 2026-11-29 — Hằng — Integrate PR 29 without losing the uncommitted F9 handlers

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> #29 đã merge vào main ở 82535e5, sau commit giải conflict ce08757. Bạn tích hợp helper thật vào hang/customer-staff-mock, giữ toàn bộ handler/test F9 chưa commit. Tôi cho phép fetch, merge main bằng merge commit, stage đúng file và commit phần tích hợp sau khi check/test liên quan đạt; không push, đổi nhánh, stash/reset/rebase/amend hoặc chạy thêm agent. Đây là phần tiếp nối quyền tích hợp trước, không cấp quyền tự commit handler F9.
>
> Kiểm Git và diff trước. Vì đang có thay đổi tracked và file mới của F9, sao lưu nguyên byte từng file đang đổi cùng diff/manifest SHA-256 ra thư mục riêng ngoài repo trong ../PA-3/; không sao chép hoặc đụng client/dist/. Đọc lại và so hash để xác nhận bản sao đầy đủ. Nếu Git chặn merge vì file chồng lấn, chỉ được restore đúng các tracked file đã sao lưu/đối chiếu thành công, không dùng lệnh diện rộng hoặc xóa file mới. Giữ các file F9 mới ngoài index. Giải conflict main, giữ đủ lịch sử brief/AI-LOG và toàn bộ 15 preview/selection/snapshot/catalogue đã ghép. Không nhập code từ head PR cũ hoặc tự viết lại helper.
>
> Tách checkpoint tích hợp với code F9: trước commit merge, chỉ áp dụng sửa tương thích test cần thiết của nền. Trong remaining-selection.test.mjs của Vy, dùng ID thực do addPreview trả về thay giả định ảnh thêm mới luôn là 001/002, vì seed đã có 12 ảnh; giữ assertion nghiệp vụ. Báo rõ phần điều chỉnh fixture để tôi bàn giao Vy. Với test staff “a paid remaining without a saved choice…”, dựng tình huống phòng vệ trong RAM của mock riêng: payment đã trả nhưng store không có selection vẫn không cho bắt đầu chỉnh; không dùng photosChosen để vượt helper mới. Không mở HTTP control route hoặc sửa seed/handler production. Cho mỗi test Vy tự chuẩn bị selection nếu đang phụ thuộc ca trước. Cập nhật comment và AI-LOG tích hợp thực tế, có nguồn SHA.
>
> Nếu tạm restore phần F9, sau commit merge hãy khôi phục có chọn lọc toàn bộ thay đổi từ bản sao, gộp AI-LOG/comment thay vì ghi đè bản mới; so manifest/diff chứng minh không mất handler, route, test và hồ sơ. Phần F9 vẫn chưa commit. Không stage gộp handler vào commit merge. Nếu cách tách không an toàn hoặc test nền có lỗi ngoài tích hợp thì giữ bản sao và dừng báo, không tự xóa hay commit checkpoint test đỏ.
>
> Kiểm helper gọi hasSavedSelection, không thêm cờ photosChosen tạm. Khi F9 được khôi phục đầy đủ, cập nhật trạng thái #29 trong gallery.md, comment/test/README/AI-LOG đang nói “needs #29” hoặc còn chờ; giữ kết quả fail cũ như lịch sử có nhãn. Chạy check và test nền trước commit merge; sau khôi phục chạy npm run check, npm test toàn bộ và contract-check thường/strict trên mock riêng. Chứng minh đủ luồng lưu selection qua HTTP → trả remaining → khóa bản cuối → Nhận ảnh, cùng race và snapshot lỗi. Không sửa checker để che ca byte ảnh strict đã ghi giới hạn. Báo số test và FAIL thực tế, phân biệt với scratchpad. Cuối lượt đưa merge SHA, diff F9 còn lại, bằng chứng không mất file và lệnh stage tách mock/test/hồ sơ theo brief trước. Dừng để tôi review, chưa commit F9 hoặc push.

### 2026-11-29 — Hằng — Check the snapshot before the receive request body

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> Tôi review F9 sau merge 442a640 và còn một lỗi thứ tự validation. Trong mock/gallery.mjs, receive truyền lỗi body vào ownBooking, khiến body thừa field trả 400 trước bước tìm booking/chủ booking/snapshot. Với chủ booking GS-1020 thiếu editedPhotos và body { "unexpected": true }, hiện trả 400 VALIDATION_FAILED; gallery.md yêu cầu 500 INTERNAL sau các kiểm token/role/query/code/booking/owner, trước kiểm body. Sửa thứ tự trong handler theo contract, giữ validation body nhưng thực hiện sau kiểm snapshot; không chuyển lỗi body lên trước quyền hoặc booking lookup. Không sửa contract để khớp implementation.
>
> Thêm hồi quy HTTP cho receive với body thừa field và body JSON không phải object khi thiếu snapshot: 500, selection/savedAt/booking/hội thoại không đổi. Kèm kiểm không token, sai role/khác chủ và booking không tồn tại vẫn được xử lý trước body; booking có snapshot hợp lệ vẫn từ chối body sai bằng 400. Dùng fixture RAM và harness sẵn có, không sửa seed hoặc thêm route test. Chỉ sửa gallery.mjs, gallery.test.mjs và entry AI-LOG công việc thực tế của bạn; giữ toàn bộ F9 chưa commit. Chạy test gallery, npm run check, npm test và diff-check; báo bằng chứng trước/sau. Không Git mutation, push hoặc mở PR. Dừng để tôi review trước các commit F9 theo kế hoạch cũ.

### 2026-11-29 — Hằng — Correct the catalogue and gallery AI-LOG commit attribution

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/customer-staff-mock` at `b0d7673`, PR #31.

> Sửa đúng lỗi hồ sơ trên hang/customer-staff-mock để tôi cập nhật PR #31. Trong AI-LOG.md, entry “2026-11-27 — Hằng — Implement the catalogue mock” đang có dòng Changed nói về gallery với SHA 68fe5de/6bc5734/c0ed807. Đây là lỗi Codex thay nhầm dòng khi điền SHA, không phải lỗi Claude triển khai catalogue. Kiểm branch/HEAD/status trước, không sửa code hoặc nhánh F1/F3/F9, không chạy thêm agent. Tôi tự stage/commit/push; bạn không Git mutation.
>
> Đọc nguyên hai entry catalogue và “2026-11-29 — Hằng — Implement the gallery, selection and Nhận ảnh mock handlers for F9”. Đối chiếu git show b0d7673^:AI-LOG.md để lấy đúng dòng catalogue trước khi bị thay nhầm; khôi phục dòng đó và giữ nguyên các bullet file catalogue, nguồn, kết quả kiểm lịch sử. Không dùng tìm/thay thế chung theo dòng Changed: xác định entry bằng toàn bộ heading, chỉ sửa trong phạm vi heading đó. Không gán các SHA gallery cho catalogue hoặc tự đoán commit catalogue.
>
> Ghi nguồn SHA vào đúng entry gallery còn đang nói “uncommitted”: đối chiếu git show --stat 68fe5de, 6bc5734, c0ed807 và prompt sửa receive 725d606. Ghi rõ 68fe5de cập nhật contract helper, 6bc5734 chứa handler/comment/README, c0ed807 chứa test (25 ca gallery sau sửa receive); sửa receive đã làm trước commit handler/test nên không có commit code riêng. Giữ kết quả 107/111, scratchpad, 115/115 và lượt sửa receive đúng thứ tự lịch sử, không thay kết quả kiểm cũ bằng số mới. Không đổi nội dung các entry khác.
>
> Thêm ghi nhận correction ngắn cho công việc hồ sơ bạn thực sự làm, đúng tool/model và dẫn prompt này; nêu nguồn Git xác minh. Không biến hoạt động review/điền SHA của Codex thành công việc Claude, không ghi Claude là tác giả gây lỗi. Chỉ AI-LOG.md được sửa; không tạo lại brief này. Chạy npm run check và git diff --check, rà diff theo heading để chắc không sửa nhầm entry; không cần npm test/build/contract-check/browser cho lượt chỉ sửa hồ sơ. Báo diff và lệnh commit/push để tôi tự cập nhật #31; không bịa SHA commit correction chưa có. Các nhánh phụ thuộc sẽ đồng bộ bản sửa bằng merge sau, không tự sửa chúng trong lượt này.

### 2026-11-29 — Hằng — Resolve PR 31 conflicts with the updated main branch

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/customer-staff-mock` at `e76ff92`.

> PR #31 đang conflict với main ở AI-LOG.md và brief.md. Bạn tự fetch origin, merge origin/main vào hang/customer-staff-mock và giải conflict bằng merge commit. Tôi cho phép stage đúng file và commit tích hợp sau khi kiểm đạt; chưa push, gửi comment, mở/merge PR từ xa, đổi nhánh, stash/reset/rebase/amend hoặc chạy thêm agent. Tôi commit prompt này trước khi giao bạn. Kiểm branch/HEAD/status và merge đang dở; nếu đã có merge thì tiếp tục đúng checkpoint, không tạo merge thứ hai. client/dist/ giữ nguyên untracked, không add/xóa/ignore. Nếu có thay đổi ngoài prompt chưa commit thì giữ nguyên và báo trước khi xử lý.
>
> Đọc diff main mới và xác nhận danh sách conflict thực tế, không coi dự đoán hai file là chắc chắn. Trong brief/AI-LOG, giữ đủ entry và nội dung hai phía, không chọn nguyên ours/theirs hay dùng tìm-thay thế chung theo dòng Changed. Giữ correction e76ff92: entry catalogue ngày 27/11 có nội dung catalogue gốc, SHA 68fe5de/6bc5734/c0ed807 chỉ nằm đúng entry gallery, giữ entry correction. Đối chiếu theo toàn bộ heading và nội dung để phát hiện mất dòng/trùng entry; không renumber hoặc viết lại prompt lịch sử. Giữ code/mock/seed/store/gallery hiện tại của #31 và mọi thay đổi main đã được merge, không kéo UI F1/F3/F9 từ các PR draft vào nhánh mock. Nếu có conflict code ngoài hồ sơ thì rà hai phía và báo phạm vi trước khi sửa logic nghiệp vụ ngoài tích hợp.
>
> Chạy npm run check và diff-check working tree/index, xác nhận không còn unmerged entry hoặc conflict marker. Nếu main mới chỉ thêm hồ sơ, không cần lặp npm test/contract-check/build/browser; nếu thay code/mock/contract nền thì chạy test hồi quy phù hợp, npm test khi ảnh hưởng mock chung, contract-check khi contract/mock thay đổi. Ghi rõ kiểm đã chạy, không dùng kết quả CI cũ làm kiểm mới. Các lỗi khoảng trắng có sẵn từ main chỉ được để nguyên nếu đối chiếu chứng minh cùng nội dung/vị trí nguồn và ghi rõ; không bỏ qua lỗi mới do giải conflict. Không commit khi check/test liên quan còn lỗi mới chưa xử lý. Chỉ dùng/dừng mock riêng nếu phải chạy.
>
> Thêm entry AI-LOG cho công việc tích hợp thực tế, đúng tool/model, dẫn prompt và quyền Git; ghi SHA main nguồn và cách giữ lịch sử/correction. Không bịa SHA của chính merge commit trong nội dung nó. Stage danh sách file cụ thể, không git add ., hoàn tất merge commit dưới tên Git hiện có của tôi, không Co-Authored-By. Cuối lượt báo SHA merge/cha, conflict và diff so với main, bằng chứng không mất entry/correction, kiểm thực tế, git status và lệnh push đúng nhánh để tôi tự cập nhật #31. Dừng để tôi review trước push; chưa cập nhật các nhánh/PR phụ thuộc #33/#35/#36, chưa nhận CI xanh trên HEAD mới khi chưa push.

### 2026-11-30 · Vy · Cập nhật và kiểm lại F11 trong PR #22
tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

Cập nhật PR #22 trên `vy/f11-superadmin` theo `main` mới nhất, kiểm lại F11 và merge nếu đạt.

Đọc `AGENTS.md`, review mới nhất của #22, thay đổi header #40 và contract `admin.md`. Lấy head PR trên GitHub làm điểm xuất phát; giữ nguyên thay đổi local chưa commit, dùng worktree riêng nếu cần.

Ghi prompt nguyên văn vào brief theo mẫu đã chốt, commit trước khi làm. Merge `main` bằng merge commit, giữ đủ hồ sơ hai phía, header #40 và các sửa F11 đã được Yến approve.

Build mới và kiểm ở **360/768/1280 px, chữ thường và 200%**: đúng hai link Superadmin, S1/S2 dùng được, dialog không tràn, thanh lưu không che nội dung/focus/footer và gỡ vùng chừa khi rời S2. Kiểm tạo Admin, lưu cài đặt, phân quyền, bàn phím và các mock mode.

Chạy `npm run check`, `npm test`, build và contract-check thường/strict trên mock mới; ghi rõ lỗi ảnh nhị phân đã biết. Commit phần sửa riêng, AI-LOG cuối rồi push.

Nếu giữ nguyên logic đã duyệt, kiểm tra đạt và CI xanh trên SHA cuối thì **merge bằng merge commit**, kiểm CI trên `main`. Nếu phát sinh sửa logic mới, ưu tiên nhờ **Hằng review** trước.

Không sửa API/mock, token hoặc PR khác; không thêm dependency hay viết lại lịch sử. Báo SHA, kết quả kiểm, trạng thái merge và bản nháp AI-LOG.
### 2026-11-29 — Vy — PO decisions 32 and 33 (Đạt Bùi: no make-up, reason of the 09:00 clash)

Tool: Claude Code (Claude Sonnet 5.5)

> à cập nhật lại file PO theo quy định mình đã trả lời trên bài
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28887378394294291: link câu hỏi
> https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28887378394294291&reply_comment_id=28887730134259117: link câu trả lời

> mình đăng bản mà bạn chỉnh á

Follow-up message (2026-11-29, before acting; it holds the text of the answer that Vy posted, and two facts):

> Vy đã kiểm tay F11 nhé
>
> Chào các bạn Product Owner, nhóm mình muốn xác nhận thêm hai trường hợp:
> 1. [G7–G8 · Booking không có makeup] Cho nhóm mình xác nhận một ngoại lệ. Nếu gói chụp không bao gồm makeup và khách cũng không chọn thêm, khi booking chuyển sang Đã đặt lịch, hệ thống có bỏ qua việc makeup và chỉ tạo hai công việc chụp ảnh và chỉnh ảnh không?
> 2. [G5–G7 · Lý do trùng ca 09:00] Trong ví dụ của Linh, ca 09:00 bị trùng vì Mai bận 08:00–12:00. Sau khi Admin kiểm ca 14:00 và Linh đồng ý giờ mới, phiếu lịch hẹn của khách có cần hiển thị cả lý do ca 09:00 bị trùng cùng lịch mới đã chốt không?
> Cảm ơn các bạn đã đọc và trả lời câu thắc mắc của nhóm!
> Trả lời
> Chia sẻ
> Nhật Vy
>  ·
> Chào bạn, nhóm PO xác nhận hai trường hợp:
> 1. Booking không có makeup: Đúng. Nếu gói không bao gồm makeup và khách không chọn thêm, khi booking sang Đã đặt lịch hệ thống bỏ qua việc makeup, chỉ tạo việc chụp ảnh và chỉnh ảnh. Không cần phân công hay kiểm trùng lịch nhân sự makeup. Nhắc lịch tính theo mốc sớm nhất thực tế của booking, ở trường hợp này là giờ chụp.
> 2. Lý do trùng ca 09:00: Không bắt buộc lặp lại lý do bằng chữ trên phiếu lịch hẹn của khách. Lý do "Mai bận 08:00–12:00" phải được nêu bằng chữ ở bước kiểm tra lịch/tư vấn, kèm phương án giờ khác. Sau khi Linh đồng ý, màn Lịch của tôi cần hiển thị rõ lịch đã chốt (makeup 13:00–14:00, chụp 14:00–16:00) cùng trạng thái, gói, giá, cọc 30% và phần còn lại. Nhóm nào muốn gạch ca 09:00 trên timeline như màn 3 của brief thì được, không bắt buộc. Lịch sử tư vấn vẫn nằm trong hội thoại để khách xem lại.
> Cảm ơn nhóm đã đặt câu hỏi!
>
> đây là ndung PO 32 33 nhé
> mình đa merge luôn nhánh 31 rồi nhen


### 2026-11-29 — Hằng — Keep process step numbers readable throughout their colour change

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session.

> Tôi đã commit hero ở 6753cdb. Sửa gọn lỗi tương phản đã phát hiện trong F1 trước khi chốt PR: .f1-step-number đang nội suy đồng thời màu chữ và nền trong 0,4 giây, nên axe bắt lỗi ở trạng thái giữa dù đầu/cuối đạt. Không coi chờ animation xong rồi chạy lại là bằng chứng lỗi đã hết.
>
> Chọn cách sửa nhỏ nhất để số bước luôn đọc được và đạt tương phản ít nhất 4.5:1 theo quy ước repo trong cả quá trình đổi trạng thái. Giữ animation đường tiến trình, thứ tự delay từng bước, màu/trạng thái đầu và cuối cùng bố cục/typography đã duyệt; không bắt buộc giữ nội suy đồng thời hai màu nếu nó tạo tương phản thấp. Không tắt toàn bộ animation F1, không đổi token/shared styles, không sửa hero vừa chốt. Chỉ sửa catalogue.css và Process.jsx nếu thật sự cần, cùng ghi nhận AI-LOG công việc Claude thực tế. Không Git mutation hoặc chạy thêm agent; client/dist/ giữ nguyên.
>
> Tái hiện trước khi sửa rồi kiểm trạng thái đầu, các thời điểm giữa và cuối chuyển màu ở 360/768/1280, cả reduced-motion. Dùng kiểm màu computed hoặc animation được dừng ở các mốc xác định để có bằng chứng, không chỉ axe sau 3 giây. Smoke riêng khối quy trình và hero để chắc không đổi phần đã chốt; chạy npm run check, diff-check và build scratch ngoài repo. Không cần npm test, contract-check, W3C hoặc lặp toàn bộ ma trận F1. Cập nhật bản nháp ../PA-3/f1-ui-handoff/PR-DRAFT-F1.md: giữ kết quả 113 PASS/2 FAIL là lịch sử, ghi kết quả sửa mới riêng, không gọi lượt cũ axe 0 lỗi toàn bộ. Báo diff, bằng chứng trước/sau và URL preview; để chưa commit cho tôi review.

### 2026-11-29 — Hằng — Update F1 against main after PR 31 and check the shared typography

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f1-catalogue` at `80d8eb0`.

> PR #31 đã được Vy approve và merge vào main ở 720d82c. Tôi đã đổi base PR F1 #33 sang main, vẫn giữ Draft. Bạn cập nhật hang/f1-catalogue với main mới và kiểm F1 trước khi tôi đưa PR sang review. Đọc AGENTS.md mới sau tích hợp, kiểm Git và trạng thái PR/ref thực tế; không chạy thêm agent. Giữ UI F1 đã duyệt, hero 6753cdb và fix tương phản số bước 79a70c2.
>
> Tôi cho phép fetch origin, merge origin/main bằng merge commit, tự giải conflict, stage đúng file và commit tích hợp sau khi check và kiểm liên quan đạt. Không đổi nhánh, stash/reset/rebase/amend, push/mở PR, tự đổi trạng thái/merge PR từ xa. Tôi commit prompt này trước khi giao bạn. Nếu có merge dở thì tiếp tục đúng checkpoint; thay đổi ngoài phạm vi chưa commit phải giữ lại và báo. client/dist/ để nguyên untracked; build ra scratch, không dùng/dừng instance người dùng hoặc preview phiên khác.
>
> Rà diff main thực tế, giữ đầy đủ brief/AI-LOG/FRONTEND hai phía và correction AI-LOG e76ff92: dòng catalogue đúng nguồn, SHA gallery đúng heading, không khôi phục bản sai khi giải conflict. Giữ typography/shared component đã merge qua #32/#34 và các cập nhật main mới; không lấy nguyên ours/theirs để bỏ chúng. Không kéo code/CTA F3/F9 từ các nhánh draft vào F1. Giữ PublicLayout F1 và StudioHeader/Layout chung của Yến, không tự khôi phục link Gói chụp trên login/role home bằng cách sửa component chung.
>
> Kiểm ảnh hưởng typography mới tới F1 và các màn dùng layout chung đang có, không thiết kế lại: /, /goi, ba chi tiết gói, đăng nhập và 404 ở 360/768/1280. So font-weight/line-height/cỡ chữ computed với rule mới và CSS F1 đã chốt; tiêu đề hero giữ ngắt dòng và process giữ step-start, delay/đường tiến trình. Smoke không tràn ngang, zoom chữ 200% ở phần bị ảnh hưởng, Tab/focus/menu, đăng nhập và next. Rà dữ liệu catalogue và ảnh có tải, back/scroll restore và loading/error/empty/Retry bằng một lượt đại diện; không lặp toàn bộ ma trận các luồng F3/F9 hoặc audit lớn chỉ vì merge CSS. Nếu không cần sửa UI thì không tạo diff cho có; lỗi tích hợp thật thì sửa tối thiểu trong F1, để sửa UI mới chưa commit cho tôi review, không đổi token/shared styles hoặc phần đồng đội để che lỗi.
>
> Trước commit merge chạy npm run check, diff-check working tree/index, kiểm không còn conflict marker/unmerged entry và build scratch. Test mock/contract chỉ chạy lại nếu diff main làm thay logic/seed/contract kể từ nền F1, không dùng kết quả 116/116 cũ làm kiểm mới; nếu chỉ CSS/hồ sơ thì ghi rõ không chạy lại. Đối chiếu cảnh báo whitespace nền nếu có, không bỏ qua lỗi mới. Ghi AI-LOG công việc thực tế, tool/model, quyền Git, main SHA nguồn và kiểm; không bịa SHA của chính merge commit. Preview dùng strictPort và xác nhận build/API thật, đưa URL sớm.
>
> Cập nhật ../PA-3/f1-ui-handoff/PR-DRAFT-F1.md: base main, bỏ chỉ dẫn “chờ #31/đổi base”, ghi #31 đã merge, các checkpoint thật, diff so với main và bằng chứng mới tách khỏi lịch sử 113 PASS/2 FAIL cùng lượt sửa contrast. Rà mô tả hồ sơ còn lỗi thời; không sửa contract/mock ngoài phạm vi (hai ghi chú snapshot cũ Vy nêu ở review #31 để follow-up riêng). Cuối lượt báo merge SHA/cha, conflict/cách giải, diff thực tế so với main, ảnh hưởng typography và các kiểm/giới hạn, URL preview và lệnh stage hồ sơ/UI nếu có. Dừng để tôi review trước push và Ready for review #33; chưa sửa #35/#36 hoặc merge PR F1.

### 2026-11-29 — Hằng — Fix F1 catalogue overflow with enlarged text

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. After the integration merge `659c4bb`.

> Tôi duyệt checkpoint merge 659c4bb, nhưng trước khi đưa #33 sang review hãy sửa lỗi chữ 200% thuộc F1: ở 360px, /goi tràn khoảng 115px và chi tiết gói tràn 66–230px ở tiêu đề/giá. Lỗi có trước merge vẫn là lỗi cần sửa của F1; không đổi typography chung về bản cũ để né lỗi. Giữ nhánh hiện tại, không Git mutation hoặc chạy thêm agent. client/dist/ giữ nguyên. Tôi commit prompt trước khi giao bạn.
>
> Tái hiện và tìm đúng phần tử gây tràn. Sửa tối thiểu trong catalogue.css và markup F1 nếu thật sự cần để thẻ, tiêu đề, giá và nút xuống dòng/co giãn phù hợp. Không giảm mức phóng chữ, đặt trần font-size để vô hiệu hóa 200%, cắt/mất nội dung hoặc dùng overflow hidden trên trang/wrapper che lỗi. Giữ layout, hiệu ứng và hero/step-start đã duyệt ở 100%, màu/font/token hiện tại; không sửa base.css/layout.css, mock/contract hoặc header chung của Yến. Kiểm thêm trang chủ ở 200% vì lượt trước chưa kiểm; lỗi F1 cùng nguyên nhân thì sửa trong scope, phần ngoài scope báo rõ.
>
> Với drawer PublicHeader của F1, xác minh Tab/Shift+Tab qua đầu/cuối có thực sự làm mất focus thao tác hay chỉ phản ánh focus nội bộ dialog của trình duyệt. Nếu là lỗi thật thì sửa tối thiểu PublicHeader.jsx/public.css để focus ở control hợp lệ, Esc đóng và trả về menu; không tự thêm focus trap trùng lặp chỉ dựa vào một lần activeElement là body. Header StudioHeader trên đăng nhập/404 tràn 33px thuộc phần chung của Yến: chỉ ghi bước tái hiện và phần tử gây lỗi để tôi phối hợp, không sửa nó trong lượt này. Favicon chưa thuộc phạm vi.
>
> Chạy npm run check, diff-check, client build scratch và smoke phần đổi ở 360/768/1280, chữ 100% và 200%. Ghi chính xác cách phóng chữ (text zoom trình duyệt hay fixture tăng root font), không gọi fixture là kiểm tay trình duyệt. Kiểm không cuộn ngang/mất nội dung của F1, menu và focus, các giá fixed/perPerson, hero và số bước ở 100% không bị đổi. Không cần npm test/contract-check hoặc lặp đầy đủ ma trận mock/ảnh/screenshot cho sửa responsive nhỏ. Preview riêng, không dừng process khác; đưa URL sớm. Cập nhật AI-LOG công việc Claude thật và bản nháp PR F1 với kết quả mới, giữ lỗi cũ như lịch sử. Để UI/hồ sơ chưa commit cho tôi review; báo file và lệnh stage tách client → hồ sơ, chưa push hoặc Ready for review #33.

### 2026-11-29 — Hằng — Resolve the F1 PR conflicts after PO documentation merge

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f1-catalogue` at `c9e1de6`.

> Tôi đã commit sửa chữ 200% ở 0c58400 và hồ sơ c9e1de6. Main có thêm PR #37 (merge 558814f: brief, AI-LOG và PO-DECISIONS), nên cập nhật nền lần cuối để #33 hết conflict. Bạn tự fetch origin, kiểm main mới nhất và merge origin/main bằng merge commit vào hang/f1-catalogue. Tôi cho phép giải conflict, stage đúng file và commit tích hợp khi kiểm đạt; chưa push, đổi nhánh, stash/reset/rebase/amend, gửi comment hoặc đổi trạng thái/merge PR trên GitHub. Không chạy thêm agent. Tôi commit prompt này trước khi giao bạn. Kiểm working tree/merge dở trước, không đụng thay đổi ngoài phạm vi hoặc client/dist/.
>
> Giữ nguyên văn các entry của cả hai phía trong brief/AI-LOG, giữ correction e76ff92 đúng heading và toàn bộ hồ sơ F1, không thay nhầm dòng Changed của entry khác. Main mang các PO decision mới thì giữ tài liệu đó; không tự triển khai hoặc đổi logic để thực hiện PO trong lượt giải conflict tài liệu này. Giữ hero 6753cdb, step contrast 79a70c2 và responsive 0c58400, typography/shared layout đã tích hợp ở 659c4bb. Không kéo F3/F9 hoặc sửa header chung đang chờ Yến. Rà phần auto-merge và báo nếu main mới có code ngoài phạm vi #37, không mặc định chỉ hai file conflict.
>
> Nếu diff nền thực sự chỉ tài liệu thì chạy npm run check, diff-check working tree/index, kiểm không còn unmerged entry/conflict marker; đối chiếu file client/mock/contract với trước merge để xác nhận không đổi, không chạy lại build/browser/npm test/contract-check. Nếu có code mới thì kiểm hồi quy đúng phần ảnh hưởng và báo rõ. Không lấy kết quả 34/34 trước đó làm kiểm mới. AI-LOG ghi công việc tích hợp Claude thực tế, tool/model, quyền Git, main SHA và bằng chứng giữ đủ lịch sử; không bịa SHA của chính merge commit. Stage file cụ thể và commit dưới tên Git hiện có của tôi, không Co-Authored-By.
>
> Cập nhật ../PA-3/f1-ui-handoff/PR-DRAFT-F1.md theo base main và checkpoint thật: responsive 0c58400, hồ sơ c9e1de6 và merge mới; giữ các lượt kiểm riêng, bỏ ghi chú pending đã hết, không nói CI HEAD mới xanh trước push. Cuối lượt báo merge SHA/cha, conflict/cách giải, diff so với main và bằng chứng client không đổi, kiểm thực tế, git status và lệnh push để tôi cập nhật #33. Dừng review trước push; chưa Ready for review hoặc sửa #35/#36.

### 2026-11-29 — Hằng — Update the F3 and F6 PR after F1 merged into main

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f3-customer-chat` at `74f5a92`.

> #33 đã merge vào main ở cb127fb, sau #31; tôi chuyển sang chuẩn bị #35 F3/F6 để review trên base main. Kiểm AGENTS.md, Git và trạng thái/base PR thực tế trước khi sửa. Dùng hang/f3-customer-chat, giữ UI chat đã duyệt (checkpoint 8adda3c, sau tích hợp F1 67053f7). Không chạy thêm agent. Tôi commit prompt trước khi giao bạn.
>
> Tôi cho phép fetch origin, merge origin/main bằng merge commit, tự giải conflict, stage đúng file và commit tích hợp sau kiểm đạt. Không đổi nhánh, stash/reset/rebase/amend, push, gửi comment hoặc đổi trạng thái/merge PR từ xa. Kiểm merge dở và thay đổi ngoài phạm vi trước; giữ nguyên client/dist/ untracked, build scratch, không dừng process người dùng/phiên khác. Lấy main mới chứa cb127fb, xác minh thay đổi thật thay vì giả định chỉ conflict hồ sơ.
>
> Giữ đủ brief/AI-LOG/FRONTEND hai phía, correction e76ff92 đúng heading và các entry F1 mới. Giữ shared typography/quy định #32/#34 và PO #37 đã merge, không tự triển khai thêm nghiệp vụ ngoài contract F3 hiện có. Trong code, giữ CTA /chat, /yeu-cau, context package/conversation, customerAccess, route guards và drawer public header 80rem của F3; đồng thời giữ hero, step contrast và responsive chữ 200% F1 ở 0c58400, đặc biệt điểm ngắt giá trong PackageDetailPage và reflow catalogue.css. Không chọn nguyên file một phía làm mất CTA hoặc fix F1. Không kéo F9 từ #36 hoặc sửa shared header của Yến.
>
> Rà ảnh hưởng typography lên form/chat sau merge: giữ body, label/hint/error form khách, nút Gửi và hướng dẫn 16px theo UI đã chốt; 14px chỉ badge/status/mã booking. Nếu cần giữ ngoại lệ thì dùng CSS scope F3, không đổi shared tokens/base/layout. Sửa UI mới ngoài giải conflict phải có bằng chứng lỗi, giữ chưa commit cho tôi review; không thiết kế lại hoặc thêm link lịch/chuông/payment chưa tồn tại. Nếu PO mới làm lộ lệch contract thì báo riêng, không sửa mock/contract/Admin để né trong lượt này.
>
> Kiểm một lượt theo diff ảnh hưởng: npm run check, diff-check working tree/index, không còn unmerged entry/marker, client build scratch; npm test nếu main thực sự đổi logic mock/seed, không lặp test mock vì chỉ CSS/hồ sơ. Browser build 360/768/1280: direct /chat và /yeu-cau, login next/sai role, list/thread/Chi tiết và focus/Esc, gửi tin/request rồi Admin đọc qua API, phản hồi proposal đúng hiện hành và 409 với proposal cũ, đổi thread khi request chậm. Đo computed font và smoke chữ 200% vùng form/chat bị ảnh hưởng, không tràn/mất nội dung; smoke thẻ gói có cả CTA F3 và fix ngắt giá F1. Dùng mock/preview riêng strictPort, xác nhận build/cổng thật để tránh lặp lỗi dùng nhầm preview 5494. Không lặp toàn bộ ma trận F1/F9; ghi rõ fixture/API, browser và phần chưa kiểm.
>
> AI-LOG ghi công việc Claude thật, tool/model, quyền Git, main SHA và kết quả mới; không bịa SHA merge trong chính commit đó hoặc coi kiểm cũ là kiểm mới. Cập nhật ../PA-3/f3-ui-handoff/PR-DRAFT-F3.md: base main, #31/#33 đã merge, correction đã tích hợp, checkpoint và diff F3 thực tế, giữ kiểm lịch sử và phần chờ F7. Cuối lượt báo merge SHA/cha, conflict/cách giải, ảnh hưởng typography, diff so với main, URL preview, kiểm/giới hạn và file còn chưa commit cùng lệnh stage nếu có. Dừng để tôi review trước push và Ready for review #35; chưa sửa #36 hoặc merge PR.

### 2026-11-29 — Hằng — Let the customer chat and request form reflow with enlarged text

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. After integration `794d901`.

> Tôi đồng ý sửa tối thiểu lỗi chữ 200% của F3 trước khi đưa #35 sang review: /yeu-cau tràn 50px, chọn Kỷ yếu tràn 219px, thread chat tràn 292px ở 360px. Giữ ba file đang sửa (customer.css, FRONTEND, AI-LOG), đặc biệt rule scoped giữ label/error 16/24 đã đúng UI tôi duyệt; gom phần reflow vào cùng checkpoint UI rồi tôi review/commit. Tôi commit riêng prompt này trước khi giao bạn. Không Git mutation, chạy thêm agent hoặc thay code ngoài phạm vi.
>
> Tái hiện trên build, đo đúng phần tử gây tràn và sửa trong customer.css cùng markup F3 nếu thật sự cần: track một cột của cu-request-grid/cu-when co theo khung, composer và control được xuống dòng khi thiếu chỗ, nhãn/giá trị thẻ yêu cầu không ép chiều rộng vượt panel. Rà cả danh sách/thread/Chi tiết và các trạng thái form gói cố định/Kỷ yếu. Giữ kiểu chữ và bố cục 100% đã chốt; chỉ đổi cách reflow khi thiếu không gian. Không cắt/mất nội dung, giảm mức phóng chữ, dùng trần cỡ chữ hoặc overflow hidden trên wrapper để che lỗi; không tắt hiệu ứng toàn màn hoặc đổi token/shared styles/header. Lỗi shared header của Yến vẫn ghi riêng, không sửa trong lượt này. Không sửa mock/API/contract, F1/F9 hoặc thêm link F7.
>
> Kiểm 360/768/1280 ở 100% và 200%, nêu rõ cách phóng chữ. Ưu tiên setting cỡ chữ Chrome 32px trong profile tạm như lượt F1; nếu dùng fixture khác phải ghi đúng giới hạn, không gọi là kiểm tay. Xác nhận không cuộn ngang/mất label, lỗi, nội dung tin, đề xuất và nút thao tác; composer vẫn gửi đúng, label/error/input/nút giữ cỡ đã chốt, badge 14px chỉ đúng scope. Ở 100% so lại list/thread/Chi tiết/form, spacing và các tương tác focus/Tab/Esc/Enter không bị đổi ngoài phần sửa cần thiết. Dùng nội dung thật đang có và một tin dài để kiểm wrap; không đổi seed chung.
>
> Chạy npm run check, diff-check và build scratch ngoài repo; smoke các phần UI bị ảnh hưởng, không lặp toàn bộ mock test/contract-check/browser matrix. client/dist/ giữ nguyên, chỉ dùng/dừng preview/mock do bạn tạo, xác minh cổng/build đúng trước kiểm. Cập nhật FRONTEND nếu cần mô tả reflow và AI-LOG công việc Claude thực tế, tool/model, lỗi trước/sau, kiểm mới tách khỏi 67 PASS cũ; cập nhật bản nháp PR F3 ngoài repo. Để client/hồ sơ chưa commit, báo diff và URL preview để tôi xem, rồi đưa stage tách client → hồ sơ. Chưa push, Ready for review hoặc merge #35.

### 2026-11-29 — Hằng — Fix the chat list heading overflow reported on PR 35

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Review target: `bb0a16b`, PR #35.

> Vy yêu cầu sửa một lỗi P2 trên #35: mở /chat của Linh ở viewport 360px, Chrome defaultFontSize=32 (html computed 32px), danh sách hội thoại có clientWidth 345 nhưng scrollWidth 353; cạnh phải nút “+ Mới” tới x=353,27. Hàng .cu-side-head / .cu-side-tools trong customer.css khoảng dòng 695–719 vẫn flex một hàng nên tiêu đề và nút không cùng vừa. Bạn tái hiện đúng trạng thái danh sách /chat không có conversationId trước khi sửa, không chỉ kiểm thread như lượt trước.
>
> Sửa nhỏ nhất để tiêu đề và nhóm nút được xuống dòng/bố trí lại khi thiếu chỗ, giữ đầy đủ chữ và control, vùng bấm/focus. Không giấu overflow, cắt nút, giảm cỡ chữ hoặc thay setting 200% để né lỗi. Giữ UI chữ 100%, typography scoped 16px, badge 14px và các sửa reflow form/thread đã chốt. Chỉ sửa CSS scope .cu-side-head/.cu-side-tools và markup của hàng này nếu thật sự cần; không đổi mock/contract, dependency, token/shared header, F1/F9 hoặc logic chat. Dùng đúng hang/f3-customer-chat, kiểm Git trước, không Git mutation/chạy thêm agent; client/dist/ giữ nguyên.
>
> Kiểm trước/sau trên build với Chrome riêng --blink-settings=defaultFontSize=32 như Vy, xác nhận html computed 32px, viewport 360px, ghi clientWidth/scrollWidth và bounding box nút “+ Mới” so với vùng hiển thị thực. Rà thêm bằng profile font preference nếu cách này cho kết quả khác. Kiểm lại danh sách /chat ở chữ thường/200% và 360/768/1280, header list khi có đủ nút, thread /chat?conversationId=… và /yeu-cau bằng smoke hẹp. Không lấy 92 PASS cũ làm bằng chứng danh sách đã hết tràn; thêm ca hồi quy cụ thể vào script kiểm ngoài repo, không thêm test soi CSS. Kiểm Tab/Enter vào “+ Mới” vẫn đúng hành vi và không thiếu control khi xuống dòng. Chạy npm run check, diff-check và build scratch ngoài repo; không cần npm test/contract-check hoặc lặp toàn bộ 31 luồng Vy đã kiểm đạt. Dùng preview/mock riêng strictPort, không dừng process phiên khác.
>
> AI-LOG ghi công việc Claude thực tế, tool/model, review Vy trên bb0a16b, lỗi trước/sau và kiểm; giữ số 67/92 như lịch sử, ghi rõ lượt trước đã bỏ sót trạng thái danh sách này. Cập nhật bản nháp PR F3 ngoài repo với kết quả mới và chuẩn bị draft trả lời review cho tôi tự đăng, chưa tự gửi/resolve thread hoặc yêu cầu review. Để CSS/client và hồ sơ chưa commit cho tôi review, báo diff, URL preview và lệnh stage tách client → hồ sơ; chưa push hoặc merge #35.

### 2026-11-29 — Hằng — Integrate the reviewed F3 foundation and prepare the F9 UI pull request

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f9-gallery` at `2fb8dad`.

> Tôi chuẩn bị PR F9 sau khi đã duyệt UI và commit client 024fda2, hồ sơ 2fb8dad. Kiểm AGENTS.md, Git và code thật, giữ đúng nhánh hang/f9-gallery và giao diện chọn/nhận ảnh đã duyệt. Không thiết kế lại, không mở tính năng mới hoặc chạy thêm agent. Nền F3 mới là hang/f3-customer-chat 74f5a92 (merge F1 67053f7); F1 có hero 6753cdb và fix tương phản 79a70c2. PR #35 F3 đang draft dựa trên #33 F1, #33 dựa trên #31 mock. #31 hiện ở e76ff92, đã sửa AI-LOG catalogue/gallery; không để bản sửa này bị mất khi ghép. Xác minh trạng thái/ref mới nhất lúc chạy thay vì dùng snapshot này như hiện trạng bất biến.
>
> Tôi cho phép fetch, merge nền bằng merge commit, tự giải conflict, stage đúng file và commit tích hợp sau khi kiểm đạt; không đổi nhánh, stash/reset/rebase/amend, push/mở PR/merge PR từ xa. Nếu chuỗi phụ thuộc đã merge thì dùng main chứa đủ checkpoint; nếu còn mở, tích hợp F3 đã review và phần correction mock e76ff92 cần thiết, giữ lịch sử bằng merge, không cherry-pick hoặc chép nguyên file nhánh khác đè F9. Giữ mọi entry brief/AI-LOG/FRONTEND hai phía, xác minh riêng dòng catalogue đã khôi phục và SHA gallery đúng heading. Nếu có thay đổi chưa commit ngoài prompt thì giữ lại và báo trước khi làm. client/dist/ không build/add/xóa/ignore.
>
> Giữ toàn bộ route /chon-anh/:code, /nhan-anh/:code, API module, hooks draft/session và ảnh Bearer/object URL của F9. Giữ CTA/route chat/request, drawer header 80rem và UI chat mới của F3, không phục hồi bản chat cũ từ checkpoint F9. Giữ hero/contrast fix F1 và shared StudioHeader/Layout của Yến; không sửa component chung hoặc typography ngoài phạm vi. F9 đã được tôi xem và chốt, nên nếu tích hợp không đòi đổi client thì không tạo diff mới. Chỉ sửa lỗi tích hợp tái hiện được và giữ sửa UI mới chưa commit để tôi review, tách khỏi merge nền.
>
> Kiểm F7 thực tế trên nền: nếu vẫn chưa có cổng /thanh-toan-thu/:id và màn quay về thì giữ CTA trả 70% bị khóa có giải thích, không tạo payment rồi điều hướng 404, không giả thành công hoặc viết flow thứ hai. Chỉ ghi rõ phần chờ và route/API cần Vy bàn giao, chưa nhận F9 hoàn tất. Nếu F7 mới xuất hiện, báo branch/SHA/route và kế hoạch nối riêng trước khi mở rộng lượt này. Không tự xóa photosChosen, sửa payment/Admin/mock/contract cho vừa UI. Các bước sau thanh toán dựng qua endpoint để smoke phải ghi rõ là fixture, không phải kiểm qua cổng.
>
> Kiểm tích hợp một lượt phù hợp: npm run check, npm test nền, diff-check trước merge commit; client build scratch ngoài repo. Mở preview riêng bằng strictPort, xác nhận process/cổng/build thật trước khi dùng để so sánh; các cổng 5491–5495 và 3491–3493 từng có preview/mock khác, không coi HTTP 200 là đúng bản, không dừng process người dùng hoặc phiên khác. Bàn giao URL sớm. Smoke F9 ở 360/768/1280: direct/reload/login next/sai role/khác chủ, chọn/lưu/reload, lỗi lưu giữ draft, khóa/read-only, K12 chờ chỉnh/link/nhận ảnh và Retry, đổi booking/phiên khi request chậm, ảnh private/cleanup; kiểm keyboard/focus/không tràn/reduced-motion. Kiểm chat có đúng UI mới bằng một smoke thread/drawer; không lặp toàn bộ ma trận F1/F3 hoặc browser audit cho lượt chỉ tích hợp. Phân biệt kiểm thật, response giả lập và bằng chứng cũ; ghi giới hạn chưa chạy, nhất là payment/F7 và W3C.
>
> Cập nhật FRONTEND chỉ nơi nền làm mô tả lỗi thời và AI-LOG công việc Claude thực tế, đúng tool/model/nguồn SHA/quyền Git; không ghi hoạt động Codex. Chuẩn bị ../PA-3/f9-ui-handoff/PR-DRAFT-F9.md với title/body tiếng Anh: base hang/f3-customer-chat nếu #35 còn chờ, draft phụ thuộc #35 → #33 → #31; nếu đã merge hết thì base main sau kiểm diff. Nêu F9 client mới, ảnh Bearer/draft/receive và giới hạn thanh toán; không liệt kê F1/F3/mock nền là tính năng F9 mới. Cuối lượt báo merge SHA, conflict/cách giải, diff so với base dự kiến, kết quả kiểm, URL preview và lệnh stage nhóm client nếu có → hồ sơ. Dừng để tôi review và tự commit phần ngoài merge; chưa push/mở PR hoặc đóng Issue #24.

### 2026-11-29 — Hằng — Update the F9 PR after the customer chat merged into main

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. Prepared on `hang/f9-gallery` at `796bbc2`.

> #35 đã được Vy approve và merge vào main ở 3815877, sau #31/#33. Tôi tiếp tục chuẩn bị #36 F9 để review trên base main. Kiểm Git, AGENTS.md và trạng thái/base PR thực tế trước; dùng hang/f9-gallery, giữ UI F9 tôi đã duyệt (client 024fda2), không thiết kế lại hoặc chạy thêm agent. Tôi commit prompt trước khi giao bạn.
>
> Tôi cho phép fetch origin, merge origin/main bằng merge commit, tự giải conflict, stage đúng file và commit tích hợp sau kiểm đạt. Không đổi nhánh, stash/reset/rebase/amend, push, gửi comment hoặc đổi trạng thái/merge PR từ xa. Kiểm merge dở và thay đổi ngoài phạm vi trước, giữ nguyên client/dist/ untracked; build scratch, không dùng/dừng instance người dùng hoặc preview phiên khác. Xác minh main mới có 3815877 và diff thực tế, không mặc định chỉ tài liệu thay đổi.
>
> Giữ đầy đủ brief/AI-LOG/FRONTEND hai phía, correction e76ff92 đúng heading và các hồ sơ mới. Giữ routes/API/hooks/draft/session/ảnh private và toàn bộ component F9; đồng thời giữ shared typography/quy định mới của main, F1 hero/contrast/reflow 0c58400, F3 form/chat reflow và label/error 16px ở 10bb3fa, fix tiêu đề danh sách cc53358. customer.css là phần dùng chung cho F3/F9: không lấy bản F9 cũ ghi đè các sửa F3 mới. Giữ CTA chat/request và F9 trong App/PublicLayout, Layout/StudioHeader của Yến theo main. Chỉ giải đúng chỗ chồng lấn; không sửa shared header hoặc triển khai thêm PO ngoài contract hiện có.
>
> Kiểm F7 thực tế trên main mới: nếu cổng /thanh-toan-thu/:id và màn quay về vẫn chưa có thì giữ nút 70% khóa có giải thích, ghi phần chờ, không tạo payment rồi điều hướng 404 hoặc mô phỏng thành công. Nếu F7 mới có, báo SHA/route và đề xuất lượt nối riêng trước khi mở rộng. Không sửa helper/payment/Admin/mock/contract cho vừa UI, không xóa photosChosen. Trạng thái đã trả tiền dùng để smoke K12 chỉ dựng bằng API fixture và phải ghi rõ không phải nghiệm thu cổng.
>
> Kiểm theo diff ảnh hưởng: npm run check, diff-check working tree/index, không còn conflict marker/unmerged entry, build scratch; npm test/contract-check chỉ chạy lại khi main thực sự đổi logic mock/seed/contract kể từ nền hiện tại. Browser build 360/768/1280: direct/reload/login next/sai role/khác chủ, grid/stack ảnh Bearer, chọn/lưu/reload, lỗi lưu giữ draft, khóa/read-only, K12 chờ chỉnh/link/nhận ảnh và Retry; smoke đổi booking/phiên khi request chậm và cleanup object URL. Rà F9 ở chữ 100%/200% do CSS chung vừa thay, ghi cách phóng chữ thật, giữ thanh cuộn để đo clientWidth/scrollWidth và bounding box control so với panel, không chỉ so mép cửa sổ. Một smoke /chat danh sách và thread/Chi tiết để chắc main mới còn nguyên. Giữ UI 100%; lỗi tích hợp hoặc reflow riêng F9 tái hiện được thì sửa tối thiểu scope F9 và để sửa client mới chưa commit cho tôi review, không giấu overflow hay giảm cỡ chữ. Không lặp toàn bộ ma trận F1/F3 hoặc audit lớn nếu không đổi phần đó.
>
> Dùng mock/preview riêng strictPort, xác nhận build/cổng/API thật, bàn giao URL sớm. AI-LOG chỉ ghi công việc Claude thực tế, tool/model, quyền Git, main SHA và kiểm mới tách khỏi 84 smoke cũ; không bịa SHA chính merge trong nội dung nó. Cập nhật FRONTEND nếu mô tả đã lỗi thời và ../PA-3/f9-ui-handoff/PR-DRAFT-F9.md: base main, #31/#33/#35 đã merge, checkpoint/diff chỉ F9, giới hạn payment/F7 và các kiểm chưa chạy. Cuối lượt báo merge SHA/cha, conflict/cách giải, diff so với main, ảnh hưởng CSS chung/200%, kiểm và URL preview, file pending cùng stage tách client nếu có → hồ sơ. Dừng để tôi review trước push và Ready for review #36; chưa merge PR hoặc đóng Issue #24.

### 2026-11-29 — Hằng — Let the F9 action bar scroll normally when it takes too much screen space

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: to be recorded from the actual session. After reflow `2e1901e` and record `e07d0ed`.

> Tôi chốt xử lý riêng thanh dính đáy K11: ở 360px, chữ Chrome 32px và cửa sổ cao 800px, thanh cao 491px cộng header 129px chỉ còn khoảng 180px xem ảnh; việc kiểm trước phải dùng bàn phím vì có phần bị che khi click. Khi không đủ chiều cao sử dụng, cho thanh cuộn cùng trang ở vị trí hiện tại thay vì tiếp tục bám đáy. Ở chữ 100% và viewport thông thường, giữ sticky và thiết kế đã duyệt. Đây là điều chỉnh reflow có chủ đích, không sửa cỡ chữ hoặc nội dung.
>
> Đọc ChoosePhotosView/gallery.css và tái hiện trước. Chọn cách tối thiểu, dựa vào không gian thực của viewport/header/thanh, không dựa user-agent, token đăng nhập hoặc cờ “200%”. Nếu dùng ngưỡng thì nêu lý do và số đo, đừng tạo nhiều breakpoint đoán mò. Ưu tiên CSS nếu đủ; nếu cần đo bằng hook/ResizeObserver thì scope F9, cleanup observer/listener, không vòng lặp layout hoặc polling. Rà resize, đổi draft/save error/locked và thay đổi nội dung thanh để hành vi cập nhật ổn định, không nhấp nháy hoặc tự kéo scroll khi trạng thái đổi. Thanh không được tạo vùng cuộn lồng, che/cắt text, giấu nút hoặc giảm vùng bấm. Giữ đúng một bản control đang thao tác, focus và aria-describedby còn hợp lệ, không nhân đôi action trong vùng hiển thị.
>
> Chỉ sửa gallery.css, ChoosePhotosView và hook F9 nhỏ nếu thực sự cần, FRONTEND/AI-LOG cùng bản nháp PR ngoài repo. Không đổi component chung, API/mock/contract, F1/F3, logic lưu/nhận ảnh hoặc nút payment đang chờ F7. Giữ fix reflow 2e1901e. Kiểm Git trước, không Git mutation/chạy thêm agent; client/dist/ giữ nguyên.
>
> Build scratch và kiểm hẹp 360/768/1280, chữ thường/200% với thanh cuộn thật, thêm một viewport thấp và resize cao trở lại. Ghi cách đặt Chrome font 32px và số đo vùng ảnh trước/sau. Tại 360/32px/800px thanh phải cuộn bình thường, người dùng click/chạm được nút chuyển lưới/từng ảnh và các ảnh sau khi cuộn, Tab vẫn tới nút lưu/tiến độ, lỗi và lý do khóa vẫn đọc đủ. Trạng thái ít/có lựa chọn, lỗi lưu và locked không làm mất control hoặc che focus. Ở 100% thông thường sticky/layout giữ như trước; màn lớn vẫn dùng panel như đã thiết kế. Chạy npm run check, diff-check; không lặp npm test/contract-check/84 luồng browser/W3C vì chỉ đổi cách bố trí thanh. Không đụng preview phiên khác, xác nhận strictPort/build đúng rồi bàn giao URL sớm.
>
> AI-LOG ghi đúng quyết định này, công việc Claude thật/tool/model và kiểm mới, không dùng 264 PASS hay 84/84 cũ làm kết quả lượt mới. Cập nhật FRONTEND và ../PA-3/f9-ui-handoff/PR-DRAFT-F9.md để bỏ ghi chú “left for Hằng to decide” khi đã thực hiện, giữ lỗi/giới hạn lịch sử và phần F7 chưa nghiệm thu. Báo diff, cơ chế/ngưỡng nếu có, bằng chứng trước/sau và stage tách client → hồ sơ; để chưa commit cho tôi review. Chưa push/Ready/merge #36 hoặc đóng #24.

### 2026-11-27 — Yến — Supply names and progress to the Admin booking list

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/admin-booking-display`

> - Khi có booking trong cùng nhóm ngày, việc nhóm lại giao diện bị rời rạc ra (ảnh 1). Xem ảnh 3 là prototype để làm lại cho đúng, xem code xem cách nhóm (nhưng k cần cái thanh nâu đầu item như prototype)
> - Đang lỗi hiển thị dữ liệu lên, đang hiện staff:tuan, pay-demo-completed,... tùm lùm hết
> - Ở dưới thẻ trạng thái của từng item booking, phải hiện rõ subtitle trạng thái chi tiết như prototype (Đã chụp, Chưa chụp, Đã chỉnh,...), xem ảnh 2 3

> Mở phần contract/mock riêng để bổ sung tên và tiến độ, rồi nối A2

The last line is Yến’s answer to the session question about authorizing a separate contract/mock task.

### 2026-11-30 — Yến — Integrate booking display with main

> Khi #16 đã merge, cập nhật yen/admin-booking-display bằng main mới, xử lý xung đột thật ở contract, seed booking, loader/test và hồ sơ nhóm. Đối chiếu publicBooking dùng chung với F7 #38 và makeupRequired ở #39 trên đúng phiên bản đã ghép; bảo toàn hai job ở ca không makeup khi nền đã hỗ trợ. Kiểm resourceDetails và progress đúng cho list/detail/write, phân biệt số ảnh đã chỉnh với số ảnh được chọn, giữ null khi chưa biết; giữ snapshot, giá, jobId, lịch sử GS-1020, GS-1022 và các thay đổi #16. Chạy test và contract-check trên kết quả ghép. Gửi tôi diff riêng của #18 và ví dụ response cho A2, nêu việc Hằng cần cập nhật khi có ảnh/tiến độ mới. Đợi tôi xác nhận trước khi push và chuyển ready for review cho Vy.

### 2026-11-30 — Yến — Publish the booking display integration for review

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-booking-display`

> Trong D:\Temp\gs-booking-display trên yen/admin-booking-display, kiểm HEAD là e86fc4d, worktree sạch và đã chứa origin/main mới nhất. Nếu main đổi sau 66b0ceb thì ghép main bằng merge commit, xử lý xung đột thật và ghi lại. Ghi nguyên văn prompt này vào brief.md mục PA#3 trên nhánh, commit brief trước khi làm. Chạy npm run check, npm test và contract-check trên bản cuối. Rà lại diff so với main: chỉ còn contract, mock, test và hồ sơ của #18. Đối chiếu với #38 vì cả hai sửa mock/bookings-admin.mjs; ghi rõ cách gỡ nếu #38 merge trước. Tôi đồng ý cho push: ghi AI-LOG.md cùng ngày, commit, push thường (không force) lên yen/admin-booking-display, chuyển #18 sang ready for review, mời @NhatVy177. Viết thêm comment trên #18 bằng tiếng Việt nêu SHA, các xung đột đã gỡ, kết quả check/test, ví dụ response cho A2 và điều Hằng cần biết về progress. Xác minh trên GitHub #18 không còn draft, mergeable và CI chạy đúng SHA. Gửi tôi link PR, SHA và kết quả CI.
### 2026-11-29 — Vy — Merge PO decisions, implement F7 mock and support bookings without make-up

Member: Nguyễn Nhật Vy. Tool: Codex (gpt-6.1-sol).

**Việc cần làm:** Merge PR #37, rồi làm hai việc: mock cho F7 và sửa booking không makeup theo quyết định PO mới.

**Đọc trước:** `AGENTS.md`, PR #37, các quyết định PO liên quan, rubric G7–G8, contract booking, payments, reminders, staff và cấu trúc mock/test hiện tại.

**Làm theo thứ tự:**

**1. Merge PR #37**

- Xác nhận Hằng đã approve đúng SHA cuối, CI xanh và không còn yêu cầu sửa chưa xử lý.
- Nếu đạt thì merge vào `main` bằng **merge commit**, báo merge SHA và kiểm CI sau merge.
- Nếu trạng thái khác báo cáo thì báo lại, chưa merge.

**2. Làm mock F7**

- Tạo nhánh `vy/f7-bookings-mock` từ `origin/main` sau khi #37 merge.
- Kiểm tra contract hiện có, bổ sung phần còn thiếu để khách xem danh sách booking, chi tiết lịch hẹn, trạng thái, gói, các mốc giờ, giá, cọc và phần còn lại; xem nhắc lịch cùng trạng thái e-mail.
- Viết và commit contract trước code. Mỗi endpoint đủ quyền truy cập, request, response, lỗi và ví dụ `http`; cập nhật bảng endpoint nếu cần.
- Dữ liệu phải lấy từ booking, payment và reminder dùng chung. Dùng lại các endpoint thanh toán hiện có, giữ `redirectUrl` và cơ chế kết quả thanh toán thử; không tạo luồng thanh toán hoặc kho dữ liệu thứ hai.
- Khách chỉ đọc được dữ liệu của mình; kiểm đủ đăng nhập, role, ownership, mã không tồn tại và mock mode.
- Viết test kiểm dữ liệu trả về, quyền truy cập và trạng thái sau thanh toán thành công/thất bại. Giữ đúng quy tắc cọc chưa trả không giữ chỗ, cọc thành công phải kiểm lại tài nguyên.
- Phần này chỉ làm contract và mock, chưa viết màn React hoặc trang gateway.

**3. Sửa booking không makeup**

- Tạo nhánh riêng `vy/booking-without-makeup` từ `origin/main` mới nhất, làm lần lượt sau việc trên; không chạy hai trợ lý cùng lúc.
- Đối chiếu PO dòng 32: gói không bao gồm makeup và khách không chọn thêm thì booking chỉ có việc chụp và chỉnh ảnh, không phân công hay kiểm trùng nhân sự makeup. Nhắc lịch tính từ mốc sớm nhất thực tế, trường hợp này là giờ chụp.
- Xác định rõ dữ liệu nào thể hiện makeup được bao gồm hoặc đã chọn. **Không nhầm danh sách extras gói hỗ trợ với extras khách thực sự chọn.** Nếu dữ liệu chưa đủ để quyết định thì báo trước khi thiết kế thêm.
- Cập nhật contract trước, rồi sửa việc kiểm assignment, lịch và tạo job ở các luồng liên quan. Báo Yến/Hằng trước khi sửa file họ phụ trách.
- Có test cho booking không makeup và booking có makeup; kiểm cả job, tài nguyên và thời điểm nhắc. Giữ nguyên câu chuyện GS-1024 có makeup 13:00–14:00 và chụp 14:00–16:00.

**Giới hạn:** Chỉ sửa contract, mock, test và brief/AI-LOG liên quan. Không làm báo cáo tự đánh giá, PR tài liệu chung, P2 của #20 hoặc giao diện trong lượt này. Không thêm dependency, sửa rubric/checker hoặc viết lại lịch sử Git.

Mỗi việc ghi brief trước, tách commit contract → mock → test, AI-LOG cuối. Tạo file test riêng cho phần mới; không tự sửa test người khác để chạy qua.

Chạy `npm run check`, toàn bộ test và contract-check thường/strict trên mock mới. Ghi đúng giới hạn strict-values của response ảnh nhị phân đã biết; không che lỗi đó và không để phát sinh lỗi mới.

Mở **hai PR riêng** vào `main`, gửi branch/SHA, kết quả kiểm tra và nhờ người phụ trách liên quan review. **Chỉ PR #37 được phép merge trong chỉ dẫn này; chưa tự merge hai PR triển khai mới.**

bạn thực hiện luôn giúp mình nhé, khi thực hiện thì viết brief trước xong r thực hiện và gửi ai-log nhé

### 2026-11-29 — Vy — Confirm the make-up source and snapshots

Question: Để sửa booking không makeup đúng PO 32, mình đề xuất thêm `includesMakeup` vào dữ liệu/contract gói: Premium = true, Chân dung CV và Kỷ yếu = false. Nhu cầu makeup của lịch đã chốt sẽ được lưu trong proposal và booking, tính từ gói bao gồm makeup hoặc extras khách đã chọn, để không đổi theo catalogue về sau. Bạn đồng ý cách này không?

Vy's answer: Đồng ý bổ sung dữ liệu và snapshot như đề xuất.

### 2026-11-30 — Vy — Update and conditionally merge PR #39

User request, recorded verbatim before integration:

```text
**Việc cần làm:** Cập nhật PR #39 theo `main` mới nhất, kiểm lại và merge nếu đạt, để Yến tiếp tục sửa form Admin cho booking không makeup.



**Đọc trước:** `AGENTS.md`, mô tả và review mới nhất của PR #39, PO dòng 32, contract và test liên quan. Đọc thêm thay đổi PR #18 đã merge để giữ đúng dữ liệu tiến độ booking.



**Nhánh:** Làm tiếp trên `vy/booking-without-makeup`, dùng chung PR #39. Được push thường và merge theo điều kiện dưới đây.



**Làm theo thứ tự:**

1. Kiểm trạng thái GitHub và working tree trước. Ghi nguyên văn prompt vào `brief.md`, chạy `npm run check` rồi commit brief trước khi làm.
2. Fetch và merge `origin/main` vào nhánh bằng merge commit. Gỡ xung đột, giữ đủ nội dung hai phía trong brief/AI-LOG và giữ các thay đổi đã vào `main`.
3. Giữ nguyên nghiệp vụ đã được Yến/Hằng duyệt: booking không makeup chỉ có shoot/edit, không kiểm nhân sự makeup, nhắc theo giờ chụp; snapshot không đổi theo catalogue; GS-1020 và câu chuyện GS-1024 được giữ nguyên. Giữ `resourceDetails` và `progress` của #18.
4. Chạy suite không makeup, toàn bộ `npm test`, `npm run check` và contract-check thường/strict, mỗi lượt contract dùng mock mới. Lỗi strict ảnh nhị phân đã biết phải ghi rõ; không sửa checker hoặc bỏ qua lỗi mới.
5. Cập nhật AI-LOG theo việc thực sự đã làm, commit riêng, push và chờ CI trên SHA cuối.
6. Nếu nội dung đã duyệt được giữ nguyên, không còn yêu cầu sửa và CI xanh thì **merge #39 bằng merge commit**, kiểm CI trên `main`. Bình luận báo Yến/Hằng merge SHA để Yến làm tiếp BookingPanel.

**Không làm:** Không sửa giao diện Admin, không xử lý PR khác, không thêm dependency, không viết lại lịch sử Git hay sửa các entry lịch sử.



Nếu gỡ xung đột buộc phải đổi nghiệp vụ ngoài nội dung đã duyệt, dừng và báo rõ phần cần đổi trước khi sửa.



Báo cuối: SHA đã kiểm, kết quả kiểm tra, merge SHA, CI sau merge và bản nháp AI-LOG.

2:50 PM
```

### 2026-11-30 — Yến — Reflow the shared header with enlarged browser text

Kiểm riêng tab A1 bị bẻ chữ ở 360 px/chữ 200% mà #32 đã ghi; đối chiếu prototype và ghi nhận chỗ còn cần sửa. Tái hiện lỗi khung chung mà Vy báo trên #22: 360 px, cỡ chữ gốc 200%, trang Khách và Admin trên main có #17, đối chiếu với số đo 534/345 của Vy. Nếu xác nhận, sửa trong phạm vi header dùng chung trên nhánh code của Yến, không sửa nhánh F11 của Vy. Phối hợp với prop superadminLinks ở #22 và adminLinks của A2. Kiểm 360/768/1280, chữ thường và 200%, menu, điều hướng bàn phím, đăng xuất và footer. Không che tràn bằng overflow. Bàn giao local cho tôi kiểm; #30 là việc riêng.

### 2026-11-30 — Yến — Open the shared header pull request and clean up merged worktrees

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/shared-header-reflow`

> Tôi đã kiểm bản G1 trên yen/shared-header-reflow (9d39343) và đồng ý mở PR. Làm tuần tự hai việc, không dùng subagent.
>
> Việc 1, mở PR G1: trong thư mục repo chính, giữ nguyên client/dist/ untracked, không commit nó. Kiểm nhánh đã chứa origin/main mới nhất; nếu main đổi thì ghép bằng merge commit. Rà diff so với main: chỉ còn studio-chrome.css, ảnh đo và hồ sơ G1. Ghi nguyên văn prompt này vào brief.md mục PA#3, chạy npm run check, ghi AI-LOG.md, commit rồi push lên origin với upstream yen/shared-header-reflow. Mở PR vào main, chọn Vy review. Trong PR ghi số đo trước/sau ở 360 px/200%, cách thử, liên hệ với #22 (superadminLinks) và A2 (adminLinks), và việc tab A1 bẻ chữ được tách thành việc riêng sau khi PR này merge. Xác minh CI chạy đúng SHA.
>
> Việc 2, dọn máy (không đổi GitHub, không ghi brief/AI-LOG): với từng worktree D:\Temp\gs-a1-final, D:\Temp\gs-expiry, D:\Temp\gradstudio-design-handoff-pr, xác minh nhánh đã nằm trong origin/main và không có commit chưa push. Trong D:\Temp\gs-shared, đưa main lên origin/main bằng fast-forward. Liệt kê file chưa commit (kể cả client/dist/) và các nhánh local của Yến đã merge, rồi dừng chờ tôi đồng ý. Sau khi tôi đồng ý mới gỡ worktree sạch bằng git worktree remove (không --force), chạy git worktree prune và xóa nhánh đã duyệt bằng git branch -d. Không xóa nhánh của Vy/Hằng; không động vào repo chính, gs-booking-display và gs-records38. Báo lại git worktree list trước/sau.
>
> Gửi tôi link PR G1, SHA, kết quả CI và danh sách đã dọn.

### 2026-11-30 — Yến — Merge main into the shared header branch

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/shared-header-reflow`

> Về [NhatVy177/grad-studio#40 · Let the shared header reflow…](https://github.com/NhatVy177/grad-studio/pull/40): đúng như dự đoán, sau khi #18 merge thì [#40](https://github.com/NhatVy177/grad-studio/pull/40) đã bị xung đột. Cần ghép main vào nhánh yen/shared-header-reflow, gỡ xung đột rồi push, sau đó lead mới merge được. Đây là việc riêng, không chặn prompt trên.
> Hỗ trợ tôi giải quyết việc này

> Phiên kia đã xong, ghép đi

The second message answers the assistant's report that another session was still running on the repository.

### 2026-11-30 — Yến — Push the merged shared header branch

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/shared-header-reflow`

> Push đi

> Phiên kia đã xong, push đi

The second message answers the assistant's report that another session was running on the repository.

### 2026-11-27 — Vy — Availability resources and opening hours

Tool: Claude Code (Claude Opus 5.5)

> **Việc cần làm:** Bổ sung danh sách nhân sự, phòng và kiểm tra giờ mở cửa cho availability. Ưu tiên phần này vì Yến và Hằng đang chờ để làm tiếp.
>
> **Đọc trước:** `AGENTS.md`, `docs/api/availability.md`, `docs/api/admin.md`, `docs/api/README.md`, `mock/server.mjs`, dữ liệu cài đặt Superadmin và các test hiện có của Yến.
>
> **Chỉ sửa:** Contract availability, mock và một file test mới của bạn. Cập nhật `brief.md` trước khi làm, `AI-LOG.md` sau cùng; chỉ sửa danh mục lỗi trong `docs/api/README.md` nếu cần bổ sung mã lỗi.
>
> **Nhánh:** Làm trên nhánh riêng của Vy cho availability, không làm lẫn vào nhánh payments hoặc nhánh của Yến, Hằng.
>
> **Làm theo thứ tự, mỗi phần một commit:**
>
> 1. **Contract — `docs/api/availability.md`:**
>    - Thêm `GET /api/availability/resources`, chỉ role `admin` được gọi. Trả danh sách nhân sự theo loại việc trang điểm, chụp, chỉnh ảnh và danh sách phòng; mỗi mục có mã và tên hiển thị, dùng quy ước dữ liệu đang có.
>    - Ghi đủ quyền truy cập, request, response thành công, lỗi 401/403 và ví dụ request/response trong khối `http`.
>    - Bổ sung hành vi ngoài giờ mở cửa cho `POST /api/availability/check` (PO 22). Có lý do bằng chữ, tương tự cách giải thích trùng lịch; giữ đúng cấu trúc response hiện có.
>    - Giờ kiểm tra lấy từ cài đặt hiện tại của Superadmin, phân biệt ngày thường và cuối tuần. Khoảng giờ nửa mở: kết thúc đúng giờ đóng cửa vẫn hợp lệ.
>    - Commit contract trước khi sửa mock.
>
> 2. **Mock — `mock/server.mjs`:**
>    - Cài endpoint resources, kiểm tra đăng nhập và đúng role Admin; lấy dữ liệu từ nguồn dùng chung, không tạo danh sách riêng bị lệch với dữ liệu hiện có.
>    - Tạo một hàm dùng chung kiểm tra giờ mở cửa, rồi dùng trong availability check. Hàm phải đủ để Yến dùng tiếp khi đề xuất giờ, tạo booking và đổi giờ.
>    - Đọc cài đặt hiện tại khi kiểm tra, không hard-code giờ mẫu. Cài đặt mẫu là ngày thường 08:00–20:00, cuối tuần 07:30–20:00.
>    - Không thêm điều kiện chặn ngày quá khứ. GS-1024 ngày 24/10/2026, các mốc trong khoảng 09:00–16:00 vẫn kiểm được.
>    - Giữ nguyên quy tắc trùng lịch và các mock mode đang có. Không tự sửa luồng hoặc file của Yến.
>
> 3. **Test — file mới trong `mock/test/`:**
>    - Dùng `node:test` và cách khởi động mock trên cổng `0` như test hiện có.
>    - Kiểm tra resources: chưa đăng nhập bị 401, sai role bị 403, Admin nhận đúng danh sách và đủ mã, tên, loại việc.
>    - Kiểm tra ngoài giờ mở cửa có lý do rõ ràng; kiểm cả trước giờ mở cửa và sau giờ đóng cửa.
>    - Có ca kết thúc đúng 20:00 hợp lệ, ca phân biệt ngày thường/cuối tuần và ca đổi cài đặt để chứng minh mock dùng giờ hiện tại.
>    - Có ca ngày 24/10/2026 để xác nhận không bị chặn vì là ngày quá khứ. Chọn tài nguyên không trùng lịch để kiểm riêng quy tắc giờ mở cửa.
>    - Không sửa file test của Yến.
>
> **Kiểm tra:** Chạy contract-check thường và `--strict-values`, mỗi lần trên mock mới; chạy test của Yến và test mới; chạy `npm run check` trước mỗi commit. Ghi kết quả thực tế, không điền trước số test đạt.
>
> **Không làm:** Không thêm dependency, sửa tính năng ngoài phạm vi, ghi đè thay đổi của người khác hoặc sửa entry lịch sử cũ. Không tự thêm quy tắc cấm ngày quá khứ hay coi Superadmin là người xử lý booking.
>
> **Nếu** contract hiện tại, cách phân loại nhân sự hoặc cấu trúc cài đặt có mâu thuẫn khiến phải đổi ngoài phạm vi thì dừng lại báo mình trước.
>
> Khi xong, báo các commit, kết quả kiểm tra và tên hàm dùng chung, vị trí, tham số, kết quả trả về để Yến dùng tiếp. Cuối báo cáo kèm bản nháp AI-LOG đúng những việc đã làm.

Follow-up, after the assistant stopped to ask about the README endpoint table and the shape of the opening-hours answer:

> Cho phép sửa bảng endpoint trong docs/api/README.md. Thêm đúng dòng cho GET /api/availability/resources, role admin, liên kết tới availability.md. Đưa vào cùng commit contract; không cần thêm mã lỗi nếu dùng các mã hiện có.
>
> Chọn phương án (a): thêm outsideHours.
> - Giữ nguyên cấu trúc và ý nghĩa của clashes[].
> - outsideHours luôn có mặt, rỗng khi không có lỗi giờ mở cửa.
> - Mỗi phần tử gồm itemIndex, open, close, message. Contract phải nói rõ cách đánh số itemIndex và định dạng giờ.
> - available chỉ là true khi cả clashes và outsideHours đều rỗng.
> - Cập nhật bốn ví dụ cũ và thêm ví dụ ngoài giờ mở cửa, đủ để contract-check kiểm tra.
>
> Cho phép tạo mock/schedule.mjs để chứa hàm dùng chung. Tham khảo logic và cách viết message trong checkSchedule() của Yến, nhưng không sửa mock/admin-route.mjs. Báo lại tên hàm, tham số và kết quả trả về để Yến tích hợp sau.
>
> Giờ trong ví dụ phải theo trạng thái thực tế khi chạy contract-check. Nếu ví dụ trước đã đổi giờ cuối tuần thành 20:30 thì dùng 07:30–20:30. Test trên mock mới vẫn phải kiểm cài đặt mẫu đóng cửa 20:00, kết thúc đúng giờ đóng cửa hợp lệ, và việc đổi cài đặt có hiệu lực.
>
> Kiểm tra thêm cách A1 đọc response. Thêm trường mới không đồng nghĩa giao diện đã hiển thị được lý do ngoài giờ. Chỉ đọc để xác nhận; nếu A1 chưa xử lý outsideHours, báo rõ phần Yến cần tích hợp, không tự sửa file của Yến.
>
> Thêm nguyên văn chỉ dẫn bổ sung này vào brief.md bằng commit mới, giữ nguyên prompt ban đầu. Sau đó tiếp tục thứ tự contract → mock → test, cập nhật AI-LOG sau cùng. Chạy các kiểm tra đã yêu cầu và npm run check trước mỗi commit.

### 2026-11-27 — Vy — Review PR #16 (Admin package prices and the GS-1020 fixture)

Tool: Claude Code (Claude Opus 5.5)

> Việc cần làm: Review PR #16 của Yến (yen/admin-shared-data) về giá gói Admin, fixture GS-1020 của Linh và test liên quan. Kiểm tra kỹ thay đổi trong reminders.md; nếu đạt yêu cầu và CI xanh trên commit mới nhất thì merge vào main bằng merge commit.
>
> Đọc trước:
> - AGENTS.md, brief.md, AI-LOG.md.
> - Mô tả, toàn bộ diff, review và kết quả CI của PR #16.
> - Các contract, mock, fixture và test liên quan đến giá gói Admin, GS-1020 và reminders.
> - docs/api/reminders.md và code tạo, sắp xếp danh sách nhắc lịch.
> - Cấu hình kiểm tra trong package.json và .github/workflows/ci.yml.
> Chỉ sửa: Không sửa file trong lần review này. Phạm vi được phép là đọc, chạy kiểm tra, đăng kết quả review trên PR #16 và merge khi đủ điều kiện. Cuối báo cáo gửi bản nháp AI-LOG để mình ghi nhận.
>
> Nhánh: Review nhánh yen/admin-shared-data của PR #16, đối chiếu với main mới nhất. Không đụng vào thay đổi đang làm trên vy/payments-contracts. Có thể dùng worktree riêng để kiểm tra. Không push commit lên nhánh của Yến.

### 2026-11-30 · Vy · Sửa gợi ý ngoài giờ và cập nhật PR #20
tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

**Việc cần làm:** Sửa lỗi gợi ý lịch ngoài giờ mở cửa trong PR #20, cập nhật theo `main` mới nhất và merge khi đạt, để Yến nối resources và lý do ngoài giờ vào A1.

**Đọc trước:** `AGENTS.md`, mô tả và review mới nhất của #20, PO 22, `docs/api/availability.md`, `suggestionFor()` trong `mock/server.mjs`, helper `outsideOpeningHours()` và test availability hiện có.

**Nhánh:** Làm tiếp trên `vy/availability`, dùng chung PR #20. Được push thường và merge theo điều kiện dưới đây.

**Làm theo thứ tự:**

1. Kiểm trạng thái GitHub và working tree. Ghi nguyên văn prompt vào `brief.md` theo mẫu đã chốt: tiêu đề ngày · Vy · tên việc, dòng `tool:` đúng công cụ/model thực tế, rồi nội dung prompt. Chạy `npm run check` và commit brief trước khi làm.
2. Merge `origin/main` mới nhất vào nhánh bằng merge commit. Gỡ xung đột, giữ đủ hồ sơ hai phía và các thay đổi đã vào `main`.
3. Thêm test hồi quy qua HTTP theo ca Yến báo: Superadmin đặt giờ cuối tuần **07:30–12:00**; Admin kiểm lịch ngày **24/10/2026**, Mai makeup **08:00–09:00**, Tuấn và Phòng B chụp **09:00–11:00**. Kết quả phải giữ lý do Mai bận và trả **`suggestion: null`**, vì phương án chiều 13:00–16:00 nằm ngoài giờ mở cửa. Chạy trước khi sửa mock để thấy test fail đúng lỗi.
4. Sửa `suggestionFor()` để chỉ trả phương án khi **không trùng tài nguyên và không ngoài giờ mở cửa hiện tại**, dùng lại helper có sẵn. Giữ cấu trúc response, lý do trùng/ngoài giờ và các quy tắc ngày trong quá khứ, khoảng thời gian nửa mở.
5. Kiểm thêm ca mở tới **20:00**: phương án chiều vẫn được trả. Gửi chính `suggestion.items` đi kiểm lại phải nhận `available: true`, hai mảng lý do rỗng. Giữ kiểm tra kết thúc đúng giờ đóng cửa vẫn hợp lệ.
6. Chạy test availability, toàn bộ `npm test`, `npm run check` và contract-check thường/strict trên các mock mới. Nếu cần làm rõ contract thì commit contract trước mock; tách commit mock và test, AI-LOG cuối.
7. Push, cập nhật mô tả PR và trả lời review của Yến bằng SHA cùng kết quả trước/sau. **Ưu tiên nhờ Hằng review bản sửa**, đồng thời báo Yến kết quả để tiếp tục tích hợp A1.
8. Khi reviewer xác nhận phần sửa, nhận xét cũ đã được xử lý và CI xanh trên SHA cuối thì **merge bằng merge commit**, kiểm CI trên `main`. Nếu còn chờ review thì báo đúng trạng thái, chưa merge.

**Không làm:** Không sửa giao diện Planner/BookingPanel hoặc tự làm phần tích hợp của Yến. Không xử lý PR khác, thêm dependency, sửa test người khác, checker hoặc viết lại lịch sử Git. Ghi rõ lỗi strict ảnh nhị phân đã biết; không che lỗi mới.

Nếu gỡ xung đột buộc phải đổi nghiệp vụ ngoài phạm vi trên thì dừng, báo rõ trước khi sửa.

**Báo cuối:** SHA đã kiểm, test fail trước/pass sau, các gate, trạng thái review, merge SHA và CI sau merge nếu đã merge, kèm bản nháp AI-LOG.

### 2026-12-01 · Vy · Cập nhật và merge Availability trong PR #20

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

Cập nhật PR #20 trên `vy/availability` theo `main` mới nhất rồi merge nếu đạt. Yến và Hằng đã approve `c257080`.

Đọc `AGENTS.md`, contract availability và review mới nhất của hai bạn. Lấy head GitHub làm điểm xuất phát, giữ nguyên thay đổi local bằng worktree riêng.

Ghi prompt nguyên văn vào brief theo mẫu đã chốt và commit trước. Merge `origin/main` bằng merge commit, giữ đủ hồ sơ hai phía, route F7 của #38 và thông báo Admin của #41. Giữ nguyên logic availability đã duyệt.

Chạy test availability, toàn bộ `npm test`, `npm run check` và contract-check thường/strict trên mock mới. Ghi rõ lỗi ảnh nhị phân đã biết. AI-LOG cuối, push và cập nhật mô tả PR.

Nếu logic giữ nguyên, kiểm tra đạt và CI xanh trên SHA cuối thì merge bằng merge commit, kiểm CI trên `main`. Nếu phải đổi logic mới thì ưu tiên nhờ Hằng review trước. Không sửa giao diện A1 hoặc PR khác. Báo SHA, kết quả và bản nháp AI-LOG.
### 2026-11-30 — Yến — Admin notifications contract (issue #30)

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-notifications`

```text
Issue #30 (https://github.com/NhatVy177/grad-studio/issues/30): Admin notification bell has no real notifications yet. Nhóm chọn hướng viết contract rồi nối API thật. Lượt này: tạo nhánh và viết contract.

Bước 0, nhánh:
- Chạy git status. Nếu còn thay đổi chưa commit (ngoài client/dist/ chưa được theo dõi) thì dừng lại và báo tôi.
- git fetch origin, rồi git switch -c yen/admin-notifications origin/main. Nếu nhánh đã có thì switch sang nhánh đó và báo tôi. Không rebase, không force push.

Bước 1, contract. Chỉ sửa docs/api/, không đụng client/ hay mock/.
Tạo docs/api/notifications-admin.md (Owner: Yến), đúng quy ước trong docs/api/README.md và AGENTS.md §4:
- GET /api/admin/notifications, chỉ role admin gọi được. customer, staff, superadmin nhận 403 FORBIDDEN; thiếu token hoặc token sai nhận 401 UNAUTHENTICATED; lỗi khác 500 INTERNAL. Message tiếng Việt giống hệt các file khác.
- Không có tham số. Trả 200 { "notifications": [ … ] }, mới nhất trước.
- Thông báo được TÍNH từ dữ liệu hiện có (hội thoại, booking, thanh toán, việc của nhân viên), không lưu riêng. PA#3 không có đã đọc/chưa đọc, không realtime, không đếm số chưa đọc. Ghi rõ điều này trong file.
- Mỗi phần tử: id, kind (một danh sách giá trị cố định, chỉ gồm những việc Admin cần làm hoặc cần biết và suy ra được từ dữ liệu đã có trong contract, ví dụ hội thoại Chưa trả lời, khách đồng ý hoặc từ chối giờ đề xuất, cọc thành công, thanh toán thất bại, nhân viên đã đăng ảnh xem trước), message (một câu tiếng Việt, không nối chữ bằng ·, •, |, /), at (ISO 8601 +07:00), bookingCode (chuỗi hoặc null), conversationId (chuỗi hoặc null). Viết bảng trường như reminders.md.
- Trước khi chọn kind, đọc docs/api/ và mock/data/ để chỉ dùng dữ liệu thật sự có. Không tạo kind mà dữ liệu không suy ra được. Nếu thấy thiếu thì dừng lại và hỏi tôi.
- Ví dụ ```http: một 200 với {{token:thao}} theo câu chuyện GS-1024, đúng với trạng thái mock SAU KHI các file trước nó theo thứ tự bảng chữ cái đã chạy (README, admin, auth, availability, bookings-admin, catalogue, conversations-admin, conversations-customer, gallery), dùng … cho phần thay đổi; một 403 với {{token:linh}}; một 401 không token. Mode empty trả notifications [].
- Thêm dòng vào bảng Endpoints và bảng Resources của docs/api/README.md. Cuối file có mục "## Changes" để trống.

Không commit. Khi xong: báo đang ở nhánh nào; liệt kê các kind đã chọn kèm nguồn dữ liệu của từng kind; đề xuất commit message tiếng Anh (ví dụ "Add the admin notifications endpoint to the contract"); cuối câu trả lời viết bản nháp AI-LOG theo AGENTS.md §8, ghi rõ là làm cho issue #30.
```

```text
Giữ cả 8 kind, kể cả depositPaidSlotTaken. Giữ dòng Changes trong docs/api/README.md.

Ghi entry AI-LOG này vào AI-LOG.md dưới ## PA#3, đúng mẫu và heading của AGENTS.md §8:
- Rejected: không có, tôi giữ nguyên 8 kind và dòng Changes.
- Checks, phần người kiểm tra: Yến đã đọc diff của docs/api (notifications-admin.md và README.md).
- Ghi thêm ở Checks: ví dụ 200 phụ thuộc thời gian (pay-9004 hết hạn sau 15 phút), nên phải kiểm trên mock vừa khởi động.

Sau đó chạy npm run check, rồi commit hai phần dưới tên git của tôi, không thêm Co-Authored-By:
1. "Add the admin notifications endpoint to the contract" gồm docs/api/notifications-admin.md và docs/api/README.md
2. "Log the admin notifications contract" gồm AI-LOG.md

Bạn tự viết  bằng tiếng Anh giúp tôi
```

### 2026-11-30 — Yến — Admin notifications mock (issue #30)

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-notifications`

```text
Issue #30, lượt mock. Contract docs/api/notifications-admin.md đã được commit trên nhánh yen/admin-notifications.

Trước hết kiểm tra đang ở nhánh yen/admin-notifications và git status sạch (trừ client/dist/). Nếu không thì dừng lại và báo tôi.

Chỉ sửa mock/, không đụng docs/api/ hay client/.
Thêm GET /api/admin/notifications vào mock theo đúng contract, cùng kiểu với các route admin hiện có (xem mock/server.mjs, admin-route.mjs). Chỉ dùng module có sẵn của Node. Thông báo tính từ trạng thái hiện tại trong bộ nhớ, không thêm file data mới nếu không cần. Phải tuân theo 4 mode normal/slow/error/empty. Viết hoặc cập nhật test trong mock/test cho ví dụ 200, 403, 401 và mode empty.

Chạy contract-check (lệnh trong package.json/HARNESS.md) trên mock vừa khởi động, rồi chạy npm run check. Báo kết quả thật, không bịa. Nếu ví dụ trong contract không khớp với mock thì dừng lại và báo tôi, không tự sửa contract.

Không commit. Đề xuất commit message tiếng Anh. Cuối câu trả lời viết bản nháp AI-LOG, ghi rõ là làm cho issue #30.
```

```text
Giữ nguyên cách làm, kể cả việc không dùng adminRoute(). Rejected: không có.

1. Sửa entry AI-LOG rồi ghi vào AI-LOG.md dưới ## PA#3:
   - Who / Tool: Trần Kim Yến · Claude Code (Claude <đúng model đã dùng>)
   - Checks, phần của Yến: Yến đã đọc git diff -- mock.
   - Giữ nguyên các phần còn lại.
2. Chạy npm run check, rồi commit dưới tên git của tôi, không thêm Co-Authored-By:
   - "Add the admin notifications endpoint to the mock" gồm mock/notifications-admin.mjs, mock/server.mjs, mock/test/notifications-admin.test.mjs
   - "Log the admin notifications mock" gồm AI-LOG.md
3. git fetch origin, rồi git merge origin/main (merge, không rebase). main vừa có PR #18, sửa mock/data/bookings.json, mock/bookings-admin.mjs, mock/previews.mjs và docs/api/bookings-admin.md. Nếu có xung đột ở AI-LOG.md hoặc brief.md thì giữ cả hai phần. Nếu có xung đột ở chỗ khác thì dừng lại và báo tôi.
4. Sau khi merge, chạy lại npm test, contract-check trên mock vừa khởi động (mặc định) và npm run check. Nếu ví dụ trong notifications-admin.md không còn khớp thì dừng lại và báo tôi chỗ lệch, không tự sửa contract hay mock.
5. Không push. Báo lại các commit id, commit merge và kết quả chạy lại.
```

### 2026-11-30 — Yến — Admin notification bell and pull request (issue #30)

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/admin-notifications`

```text
Issue #30, lượt giao diện. Contract và mock của GET /api/admin/notifications đã được commit trên nhánh yen/admin-notifications.

Bước 0, nhánh:
- Kiểm tra đang ở yen/admin-notifications và git status sạch (trừ client/dist/). Nếu không thì dừng lại và báo tôi.
- git fetch origin. Nếu origin/main có commit mà nhánh chưa có thì chạy git merge origin/main (merge, không rebase). Nếu có xung đột ở AI-LOG.md hoặc brief.md thì giữ cả hai phần. Nếu có xung đột ở chỗ khác thì dừng lại và báo tôi. Sau khi merge, chạy npm test và contract-check (mặc định) trên mock vừa khởi động. Nếu ví dụ của notifications-admin.md không còn khớp thì dừng lại và báo tôi.
- Ghi lại PR #40 (yen/shared-header-reflow) đã nằm trong main hay chưa.

Bước 1, giao diện. Không sửa docs/api/ hay mock/.
- Thêm hàm gọi API trong client/src/api/ (theo kiểu studio.js và useApi.js).
- Trong client/src/components/StudioHeader.jsx, popover Thông báo của Admin: bỏ câu "Dữ liệu thông báo đang chờ kết nối.". Chỉ tải khi mở popover, mỗi lần mở gửi một request, không gửi lặp khi đang chờ. Hiện ba trạng thái qua component dùng chung (AsyncView): đang tải, lỗi kèm nút Thử lại (tải lại không reload trang), rỗng. Mỗi thông báo là một <Link> tới đúng màn đã có (hội thoại: /admin/hoi-thoai?conversationId=…; booking: route chi tiết booking hiện có, kiểm tra trong App.jsx). Không có Link nếu route chưa tồn tại. Không có số đếm chưa đọc giả.
- Nếu PR #40 chưa nằm trong main thì đặt CSS mới thành một khối riêng ở cuối client/src/components/studio-chrome.css, không sửa các quy tắc có sẵn, để tránh xung đột.
- Đúng AGENTS.md §5: không nối chữ bằng ·, vùng bấm ≥ 44px, tương phản ≥ 4.5:1, Esc đóng popover và trả focus về nút chuông, không cuộn ngang ở 360/768/1280, chữ phóng 200% vẫn dùng được, panel không tràn khỏi màn hình 360px.
- Cập nhật FRONTEND.md: ghi lại những gì Figma có mà màn không làm (ví dụ đã đọc/chưa đọc, realtime) vào §7 Not done, kèm lý do.

Bước 2, kiểm tra. Chạy npm run check, npm run build. Kiểm tra bằng npx vite preview với mock ở mode normal/slow/error/empty, tài khoản thao, ở 360/768/1280. Ghi rõ việc nào bạn đã chạy và việc nào còn chờ người kiểm tra bằng mắt hoặc bằng Accessibility pane và W3C. Nếu npm run check, npm run build hoặc npm test lỗi thì dừng lại và báo tôi, không commit.

Bước 3, commit, push và mở PR. Bạn tự làm hết bước này:
- Commit dưới tên git của tôi (git config user.name), không thêm Co-Authored-By hay bất kỳ dòng ghi công AI nào, message là câu tiếng Anh:
  1. commit giao diện (client/ và FRONTEND.md);
  2. commit "Log the admin notification bell" chỉ gồm AI-LOG.md: entry AI-LOG theo AGENTS.md §8, ghi rõ là làm cho issue #30, Who / Tool ghi đúng model bạn đang chạy. […] Không bịa việc người kiểm tra.
- git push -u origin yen/admin-notifications. Không force push.
- Mở PR bằng gh pr create --base main --head yen/admin-notifications --reviewer NhatVy177 --assignee liberosis121, tiêu đề tiếng Anh, nội dung tiếng Anh viết vào một file tạm trong thư mục scratch rồi truyền bằng --body-file:
  - dòng đầu là "Closes #30";
  - tóm tắt ba phần (contract, mock, giao diện) kèm commit id và các commit merge main;
  - ghi #40 đã nằm trong main hay chưa;
  - danh sách kiểm tra theo FRONTEND.md §9.6, tách rõ phần assistant đã chạy và phần còn chờ người kiểm tra;
  - không viết @tên nào trong nội dung.
- Không merge PR, không bật auto-merge.

Cuối câu trả lời báo: link PR, các commit id, reviewer và assignee đã gán, và danh sách những việc tôi cần tự kiểm tra trước khi Vy review.
```

### 2026-11-30 — Yến — Publish the admin notification bell test results (issue #30)

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/admin-notifications`

```text
Đã test hết, ok, hãy push nhánh lên, tạo commit mới cho log khớp commit
```

```text
- **Not checked yet:** the CI result for a56fb02. Tôi check rồi, CI ok, hãy khớp lại các log và cập nhật mô tả PR
```

### 2026-11-30 · Vy · Sửa validation và cập nhật PR #38
tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

**Việc cần làm:** Sửa lỗi validation của PR #38, cập nhật theo `main` mới nhất và merge khi đạt để mở đường cho giao diện F7.

**Đọc trước:** `AGENTS.md`, mô tả và review mới nhất của #38, `docs/api/bookings-customer.md`, bộ đọc body trong `mock/server.mjs`, handler booking khách và test liên quan.

**Nhánh:** Làm tiếp trên `vy/f7-bookings-mock`, dùng chung PR #38. Được push thường; merge theo điều kiện bên dưới.

**Làm theo thứ tự:**

1. Kiểm trạng thái GitHub và working tree. Ghi nguyên văn prompt vào `brief.md` theo khung đã chốt: tiêu đề ngày · Vy · tên việc, dòng `tool:` đúng công cụ/model thực tế, rồi nội dung prompt. Chạy `npm run check` và commit brief trước khi làm.
2. Merge `origin/main` mới nhất vào nhánh bằng merge commit. Giữ đầy đủ nội dung hai phía khi gỡ xung đột, đặc biệt serializer có `resourceDetails`/\`progress\` của #18 và snapshot `makeupRequired` của #39.
3. Thêm test hồi quy cho cả `GET /api/bookings` và `GET /api/bookings/{code}`: body chỉ chứa dấu cách hoặc tab/xuống dòng phải trả **400 `VALIDATION_FAILED`**, message **“Nội dung gửi lên không phải JSON hợp lệ.”** Dùng `node:http` để gửi GET có body thật. Chạy test trước khi sửa để xác nhận fail đúng lỗi.
4. Sửa bộ đọc body để phân biệt **0 byte** với **body có nội dung nhưng không phải JSON hợp lệ**. GET không có body vẫn hoạt động; thiếu token vẫn 401, sai role vẫn 403 trước validation. Giữ nguyên cách từ chối GET có body JSON và các hành vi đã được contract quy định.
5. Chạy lại test hồi quy, toàn bộ `npm test`, `npm run check` và contract-check thường/strict trên các mock mới. Kiểm dữ liệu và quyền sở hữu booking; không làm mất tên tài nguyên, tiến độ, snapshot makeup hoặc lịch sử thanh toán.
6. Tách commit sửa mock và test; AI-LOG ghi cuối theo kết quả thực tế. Push, cập nhật mô tả PR và trả lời review của Yến bằng SHA cùng kết quả kiểm tra, nhờ Yến kiểm lại.
7. Khi reviewer xác nhận phần sửa, CI xanh trên SHA cuối và không còn yêu cầu sửa chưa xử lý thì **merge bằng merge commit**, kiểm CI trên `main`. Nếu còn chờ review thì báo đúng trạng thái, chưa merge.

**Không làm:** Không viết giao diện F7 trong lượt này, không xử lý PR khác, không sửa test của Yến/Hằng hoặc checker, không thêm dependency và không viết lại lịch sử Git. Ghi rõ lỗi strict ảnh nhị phân đã biết; không che lỗi mới.

Nếu việc ghép nhánh buộc phải đổi nghiệp vụ ngoài lỗi đã nêu thì dừng, báo rõ trước khi sửa.

**Báo cuối:** SHA đã kiểm, kết quả test fail trước/pass sau, các gate, trạng thái review, merge SHA và CI sau merge nếu đã merge, kèm bản nháp AI-LOG.

### 2026-12-01 · Vy · Cập nhật và merge Mock F7 trong PR #38

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

Cập nhật PR #38 trên `vy/f7-bookings-mock` theo `main` mới nhất rồi merge nếu đạt. Yến đã approve SHA `14fc579`, lỗi GET có body khoảng trắng đã sửa xong.
Đọc `AGENTS.md`, review mới nhất của #38 và contract booking khách. Lấy head PR trên GitHub làm điểm xuất phát; giữ nguyên thay đổi local, dùng worktree riêng nếu cần.
Ghi prompt nguyên văn vào `brief.md` theo mẫu đã chốt, commit trước khi làm. Merge `origin/main` bằng **merge commit**, giữ đủ hồ sơ hai phía, `resourceDetails`, `progress` của #18 và snapshot `makeupRequired` của #39. Giữ nguyên logic đã được duyệt.
Chạy test F7, toàn bộ `npm test`, `npm run check` và contract-check thường/strict, mỗi lượt dùng mock mới. Kiểm lại body khoảng trắng trả 400 trên cả hai GET; body 0 byte vẫn hợp lệ, token/role được kiểm trước validation. Ghi rõ lỗi strict ảnh nhị phân đã biết.

Cập nhật mô tả PR: bộ đọc body dùng chung nên thay đổi validation áp dụng cho mọi endpoint JSON. Ghi AI-LOG cuối, commit rồi push.
Nếu không đổi logic đã duyệt, các kiểm tra đạt, CI xanh trên SHA cuối và không có yêu cầu sửa mới thì **merge #38 bằng merge commit**, kiểm CI trên `main`. Nếu cần sửa logic mới, ưu tiên nhờ Hằng review trước.
Không làm giao diện F7, sửa test người khác, checker, thêm dependency hoặc viết lại lịch sử. Báo SHA đã kiểm, kết quả, merge SHA, CI sau merge và bản nháp AI-LOG.

### 2026-12-01 — Yến — Resolve the pull request #41 conflicts with main (issue #30)

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/admin-notifications`

```text
Sau khi các PR khác merge, PR41 bị conflict, hỗ trợ tôi gỡ conflict
```

```text
Có, commit và push
```

### 2026-11-30 — Yến — A1 booking form without make-up (PO 32)

User request, recorded verbatim before the change:

```text
Khi #39 đã merge, trên nhánh code riêng của Yến sửa BookingPanel theo makeupRequired của proposal đã đồng ý. Khi false, bỏ yêu cầu chọn makeup và bỏ hẳn thuộc tính makeup trong assignments; không gửi chuỗi rỗng. Khi true, bắt buộc chọn đủ người theo contract. Không suy từ danh sách extras có thể mua. Thử bằng Thảo từ A1: CV/Kỷ yếu không makeup tạo thành công, Premium hoặc chọn thêm makeup vẫn kiểm đúng phân công, GS-1024 không hồi quy. Kiểm cả validate, lỗi API và chống gửi trùng. Không đợi endpoint resources của #20 mới sửa phần điều kiện. Bàn giao local với diff, SHA, màn hình và dữ liệu thử để tôi duyệt.
```

### 2026-12-01 — Yến — A1 proposal without make-up (PO 32)

User request, recorded verbatim before the change:

```text
Trên A1, Thảo chưa soạn được đề xuất CV hoặc Kỷ yếu không trang điểm theo PO 32. client/src/pages/admin/Planner.jsx chỉ dùng lại gói và các mốc của đề xuất hiện tại hoặc một đề xuất mẫu. Trên mock mới, mẫu CV duy nhất (17/10) có staff:mai, nên gửi đề xuất bị trả 400 details.fields.items = "Booking này không có trang điểm, không thêm nhân sự trang điểm."; không có mẫu Kỷ yếu; hội thoại đã có đề xuất thì không đổi được gói. Tái hiện trước bằng Thảo trên bản build chạy vite preview với mock mới.

Tạo nhánh yen/a1-planner-no-makeup từ yen/a1-booking-makeup (hoặc từ main nếu nhánh đó đã merge). Ghi nguyên văn prompt này vào brief.md mục PA#3 và commit brief trước khi sửa.

Bước 1, chưa sửa code: đọc docs/api/conversations-admin.md, catalogue.md, availability.md, conversations-customer.md, PO 32 trong docs/team/PO-DECISIONS.md, Planner.jsx và source Figma ../figma-reference/src/pages/admin/hoi-thoai/. Kiểm trạng thái PR #20 (GET /api/availability/resources). Trình tôi tối đa ba phương án nhỏ nhất làm được, mỗi phương án nêu endpoint và trường dùng, file sửa, rủi ro và phần phải chờ contract. Chỉ dùng endpoint và trường đã có trong docs/api. Không đọc includesMakeup từ client vì response catalogue công khai không có trường này. Không suy nhu cầu makeup từ danh sách extras gói có thể bán. Không sửa docs/api hay mock; nếu thiếu contract thì dừng và nêu rõ endpoint, trường cần thêm. Dừng chờ tôi chọn.

Sau khi tôi chọn: sửa đúng phạm vi đã chọn, tách commit theo từng phần, chạy npm run check trước mỗi commit. Xong khi, trên bản build với mock mới, Thảo đi trọn từ A1: gửi đề xuất CV và Kỷ yếu không makeup (chỉ mốc chụp), khách đồng ý, tạo booking chỉ có shoot và edit; Premium và CV có chọn Trang điểm vẫn có mốc trang điểm và đủ ba người; GS-1024 không hồi quy (Mai bận 08:00–12:00, gợi ý 13:00–14:00 và 14:00–16:00, 1.800.000đ, cọc 540.000đ); conv-linh-pending vẫn khóa. Kiểm lỗi API, giữ dữ liệu đã nhập, chặn gửi trùng, không cuộn ngang ở 360/768/1280 và chữ 200%. Ghi AI-LOG.md trong mục PA#3 cùng ngày với model thực tế, SHA, phần đã kiểm và phần chưa kiểm. Giữ local; bàn giao diff, SHA, ảnh, dữ liệu thử và cách thử để tôi duyệt.
```

Yến's choice after the three options, recorded verbatim before the code change:

```text
Chọn phương án A
```

After the hand-off the assistant asked: "Bạn có muốn mình merge `origin/main` và `yen/a1-word-reflow` vào nhánh này rồi kiểm lại chữ 200% không?" Yến's answer, recorded verbatim before the merge:

```text
Có, merge và kiểm lại
```

### 2026-11-30 — Yến — Reflow the A1 tabs with enlarged browser text

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a1-tab-reflow`, from main `e490d44`

> Sau khi PR G1 đã merge, tạo yen/a1-tab-reflow từ main mới. Ghi nguyên văn prompt này vào brief.md mục PA#3 và commit trước khi sửa. Tái hiện tab A1 bị bẻ chữ ở 360 px, cỡ chữ 200%, theo số đo đã ghi ở G1 (650bce5) và #32; đối chiếu InboxPage.tsx của Figma. Sửa trong phạm vi A1, không che bằng overflow, không đổi header dùng chung. Kiểm 360/768/1280 ở chữ thường và 200%, bàn phím, tên truy cập của tab. Lưu ảnh trước/sau vào screenshots/, ghi AI-LOG, chạy check. Bàn giao local cho tôi kiểm rồi mới push/mở PR.

### 2026-11-30 — Yến — Keep A1 words whole with enlarged browser text

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a1-word-reflow`, on top of `yen/a1-tab-reflow` (`b7ced25`)

> Do this task here: “Sửa chữ A1 còn bị bẻ giữa từ ở 200%”

The message refers to a task card the assistant proposed at the end of the tab task. The card's text was written by the assistant, not by Yến:

> Fix the remaining mid-word text breaks on A1 with enlarged browser text. Start from the latest `origin/main` once the `yen/a1-tab-reflow` pull request is merged (if it is not merged yet, say so and ask Yến before continuing), on a new branch `yen/a1-word-reflow`. Record the received prompt verbatim in `brief.md` under PA#3 task prompts and commit it before editing.
>
> Reproduce at 360 × 800 with Chrome's own default font size set to 32 px, signed in as the demo admin. Seen so far: dates, “nghiệp”, “Studio” and “Phòng” in chat bubbles, the proposal badge and time ranges in the chat view, `phong` in a schedule lane, a date and the word “booking” on a button in the booking view. Likely cause: `.a1-desk { overflow-wrap: anywhere }` in `client/src/pages/admin/conversations.css`.
>
> Keep the change inside A1, do not hide overflow, do not change the shared header or shared styles. Check 360/768/1280 px at normal and 200% text, that no page scrolls horizontally, long unbroken strings still fit, and normal-size layout is unchanged. Save before/after screenshots under `screenshots/`, add an `AI-LOG.md` entry, run `npm run check` before each commit, and hand over locally; push or open a pull request only after Yến approves.

The pull request was not merged, so the assistant asked. Yến chose these answers, written by the assistant as options:

- When to start, with another session running on the repository: “Phiên kia xong rồi làm (Recommended)”.
- Base of the new branch: “Chồng lên nhánh tab (Recommended)”.

### 2026-12-01 — Yến — Connect A1 to the availability reasons and resources (PR #20)

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a1-availability`, from the A1 branch `yen/a1-planner-no-makeup` (`36fdd07`, which contains `origin/main` `6eae555` with PR #20)

```text
Từ main có contract #20 và bản A1 đã duyệt, làm nhánh riêng nối Planner với outsideHours[].message và clashes: tiêu đề/lý do đúng khi chỉ ngoài giờ, chỉ trùng hoặc cả hai. Form booking lấy danh sách nhân viên/phòng và userId/jobs từ GET /api/availability/resources, thay các ô nhập ID thủ công bằng lựa chọn đúng vai trò, gửi userId theo contract. Kiểm loading/error/empty và retry, ca kết thúc đúng giờ đóng cửa, tạo GS-1024 với người hợp lệ. Với phần helper mock Yến đã nhận trên #20, giữ thứ tự kiểm resource/ngoài giờ theo từng mốc rồi mới kiểm trùng, giữ excludeCode khi đổi lịch; tách commit và kiểm 404/409 theo review. Gửi ảnh và diff local cho tôi kiểm.

So InboxPage.tsx, ResourcePanel.tsx và BookingPanel.tsx trong ../figma-reference/src/pages/admin/hoi-thoai/. Kiểm conv-linh-pending còn khóa tạo booking; conv-linh-1024 đã chốt, tạo đúng một lần. Ca 09:00 giải thích Mai bận 08:00–12:00; chỉ cho gửi phương án hợp lệ. Trên bản build chạy bằng vite preview, dùng Thảo kiểm mở thẳng, reload, đăng xuất/đăng nhập trở lại đúng route và sai vai. Kiểm mock normal/slow/error/empty, Thử lại, nhãn và lỗi từng trường, giữ dữ liệu sau lỗi, chặn gửi đôi. So ảnh cùng trạng thái với Figma ở 360/768/1280 px; kiểm bàn phím, Accessibility và W3C trên HTML đã render. Lưu ảnh vào screenshots/, kết quả vào checks/, ghi route và tài khoản vào FRONTEND.md. Đưa tôi route, dữ liệu mẫu, cách thử, diff (kể cả docs/api và mock), SHA và phần còn cần kiểm tay. Nếu thiếu contract, nêu endpoint và trường thiếu để tách sang việc API. Dừng local cho tôi nghiệm thu; sửa góp ý trên cùng nhánh, chờ tôi xác nhận bản cuối của màn rồi mới push/mở PR.
```

Before starting, the assistant asked two questions, because the A1 branch was not on `main` and another session was still running on it. The options were written by the assistant; Yến's answers, recorded verbatim:

- Which approved A1 to branch from (the A1 branch or `origin/main`): “Theo cái mới nhất đi”.
- When to start, with the session “A1 Planner không trang điểm” running: “đã xong”.

The assistant then checked that the session had stopped and branched from its last commit, `36fdd07`.

The hand-over ended with the assistant's question: “Mình sửa tiêu đề ngày của Lịch tài nguyên cho khớp ngày đang kiểm, ngay trên nhánh này nhé?” (the heading kept 24/10 while 25/10 was being checked). Yến's answer, recorded verbatim before the change:

```text
Sửa tiêu đề ngày
```

After the screens were finished, the assistant asked: “Để agent đưa main vào nhánh A1 và nhánh A4 ngay bây giờ nhé?” Yến's answer, recorded verbatim:

```text
Đồng ý, làm đi
```

Yến interrupted that turn before anything was done and then asked, recorded verbatim before the merge:

```text
Hãy đưa nhánh main vào các nhánh A1-A4 để gỡ conflict (ghi brief và log lại)
```

### 2026-12-01 · Vy · F7 customer bookings, payments and reminders screens

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

mình chốt bản AI-LOG nhen
xong r thực hện tiếp việc Làm giao diện F7 để khách xem lịch, chi tiết booking, trả cọc/70% qua cổng thử, xem kết quả thanh toán và nhắc lịch. Nối luồng với chat và gallery hiện có để không phải nhập URL thủ công.

Đọc `AGENTS.md`, `FRONTEND.md`, các frame Figma K7–K10, contract booking khách, payments, reminders và gallery. Tạo nhánh `vy/f7-bookings-ui` từ `origin/main` mới nhất; giữ thay đổi local, ghi brief và commit trước khi code.

Dùng dữ liệu API qua `client/src/api/`, giữ đúng `redirectUrl` và lịch sử các lần thanh toán. Cọc thành công phải lấy kết quả kiểm lại tài nguyên từ API; không tự chuyển booking sang đã đặt lịch. Sau kết quả thanh toán, tải lại booking, nhắc lịch và trạng thái gallery liên quan. Cổng thử phải ghi rõ là thanh toán thử, có thành công/thất bại; mở trực tiếp hoặc gặp mã không tồn tại phải có thông báo phù hợp.

Đủ loading, lỗi có Thử lại, rỗng; kiểm phân quyền, ownership, khóa gửi khi đang chờ và thông báo API. Kiểm ở 360/768/1280 px, chữ thường/200%, bàn phím và các mock mode. Chạy check, test, build; cập nhật route và PO trong FRONTEND.

Không sửa API/mock, token hoặc thêm dependency. Nếu thiếu endpoint hoặc thiếu nguồn Figma cần thiết thì báo rõ trước khi tự thiết kế thêm. Commit từng phần, AI-LOG cuối, push và mở PR nhờ Hằng review; chưa tự merge. Báo phần đã làm, kiểm tra và giới hạn còn lại.

### 2026-11-27 — Yến — Build the A2 booking list

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a2-danh-sach-booking`

> Làm A2 trên nhánh yen/a2-danh-sach-booking. Khi Thảo mở danh sách, tôi muốn nhìn một hàng là biết của khách nào, lịch nào, booking đang ở trạng thái gì, tiền cọc và phần còn lại ra sao. Dùng ba nhãn của nhóm cho từng khoản: Chờ thanh toán, Đã thanh toán, Thất bại. Số tiền và trạng thái lấy từ response.
> 
> Trước khi code, đọc source Figma Make đã giải nén ở ../figma-reference/src/pages/admin/booking/, cụ thể là BookingListPage.tsx và BookingList.tsx. Lần theo component được import, xem layout và token trong ../figma-reference/src/styles/theme.css. Đối chiếu bố cục, font, khoảng cách và trạng thái responsive với màn React khi chạy. Dữ liệu và thao tác dùng API theo contract của nhóm.
> 
> Bám thiết kế A2, dùng mã booking thật khi mở chi tiết. Thử danh sách có dữ liệu, trống, tải chậm và lỗi rồi bấm Thử lại. Nếu A3 đang ở PR khác, ghi rõ phụ thuộc khi bàn giao và xác nhận lại đường dẫn sau khi ghép.
> 
> Khi A2 chạy được, gửi tôi đường dẫn local và một booking mẫu để tôi xem bố cục, trạng thái thanh toán và thử mở chi tiết. Dừng trên nhánh A2 cho tôi kiểm. Nếu tôi góp ý, sửa rồi cho tôi xem lại. Chỉ mở PR khi tôi xác nhận bản cuối của A2.

### 2026-11-27 — Yến — Inset A2 select arrows after A1

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a2-danh-sach-booking`

> Checkout qua A1, chụp hình update lại A1 cái đã đi, hiện ảnh trong screenshot vẫn cũ và tuy nhiên sửa 1 lỗi như ảnh nữa cho tôi: Ở combo box, nút mũi tên số xuống đang sát méo box quá, điều chỉnh lại. Ở màn A2 cũng mắc lỗi này, sau khi sửa A1 xong check sửa A2 lại

Attachment: A1 anchor select with its arrow highlighted at the right border.

### 2026-11-27 — Yến — Style dropdown menus with a shared Select

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a2-danh-sach-booking

> Ngoài ra, combo box còn lỗi như ảnh này nữa, Các list trong box sổ xuống đang style mặc định, chỉnh A1 và A2 lại cho chỉnh thành style cho khớp với combo, chỉnh components lại luôn để về sau không dính lỗi này nữa

Attachment: the native A1 option list with a blue selected row.

### 2026-11-27 — Yến — Share Select across all screens

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a2-danh-sach-booking

> Dùng chung cho mọi màn, không chỉ A1 A2

### 2026-11-27 — Yến — Refine shared chrome and A2 prototype details

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a2-danh-sach-booking

> Sửa tiếp một số lỗi sau:
> 
> - Header không giống prototype (xem ảnh 1 và 2). Các phần chuyển trang căn giữa, font chữ nhỏ lại. Chưa có chuông thông báo, chưa có logo chữ cái chữ đầu tên, chưa hiện role người dùng dưới tên, nút đăng xuất không tách riêng như hiện tại mà khi ấn vào logo/tên mới hiện ra nút đăng xuất như prototype. (Sửa cả A1 A2)
> - Khi ở trạng thái lọc Không có booking, font chữ vẫn đang lỗi font cũ, chưa khớp với các font của web như chữ GradStudio. (ảnh 3, A2)
> - Màn A2: Các thẻ KPI (hay thẻ tổng hợp số lượng đầu trang, thiếu các icon, các subtitle như prototype. Thiếu icon kính lúp trong Thanh tìm kiếm, combo box Sắp xếp theo. Các pill lọc phần số đang bằng chữ tiêu chí lọc, cho phần số của số lượng nhỏ lại, các số này cũng phải font khác với chữ tiêu đề của pill lọc (xem code prototype). Ở các pill lọc này thiếu tiêu đề "Trạng thái booking" nằm trên. (Xem ảnh 4 5)
> - Các booking khi hold vào thì phải đổi màu, con trỏ đổi thành bàn tay, để khi bấm vào chuyển sáng chi tiết booking của màn A3
> - Footer ở các trang đang rất xấu, figma quên chưa thiết kế chỗ này, bạn tự thiết kế và code footer component chung cho đẹp, áp dụng cho các trang luôn.
> - Sau khi làm xong nhớ last check lại xem có khớp code figma chưa
> - Có 1 ngoại lệ là các combo box màn A2 á, ở đây bạn làm 3 combo: Thanh toán, Từ ngày, Đến ngày với nút xóa bộ lọc, tuy khác prototype nhưng tôi đồng ý làm vậy

Attachments: five screenshots comparing the header, empty state, summary tiles and filters with the prototype.

### 2026-11-27 — Yến — Correct search spacing and account popovers

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a2-danh-sach-booking

> - Kính lúp đang đè lên chữ trong Thanh tìm kiếm (ảnh 1)
> - Footer bỏ nút về trang quản trị (ảnh 2)
> - Chỗ bấm vào avt/tên người dùng thì phải có đổi màu. Box hiện ra bố cục lại, cho chữ thành 1 dòng Thảo, Quản lý studio. Chữ nút đang xuất và chữ tên role người dùng phải căn lề cho đều nhau. Ngoài ra, khi bấm 1 nút, nếu bấm nút khác thì nút cũ phải tự tắt, chứ như hiện tại hiện chi tiết 2 nút cùng lúc (ảnh 3)

Attachments: search overlap, footer link and simultaneously open header menus.

### 2026-11-27 — Yến — Differentiate the account role typography

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · yen/a2-danh-sach-booking

> Thảo, Quản lý studio thì cái chữ Quản lý studio phải nhỏ hơn, và không được in đậm như chữ Thảo

### 2026-11-27 — Yến — Preview a temporary completed booking

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a2-danh-sach-booking`

> Thử tạo thêm 1 data mock booking 23/10, trạng thái hoàn thành cho tôi xem thử giao diện như nào, sau khi tôi coi giao diện xong thì xóa

### 2026-11-27 — Yến — Join booking rows and clarify list data

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a2-danh-sach-booking`

> - Khi có booking trong cùng nhóm ngày, việc nhóm lại giao diện bị rời rạc ra (ảnh 1). Xem ảnh 3 là prototype để làm lại cho đúng, xem code xem cách nhóm (nhưng k cần cái thanh nâu đầu item như prototype)
> - Đang lỗi hiển thị dữ liệu lên, đang hiện staff:tuan, pay-demo-completed,... tùm lùm hết
> - Ở dưới thẻ trạng thái của từng item booking, phải hiện rõ subtitle trạng thái chi tiết như prototype (Đã chụp, Chưa chụp, Đã chỉnh,...), xem ảnh 2 3

Attachments: the split same-day group and two prototype booking-list examples.

### 2026-11-27 — Yến — Connect A2 to the separate display contract

Trần Kim Yến · OpenAI Codex (gpt-6.1-sol) · `yen/a2-danh-sach-booking`

> Mở phần contract/mock riêng để bổ sung tên và tiến độ, rồi nối A2

Answer to the session question about supplying resource names and actual photo progress through a separate API task.

### 2026-11-27 — Yến — Independent review of A2 before publishing

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/a2-danh-sach-booking`

> Tôi vừa làm xong A2 – Danh sách booking của Admin trong WG-18. Nhánh này chưa publish và tôi muốn bạn review độc lập trước khi tôi quyết định push và mở PR cho Vy. Lượt này bạn kiểm tra và báo lại để tôi xem; giữ nguyên code để tôi tự quyết định phần cần sửa.
>
> Trước tiên đọc AGENTS.md, kiểm tra đang ở đúng nhánh yen/a2-danh-sach-booking và xem git status. Đọc diff so với main, kể cả phần thay đổi local chưa commit nếu có. Đây là lượt review chính thức: ghi nguyên văn prompt vào brief.md trước khi review, rồi ghi kết quả thực tế vào AI-LOG.md theo rule của nhóm. Nếu commit tài liệu, chỉ stage đúng file của lượt review, tránh gom code A2 đang làm vào commit ghi chép.
>
> Tôi muốn bạn chạy giao diện bằng tài khoản Thảo và so trực tiếp với prototype. Source Figma Make đã giải nén ở ../figma-reference/. Đọc src/pages/admin/booking/BookingListPage.tsx, BookingList.tsx, các component liên quan và src/styles/theme.css trong đó. So A2 ở cùng kích thước và trạng thái, chú ý bố cục từng hàng booking, font tiếng Việt thực tế, badge trạng thái và cách danh sách hiển thị trên điện thoại. Cho tôi xem ảnh đối chiếu ở những chỗ lệch đáng kể để tôi quyết định chỉnh gì.
>
> Về nghiệp vụ, đọc docs/api/bookings-admin.md và đối chiếu response thật của mock với nội dung hiện trên một vài hàng. Thảo có nhìn ra đúng khách, mã booking, lịch chụp, trạng thái booking, tiền cọc và phần còn lại không? Chú ý ca chưa có giao dịch hoặc đã thanh toán thất bại rồi thử lại. Kiểm tra bấm vào một hàng có dẫn tới đúng mã booking không. Nếu màn A3 chưa ghép, ghi rõ phần nào của đường dẫn A2 đã kiểm được và phần nào còn chờ A3.
>
> Chạy các bước kiểm của repo trên bản build: mở thẳng route và reload, thử quyền truy cập, các chế độ mock normal, slow, error, empty và nút Thử lại. Kiểm ở 360, 768 và 1280 px, nhất là tràn ngang, nhãn khó đọc và thao tác bằng bàn phím. Ghi rõ lệnh đã chạy, ca nào đạt, ca nào lỗi và ca nào chưa kiểm được.
>
> Cuối lượt, trả lời thẳng: A2 đã sẵn sàng để tôi publish nhánh và mở PR chưa? Với lỗi cần sửa trước PR, ghi bước tái hiện, kết quả mong đợi, kết quả thực tế và file liên quan. Tách các góp ý thẩm mỹ nhỏ để tôi cân nhắc riêng. Dừng sau khi báo kết quả, chờ tôi xem và xác nhận bản cuối. Chưa push, chưa mở PR và chưa chuyển sang A3.

### 2026-12-01 — Yến — Fix A2 after the review and merge main

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a2-danh-sach-booking`

> Làm A2 trên nhánh yen/a2-danh-sach-booking. Đọc AGENTS.md (bản trên origin/main), review e925f2d và ảnh ở ../review-a2-2026-11-27/. Kiểm git status trước: nếu thư mục đang có thay đổi chưa commit hoặc trợ lý khác đang làm thì dừng và báo tôi. Ghi nguyên văn prompt này vào brief.md trước khi sửa, ghi AI-LOG.md sau; mỗi phần một commit, npm run check đạt trước mỗi commit. Không sửa docs/api, mock; thiếu contract thì nêu endpoint và trường thiếu để tách việc API.
>
> 1. Trước khi ghép, chụp "trước" ở 360 px và tái hiện lỗi Bộ lọc.
> 2. git fetch, merge origin/main (đã có #18), không rebase. Giữ cả hai phía của brief.md, AI-LOG.md, FRONTEND.md; Layout.jsx theo main và thêm link Booking. Cho tôi thấy git diff origin/main...HEAD chỉ còn phần A2, docs/api và mock không đổi.
> 3. Sửa nút Bộ lọc: ở 360 px thật sự ẩn/hiện khối lọc; aria-expanded và thứ tự Tab khớp phần đang thấy. Ở 768/1280 khối lọc luôn hiện.
> 4. Sửa tên truy cập của liên kết hàng để trình đọc màn hình nghe được khách, lịch, mã và trạng thái.
> 5. Chỉ báo cáo, chưa sửa: lọc theo mọi lần hay lần thanh toán mới nhất; thứ tự các lần thử; ô "Đã chụp, đang xử lý ảnh" đang đếm theo ngày; lý do GS-1023 đã cọc mà chưa xác nhận lịch. Nêu contract/PO nói gì, trường nào thiếu và các lựa chọn cho tôi.
> 6. So BookingListPage.tsx, BookingList.tsx, component liên quan và theme.css trong ../figma-reference/. Liệt kê chỗ lệch kèm ảnh, chờ tôi chọn rồi mới sửa.
> 7. Kiểm trên bản build bằng vite preview, tài khoản Thảo, ở 360/768/1280 và chữ phóng 200%:
>    - Từng hàng khớp response: khách, lịch, mã, trạng thái, từng lần thanh toán cọc và còn lại, số tiền; gồm ca chưa giao dịch và thất bại rồi thử lại.
>    - Click và Enter mở đúng mã. A3 chưa ghép thì ghi rõ là placeholder.
>    - Mở thẳng, reload; chưa đăng nhập mà vào route thì đăng nhập xong quay lại đúng route; tự đăng xuất thì giữ hành vi chung hiện tại; sai vai.
>    - Mock normal/slow/error/empty, Thử lại, mỗi lần tải một request.
>    - Bàn phím, accessibility tree, W3C trên HTML đã render (được phép gửi HTML chứa dữ liệu demo lên validator.w3.org/nu).
>    - Nếu header chung còn tràn ngang ở 200% vì #40 chưa merge, ghi rõ, không sửa trong A2.
>    Ảnh lưu vào screenshots/, kết quả vào checks/, route và tài khoản ghi vào FRONTEND.md.
>
> Cuối lượt đưa tôi: trước/sau 360 px, ảnh 768/1280, route, dữ liệu mẫu, cách thử, diff (kể cả docs/api và mock), SHA, phần cần kiểm tay. Dừng ở local. Chưa push, chưa mở PR, chưa làm A3 cho tới khi tôi xác nhận bản cuối.

### 2026-12-01 — Yến — Fix the A2 text at 200 percent

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a2-danh-sach-booking`

> Sửa lỗi 200%

The answer to the assistant’s question, after its report of the broken text at 360 px with 200 % browser text, whether to fix it on this branch.

### 2026-12-01 — Yến — Merge main with the Superadmin screens into A2

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a2-danh-sach-booking`

> Ghép main

The answer to the assistant’s question whether to merge the new `main` (PR #22) into the A2 branch.

### 2026-12-01 — Yến — Booking detail screen A3 and the final file link

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a3-chi-tiet-booking`

> Làm A3 trên yen/a3-chi-tiet-booking sau lượt việc nhóm, dựa vào contract đã ghép của #18. Đọc ../figma-reference/src/pages/admin/booking/BookingDetailPage.tsx, DetailAside.tsx, component liên quan và ../figma-reference/src/styles/theme.css. Mở từ hàng A2, dán trực tiếp /admin/booking/&lt;code&gt; rồi reload: hiển thị đúng khách, gói, mốc makeup/chụp, người/phòng, tiến độ, cọc và phần còn lại cùng trạng thái từng khoản theo API. Dùng GS-1022 để Vy mở thẳng; thử GS-1024 cả trước/sau tạo và mã không tồn tại (404).
>
> Cho Thảo gắn link file cuối đúng điều kiện của bookings-admin.md. Thử đủ điều kiện, thiếu điều kiện, URL sai và API từ chối; giữ giá trị người dùng đã nhập và hiện lỗi cạnh trường. Sau thành công, kiểm lại dữ liệu khi reload. Trên bản build chạy bằng vite preview, dùng Thảo kiểm mở thẳng, reload, đăng xuất/đăng nhập trở lại đúng route và sai vai. Kiểm mock normal/slow/error/empty, Thử lại, nhãn và lỗi từng trường, giữ dữ liệu sau lỗi, chặn gửi đôi. So ảnh cùng trạng thái với Figma ở 360/768/1280 px; kiểm bàn phím, Accessibility và W3C trên HTML đã render. Lưu ảnh vào screenshots/, kết quả vào checks/, ghi route và tài khoản vào FRONTEND.md. Đưa tôi route, dữ liệu mẫu, cách thử, diff (kể cả docs/api và mock), SHA và phần còn cần kiểm tay. Nếu thiếu contract, nêu endpoint và trường thiếu để tách sang việc API. Dừng local cho tôi nghiệm thu; sửa góp ý trên cùng nhánh, chờ tôi xác nhận bản cuối của màn rồi mới push/mở PR.

The prompt writes the route as `/admin/booking/` followed by a code; `<code>` marks that place. It was sent on 30/11 while another assistant session was working in the repository, so the assistant read the sources only and asked. Yến answered on 1/12:

Formatting correction on 02/12/2026: the literal `<code>` in the quoted route above was escaped as `&lt;code&gt;` so Markdown does not treat it as an unclosed HTML element. The wording and meaning of the original request are unchanged; this is a later display correction, not part of the original prompt.

> Các phiên khác đã xong, làm tiếp A3

### 2026-12-01 — Yến — Change and cancel a booking from A3 (A4)

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a4-doi-huy-lich`

> Làm A4 trên yen/a4-doi-huy-lich khi A3 đã có điểm vào. Đọc ../figma-reference/src/pages/admin/booking/ChangeModals.tsx, chỗ gọi trong BookingDetailPage.tsx, các component và theme.css. Mở thao tác từ đúng booking. Đổi giờ phải kiểm lại người/phòng và giờ mở cửa. Nếu trùng (409), giữ dữ liệu nhập, hiện rõ ai bận lúc nào và bảo toàn lịch cũ. Thử khoản Chờ thanh toán còn hạn/đúng lúc hết hạn theo #15/#26 và việc chụp đã Đang làm/Hoàn thành. Khi thành công, đọc trạng thái từ response, kể cả trường hợp đã cọc nhưng phải kiểm lại tài nguyên mới xác nhận lịch. Kiểm phân công, nhắc chưa gửi được thay; nhắc đã gửi còn lịch sử và có nhắc mới theo giờ đổi.
>
> Hộp xác nhận hủy phải hiện đúng mã và giờ; thử cả đóng hộp thoại và xác nhận hủy. Booking hủy hiện Đã hủy, giữ cọc theo contract, hội thoại giữ Đã chốt lịch, nhả tài nguyên và giữ việc nhân viên có nhãn hủy/khóa cập nhật. Booking Hoàn thành bị từ chối hủy. Quay lại A2/A3 rồi reload để kiểm hai màn cùng phản ánh kết quả. Trên bản build chạy bằng vite preview, dùng Thảo kiểm mở thẳng, reload, đăng xuất/đăng nhập trở lại đúng route và sai vai. Kiểm mock normal/slow/error/empty, Thử lại, nhãn và lỗi từng trường, giữ dữ liệu sau lỗi, chặn gửi đôi. So ảnh cùng trạng thái với Figma ở 360/768/1280 px; kiểm bàn phím, Accessibility và W3C trên HTML đã render. Lưu ảnh vào screenshots/, kết quả vào checks/, ghi route và tài khoản vào FRONTEND.md. Đưa tôi route, dữ liệu mẫu, cách thử, diff (kể cả docs/api và mock), SHA và phần còn cần kiểm tay. Nếu thiếu contract, nêu endpoint và trường thiếu để tách sang việc API. Dừng local cho tôi nghiệm thu; sửa góp ý trên cùng nhánh, chờ tôi xác nhận bản cuối của màn rồi mới push/mở PR.

### 2026-12-01 — Yến — Merge main into the A1 to A4 branches

Trần Kim Yến · Claude Code (Claude Opus 5.5) · `yen/a2-danh-sach-booking`, then `yen/a3-chi-tiet-booking` and `yen/a4-doi-huy-lich`

> Đồng ý, làm đi

The answer to the assistant’s question whether to merge the newest `main` into the A1 and A4 branches before Yến checks the screens by hand. Yến interrupted that turn before anything was done and then asked:

> Hãy đưa nhánh main vào các nhánh A1-A4 để gỡ conflict (ghi brief và log lại)

### 2026-12-02 — Yến — Keep focus inside the dialogs and guide a clash without a free time (A4)

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a4-doi-huy-lich`

> Tôi là Yến. Sửa A4 trên nhánh yen/a4-doi-huy-lich (worktree D:\HK7\WAD\PA - GradStudio\gs-a4), giữ local, chưa push.
>
> Khi kiểm tay ngày 2/12 có 2 việc:
>
> 1. Focus thoát khỏi hộp thoại: mở GS-1023 → Đổi lịch, nhấn Tab liên tục thì focus nhảy ra thanh địa chỉ Chrome trong khi hộp thoại vẫn mở. Hộp thoại dùng component chung client/src/components/Modal.jsx (của Vy, native <dialog> + showModal). Sửa ở Modal.jsx để Tab ở phần tử cuối quay về phần tử đầu và Shift+Tab ở phần tử đầu về phần tử cuối, bỏ qua phần tử disabled/ẩn, giữ nguyên Esc và quy tắc busy. Commit riêng phần này. Vì Modal là của Vy và dùng cả ở hộp Tạo Admin (S1), kiểm lại cả S1 và ghi rõ trong AI-LOG rằng thay đổi chạm vào component chung của Vy.
>
> 2. Khi đổi lịch bị trùng mà POST /api/availability/check không trả suggestion (ví dụ GS-1024 đã được tạo và đặt cọc nên chiếm 13:00–16:00 ngày 24/10), màn hình chỉ hiện lời từ chối. Thêm một câu hướng dẫn ngắn bằng tiếng Việt dưới lời từ chối: chưa tìm được giờ trống gợi ý, Admin cần chọn ngày hoặc giờ khác. Chỉ sửa client; không sửa docs/api hay mock. Khi có suggestion thì giữ nguyên hành vi cũ (nút Điền giờ gợi ý).
>
> Kiểm: npm run check trước mỗi commit, npm test, contract check trên mock mới, build; chạy lại bộ kiểm A4 (luồng, giao diện, bố cục 360/768/1280 và chữ 200 %, W3C), thêm kiểm Tab/Shift+Tab vòng trong hai hộp thoại A4 và hộp Tạo Admin. Kiểm cả hai trường hợp: mock mới (có gợi ý) và sau khi tạo + đặt cọc GS-1024 (không gợi ý, hiện câu mới). Mock và preview ở cổng riêng (3001/4173 có thể đang bận, không tắt tiến trình cũ). Ghi brief.md và AI-LOG.md theo quy ước. Xong thì báo tôi diff, SHA và kết quả; chưa push, chưa mở PR.

Another assistant session (“A2”, in the worktree `D:\Temp\gs-a2`) showed as running, so before changing anything the assistant asked how to proceed under `AGENTS.md` §9. Yến answered:

> A2 đã xong, làm tiếp

### 2026-12-02 — Yến — Review A2 against eleven steps

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a2-danh-sach-booking`

Recorded after the review, which asked for no code change and for which nothing was committed at the time.

> Tôi là Yến. Trên nhánh yen/a2-danh-sach-booking (worktree D:\Temp\gs-a2), rà lại màn A2 /admin/booking theo đủ 11 bước dưới đây để tìm bước nào chưa đạt hoặc chưa kiểm được. Mỗi bước chạy trên build hiện tại của nhánh với mock mới (trừ khi bước cần dữ liệu từ bước trước), đăng nhập Thảo, ở 360/768/1280:
>
> 1. Dữ liệu mẫu: mới nhất trước; GS-1023 An 23/10 Chờ cọc 30% (cọc Đã thanh toán); GS-1022 Đã đặt lịch, "Đã chỉnh 30/30"; GS-1021 cọc Chờ thanh toán; GS-1020 Nguyễn Thùy Linh 17/10 Đã đặt lịch.
> 2. Mock chạy thật quá 15 phút (không sửa mock hay giờ hệ thống), tải lại: cọc GS-1021 thành Thất bại.
> 3. Tìm "1022", "An", một chuỗi không có: lọc đúng; không khớp thì báo không có kết quả và có nút xóa lọc.
> 4. Nút trạng thái, lọc thanh toán, lọc ngày, sắp xếp: danh sách đổi theo, số trên nút khớp số dòng.
> 5. Ở 360, nút Bộ lọc mở rồi đóng khối lọc đúng theo aria-expanded.
> 6. Ở 360 với chữ trình duyệt 32 px: một cột, không chữ tràn ô, không từ bị tách, placeholder "Mã, tên khách" không bị cắt.
> 7. Bấm một dòng, và Tab tới dòng khác rồi Enter: mở đúng /admin/booking/<mã>.
> 8. Tạo GS-1024 từ /admin/hoi-thoai?conversationId=conv-linh-1024 (u-mai, u-tuan, u-tuan): danh sách có GS-1024 với "Chưa có giao dịch".
> 9. Linh vào /lich-chup/GS-1024 thanh toán cọc thất bại rồi thành công qua màn thanh toán thử: dòng GS-1024 có lần Thất bại rồi Đã thanh toán, booking Đã đặt lịch.
> 10. Chế độ slow, error, empty: đang tải; lỗi có Thử lại phục hồi không tải lại trang; trống.
> 11. So với ảnh Figma trong screenshots/a2: bố cục giống, khác chỉ ở phần hợp đồng không có (lọc Nguồn, số điện thoại, phân trang).
>
> Mock và preview chạy ở cổng riêng (3001 và 4173 có thể đang bị tiến trình cũ chiếm, không tắt chúng). Chưa sửa code: báo tôi bảng 11 bước với Đạt / Không đạt / Không kiểm được, kèm bằng chứng (ảnh, request API, đo đạc) cho mỗi bước không đạt, nguyên nhân dự đoán và cách sửa đề xuất. Không push, không mở PR.

### 2026-12-02 — Yến — Fix the status counts and the search for names starting with Đ

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a2-danh-sach-booking`

> Sửa lọc, chữ Đ

> Chờ xong rồi sửa

> Đã xong, sửa đi

The first message answers the assistant’s question after the review, whether to fix the status counts of step 4 and the search for names starting with Đ. The assistant then stopped because other sessions were running on the repository; the other two messages answer that report.

### 2026-11-29 — Yến — Review availability PR #20

> Review PR #20 của Vy tại head mới nhất bằng checkout riêng. Đọc ba câu hỏi trong mô tả PR. Kiểm quyền Admin, staff/rooms, userId và jobs từ resources, ngày thường/cuối tuần, kết thúc đúng giờ đóng cửa, chỉ ngoài giờ, chỉ trùng và cả hai; kiểm available và message. Đối chiếu Planner, form booking và checkSchedule ở main/#17, đánh giá việc dùng chung outsideOpeningHours mà vẫn giữ lỗi Admin hiện hành. Báo finding theo mức độ kèm file/dòng, kết quả chạy, phần Vy cần xử lý do xung đột và phần Yến sẽ nối sau merge. Soạn nhận xét cho Vy, dừng trước khi gửi review.

### 2026-11-29 — Yến — Publish the full review on PR #20

> Ghi đầy đủ kết quả review, chi tiết lên PR20 đi, không chỉ ghi tóm tắt thôi, trả lời chi tiết review trên github, không thông qua nhắn tin hay gửi gì riêng.

### 2026-11-29 — Yến — Review PR #22 before integration with #17

> Review PR #22 tại head mới nhất và đối chiếu #17 ở Layout.jsx, auth/roles.js và StudioHeader. Kiểm đăng nhập Superadmin, route mặc định /he-thong/tai-khoan, hai mục menu, quyền sai vai, tạo Admin, lỗi trùng email, sửa giờ và lưu rồi reload. Thử bản build ở 360/768/1280, chữ 200%, bàn phím, modal, thanh lưu và hai ô giờ S2; kiểm scroll-padding/padding trên html/body khi vào rồi rời S2 và tương phản. Phân biệt lỗi cản merge với phần giao diện chung nhóm B dành cho PR riêng. Soạn review kèm bằng chứng, chốt đề xuất #17 trước rồi Vy cập nhật #22 và Yến kiểm lại đúng head sau tích hợp. Dừng trước khi gửi.

### 2026-11-29 — Yến — Publish the full review on PR #22

> Ghi đầy đủ kết quả review, chi tiết lên PR22 đi, không chỉ ghi tóm tắt thôi, trả lời chi tiết review trên github, không thông qua nhắn tin hay gửi gì riêng. Xóa branch tạm luôn, sau này review trực tiếp trên PR, không tạo branch hay worktree.

### 2026-11-30 — Yến — Synchronize the PA3 review records with main

> Xử lý PR #27 trên đúng nhánh remote hiện có yen/pa3-review-records. Kiểm worktree, đồng bộ chính xác với remote trước khi sửa; nếu máy chưa có local tracking ref, dùng đúng tên và lịch sử của nhánh remote đó. Ghi brief/log của việc này trên chính nhánh đó. Merge main mới vào nhánh, giữ đủ prompt và log của mọi người đúng thứ tự và mục PA#3, kiểm các link review cũ, kiểm diff so với main chỉ còn hồ sơ đúng phạm vi. Chạy check, push lại cùng nhánh, xác minh trạng thái #27. Không tạo nhánh tính năng hay PR mới, không tự merge PR. Có thể tiếp tục ghi review vào cùng nhánh khi #27 còn mở.

### 2026-11-30 — Yến — Review customer bookings PR #38

> Review PR #38 trên head mới nhất (41bc81a lúc lập kế hoạch). Đối chiếu PO 33: lý do trùng ghi ở bước kiểm lịch/tư vấn; lịch hẹn của khách hiện lịch đã chốt, gói, trạng thái, tiền cọc và còn lại. Kiểm GET /api/bookings và detail đúng chủ, 401/403/400/404 đúng thứ tự, không bắt nhầm route gallery, phản ánh các lần thanh toán và nhắc đúng contract. Kiểm export publicBooking giữ nguyên response Admin, rà dữ liệu #18 có thể xuất hiện bên khách, kiểm contract và test liên quan trên mock mới. Báo riêng kết quả API và phần cổng F7 còn thiếu. Ghi nguyên văn prompt chính thức vào brief.md mục PA#3 trên nhánh hiện có yen/pa3-review-records và commit brief trước khi review. Dùng checkout detached tại head PR để kiểm nếu cần. Ghi AI-LOG.md cùng nhánh với model, SHA, kết quả thật, phần chưa kiểm và link review. Chạy npm run check trước mỗi commit, push các commit hồ sơ lên đúng yen/pa3-review-records để cập nhật PR #27. Không tạo nhánh/PR review mới. Kiểm head lần cuối, đăng trực tiếp review chi tiết trên PR đang được review: nêu SHA, phạm vi, ca thử, mong đợi/thực tế và file/dòng của từng lỗi; chọn Approve hoặc Request changes theo kết quả. Gửi tôi link review và SHA hồ sơ sau khi push.

### 2026-11-30 — Yến — Review optional makeup on PR #39

> Review PR #39 tại head mới nhất (lúc lập kế hoạch 651041b). Đối chiếu PO 32 với contract rồi chạy regression HTTP: CV/Kỷ yếu khi không chọn makeup chỉ có shoot/edit, không kiểm trùng nhân viên makeup; có chọn thêm hoặc Premium đã bao gồm thì phải phân công đủ. Kiểm snapshot proposal → booking bất biến khi catalogue/extras thay đổi, lịch sử GS-1020, GS-1024, nhắc theo mốc sớm nhất thực tế sau đổi/hủy. Xác nhận tác động BookingPanel hiện tại; tách việc UI của Yến ra khỏi kết luận về mock của Vy. Kiểm diff và CI trên SHA review, ghi rõ xung đột. Ghi nguyên văn prompt chính thức vào brief.md mục PA#3 trên nhánh hiện có yen/pa3-review-records và commit brief trước khi review. Dùng checkout detached tại head PR để kiểm nếu cần. Chạy npm run check trước mỗi commit.
>
> Tôi giao bạn đăng kết quả trực tiếp lên #39 thay tôi. Trước khi gửi, đối chiếu lại head và các review đã đăng để tránh lặp. Gửi một GitHub review cho @NhatVy177 bằng tiếng Việt, ghi SHA đã kiểm, ca thử và kết quả thực tế, file/dòng cho từng phát hiện, phần chưa kiểm và trạng thái CI/xung đột. Chọn Approve hoặc Request changes theo bằng chứng. Trong chính nội dung review đó, trả lời ý 2 của @TrucHang676: “Hằng ơi, Yến nhận sửa BookingPanel phía Admin trước demo 1/12. Sau khi #39 merge, nếu proposal đã chốt không cần makeup thì form sẽ bỏ hẳn assignments.makeup, chỉ gửi người chụp và chỉnh ảnh. Nếu gói đã gồm makeup hoặc khách chọn thêm thì vẫn yêu cầu người trang điểm. Yến sẽ thử CV/Kỷ yếu và kiểm lại GS-1024.” Đây là cam kết cho task A1-32 sau merge; chỉ báo đã sửa khi thực sự có kết quả.
>
> Tự gửi review ngay khi kiểm xong, xác minh trên GitHub review đã đăng đúng SHA và có cả phần trả lời Hằng. Sau đó ghi AI-LOG.md trên yen/pa3-review-records với model thực tế, SHA, kết quả và permalink review, chạy check rồi commit và push hồ sơ lên chính nhánh này của #27. Giữ nguyên nhánh code của Vy. Gửi tôi permalink review đã đăng và SHA hồ sơ đã push; tôi không cần gửi bình luận riêng hay duyệt bản nháp.

### 2026-11-30 — Yến — Re-review F11 at the integrated PR head

Review lại PR #22. Vy nhờ kiểm head 8363906, đã gồm typography mới và tích hợp #31; xác minh head mới nhất và so với review ở 8b5dc8b. Trên bản build 360 px với cỡ chữ trình duyệt 200%, đo riêng thẻ/hàng Ngày tạo và hộp thoại S1 (nút Đóng). Kiểm hai link Superadmin, desktop/mobile, route mặc định, active, logout, quyền Admin, S2 thanh lưu và padding khi rời trang. Tách nguyên nhân tràn trang do StudioHeader: đối chiếu cùng viewport với main sau #17 và trang Khách, ghi số đo và phần tử gây tràn. Kết luận rõ lỗi nào Vy đã sửa, lỗi nào còn cản #22 và phần khung chung Yến nhận theo dõi. Ghi nguyên văn prompt chính thức vào brief.md mục PA#3 trên nhánh hiện có yen/pa3-review-records và commit brief trước khi review. Dùng checkout detached tại head PR để kiểm nếu cần. Ghi AI-LOG.md cùng nhánh với model, SHA, kết quả thật, phần chưa kiểm và link review. Chạy npm run check trước mỗi commit, push các commit hồ sơ lên đúng yen/pa3-review-records để cập nhật PR #27. Không tạo nhánh/PR review mới. Kiểm head lần cuối, đăng trực tiếp review chi tiết trên PR đang được review: nêu SHA, phạm vi, ca thử, mong đợi/thực tế và file/dòng của từng lỗi; chọn Approve hoặc Request changes theo kết quả. Gửi tôi link review và SHA hồ sơ sau khi push.

### 2026-11-30 — Yến — Resume the integrated F11 review

Tiếp tục R22 từ chỗ đang dừng nhé. Review #38 đã đăng và hồ sơ đã push. Yến giao phiên này dùng tiếp worktree `D:\Temp\gs-records38` trên nhánh `yen/pa3-review-records`. Việc worktree vẫn mở là bình thường. Kiểm tra nhanh status và HEAD; nếu sạch và khớp remote thì tiếp tục ngay, không cần hỏi lại. Giữ nguyên hồ sơ #38/#39, kiểm tra phần R22 đã ghi để tránh lặp.

Hoàn tất các ca kiểm trong prompt R22 đã giao trên head mới nhất của #22 (hiện là `8363906`). Phân biệt hai lỗi S1 của F11 với lỗi tràn `StudioHeader` trên main. Khi kiểm xong, **đăng trực tiếp review chi tiết lên PR #22**, chọn Approve hoặc Request changes theo kết quả thực tế. Ghi permalink và SHA đã kiểm vào AI-LOG, chạy check rồi commit và push hồ sơ lên đúng `yen/pa3-review-records`.

Cuối lượt gửi Yến **link review mới trên #22**, **SHA hồ sơ đã push**, và kết luận **có cần giao G1 sửa header không**, kèm số đo làm căn cứ.

### 2026-11-30 — Yến — Re-review the whitespace fix on PR #38

> Hiện Vy giải quyết #38 rồi, xem và review lại giúp tôi, trả lời kết quả review trực tiếp, ghi brief và log trong nhánh yen/pa3-review-records

### 2026-12-01 — Yến — Publish the PR #38 re-review

> Đăng review

### 2026-12-01 — Yến — Repair the PA#3 log structure

> > Lỗi sắp xếp trong AI-LOG vẫn chưa sửa: entry review #38 lần trước nằm nhầm dưới ## PA#5, ngay sau đó là một heading ## PA#4 bị hỏng.
>
> Hãy sửa lỗi đó

### 2026-12-01 — Yến — Merge main into the PA3 review records

> Merge main

### 2026-12-01 — Yến — Re-review PR #20 at the head after b3bb93c

> Kiểm trước xem #20 đã có head mới sau b3bb93c chưa. Nếu chưa thì báo còn chờ. Nếu đã có, đối chiếu review vòng đầu: tái hiện cuối tuần 07:30–12:00, kiểm suggestion không vượt giờ đóng cửa, nhận diện trùng và ngoài giờ, giữ ca giải pháp hợp lệ, kiểm contract và xung đột với main. Ghi nguyên văn prompt chính thức vào brief.md mục PA#3 trên nhánh hiện có yen/pa3-review-records và commit brief trước khi review. Dùng checkout detached tại head PR để kiểm nếu cần. Ghi AI-LOG.md cùng nhánh với model, SHA, kết quả thật, phần chưa kiểm và link review. Chạy npm run check trước mỗi commit, push các commit hồ sơ lên đúng yen/pa3-review-records để cập nhật PR #27. Không tạo nhánh/PR review mới. Kiểm head lần cuối, đăng trực tiếp review chi tiết trên PR đang được review: nêu SHA, phạm vi, ca thử, mong đợi/thực tế và file/dòng của từng lỗi; chọn Approve hoặc Request changes theo kết quả. Gửi tôi link review và SHA hồ sơ sau khi push.

### 2026-12-01 — Yến — Review PR #42 (F7 customer booking, payment and reminder screens)

> Hãy review PR42 của Vy, trả lời kết quả review trực tiếp, ghi brief và log trong nhánh yen/pa3-review-records

Follow-up after the result was given in the chat:

> Đăng và push

### 2026-12-01 — Yến — Review PR #43 (F8 staff jobs, job detail and preview upload screens)

> Tui nhắn nhầm, Hãy review PR43 của Vy, trả lời kết quả review trực tiếp, ghi brief và log trong nhánh yen/pa3-review-records

Follow-up after the result was given in the chat:

> Đăng review và push

### 2026-12-02 — Yến — Resolve the PR #27 conflicts with main

> Giải quyết giúp tôi conflict trên PR#27

Follow-up after the local resolution was reported in the chat:

> CI đã xanh, tôi đã check, phần ai-log ghi lại, rồi commit và push

### 2026-12-02 — Yến — Re-review PR #43 and review PR #45

> Hãy review lại PR43 và review PR45 của Vy, trả lời kết quả review trực tiếp, ghi brief và log này trong nhánh yen/pa3-review-records

Follow-ups during the review:

> Sau khi review xong, đăng và push giúp tui, nếu cái nào approve thì merge luôn nhé

> Nếu chỉ bị ở brief và AI-LOG thì bạn resolve luôn đi

Follow-up after the FRONTEND.md conflicts were reported in the chat:

> Gỡ và merge cả hai
### 2026-12-02 — Yến — Open the pull requests for A1 to A4

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a1-availability` and `yen/a2-danh-sach-booking`, then `yen/a3-chi-tiet-booking` and `yen/a4-doi-huy-lich` through merges

User request, recorded verbatim before any change:

```text
Tôi là Yến. A4 đã là bản cuối (HEAD 96f92a3). Mở PR cho 4 nhánh A1–A4. Không push hay chạm yen/a1-tab-reflow-old-66b0ceb. Trong worktree gs-a4 còn ảnh chưa commit và 3 ảnh pending-refused đã đổi, do lượt chạy script bố cục ngày 1/12: để nguyên, không commit, không xóa. Ngoài các file đó, nếu worktree nào còn file chưa commit thì dừng hỏi tôi.

Chuẩn bị:
1. Fetch origin. Nếu origin/main có commit mới sau 11bb8be thì merge main vào yen/a1-availability và yen/a2-danh-sach-booking (merge commit, không rebase), giữ đủ cả hai phía ở AI-LOG, brief, FRONTEND.
2. Merge yen/a2-danh-sach-booking (head 40d4ac3, có 2 bản sửa: số trên nút trạng thái, tìm tên bắt đầu bằng Đ) vào yen/a3-chi-tiet-booking, rồi yen/a3-chi-tiet-booking vào yen/a4-doi-huy-lich. Giữ BookingListPage.jsx theo bản A2; App.jsx vẫn import màn chi tiết Admin tên AdminBookingDetailPage; Modal.jsx và RescheduleDialog.jsx giữ bản A4.
3. Trên yen/a1-availability, commit thư mục screenshots/a1-availability/ theo quy ước screenshots/README.md.
4. Trên yen/a2-danh-sach-booking, sửa câu trong FRONTEND.md còn nói chưa có màn thanh toán phía khách (F7 đã merge ở #42), commit riêng, rồi đưa sang A3, A4 như bước 2.
5. Trên mỗi nhánh sau khi merge: npm run check, npm test, contract check trên mock mới, build. Mock và preview ở cổng riêng (3001, 4173 có thể đang bận, không tắt tiến trình cũ).

Mở PR (push thường, không force):
- A1: yen/a1-availability → main.
- A2: yen/a2-danh-sach-booking → main.
- A3: yen/a3-chi-tiet-booking → yen/a2-danh-sach-booking; ghi rõ merge sau PR A2.
- A4: yen/a4-doi-huy-lich → yen/a3-chi-tiet-booking; ghi rõ merge sau PR A3.
CI chỉ chạy cho PR vào main, nên PR A3 và A4 dẫn kết quả CI của lần push nhánh.

Mỗi PR: tiêu đề và mô tả tiếng Anh gồm phạm vi, route, cách thử theo FRONTEND.md, khác Figma, kết quả kiểm tự động (lấy từ checks/ và AI-LOG của nhánh, không tự đặt số), kiểm tay ngày 2/12. Ghi phần còn mở:
- Tất cả: chưa chạy thử trọn luồng GS-1024 trên bản ghép A1–A4, sẽ làm sau.
- A1: thanh dải thời gian cắt tên khi mốc ngắn; dải thời gian và thẻ đề xuất còn hiện khóa như staff:mai.
- A2: bước so với Figma chưa đạt (ở 360 px dòng booking cao 362 px so với 162 px, khối lọc 260 px so với 78 px, nút "Bộ lọc" so với "Lọc", cách viết tiền); khi sắp xếp theo mã các dòng không hiện ngày chụp; ô "Đã chụp, đang xử lý ảnh" còn đếm theo ngày; ở 320 px chữ 200 % ngày tràn ô tiêu đề nhóm (ngoài 3 độ rộng bắt buộc).
- A4: ca hết hạn thanh toán 15 phút và so ảnh Figma chưa chạy lại sau bản sửa; ô ngày/giờ đứng đầu hoặc cuối hộp thoại bị rời trong một lần Tab; mới thử trên Chrome.

Riêng PR A4, sau khi mở, đăng một comment tiếng Việt gắn @NhatVy177 và @TrucHang676:
- Báo commit d2443ba sửa component chung client/src/components/Modal.jsx (theo FRONTEND.md §9): Tab ở phần tử cuối về đầu, Shift+Tab ở đầu về cuối, bỏ qua phần tử disabled/ẩn, giữ Esc và quy tắc busy; ảnh hưởng cả hộp Tạo Admin (S1); đã kiểm Tab/Shift+Tab ở hai hộp A4 và hộp Tạo Admin.
- Nhờ Vy xem lỗi S1 có sẵn trên main, không do bản sửa này: ở 360 px với chữ trình duyệt 200 %, thông báo tạo Admin thành công không ngắt dòng email nên trang /he-thong/tai-khoan cuộn ngang; nêu cách tái hiện và số đo từ kết quả kiểm S1 của nhánh A4.

Reviewer Vy. Không thêm dòng ghi công AI trong commit, mô tả PR hay comment. Không merge, không bật auto-merge, không viết lại lịch sử đã push. Ghi AI-LOG.md trong ngày trên từng nhánh. Xong gửi tôi link 4 PR, link comment ở PR A4, SHA đầu mỗi nhánh và trạng thái CI.

Ghi hồ sơ: trước khi sửa gì, ghi nguyên văn prompt này vào brief.md mục PA#3 và commit trên yen/a1-availability và trên yen/a2-danh-sach-booking (làm trên A2 trước bước merge A2 → A3 → A4 để A3, A4 nhận qua merge, không ghi lặp). AI-LOG.md: mỗi nhánh một entry trong ngày cho việc của chính nhánh đó (merge, commit, kết quả kiểm, push, link PR, trạng thái CI); entry của A4 ghi thêm link comment báo Vy và Hằng. Commit AI-LOG cuối cùng phải nằm trong lần push mở PR.
```

Before changing anything, the assistant stopped: `client/dist/` (build output, 99 untracked files in each) was present in ten worktrees. It proposed to leave all ten folders as they are, neither committed nor deleted, and to build into a temporary folder with `--outDir` for step 5 so that the old builds are not overwritten. It asked: “Bạn đồng ý để nguyên `client/dist/` và cho tôi làm tiếp theo cách này không?” Yến's answer, recorded verbatim:

```text
Đồng ý, làm tiếp
```

### 2026-12-01 · Vy · F8 assigned staff jobs, detail and preview upload screens

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

Làm ba màn F8: Việc của tôi, chi tiết việc và đăng ảnh xem trước, theo Figma và contract `staff-jobs.md` của Hằng.

Đọc `AGENTS.md`, FRONTEND, thiết kế N1–N3, contract staff jobs/gallery và component dùng chung. Tạo nhánh `vy/f8-staff-ui` từ `origin/main` mới nhất, giữ thay đổi local; ghi brief và commit trước.

Nhân viên chỉ thấy việc được giao và thao tác mà API cho phép. Hiện rõ booking, lịch, loại việc và trạng thái. Luồng upload kiểm loại/kích thước ở trình duyệt theo contract, gửi file thật, hiện lỗi và cập nhật danh sách từ API. Không tự tạo trạng thái thành công hoặc tính tiến độ từ dữ liệu không có.

Kiểm bằng tài khoản Mai và Tuấn; booking không makeup không được xuất hiện việc makeup giả. Đủ loading/lỗi/Thử lại/rỗng, phân quyền, khóa nút khi gửi và đường dẫn mở trực tiếp.

Kiểm 360/768/1280 px, chữ thường/200%, bàn phím, accessibility và mock mode; chạy check, test, build. Cập nhật FRONTEND, commit từng phần và AI-LOG cuối. Không sửa contract/mock, token hay thêm dependency; thiếu API thì dừng báo. Push, mở PR ưu tiên nhờ Hằng review, chưa tự merge
### 2026-12-01 · Vy · Address Kim Yến's review of F8 PR 43

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

yến đã review #43 trên git, bạn kiểm tra rồi thực hiện sửa với yêu cầu mới từ bạn nhen

Review source: Kim Yến's CHANGES_REQUESTED review of `d737c90`, https://github.com/NhatVy177/grad-studio/pull/43#pullrequestreview-6126902429. The following scope is the assistant's reading of that published review, not a second verbatim user prompt: remove the blank line splitting FRONTEND §5's PO table; prefer the nearest upcoming unfinished assigned appointment on N1 (keep past mock work reachable when no future appointment exists); clarify that upload completion is a server save, not manual studio approval. Preserve the shared Retry requirement in AGENTS §5 and add clear navigation from a foreign-job 403 instead of changing AsyncView globally. Work on the existing branch/PR, keep local changes and the running manual mock, record checks and AI-LOG, push and request Yến's review again. No merge is authorized by this follow-up.

### 2026-12-01 · Vy · Match the F8 work layout to Figma and add the Photos tab

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

hình 2 là giao diện bạn làm, màn 1 là giao diện figma, mình muốn cấu trúc, bố cục như bên figma nhen
với có tab Ảnh nữa, vì sao bên mình làm k có tab ảnh

Inputs: the two screenshots attached to this request (Figma N1 and the current application), the local Figma Make staff sources and existing staff/gallery contracts. Implementation interpretation, not additional verbatim user text: keep PR #43, match N1's greeting/summary and right-aligned day/week switch, compact week strip/timeline/photo-work cards and staff content width; add staff-only Photos navigation leading to the caller's assigned photo work and its existing N2/N3 routes. Tell Yến/Hằng before editing shared Layout/header files. Keep API ownership/permissions, the reviewed date-selection policy, actual data and accessible enlarged-text behavior; do not invent the prototype's deadlines, other staff's appointments or editing percentages. Keep the running manual mock/data, brief first, implementation in separate commits, AI-LOG last, push and ask Yến to re-review; no merge.


### 2026-12-01 · Vy · Align preview upload with Figma and show photos in the Photos tab
tool: OpenAI Codex (GPT-6.1-sol).

ủa sao nhấn tab Ảnh k hiện gì hết, bạn k có dữ liệu khi nhấn tab Ảnh à
hình 1 là giao diện hiện có, hình 2 là giao diện figma, có một số chỗ bố cục, thông tin đang bị khác, bạn chỉnh sửa giúp mình. Nếu việc bạn cố ý khác liên quan đến rubic chấm thì báo lại mình nhé.

Inputs: the two attached application/Figma N3 screenshots. Continue PR #43. Inspect Photos navigation and display real assigned preview data, align N3 title/metadata, upload area, compact gallery and summary. Preserve the contract's real upload permissions, 2 MiB limit and immediate visibility after success. Explain unsupported prototype actions and distinguish contract choices from rubric requirements. Keep the running manual mock/data. Brief first, separate implementation commits, checks, AI-LOG last, same PR and Yến review, no merge.


### 2026-12-01 · Vy · Select multiple preview photos and send them after review
tool: OpenAI Codex (GPT-6.1-sol).

ở tab ảnh có các chức năng là chọn nhiều ảnh và gửi cho khách xem, bạn nhớ check lại file PO_DECISION.md để xem quy định gửi bao nhiêu ảnh cho từng loại booking (nếu có) nhen
ý là tải ảnh từ máy lên xong rồi hiện đầy đủ các ảnh đã tải lên ở mục xem trước, xong nhấn gửi cho khách á bạn

Read PO-DECISIONS rows 9, 14, 27 and existing staff/gallery contracts. Interpret the requested flow as a local multi-file preview queue with removal before an explicit send confirmation, then real existing per-file upload calls. Show accepted and failed outcomes accurately and preserve server locks. Do not invent a separate publish/email endpoint or a studio preview quota from the customer's edited-photo allowance. Continue PR #43 with brief first, separate implementation/evidence commits and AI-LOG last, request Yến review, no merge.


### 2026-12-01 · Vy · Align the staff editing job with the Figma photo workspace
tool: OpenAI Codex (GPT-6.1-sol).

h khoan sửa phần Khách, giúp mình chỉnh giao diện bên Nhân viên ở trường hợp công việc là chỉnh ảnh nhen
ở tab Ảnh nhé. Nma cách để vào là nhân viên ở tab "Việc của tôi", bên phải có "Chỉnh ảnh". Nhân viên nhấn vào, thì giao diện như hình 2 nhen
mình muốn bố cục, hình ảnh tương tự như bên figma nhen

Input: chinh_anh_figma.png and the current N1 screenshot. Continue PR #43. Keep the existing assigned-job route/API; show an edit-specific title and selected-photo cards with a right-hand summary/status form, active Photos navigation and the link from N1. Reuse the API's saved selection, private image access, allowedStatuses/readOnly/notice and real PATCH action. Do not invent per-photo edit status, notes, completion percentages or deadlines absent from the contract. Announce the shared staff-navigation adjustment before editing. Brief first, separate screen/docs/evidence commits, AI-LOG last, Yến review, no merge; customer screens stay outside scope.


### 2026-12-01 · Vy · Plan the complete Figma staff editing workflow before changing its contract
tool: OpenAI Codex (GPT-6.1-sol).

Việc cần làm: Hoàn thiện màn **Chỉnh ảnh của nhân viên** theo `chinh_anh_figma.png`, gồm bố cục, ảnh khách chọn, trạng thái từng ảnh, bộ lọc, chọn nhiều ảnh, tóm tắt tiến độ và báo hoàn thành cho Admin.

Đọc trước `AGENTS.md`, `FRONTEND.md`, PO-DECISIONS, rubric PA#3, contract staff jobs/gallery và code liên quan. Làm tiếp trên `vy/f8-staff-ui`, giữ nguyên thay đổi local.

Ghi brief theo mẫu đã chốt và commit trước khi làm. Sau đó thực hiện theo thứ tự:

1. Đối chiếu từng chức năng trong Figma với PO và API hiện có. Báo rõ phần đã có, phần cần bổ sung và phần có thể mâu thuẫn nghiệp vụ. Không tự lấy số liệu mẫu trong Figma làm quy định.
2. Với phần thiếu, đề xuất cách lưu trạng thái từng ảnh, ghi chú, hạn hoàn thiện và thao tác báo Admin. Làm rõ quan hệ giữa trạng thái từng ảnh với trạng thái công việc, cùng quy tắc khi khách đổi lựa chọn. **Chờ mình chốt nghiệp vụ trước khi sửa contract.**
3. Sau khi chốt, viết và commit contract trước, rồi làm mock, test và giao diện; mỗi phần một commit. Dùng dữ liệu chung, kiểm quyền nhân viên được giao, các khóa thanh toán và lựa chọn ảnh. Không dựng trạng thái hoặc thông báo thành công chỉ ở giao diện.
4. Nối đường đi **Việc của tôi → Chỉnh ảnh → tab Ảnh**. Giao diện bám Figma, đủ loading, lỗi/Thử lại, rỗng; thao tác thật và khóa nút khi gửi.
5. Kiểm ở 360/768/1280 px, chữ thường/200%, bàn phím và mock mode. Chạy check, test, build và contract-check thường/strict trên mock mới; ghi rõ giới hạn đã biết. Cập nhật FRONTEND và AI-LOG cuối.

Không sửa màn Khách hoặc thêm dependency. Nếu cần sửa file Hằng/Yến phụ trách, liệt kê trước để mình chốt cách phối hợp.

**Trong đợt này chỉ commit local, chưa push, chưa đăng bình luận hoặc nhờ Yến review.** Làm xong chạy bản local để mình xem và sửa tiếp; khi mình xác nhận hoàn thiện rồi mới push và báo Yến.


### 2026-12-01 · Vy · Implement the approved detailed editing workflow and Admin completion notice
tool: OpenAI Codex (GPT-6.1-sol).

oke thui thêm thông báo cũng được, h mình chốt theo phạm vi mà bạn đẫ đề xuất nhé, báo cho 2 bạn biết về việc mình sửa đụng đến file các bạn nhé

This approves the business proposal recorded in the preceding planning entry and chat: per-photo states and atomic batch changes, internal editor notes, optional editor-entered due date without an automatic overdue lock, actual completion/report timestamps and computed Admin-bell notification, shared saved-selection reconciliation, payment/cancellation/final-link locks, version checks, PO26-compatible direct/reverse whole-job transitions and report invalidation on reopening. Notify Hằng/Yến before editing their listed files. Continue the previously requested sequence: contract committed first, mock, tests, UI, evidence and AI-LOG last. Only local code commits; no code push, new review request or merge until Vy accepts the completed local result. The explicit authorization to notify both teammates is limited to this scope announcement.

### 2026-12-02 · Vy · Correct customer-note meaning and match the editing cards to Figma
tool: OpenAI Codex (exact runtime model identifier is not exposed in this turn).

ủa phần đang chỉnh là khi nào sẽ có trạng thái đó
với lại mục ghi chú là lấy từ bên khách qua mà, bạn làm hiển thị như bên figma luôn chớ, nút tròn để tick chọn ũng làm nhỏ lại thoi
làm giống nhất có thể giúp mình.

Visual reference: the editing-card screenshot attached to this request, with compact circular selectors, photo-ID overlay, customer note with a comment icon, and distinct pending/in-progress/done buttons. The separately attached older upload screenshot is contextual, not a request to replace the editing screen with the upload screen.

Implementation reading, not a second verbatim prompt: explain the existing API-backed photo-status cycle; correct the earlier internal-note interpretation; improve editing cards and selector appearance while preserving keyboard focus, real interactions and usable targets. Continue local commits only. Read-only inspection of the current branch and freshly fetched main finds no customer-note field or write API in the gallery. The assistant asked whether to add the customer-note contract/mock/customer entry flow or keep this round staff-only pending Hằng's upstream support; dependent API/customer work awaits that answer. Independent visual changes can proceed without inventing a customer note.

Supplemental question: “Mình đã kiểm cả main mới nhất: gallery hiện chỉ lưu mã ảnh khách chọn, chưa có trường/API lưu ghi chú của khách. Bạn muốn mình bổ sung luồng ghi chú từng ảnh từ phía Khách qua contract → mock → giao diện Khách/Nhân viên, hay giữ phạm vi Nhân viên và để phần ghi chú chờ Hằng bổ sung?”
Vy answered: “Bổ sung luồng ghi chú của khách luôn”. This supersedes the earlier staff-only limit for the customer-note entry flow. Notify Hằng/Yến about the additional gallery files before editing; this is scope coordination, not a review request. Keep the existing selection quota, ownership and paid-remaining lock; notes are optional and belong to selected photo IDs. The staff card must read the customer's saved note and cannot edit it. Continue contract → mock → tests → UI → evidence → AI-LOG, with local commits only.

### 2026-12-02 · Vy · Publish completed F8 changes for Kim Yến to review and list remaining work
tool: OpenAI Codex (exact runtime model identifier is not exposed in this turn).

tạm thời z đi sợ sửa h k kịp, còn những gì phần mình mà ch làm k m
à push cái đó lên nhờ Yến review giúp mình luôn nhé

Implementation reading, not a second verbatim prompt: keep the current approved behavior, without adding a final-file submission prerequisite. This explicitly authorizes publishing the existing local F8/editing/customer-note commits and requesting Kim Yến's review on the existing open PR #43. Check the remote head and preserve local unrelated files; push normally, with no history rewrite or merge. Update the PR description to the actual scope and verification. Inspect current repository/PR/review/task records to report remaining Vy work in priority order; do not implement unrelated tasks during this publication request.

### 2026-12-02 · Vy · Build the registration and sign-in screens from Figma

tool: OpenAI Codex (GPT-6; the exact runtime model variant is not exposed in this session).

Làm màn **Đăng ký và Đăng nhập** theo Figma, nối với API thật của dự án để dùng được với các màn đã có.

Đọc `AGENTS.md`, `FRONTEND.md`, thiết kế Figma, contract xác thực và code đăng nhập hiện tại. Kiểm phần nào đã có để dùng lại, tránh tạo hai luồng xác thực.

Tạo nhánh `vy/auth-ui` từ `origin/main` mới nhất, giữ nguyên thay đổi local. Ghi brief theo mẫu ngày · Vy · tên việc, dòng `tool:`, rồi prompt nguyên văn; commit trước khi làm.

- **Đăng ký:** dùng đúng trường và quy tắc của contract; người dùng chỉ được tự đăng ký tài khoản Khách, không tự chọn quyền Admin/Nhân viên/Superadmin.
- **Đăng nhập:** dùng được với cả bốn vai trò, về đúng trang theo quyền. Nếu được chuyển tới từ trang cần đăng nhập thì quay lại đúng đường dẫn hợp lệ sau khi đăng nhập.
- Bố cục, kiểu chữ, khoảng cách và thông báo bám Figma. Có liên kết qua lại giữa Đăng ký và Đăng nhập.
- Kiểm lỗi ở trình duyệt, hiển thị `message` của API cạnh đúng ô; khóa nút khi gửi, có trạng thái đang xử lý và cách thử lại khi lỗi. Không giả lập đăng ký/đăng nhập thành công.
- Nếu thiếu hoặc phải đổi API, báo rõ đề xuất để mình chốt; sau đó viết và commit contract trước mock, test và giao diện.

Kiểm đăng ký rồi đăng nhập bằng tài khoản vừa tạo; e-mail trùng, dữ liệu sai, sai mật khẩu, hết phiên và phân quyền. Kiểm **360/768/1280 px, chữ thường/200%, bàn phím và mock mode**. Chạy check, test, build; contract-check nếu thay API. Cập nhật route và PO trong FRONTEND và AI-LOG cuối.

Không thêm dependency, đổi token giao diện hoặc sửa màn khác ngoài phần nối xác thực cần thiết. **Chỉ commit local, chưa push hoặc nhờ review.** Làm xong khởi động bản local, gửi đường dẫn để mình thử trước. Bạn có thể xem thêm hình ảnh mình đã gửi trong chat để thực hiện cho giống nhé

References supplied with the request: `D:/dky.png` and `D:/dangnhap.png`. The Figma source is in the sibling prototype directory. The existing API has login/me only; the proposed registration endpoint is awaiting Vy’s explicit decision before any contract or mock change.

### 2026-12-02 · Vy · Approve the customer registration API

tool: OpenAI Codex (GPT-6; the exact runtime model variant is not exposed in this session).

Question sent to Vy:

> API hiện có chỉ hỗ trợ đăng nhập và kiểm tra phiên, chưa có đăng ký. Mình đề xuất thêm POST /api/auth/register: họ tên, e-mail, số điện thoại Việt Nam 10 số, mật khẩu 8–100 ký tự có chữ và số; chỉ tạo Khách, e-mail trùng báo lỗi cạnh ô, tạo xong chuyển sang đăng nhập với thông báo thành công. Nhập lại mật khẩu chỉ kiểm ở trình duyệt. Bạn chốt cách này để mình viết contract → mock → test trước màn đăng ký nhé?

Vy’s answer, verbatim:

> Đồng ý bổ sung như đề xuất

This authorizes the registration contract and mock addition required by the screen task. Login and session verification remain on the existing endpoints/context. No e-mail activation or password-recovery endpoint was approved; neither is simulated.
### 2026-11-30 — Hằng — Add customer navigation and open chat after sign-in

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: record the actual session. Branch: `hang/customer-home-links`.

> Tôi chốt bỏ màn tạm “Trang của tôi” của khách: nghiệp vụ có K7 “Lịch chụp của tôi” thuộc F7, không có dashboard riêng chỉ hiện lời chào. Khách đăng nhập bình thường vào `/chat`; nếu có `next` hợp lệ thì vẫn quay lại đúng đường dẫn và query đã yêu cầu. Không thay đổi đích đăng nhập của Admin, staff hoặc Superadmin, và giữ kiểm tra an toàn của `next`.
>
> Thêm điều hướng khách rõ ràng trên header desktop và menu mobile: giữ Dịch vụ, Gói chụp, Tin nhắn, thêm “Gửi yêu cầu” tới `/yeu-cau`; bỏ mục “Trang của tôi”. Không tạo hai mục cùng trỏ `/chat` khi đổi ROLE_HOME. Avatar/tên khách có thể dẫn tới Tin nhắn với nhãn truy cập đúng; rà footer và các link khách đang lấy ROLE_HOME để không còn tên hoặc đích cũ. `/khach-hang` vẫn có guard customer rồi chuyển hướng replace sang `/chat`, không còn render RoleHome; không xóa RoleHome dùng cho các vai trò khác. Không tạo trang mới.
>
> Tôi cho phép sửa nhánh hiển thị customer trong header dùng chung và cấu hình role home để hoàn thành việc này; giữ nguyên giao diện, menu, đích điều hướng và hành vi của các vai trò khác. Đọc AGENTS.md và code thật, nhất là roles.js, LoginPage, App, PublicHeader/footer và StudioHeader trước khi sửa. Giữ thiết kế header/drawer đã duyệt, active link, focus/Esc, thao tác đăng xuất và luồng next. Đây chỉ là lối đi tới màn đã có, không làm lại header. Chuẩn bị ghi chú phạm vi gửi Vy/Yến để tôi tự gửi; không tự đăng tin.
>
> Chưa thêm “Lịch chụp của tôi”, chuông hay link payment khi F7 chưa có route thật. Chọn ảnh/Nhận ảnh cần booking cụ thể, không thêm link cố định GS-1020 hoặc ô nhập mã giả làm menu. Không sửa API, mock, contract, dữ liệu, F7 hay logic gallery/chat; không thêm dependency. Chỉ sửa client cần thiết cùng FRONTEND.md, ghi chú điều hướng assets/home/README.md nếu lỗi thời và AI-LOG. Không sửa prompt lịch sử. Không chạy thêm agent, không Git mutation; để nguyên client/dist/.
>
> Kiểm hẹp trên build scratch: đăng nhập Linh không next vào /chat; mở thẳng /yeu-cau hoặc /chon-anh/GS-1020 khi chưa đăng nhập rồi đăng nhập quay về đúng next (giữ query); /khach-hang chuyển hướng đúng, reload và Back không vòng lặp; menu khách và avatar/footer không còn “Trang của tôi” hoặc Tin nhắn trùng; sai role vẫn bị chặn. Smoke các đích mặc định của ba vai trò khác để xác nhận không đổi. Kiểm header desktop/mobile ở 360/768/1280, chữ thường và Chrome defaultFontSize=32 với thanh cuộn thật: không tràn hoặc mất nút, active link đúng, Tab/Esc và đóng menu sau điều hướng. Không lặp toàn bộ luồng gallery/chat hoặc npm test/contract-check vì không đổi nghiệp vụ/API. Chạy npm run check, diff-check và build ra scratch; bàn giao preview riêng strictPort sớm, không đụng process phiên khác.
>
> Ghi AI-LOG đúng công việc/tool/model và kết quả thực chạy, phân biệt phần chưa kiểm. Cập nhật FRONTEND và tài liệu điều hướng theo hành vi cuối. Báo diff, URL preview, kết quả và lệnh stage tách client rồi hồ sơ. Để thay đổi chưa commit cho tôi review; chưa push, mở PR hoặc merge.

### 2026-11-30 — Hằng — Fix the home page overflow found during customer navigation checks

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: record the actual session. Branch: `hang/customer-home-links`, after client `b57a01f` and records `522ccec`.

> Tôi muốn sửa luôn lỗi trang chủ tràn ngang trước khi push PR điều hướng. Lượt trước ở viewport 360px, Chrome font mặc định 32px và thanh cuộn thật, sau chuỗi điều hướng đăng nhập/menu, trang `/` có scrollWidth 351 so với clientWidth 345. Báo cáo chỉ ra ảnh trong `.f1-slice-frame`; mở riêng trang bằng browser mới lại không lỗi. Hãy đọc script/bằng chứng lượt trước nếu còn, tái hiện đúng chuỗi điều hướng và tìm nguyên nhân thực, không mặc định selector đó chắc chắn là gốc lỗi. Kiểm cả lúc ảnh/hiệu ứng đang xuất hiện và sau khi ổn định để tránh chỉ chờ animation xong rồi kết luận đạt.
>
> Sửa tối thiểu vùng F1 gây tràn, ưu tiên catalogue.css; chỉ sửa component trang chủ liên quan nếu cần thiết và giải thích vì sao. Không che lỗi bằng overflow-x hidden trên body/trang, không giảm cỡ chữ hoặc tắt toàn bộ hiệu ứng. Giữ ảnh, tỷ lệ, hero, animation và bố cục 100% đã duyệt; giữ reflow 200% và điều hướng mới của b57a01f. Không sửa header chung, API/mock/contract, F7, gallery/chat hoặc thêm dependency. Không Git mutation/chạy thêm agent; client/dist/ và process người khác giữ nguyên.
>
> Build scratch, bàn giao preview riêng strictPort sớm. Kiểm hẹp trước/sau trang chủ ở 360/768/1280, chữ thường và Chrome defaultFontSize=32 có thanh cuộn thật: mở trực tiếp và chuỗi điều hướng từng gây lỗi, scroll qua khối ảnh khi animation chạy, reduced-motion. Đo clientWidth/scrollWidth và phần tử tràn; không còn cuộn ngang, không ảnh/chữ/nút bị cắt, 100% giữ thiết kế cũ. Smoke một lần menu Trang chủ từ /chat về / rồi quay lại; không lặp ma trận chat/gallery hoặc npm test/contract-check/W3C. Chạy npm run check và diff-check.
>
> Thêm entry AI-LOG đúng tool/model, nguyên nhân và bằng chứng thực tế trước/sau; giữ kết quả 87/88 cũ là lịch sử, không đổi thành đã pass. Cập nhật ghi chú lỗi còn chờ trong FRONTEND/assets README nếu có, không chỉnh prompt lịch sử. Báo diff, URL preview, kết quả và lệnh stage tách client rồi hồ sơ. Để chưa commit cho tôi review; chưa push hoặc mở PR.

### 2026-12-01 — Hằng — Integrate F7 navigation into the customer links branch

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: record the actual session. Branch: `hang/customer-home-links`, checkpoint `bc06b7c`; local `origin/main` at brief preparation: `11bb8be`.

> Tôi chốt cập nhật điều hướng theo F7 đã có trên main: khách đăng nhập mặc định vào `/lich-chup`, nhãn “Lịch chụp của tôi”; `/khach-hang` có guard customer rồi redirect replace tới đó. `next` hợp lệ vẫn ưu tiên, giữ đường dẫn và query cùng kiểm tra an toàn hiện có. Quyết định này thay đích `/chat` của brief trước, không sửa lại prompt hoặc kết quả lịch sử. Giữ đích Superadmin `/he-thong/tai-khoan` và mọi đích/guard mới của main.
>
> Menu khách desktop/mobile cuối cùng: Trang chủ (/), Gói chụp, Tin nhắn, Lịch chụp của tôi, Thông báo. Giữ nhãn “Trang chủ” của nhánh cho mục /; không tab Gửi yêu cầu, /yeu-cau vẫn đi từ chat/trang gói. Giữ các link footer khách và avatar theo main, không nhân đôi mục hoặc giữ tên “Trang của tôi”. Giữ toàn bộ route F7, link chi tiết booking từ chat/gallery và luồng thanh toán thật mới nối vào F9; không khôi phục nút trả 70% khóa vì “chưa có F7”. Giữ bản sửa trang chủ `1299797`, thiết kế và fixes reflow F1/F3/F9 đã duyệt; không thiết kế lại hoặc sửa nghiệp vụ payment/Admin.
>
> Đọc AGENTS.md, diff main và refs thực tế trước khi làm. Tôi cho phép fetch origin, merge origin/main vào đúng nhánh này bằng merge commit, tự giải conflict, stage đúng các file tích hợp và commit tích hợp sau khi kiểm đạt. Không đổi nhánh hoặc cập nhật main local; không stash/reset/rebase/amend, push/mở hoặc merge PR từ xa, không thêm agent. Chỉ client/dist/ untracked thì giữ nguyên, không add/xóa/build/ignore. Nếu có thay đổi chưa commit ngoài prompt, giữ lại và báo trước khi merge.
>
> Conflict dự kiến App.jsx, roles.js, PublicHeader/PublicFooter và hồ sơ: ghép route/guard/luồng F7 theo main với nhãn Trang chủ và sửa overflow của nhánh; không checkout nguyên một phía làm mất màn hoặc khôi phục phiên bản cũ. Giữ đủ entry brief/AI-LOG của hai phía, đúng heading và SHA attribution; FRONTEND ghi hành vi cuối. Bản thử trước báo catalogue.css/ServiceCard không conflict nhưng vẫn xác minh fix 1299797 còn nguyên. Nếu phát hiện cần đổi quy tắc/API/contract thay vì chỉ tích hợp, báo cụ thể trước khi mở rộng phạm vi.
>
> Build scratch và preview riêng strictPort, không đụng process khác. Kiểm trực tiếp/reload các route F7 mới, đăng nhập khách không next vào /lich-chup và có next quay lại đúng trang/query; /khach-hang không vòng lặp, sai role vẫn chặn. Menu/footer/active link/focus/Esc ở 360/768/1280, font thường và Chrome defaultFontSize32 có thanh cuộn thật; smoke trang chủ animation giữ hết lỗi tràn đã sửa. Kiểm một luồng thanh toán 70% thực qua UI cổng F7: booking đủ điều kiện nhưng chưa lưu lựa chọn bị chặn, lưu qua gallery rồi thanh toán, kết quả và quay về booking/gallery đúng, lựa chọn khóa sau trả thành công; một ca cổng báo thất bại cho phép thử lại đúng main. Phân biệt thao tác UI thật với API fixture; không ghi đạt xuyên suốt nếu chỉ dựng trạng thái bằng API. Không sửa seed để làm demo qua. Chạy npm run check, npm test, diff-check và contract-check thường/strict trên mock riêng mới vì lần này tích hợp F7/payment; ghi đúng mọi FAIL, không yếu hóa checker hoặc nhận strict xanh nếu còn lỗi ví dụ ảnh nhị phân.
>
> Ghi AI-LOG đúng công việc/tool/model, quyền Git, nguồn merge, conflict và kết quả mới. Cập nhật FRONTEND/assets README nếu ghi đích /chat hoặc “chưa có F7” đã hết hạn; giữ lịch sử kiểm cũ. Chuẩn bị bản mô tả PR ngoài repo theo diff cuối so với main (điều hướng đồng bộ F7, nhãn Trang chủ, sửa tràn), không tiếp tục quảng bá đăng nhập vào chat. Chuẩn bị ghi chú cho Vy/Yến để tôi tự gửi, không gửi thay. Báo merge SHA, diff còn lại, URL preview và kết quả; entry tích hợp có thể nằm trong merge commit, sửa riêng phát sinh cần giữ thành diff review và nêu lệnh commit. Chưa push, mở PR hoặc đóng Issue #24; không tự nhận F9 hoàn tất chỉ vì F7 đã vào main.

### 2026-12-02 · Vy · Publish completed local work and clarify the review rule before submission

tool: OpenAI Codex (GPT-6; the exact runtime model variant is not exposed in this session).

> rùi có những mục nào mình đã làm mà chưa push bạn push giúp mình nhé. À mà sắp nộp r thì mình có thể tự merge luôn được k hay vẫn phải chờ người khác review, mình sợ k kịp

Publish the completed customer registration/sign-in work and unpublished review records. Preserve existing commits/SHAs and uncommitted files. Consolidate completed review records for PRs 18/33/35/36/40/41/44 on this documentation branch; keep the abandoned PR35 repair local, following Vy’s earlier stop instruction. Bring current main into the authentication/F8 branches as needed to publish conflict-free proposals, preserving feature logic. The question about self-merging is not authorization to bypass the team review rule or merge pending feature PRs. PA#3 does not itself mandate another member’s approval; AGENTS.md §7 does. No exception is recorded as approved in this task. Open reviewable PRs, preserve the role of human reviewers, and do not merge pending PRs.
### 2026-11-29 — Vy — Review PR #33 (F1 public catalogue screens)

Tool: Claude Code (Claude Sonnet 5.5)

> bạn review PR #33 của Hằng giúp mình

### 2026-11-30 — Vy — Review and conditionally merge PR #18

> check PR#18 cuả Yến, nếu k có gì sai merge nhen

Review the latest PR head, its contract, shared booking serialization, preview metadata and tests. Run the relevant tests, all mock tests, formatting/lint and both contract-check modes on fresh mocks. Submit the review on the checked SHA. Merge with a merge commit only if there are no blocking findings, no unresolved change requests and CI is green on the final head. Keep the existing main working tree untouched. Record the review separately; do not push review records without a further request.
### 2026-11-29 — Vy — Review and conditionally merge Hằng's PR 35

Member: Nguyễn Nhật Vy. Tool: Codex (GPT-6; the exact runtime model variant is not exposed).

> review #35 của Hằng giúp mình nhé, nếu k xung đột gì thì merge giúp mình

Review the actual final PR SHA, inspect the customer chat/request/proposal flows against the contract, run relevant gates and independent browser checks, and merge with a merge commit only if there is no conflict or blocking defect and CI is green on that SHA. Preserve Hằng's implementation and the original working tree. Record actual results and any limitations in AI-LOG; do not infer that green CI alone proves the user flows work.

### 2026-11-29 — Vy — Recheck Hằng's repair and merge PR 35

> mà lỗi nặng k thì mình sửa giúp r merge cũng đv

Vy authorized repairing the small defect and merging after checks. A local duplicate repair was prepared on vy/pr35-reviewer-repair-local, but the push was rejected because Hằng had already pushed her own correction. Do not push or merge that duplicate. Recheck Hằng's actual fd50a0a head (CSS cc53358), update the review and merge commit only after final-head CI passes. Keep these review records local as previously requested; no pushed history rewrite or edit to Hằng's correction.
### 2026-11-29 — Vy — Review Hằng's F9 client PR 36

Member: Nguyễn Nhật Vy. Tool: Codex (GPT-6; exact runtime model variant unavailable).

> review #36 giúp hằng nhé

Review the latest exact PR SHA against gallery.md and the author's review request: authorization, private preview bytes and lifetime, selection/save/reload and failed-save drafts, paid selection locks, receive transitions, stale answers across bookings and sign-ins, responsive layout and adaptive action bar. Run relevant gates and independent browser checks. Report findings directly to Hằng in the PR. This request authorizes review, not product edits or merge. Keep review records local; preserve the original dirty working tree and other tasks.
### 2026-11-30 — Vy — Confirm the PR #39 log and review PR #40

```text
oke chốt ai-log nhen
sau đó review tiếp pr 40 nhen
```

Record Vy's approved post-merge update for PR #39, then review the latest PR #40 head. Inspect the shared-header CSS, browser behavior at 360/768/1280 with normal and enlarged default text, keyboard/menu behavior and relevant gates. Submit the review on the checked SHA. Do not merge PR #40 under this request. Keep review records local and do not alter the existing F11 working tree.

### 2026-11-30 — Vy — Merge PR #40 after the approved review

```text
nếu k thấy lỗi ở pr40 thì bạn giúp mình merge nhé
```

Vy now authorizes merging PR #40 if its latest state still satisfies the completed review. Verify the reviewed SHA, green CI and absence of unresolved change requests; merge with a merge commit, then check CI on main. Do not change Yến's feature source. Keep local review records unpushed.
### 2026-12-01 · Vy · Review PR #41 — Admin notifications

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed in this session).

check PR #41, nếu k có lỗi gì merge nhen
### 2026-12-02 · Vy · Review Hằng’s PR 44 and merge only if it passes

tool: OpenAI Codex (GPT-6; the exact runtime model variant is not exposed in this session).

> ê hằng có đăng pull request 44 á m check xem thử bạn đăng về nội dung gì, kiểm tra có lỗi không, nếu không merge giúp mình

The user authorizes reading and independently checking PR #44, reviewing it and merging by merge commit only if no blocking issue remains and CI passes on the final SHA. This review record is on a separate local branch; do not mix it into Hằng’s code, publish other branches, change her feature, or alter the existing auth/F8 previews and dirty original checkout. Record the actual reviewed/merge SHAs and tests afterwards.

### 2026-12-02 · Vy · Approve a one-off self-merge exception for documentation PR 46

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed).

> oke giúp mình làm ngoại lệ với 46 nhen, kiểm tra và tự merge, ghi rõ brief cũng như ai-log, minh chứng nhé. Nhớ kiểm tra **CI xanh trên SHA cuối**.   và các điều kiện cần thiết nhen

Vy explicitly overrides only the “another member reviews” condition of AGENTS.md §7 for PR #46. This is a one-off lead decision for the documentation/evidence consolidation, not a permanent policy change and not approval to merge PR #43 or #45. Keep all other conditions: inspect the final diff and source-commit preservation, retain unrelated local files, run npm run check before each commit, require successful CI on the exact final pushed head, recheck PR state/reviews and head/base before merging, use a merge commit with an expected-head guard, then verify main CI. Record actual evidence and do not invent another member’s approval. Evidence prepared before the final push belongs in this branch; final-head run IDs and merge outcome are recorded in the PR after they exist, so adding proof does not change the already-checked head.

### 2026-12-02 — Yến — Fix the L1–L7 findings from the GS-1024 integration run

Trần Kim Yến · Claude Code (Claude Sonnet 5.5) · `yen/a1-availability` and `yen/a2-danh-sach-booking`, then `yen/a3-chi-tiet-booking` and `yen/a4-doi-huy-lich` through merges

User request, recorded verbatim before any change:

```text
Tôi là Yến. Sửa các lỗi tìm được khi chạy thử trọn luồng GS-1024 trên bản ghép A1–A4 (chi tiết, cách tái hiện và ảnh ở D:\HK7\WAD\PA - GradStudio\review-integration-2026-12-02\KET-QUA.md, mục "Lỗi" L1–L7), rồi cập nhật 4 PR.

Bước 0, điều kiện:
- Kiểm không còn phiên trợ lý nào khác đang chạy trên repo. Fetch origin.
- Xác nhận đã có 4 PR đang mở: yen/a1-availability → main, yen/a2-danh-sach-booking → main, yen/a3-chi-tiet-booking → yen/a2-danh-sach-booking, yen/a4-doi-huy-lich → yen/a3-chi-tiet-booking. Nếu thiếu PR nào thì dừng báo tôi, không tự mở.
- Xác nhận nhánh local trùng nhánh trên origin. Nếu origin/main có commit mới thì merge vào A1 và A2 (merge commit, không rebase), giữ đủ cả hai phía ở AI-LOG, brief, FRONTEND.
- Không commit client/dist/ và các ảnh còn sót trong gs-a4 từ ngày 1/12. Mock và preview chạy ở cổng riêng, không tắt tiến trình người khác.
- Ghi nguyên văn prompt này vào brief.md mục PA#3 và commit trước khi sửa, trên yen/a1-availability và trên yen/a2-danh-sach-booking (A3, A4 nhận qua merge).

Phần A1, nhánh yen/a1-availability (worktree D:\HK7\WAD\PA - GradStudio\gs-a1-availability):

1. L3, không bao giờ hiện mã tài nguyên (staff:mai, staff:tuan, room:phong-b) trên màn A1. Hiện đang lộ ở: thẻ đề xuất trong chat, các hàng của Lịch tài nguyên, hai ô chọn của Soạn đề xuất ("staff:mai, 1 giờ"), thẻ gợi ý giờ (Planner.jsx khoảng dòng 85, 134, 502). Làm theo đúng cách booking đã sửa lỗi này (commit e15939c, e66d13e, b1163aa; bookings-admin.md mục resourceDetails; mock/bookings-admin.mjs dòng resourceDetails dùng data.busy.resources):
   a. Contract trước, commit riêng: trong docs/api/conversations-admin.md (contract của tôi), thêm resourceDetails dạng [{id, name}] cho mỗi đề xuất trong response chi tiết hội thoại Admin, cùng nghĩa như bookings-admin.md (id khớp items[].resources[], name là tên hiển thị của availability resource hoặc null), có ví dụ ```http. Không đổi contract phía khách của Hằng.
   b. Mock, commit riêng: điền resourceDetails bằng cùng nguồn nhãn data.busy.resources như bookings-admin.mjs, không viết cứng tên. Thêm test trong mock/test cho trường mới. Contract check phải đạt.
   c. Client: thẻ đề xuất và hàng Lịch tài nguyên lấy tên từ resourceDetails; ô chọn của Soạn đề xuất và thẻ gợi ý giờ (response của POST /api/availability/check không có tên) lấy tên từ GET /api/availability/resources (đã có trong contract, A1 đã gọi ở Phân công), đọc một lần cho mỗi lần tải. Tên trong dữ liệu là null hoặc danh sách tài nguyên lỗi thì hiện chữ trung tính tiếng Việt, không hiện mã. Request gửi đi vẫn dùng mã như cũ.
   d. Bỏ dòng "keys such as staff:mai" khỏi phần lỗi đã biết trong FRONTEND.md và checks/a1-availability/README.md; ghi cách mới.
2. L2: sau khi tạo booking, ngoài mã còn có liên kết "Xem booking" mở /admin/booking/<mã> (Figma hoi-thoai/BookingPanel.tsx khoảng dòng 292). Route này đến từ PR A3, nên ghi rõ trong PR A1 là liên kết hoạt động khi A2/A3 đã merge.
3. L4: khi tạo lần hai bị 409 ("Hội thoại này đã có booking."), vẫn hiện câu từ chối (role="alert") cùng mã booking hiện có, không trông như vừa tạo thành công (BookingPanel.jsx khoảng 103–114 và 236–240).
4. L5: ở màn hẹp (dưới 768 px, khi chat và lịch là hai tab), sau khi "Gửi đề xuất vào chat" thành công phải có phản hồi: chuyển sang tab Chat hoặc hiện thông báo role="status" rằng đã gửi (Planner.jsx khoảng 388–389, ConversationsPage.jsx khoảng 241). Ở 1280 giữ như cũ.
5. L6: ô Ngày chụp ở 360 px không bị biểu tượng lịch che năm (.a1-pair trong conversations.css khoảng 485–488): xếp một cột khi hẹp, không dùng overflow để che. Kiểm cả chữ trình duyệt 200 %.

Phần A2, nhánh yen/a2-danh-sach-booking (worktree D:\Temp\gs-a2):

6. L1: thẻ "Sắp chụp" và "Đã chụp, đang xử lý ảnh" (BookingListPage.jsx khoảng dòng 161, 175) đang so ngày chụp với đồng hồ máy, nên GS-1024 vừa đặt cọc, chưa chụp, lại bị tính là đã chụp. Đếm theo dữ liệu API: trạng thái booking và progress của việc chụp/chỉnh trong bookings-admin.md, không dùng ngày của máy. Booking chưa chụp không bao giờ nằm trong "Đã chụp". Sửa luôn ghi chú "still counts by date; this is an open point" trong FRONTEND.md.

Phần A3, nhánh yen/a3-chi-tiet-booking (worktree D:\Temp\gs-a3), sau khi merge A2 mới vào:

7. L2 phía chuông thông báo: thông báo chỉ nêu một booking (thanh toán, ảnh xem trước, việc cần đổi giờ) giờ mở /admin/booking/<mã> thay vì chỉ là chữ hoặc mở hội thoại; cập nhật ghi chú trong FRONTEND.md đang nói app chưa có route chi tiết booking. Chuông là của tôi (#41), không đổi contract notifications-admin.md.

Phần A4: merge A3 mới vào yen/a4-doi-huy-lich (worktree D:\HK7\WAD\PA - GradStudio\gs-a4). Không có lỗi riêng của A4.

8. L7, không sửa: /lich-chup/GS-1024 và thẻ ở /lich-chup sau khi booking Đã hủy vẫn còn "Chọn ảnh cần chỉnh", "Xem tiến độ nhận ảnh" và "Còn lại 70% … Trả sau khi chọn ảnh" (customer/BookingDetailPage.jsx khoảng 69–74, BookingParts.jsx khoảng 149). Code này là F7 của Vy trên main. Mở một issue tiếng Việt gán @NhatVy177, nêu cách tái hiện (tạo GS-1024, Linh đặt cọc, Thảo hủy, Linh mở /lich-chup/GS-1024), mong đợi/thực tế và file/dòng; không sửa file của Vy.

Thứ tự và kiểm:
- Mỗi lỗi một commit, message tiếng Anh nói rõ thay đổi. Contract rồi mock rồi client. npm run check trước mỗi commit.
- Trên mỗi nhánh: npm test, contract check trên mock mới, build, rồi chạy lại bộ kiểm của màn đó (A1: checks/a1-availability; A2: checks/a2; A3: checks/a3; A4: checks/a4) ở 360/768/1280 và chữ 200 %, 4 chế độ mock, W3C. Thêm phép kiểm: không có chuỗi "staff:" hay "room:" nào hiện ra trên màn A1 ở mọi trạng thái; số trên các thẻ tóm tắt A2 khớp dữ liệu API khi đổi ngày của máy.
- Cuối cùng dựng lại bản ghép tạm D:\Temp\gs-integration (nhánh local yen/tmp-integration, không push) từ A4 mới + A1 mới, chạy lại các bước 1, 2, 3, 4 và 8 của luồng GS-1024 ở 1280 và 360, xác nhận L1–L6 đã hết và không có lỗi mới. Ghi thêm kết quả vào cuối KET-QUA.md.

Ghi hồ sơ và cập nhật PR:
- AI-LOG.md trong ngày trên từng nhánh có thay đổi, ghi rõ contract conversations-admin.md đổi (trường mới) và lỗi nào sửa ở commit nào.
- Push thường (không force) A1, A2, A3, A4 để cập nhật 4 PR; sửa mô tả PR cho đúng (bỏ khỏi phần còn mở những gì đã sửa, thêm trường resourceDetails mới ở PR A1). Trên mỗi PR đăng một comment tiếng Việt ngắn: lỗi đã sửa, SHA, kết quả kiểm.
- Reviewer Vy. Không ghi công AI trong commit, PR, comment hay issue. Không merge, không bật auto-merge, không viết lại lịch sử đã push.
- Xong gửi tôi: SHA đầu mỗi nhánh, link 4 PR và các comment, link issue L7, trạng thái CI, kết quả kiểm và bản chạy ghép tạm để tôi xem.
```

### 2026-12-02 · Vy · Integrate main and republish F8 for Kim Yến

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed).

> rùi có những mục nào mình đã làm mà chưa push bạn push giúp mình nhé. À mà sắp nộp r thì mình có thể tự merge luôn được k hay vẫn phải chờ người khác review, mình sợ k kịp

The same authorization was first recorded in a749c22 before this integration. Reproduced for this branch. Keep F8 logic, publish and request re-review; no merge-rule exception was approved.

### 2026-12-02 · Vy · Publish the completed authentication work

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed).

> rùi có những mục nào mình đã làm mà chưa push bạn push giúp mình nhé. À mà sắp nộp r thì mình có thể tự merge luôn được k hay vẫn phải chờ người khác review, mình sợ k kịp

The same authorization was first recorded in a749c22 before this integration. Reproduced here for the publication branch. Publish and request review; do not treat the self-merge question as approval to merge.
### 2026-12-02 · Vy · Correct the A2 status counts and integrate the dependent Admin pull requests

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed).

> ừi bảo yến mình sẽ sửa giúp và merge r thực hiện
> Sửa lỗi số đếm bộ lọc trong PR #48 trên `yen/a2-danh-sach-booking`, dùng chung PR hiện tại.
>
> Đọc `AGENTS.md`, review mới nhất của #48, `BookingListPage.jsx`, `bookingTiles.js` và test liên quan. Giữ nguyên thay đổi local; ghi brief theo mẫu đã chốt và commit trước khi sửa.
>
> Tái hiện: chọn **“Đã chụp, đang xử lý ảnh”**, nút **“Chờ cọc 30%”** ghi **0** nhưng bấm lại hiện **2 booking**; “Tất cả” cũng có thể ghi 2 nhưng hiện 5. Sửa để **số trên nút luôn bằng số hàng sẽ hiện sau khi bấm**, thống nhất cách kết hợp thẻ tổng hợp với các bộ lọc. Giữ bản sửa dùng `progress.shootStatus`, không suy ra tiến độ từ ngày hẹn.
>
> Thêm kiểm tra hồi quy, chạy trước để thấy lỗi rồi sau sửa phải qua. Kiểm chuyển qua lại giữa ba thẻ, các nút trạng thái, tìm kiếm, thanh toán, ngày và Xóa lọc; thử ở 360/768/1280 px, chữ thường/200%.
>
> Nếu kiểm tra đạt, CI xanh trên SHA cuối và nhận xét đã được xử lý thì **merge #48 bằng merge commit**, kiểm CI trên `main`. Nếu k có sai gì liên kết thì merge luôn #49/#50/#52 trong lượt này

Vy authorizes helping Yến with this targeted correction and conditionally merging PR48 and the dependent PR49/50/52 in the same run. Yến was notified in PR48 comment 7334130017 before feature edits. Keep selecting a status as a way to leave a summary tile; compute its count for exactly that resulting state while retaining search, payment and date filters. Preserve progress-based tile rules. Record regression failure before the correction, separate code and test commits, and run the relevant gates. Merge main without rewriting history, retain both sets of records, and integrate the children into main in dependency order with CI on every final reviewed head. Do not wait for another review of this expressly authorized targeted correction; record this lead instruction in AI-LOG.md. No unrelated local edits, dependencies, API changes or checker changes.

### 2026-12-02 · Vy · Review Yến’s open pull requests and merge only the passing ones

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed).

> đọc các pull request mới của Yến, có mục nào cần mình review và kiểm tra thì check nhen. Nếu đều thỏa mãn hết thì merge giúp mình

Read current GitHub state, review PRs 27/47/48/49/50 and their dependencies, independently inspect and check each relevant flow, and merge only eligible passing PRs with successful CI on the final reviewed head. Preserve original worktrees and uncommitted files; do not rewrite history. Integration/retargeting of stacked PRs must preserve approved source content and be announced in the affected PR. Do not edit Yến’s feature logic to hide findings; report actual blockers. Review records are kept on this branch during the batch and may be integrated into the documentation PR 27 before its final check, rather than opening a redundant records PR. The earlier self-merge exception applies only to PR46, not this task.

### 2026-12-02 · Vy · Recheck Kim Yến’s updated pull requests

tool: OpenAI Codex (GPT-6; exact runtime model variant is not exposed).

> đọc lại các pull request của Kim Yến, reivew và check lỗi. Nếu không có lỗi gì, mọi test đều đạt thì merge giúp mình nhé

Continue the same review batch using the latest remote heads. PR47 was already approved and merged in the previous run; confirm its main CI. Recheck the A2 correction, the dependent A3/A4 changes, new A1 follow-up PR52, and the documentation PR27. Preserve the original workspace and all unpublished local records; do not overwrite newer commits Yến pushed during the interruption. Merge only passing PRs into main in dependency order with successful CI on the final reviewed SHA, using merge commits. Keep real findings and test limitations explicit.


### 2026-12-02 · Vy · Remove the separate Admin home screen
tool: OpenAI Codex (GPT-6). Committed before implementation.

> bỏ giúp mình màn của tab Trang quản trị của tài khoản admin quản lý studio nhé

### 2026-12-02 · Vy · Internal editing-link handoff to Admin
tool: OpenAI Codex (GPT-6). Committed before implementation; user prompt below.

> Bổ sung nhanh luồng **thợ bàn giao link ảnh đã chỉnh cho Admin**, dùng lại màn và API hiện có, không làm thêm màn mới.
>
> Đọc `AGENTS.md`, PO 26/29, contract staff jobs, booking Admin, gallery và thông báo. Tạo nhánh `vy/editing-link-handoff` từ `origin/main`, giữ thay đổi local; ghi brief và commit trước.
>
> Làm theo thứ tự **contract → mock → test → giao diện**, mỗi phần một commit:
>
> 1. **Nhân viên:** thêm ô **“Link ảnh đã chỉnh”** trong màn Chỉnh ảnh. Khi bấm **“Báo Admin”**, gửi kèm link HTTPS hợp lệ và lưu qua API. Hỗ trợ cả việc đã báo hoàn thành nhưng chưa bàn giao link.
> 2. **Admin:** hiện link bàn giao trong khối **“Ảnh và file cuối”** của đúng booking; cho dùng link đó để điền vào form **Gắn link** hiện có. Admin vẫn phải xác nhận gắn link.
> 3. Link bàn giao là dữ liệu nội bộ, **khách chưa được thấy** cho đến khi Admin gắn thành `finalFileUrl`. Không tự công bố link hoặc đổi booking sang Hoàn thành.
> 4. Kiểm quyền nhân viên được giao, điều kiện hoàn thành và các khóa hiện có; giữ quy tắc PO 26/29. Dùng chung dữ liệu, không tạo kho link thứ hai ngoài luồng này.
>
> Có kiểm lỗi cạnh ô, khóa nút khi gửi, giữ nội dung khi lỗi và hiển thị kết quả thật từ API. Test toàn luồng: **thợ gửi → Admin thấy → khách chưa thấy → Admin gắn → khách nhận được link**; kiểm cả sai quyền và link không hợp lệ.
>
> Chạy check, test, build, contract-check thường/strict; kiểm hai màn ở 360/768/1280 px và chữ 200%. Ghi AI-LOG cuối.
>
> Không thêm dependency, upload ảnh thành phẩm hoặc sửa phần khác. **Chỉ commit local, chưa push hay nhờ review.** Khởi động bản sửa và gửi đường dẫn để mình thử.


### 2026-12-02 · Vy · Prefill the Admin delivery draft from the staff handoff
tool: OpenAI Codex (GPT-6). Committed before implementation.

> oke bạn làm lại với đề xuất này nhe
>
> - **Đã nhận link:** tự điền link thợ gửi vào ô, ghi rõ **“Link do nhân viên bàn giao”**; Admin mở kiểm tra rồi bấm **“Gắn link cho khách”**.
> - **Chưa nhận link:** hiện **“Nhân viên chưa bàn giao link ảnh”**; vẫn cho Admin nhập thủ công nếu đã có link từ nguồn khác.

### 2026-12-02 · Vy · Superadmin account statuses and daily opening hours
tool: OpenAI Codex (GPT-6). Committed before implementation. References: the two Figma screenshots attached with this request, screencapture-zebra-snail-31177136-figma-site-2026-12-02-13_19_09.png and screencapture-zebra-snail-31177136-figma-site-2026-12-02-13_20_18.png.

> chỉnh tranng superadmin như hình giúp mình nhen
> minh muốn với tài khoản thì superadmin có thể xem đầy đủ các trạng thái như trong hình 1 (prototype figma)
> ở mục cài đặt chia thành từng ngày thay vì gộp từ t2-t6 nhen
> nếu cần đụng gì đến contract, mock thì phải viết contract trước, thực hiện theo thứ tự như đã quy định nhé

User clarification before implementation: "Không có đã mời nhé, bỏ trạng thái Đã mời". Only active/locked status and filtering are in scope; no invitation workflow.

### 2026-12-02 · Vy · Publish completed local work for lead self-merge
tool: OpenAI Codex (GPT-6). Committed before integration and publication.

> mình chốt ai-log
> rùi nảy chừ cái chưa push thì push tạo pull request giúp mình
> vì chủ yếu sứa giáo diện nên tự tạo r cho phép t tự merge k cần 2 bạn reivew nhé, cũng 1 phần do sắp đến hạn nộp rồi á

Scope: publish the completed Admin-home removal, internal editing-link handoff and Superadmin account-status/daily-hours changes, preserving their commits. The user expressly overrides waiting for another member's review for this publication; record the scoped exception in AI-LOG.md and the PR. CI must still pass on the final head. The user will merge; the assistant is not asked to merge this PR. Older abandoned repairs and records already present on main are not republished.

### 2026-12-02 · Vy · Restore Hằng review and merge for the three published changes
tool: OpenAI Codex (GPT-6). Committed before updating the review workflow.

> ê thoi sợ quá đổ lại thành Hằng review merge giúp mình nhé, 3 cái nớ mình ch merge

The earlier self-merge exception is withdrawn for these three changes. Keep their combined PR #54 open for Hằng to review and merge with a merge commit only after the final-head CI succeeds and review findings are resolved. Update the PR description and send Hằng the review request. Preserve the historical request and records, adding a dated correction rather than deleting them. PR #55 contains only the Admin-home subset already included in #54; point to #54 without merging either PR.


### 2026-12-02 · Vy · Hide active booking actions after cancellation (Issue #51)
tool: OpenAI Codex (GPT-6). Committed before implementation.

> Sửa Issue #51: booking **Đã hủy** không còn nút chọn ảnh, xem tiến độ nhận ảnh hoặc lời nhắc trả 70% như booking đang hoạt động.
>
> Đọc `AGENTS.md`, nội dung Issue #51, contract booking khách và các component liên quan. Tạo nhánh `vy/cancelled-booking-ui` từ `origin/main` mới nhất, giữ thay đổi local. Ghi prompt nguyên văn vào brief theo mẫu đã chốt và commit trước khi sửa.
>
> Tái hiện lỗi rồi sửa cả **danh sách và chi tiết booking**:
>
> - Ẩn các nút tiếp tục chọn ảnh, nhận ảnh và thanh toán khi booking đã hủy.
> - Thay câu “Trả sau khi chọn ảnh” bằng thông tin phù hợp với trạng thái hủy. Giữ nguyên số tiền, lịch sử thanh toán; không tự kết luận đã hoàn tiền.
> - Giữ hành vi của booking đang hoạt động và đã hoàn thành. Không suy trạng thái từ ngày hẹn.
>
> Kiểm hồi quy trước/sau bằng dữ liệu API thật của mock, gồm booking hủy có và chưa có thanh toán. Kiểm ở 360/768/1280 px, chữ thường/200%; chạy `npm run check`, `npm test` và build. Không thêm dependency hoặc test runner.
>
> Chỉ sửa giao diện Khách và tài liệu liên quan; không đổi contract/mock hoặc màn người khác. Nếu API thiếu dữ liệu cần thiết thì báo trước.
>
> Commit từng phần, AI-LOG cuối; push, mở PR liên kết Issue #51 và **nhờ Hằng review, merge khi đạt**. Chưa tự merge hoặc đóng Issue trước khi bản sửa vào `main`. Báo kết quả tái hiện, SHA và các kiểm tra đã chạy.

### 2026-12-02 · Vy · Align Superadmin screens with Figma and add the reminder sending window
tool: OpenAI Codex (GPT-6). Committed before implementation.

> mình cần giao diện như trên figma mình gửi nhé
> khung chữ sát bên trái, cac trạng thái nằm thẳng hằng với ô tìm kiếm
> có dòng chữ mờ trong ô textbox, sửa như hình ảnh mình đã đính kèm
> thời điểm nhắc sao k thể làm giống bên figma á. mình có để hình 2 đính kèm, bạn check giúp mình.
> icon nút mở của mình đang bị to quá, cách bố cục cũng khác. Mình đã đính kèm cả 3 ảnh prototype trên figma, bạn tinh chỉnh cho đúng nhen. À làm pull request sao cho Hằng tiện merge nhất nhé

References: the attached Admin-accounts screenshot, reminder-card crop and seven-day settings screenshot. Earlier clarification excluding the invited state remains in force.

Clarifications before the contract: Vy chose "Bổ sung khung giờ gửi, giữ cả hai kênh" and then "Lùi về giờ hợp lệ gần nhất". The reminder window uses Vietnam time; a nominal time before the opening moves to the preceding day's window end, and one after the end moves to that day's end. Both boundaries are allowed, and overnight windows are not supported. Both email and account channels remain mandatory. These are Vy's implementation decisions, not a newly posted PO answer. Contract first, then mock, own regressions and UI; keep existing reminders and historical timestamps unchanged. A new PR is for Hằng to review/merge after final-head CI, without self-merge.

### 2026-12-02 · Vy · Place the Superadmin footer at the bottom of a short page
tool: OpenAI Codex (GPT-6). Committed before the follow-up.

> bạn đưa cái này xuống cuối trang giúp mình nhé

Reference: the attached footer screenshot. Keep the footer in normal flow: at the viewport bottom on a short Superadmin screen, after the content on a long screen. Preserve the measured S2 save-bar space. Continue in PR #57 without changing other roles, endpoints or the shared footer component.

### 2026-12-02 · Vy · Package catalogue images and verify the GS-1024 journey
tool: OpenAI Codex (gpt-6.2-sol)

**Việc cần làm:** Sửa ảnh catalogue bị lỗi trên bản build, rồi chạy lại luồng GS-1024 để lấy minh chứng cho tiêu chí 1 của PA#3.



**Đọc trước:** `AGENTS.md`, rubric PA#3, `docs/api/catalogue.md`, cấu hình Vite, nguồn ảnh catalogue và minh chứng `catalogue-proxy.json` ở nhánh `vy/pa3-self-assessment`.



**Nhánh:** Tạo `vy/catalogue-build-assets` từ `origin/main` mới nhất. Giữ các thay đổi local và bản demo ở cổng `5179`. Ghi prompt nguyên văn vào `brief.md` theo mẫu đã chốt và commit trước khi sửa.

1. **Sửa ảnh catalogue.** Đưa ảnh vào `client/dist/` để máy chủ tĩnh phục vụ trực tiếp khi chỉ chuyển tiếp `/api` sang mock. Ưu tiên giữ nguyên URL ảnh. Kiểm bản build bằng máy chủ có SPA fallback và trình duyệt chặn kết nối ngoài localhost. Xác nhận ảnh trang chủ, danh sách gói và chi tiết gói **hiện thật trong trình duyệt** và URL ảnh trả về đúng nội dung ảnh.
2. **Chạy lại GS-1024 từ đầu trên mock riêng.** Dùng nút và link trong app để đi từ Linh gửi yêu cầu → Thảo giải thích trùng ca và đề xuất giờ → Linh đồng ý → Thảo tạo booking → **cọc thất bại rồi thử lại thành công** → nhân viên cập nhật việc và đăng ảnh → Linh chọn ảnh và trả 70% → Admin gắn link cuối → Linh bấm **Nhận ảnh** và booking chuyển sang `Hoàn thành`. Nếu có bước thiếu đường dẫn, ghi rõ màn, thao tác và URL phải mở thủ công. Vẫn kiểm tiếp phần sau và đánh dấu rõ bước điều hướng thủ công trong kết quả.
3. **Kiểm và bàn giao.** Chạy `npm run check`, `npm test` và build. Lưu minh chứng ảnh trước/sau và kết quả từng bước GS-1024 vào `checks/`. Commit phần sửa riêng, AI-LOG cuối. Báo SHA, kết quả và các điểm còn ảnh hưởng tiêu chí 1.

**Giới hạn:** Giữ phạm vi ở ảnh catalogue và kiểm luồng. Dùng dependency hiện có, giữ nguyên rubric, checker và báo cáo tự chấm. **Chỉ commit local, chưa push hoặc mở PR.**

### 2026-12-02 · Vy · Distinguish matching conversations in the Admin inbox
tool: OpenAI Codex (gpt-6.2-sol)

vậy giúp mình thực hiện việc sửa lỗi này: Sau khi Linh đồng ý, hai hội thoại của Linh trong danh sách Admin có cùng tên, gói và trạng thái. Phải mở từng dòng để nhận ra hội thoại đúng, nhưng cả hai đều mở được từ giao diện. Lượt này chưa chạy lại ca đổi/hủy booking và Superadmin.

### 2026-12-02 · Vy · Confirm the Admin inbox row label
tool: OpenAI Codex (gpt-6.2-sol)

oke z thui sửa giúp mình, sửa luôn đi k cần bảo Yến sửa đâu

sửa **cách hiển thị trong danh sách Hội thoại của Admin**. Hiện Thảo thấy hai dòng đều ghi **Nguyễn Thùy Linh · Gói Tốt nghiệp Premium · Đã chốt lịch**, nên phải mở từng dòng mới biết mình đang xem cuộc trò chuyện nào.



Sau khi sửa, những dòng trùng nhau sẽ có thêm một dòng nhỏ ngay bên dưới:

- Hội thoại thứ nhất hiện **Mã hội thoại: `conv-linh-1024`**.
- Hội thoại thứ hai hiện **Mã hội thoại: `conv-linh-pending`**.

Đây là mã có sẵn của từng cuộc trò chuyện. Thảo sẽ thấy ngay trong danh sách, giống mã hiện ở đầu hội thoại khi mở ra.

sửa z nha

### 2026-12-02 · Vy · Verify the PA#3 routing checklist
tool: OpenAI Codex (gpt-6.2-sol)

Làm trên bản build mới nhất, có cả hai bản sửa vừa rồi, với mock riêng:

1. **Kiểm từng route trong `FRONTEND.md`.** Đăng nhập đúng vai trò, dán URL để mở trực tiếp, tải lại, bấm link trong app để sang màn kế tiếp, rồi bấm **Back**. Ghi lại URL và dữ liệu sau mỗi bước. Ví dụ mở `/lich-chup/GS-1020`, đi sang **Chọn ảnh**, rồi Back phải về đúng booking GS-1020.
2. **Kiểm đăng nhập và phân quyền.** Khi chưa đăng nhập, mở `/lich-chup/GS-1020` rồi đăng nhập Linh, app phải đưa về đúng booking. Linh mở `/admin/booking` thì phải thấy màn không có quyền. Kiểm tương tự với các vai trò còn lại, rồi đăng xuất và xác nhận trang bảo vệ yêu cầu đăng nhập lại.
3. **Kiểm route đặc biệt và dữ liệu sau thao tác.** URL lạ phải hiện trang không tìm thấy. Trang thanh toán mở khi chưa có mã phải hiện thông báo rõ. Sau khi gửi tin hoặc tạo booking, dữ liệu mới phải hiện ngay trên màn hình.
4. **Lưu bảng kết quả.** Mỗi dòng ghi **route, vai trò, mở trực tiếp, reload, Back và kết quả**. Nếu phát hiện lỗi, ghi bước tái hiện rồi sửa đúng chỗ đó và chạy lại.

Nếu kiểm đủ và đều đạt, mình có thể nâng điểm nháp lên **10/10 bằng minh chứng kiểm thử**, kể cả khi phần routing hiện tại đã chạy tốt và không cần sửa code.

### 2026-12-02 · Vy · Verify PA#3 data screens and mock modes
tool: OpenAI Codex (gpt-6.2-sol)

hãy giúp mình

dùng bản build mới nhất và mock riêng, rồi kiểm từng màn có dữ liệu:

- **`slow`** — Có trạng thái đang tải, sau đó hiện đúng dữ liệu.
- **`error`** — Có thông báo lỗi và nút **Thử lại**. Khi mock về `normal`, bấm thử lại phải tải được dữ liệu ngay trên màn hiện tại.
- **`empty`** — Danh sách rỗng có thông báo rõ. Trang chi tiết vẫn hiển thị nếu API còn trả đối tượng.
- **Để màn đứng yên** — Đọc log để xem request nào bị gọi lặp dù người dùng không thao tác.

với màn cần đăng nhập, hãy kiểm cả lỗi ở bước xác thực và lỗi ngay trên màn dữ liệu. Kết quả sẽ lưu theo **màn, vai trò, mode và request thực tế** để có căn cứ nâng điểm nháp.

### 2026-12-02 · Vy · Verify main forms and expose the chat field label
tool: OpenAI Codex (gpt-6.2-sol)

**Form · 8/10**Hiện nhãn **“Tin nhắn cho studio”** ngay cạnh ô chat. Sau đó kiểm các form chính với dữ liệu thiếu hoặc sai, lỗi API, việc giữ nội dung sau lỗi và bấm gửi liên tiếp. Riêng upload, thử tệp sai định dạng và quá dung lượng rồi xác nhận trình duyệt chặn trước khi gửi.
tiếp khắc phục lỗi này giúp mình. Nếu cần mình thực hiện tay thì báo

### 2026-12-02 · Vy · Apply Hằng’s review to the customer chat form
tool: OpenAI Codex (GPT-6)

đọc comment cfuar trúc hằng, trúc hằng cho phép sửa rồi, bạn cập nhật theo như những gì mình đã mô tả trước đó nhé

Review reference: https://github.com/NhatVy177/grad-studio/pull/35#issuecomment-7343061833

### 2026-12-02 · Vy · Verify PA#3 responsive open states and rendered HTML
tool: OpenAI Codex (GPT-6)

**Responsive và HTML · 4/5**Kiểm thêm các trạng thái đang mở ở **360/768/1280 px**, nhất là hộp thoại, menu, bộ lọc và tab phụ. Đo tràn ngang, chữ bị cắt, nút 44 px ở mobile, rồi kiểm Tab, focus và W3C trên HTML đã render của màn vừa sửa.
tiếp tục sửa lỗi này giúp mình

### 2026-12-02 · Vy · Approve the keyboard fixes in the public drawer and chat detail
tool: OpenAI Codex (GPT-6)

bạn cứ sửa lỗi luôn đi k cần nhắn Hằng đâu

### 2026-12-02 · Vy · Move misplaced PA#3 AI-LOG entries
tool: OpenAI Codex (GPT-6)

Rà các entry PA#3 nằm dưới heading PA#4/PA#5, chuyển nguyên văn về đúng mục bằng một commit mới. Giữ ngày, SHA và kết quả kiểm gốc.
kiểm tra và thực hiện này giúp mình

### 2026-12-02 · Vy · Publish the combined PA#3 fixes for Hằng's review
tool: OpenAI Codex (GPT-6)

oke làm giúp mình nhé, mở pull request r chờ Hằng merge

### 2026-12-02 · Vy · Audit the PA#3 contract change logs
tool: OpenAI Codex (GPT-6)

Đối chiếu các commit sửa `docs/api/` và `mock/` với mục `## Changes`. Bổ sung dòng còn thiếu nếu tìm thấy, ghi đúng ngày, thay đổi và lý do. Chạy lại checker trên mock mới nếu có thay đổi. Giữ ghi chú về ca strict ảnh nhị phân.
rồi tiếp tục sửa với lỗi này giúp mình

### 2026-12-02 · Vy · Document fresh-mock route examples for PA#3

tool: OpenAI Codex (GPT-6)

> Sửa bảng Routes cho mọi dòng có path mở được trên mock mới: `/lich-chup/GS-1020`, `/thanh-toan-thu/:id` **after G7** (mở sớm thì hiện thông điệp), `/ket-qua-thanh-toan/:id` after G7, `/staff/cong-viec/job-GS-1020-edit`, `/staff/anh-xem-truoc/job-GS-1020-shoot`; xóa dòng `/admin/hoi-thoai` lặp

### 2026-12-02 · Vy · Add the missing authentication SVG gradient offsets

tool: OpenAI Codex (GPT-6)

> Sửa B2 để W3C hết báo lỗi thiếu `offset` trên màn Đăng nhập và Đăng ký.
>
> Tạo nhánh `vy/auth-svg-offset` từ `origin/main`. Ghi brief theo mẫu đã chốt và commit trước khi sửa.
>
> Trong `client/src/components/auth/AuthScene.jsx`, thêm `offset="0"` cho đúng hai thẻ `<stop>` đầu gradient đang thiếu thuộc tính này. Giữ nguyên màu và bố cục.
>
> Chạy `npm run check`, `npm test` và build. Dùng Nu HTML Checker kiểm **HTML đã render** của `/dang-nhap` và `/dang-ky`, xác nhận hai lỗi thiếu `offset` đã hết. Nếu còn lỗi khác thì ghi rõ.
>
> Commit bản sửa riêng, ghi AI-LOG cuối và báo SHA cùng kết quả. Chỉ commit local, chưa push.

### 2026-12-02 · Yến · Fix the remaining W3C reports on the shared select and header menus

tool: Claude Code (Claude Opus 5.5)

> B1: `aria-controls` chỉ đặt khi listbox đã render (`client/src/components/Select.jsx:111`); kiểm Nu trên outerHTML `/admin/hoi-thoai`, `/admin/booking`: hết lỗi aria-controls. B3: chạy checker W3C bản mới cho `details[name]` và `button[role=combobox]`; còn báo thì đổi markup (`StudioHeader.jsx`, `Select.jsx`), 0 lỗi.

Follow-up, after the assistant asked whether to download the newest checker (`vnu.jar` 26.11.28, 32.5 MB, from the `validator/validator` GitHub release):

> Có, tải và chạy

### 2026-12-02 · Yến · Review and merge Vy's PR #59 for plan item A1

tool: Claude Code (Claude Opus 5.5)

> Vy có gửi tôi plan này, Vy đã xong A1, check và duyệt PR liên quan, merge nêu thỏa. Sau đó tiến hành tự động hoàn thành tiếp các phần task của tôi giúp tôi

The plan pasted with this request is Vy's PA#3 hand-in plan; its A1 row is quoted in Vy's entry *Document fresh-mock route examples for PA#3* above. This brief was written after the review and merge, not before.

### 2026-12-02 · Yến · Resolve the PR #61 conflicts with main and move its review to Hằng

tool: Claude Code (Claude Opus 5.5)

> Resolve conflict trên #61, chuyển reviewers sang hằng

### 2026-12-02 · Vy · Link A1 availability validation to the start-time field

tool: OpenAI Codex (GPT-6)

> . Forms**8/10**Ở A1, lỗi API của **Giờ bắt đầu** vẫn hiện trong thông báo chung. Rubric yêu cầu lỗi nằm cạnh và được liên kết với đúng ô. [Minh chứng](https://github.com/NhatVy177/grad-studio/blob/beb78d6/checks/pa3-form-validation/README.md#remaining-issue) &#x20;
> sửa điểm chỗ này giúp mình

### 2026-12-02 · Vy · Fix the A1 start-time API field error

tool: OpenAI Codex (GPT-6)

> **Việc cần làm:** Sửa lỗi API của ô **Giờ bắt đầu** trên màn Hội thoại Admin (A1) để lỗi hiện đúng ô thay vì dồn vào thông báo chung.
>
> Đọc `AGENTS.md`, `Planner.jsx`, `docs/api/availability.md` và `checks/pa3-form-validation/README.md`. Kiểm tra nhánh và PR Yến đang làm theo `FIX-PLAN`. Nếu có thay đổi chồng lên `Planner.jsx` hoặc phần xử lý lỗi A1 thì dừng và báo rõ. Nếu hai phần độc lập, báo Yến phạm vi sửa rồi làm tiếp trên `vy/a1-field-errors`, giữ nguyên thay đổi local. Ghi brief bổ sung theo mẫu đã chốt và commit trước khi sửa.
>
> - Khi `POST /api/availability/check` trả `400` với lỗi `items[n].start`, hiện nguyên thông báo dưới ô **Giờ bắt đầu**, gắn `aria-invalid` và `aria-describedby`, đưa focus về ô sau khi gửi xong và giữ nguyên ngày giờ đã nhập.
> - Lỗi API không gắn được với ô nào vẫn hiện trong thông báo chung. Khi sửa giờ hoặc kiểm tra lại thành công, xóa lỗi cũ. Giữ nguyên lý do trùng lịch và giờ gợi ý.
>
> Dùng mock riêng để kiểm **trước sửa lỗi hiện chung → sau sửa lỗi hiện đúng ô → bấm Kiểm tra lịch lại và thấy kết quả từ API**. Kiểm ở 360/768/1280 px, chạy `npm run check`, `npm test` và build.
>
> Chỉ sửa giao diện A1 và ghi hồ sơ liên quan. Commit bản sửa riêng, AI-LOG cuối, báo SHA và kết quả kiểm. **Chỉ commit local, chưa push hoặc merge.**

### 2026-12-02 — Hằng — Fix the assigned PA3 audit finding and prepare route evidence

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: record the actual session. Source: `../PA-3/pa3-audit/FIX-PLAN.md`, report audited `beb78d6`; preparation main checkpoint `5cb9da9`.

> Tôi giao bạn làm phần của tôi trong FIX-PLAN, không sửa toàn bộ bài nhóm. Đọc FIX-PLAN, REPORT và EVIDENCE cùng AGENTS.md; kiểm branch/SHA/diff hiện tại vì main đã tiến sau bản audit. Tái hiện và sửa B4: tiêu đề booking ở `/staff/anh`, PhotoWorkPage.jsx hiện ghép bookingCode và customerName bằng dấu `·`. Dùng hai dòng: mã booking vẫn là heading, tên khách là dòng phụ có ngữ nghĩa phù hợp, giữ dữ liệu API và link “Mở ảnh booking”. Không thay bằng một dấu phân cách khác, không đổi wording/dữ liệu/logic upload hoặc thiết kế lại trang. Tôi cho phép sửa đúng phần trình bày này của màn staff theo phân công B4, không mở rộng sang phần F8 khác của Vy.
>
> Chỉ sửa PhotoWorkPage.jsx; dùng class hiện có nếu phù hợp, CSS scope hẹp nếu thật sự cần. Không sửa Select/StudioHeader/AuthScene, không làm B1–B3 của Yến/Vy. Không sửa seed/contract hoặc đánh giá mẫu F1 ở mục C. Không cập nhật bảng Routes hay SELF_ASSESSMENT_REPORT.md mà Vy đang gom; không build vào client/dist/, zip hoặc nộp bài (A2/A4 thuộc Vy). Không Git mutation hoặc thêm agent, không đụng process phiên khác. Nếu có thay đổi đang làm của người khác thì giữ nguyên và báo, không ghi đè.
>
> Kiểm hẹp bằng build scratch + preview strictPort/mock riêng: đăng nhập đúng staff, mở `/staff/anh` ở 360 và 1280, xác nhận mã booking/tên khách hiện đủ, heading đúng, không tràn ngang, link mở đúng job được giao. Kiểm thêm 360/font32 nếu dùng CSS mới; không lặp toàn bộ G1–G11 hoặc npm test/contract-check cho thay đổi trình bày này. Chạy npm run check, diff-check và build scratch; ghi đúng bằng chứng thực, không dùng số PASS audit cũ làm lượt mới.
>
> Phần phối hợp A1/A3: chuẩn bị `../PA-3/pa3-audit/HANG-HANDOFF.md` để tôi gửi Vy. Ghi route thuộc F1/F3/F6/F9 và nguồn contract/mock F8 của tôi, đối chiếu route/fixture hiện tại; đưa path cụ thể mở được trên mock sạch, tài khoản và điều kiện trước khi mở, nhất là route cần code/jobId và trạng thái booking. Chỉ xác nhận đã mở route nào nếu thực sự kiểm; phần còn lại ghi đối chiếu code hoặc chưa kiểm. Đưa bằng chứng file/route/SHA và hạn chế của phần tôi để Vy dùng cho A3, không tự chốt điểm cả nhóm hoặc nhận route của người khác là của tôi. Với ví dụ staff trong A1, ghi là phần phối hợp theo FIX-PLAN và nguồn API; Vy vẫn gom bảng cuối. Ghi rõ fix mới cần được merge trước lượt build/đóng gói cuối của Vy.
>
> Thêm entry AI-LOG cho công việc thực tế/tool/model, tham chiếu B4 và brief, code đổi, rejected nếu có, kết quả mới và chưa kiểm. Không sửa lại REPORT/EVIDENCE để biến lỗi lịch sử thành đã đạt; handoff ghi trạng thái sửa mới, pending commit/review. Không gửi tin thay tôi. Bàn giao diff, preview, lệnh stage tách client rồi AI-LOG, để chưa commit cho tôi review; không push/mở PR/merge. Nếu B4 đã được sửa trên checkpoint hiện tại thì xác minh, không tạo diff giả, chỉ báo bằng chứng và làm phần handoff còn cần.

### 2026-12-02 — Hằng — Publish the B4 staff Photos fix and request Vy's review

Member: Nguyễn Thị Trúc Hằng. Intended tool: Claude Code. Model: record the actual session. Branch: hang/pa3-audit-fixes. Code e266e6a, records cefe065.

> Tôi đã commit và muốn bạn tạo PR cho B4 vào main, nhờ Vy review. Tôi cho phép fetch/read GitHub, push thường đúng nhánh hang/pa3-audit-fixes, tạo PR Ready for review hoặc cập nhật PR cùng nhánh nếu đã có, request review tài khoản Vy NhatVy177 (xác minh đúng người trên repo), và đăng một comment tag Vy để bàn giao. Đây là quyền gửi tin riêng cho PR này. Không merge PR, force-push/rebase/reset, đổi nhánh, sửa code hoặc build vào client/dist/. Giữ nguyên client/dist/ untracked và công việc phiên khác.
>
> Trước khi push kiểm branch/status và diff so với origin/main mới: chỉ có fix PhotoWorkPage.jsx cùng brief/AI-LOG của lượt này. Nếu main đã có fix thì báo bằng chứng, không tạo PR rỗng. Nếu có conflict, vẫn mở PR và báo file cần giải, không tự giải hoặc merge nền trong lượt xuất bản. Chạy npm run check và diff-check; không lặp build/browser/npm test vì không có code mới. Nếu check lỗi thì báo đúng lỗi, không nói CI xanh trước khi có kết quả trên HEAD đã push.
>
> Title tiếng Anh: “Show staff photo booking codes and customer names on separate lines”. Body viết cho reviewer: B4 bỏ dấu phân cách trong heading /staff/anh, h2 giữ mã booking và tên khách ở dòng phụ, dùng class cũ, link tới đúng job. Dẫn e266e6a và hồ sơ cefe065, ghi kiểm browser cũ đúng lượt: 360/768/1280, không tràn, link 44px, hai job mở đúng ở 360/1280; 200%, W3C và CI chưa chạy ở lượt sửa thì nói rõ. Kiểm mới lúc xuất bản ghi riêng. Nhắc phải merge trước A2 build/đóng gói của Vy; không dùng Closes #24 hoặc đóng issue không liên quan. Không chèn “created by agent”, chữ ký tự động hoặc Co-Authored-By.
>
> Sau khi PR có URL, request reviewer Vy và đăng một comment tiếng Việt: tag @NhatVy177, nhờ kiểm sửa nhỏ B4 trên /staff/anh, mã booking/tên khách tách dòng, link job giữ nguyên; đề nghị review sớm để Vy build bản nộp sau merge. Không đăng lặp nếu đã có comment cùng nội dung. Nếu quyền request reviewer bị từ chối thì báo rõ và vẫn tag trong comment được phép, không nhận là đã request thành công.
>
> AI-LOG ghi tool/model và việc xuất bản thực tế, PR URL/HEAD, reviewer/comment và trạng thái CI thực. Bạn được stage riêng AI-LOG và commit hồ sơ xuất bản dưới tên tôi sau khi check đạt, rồi push commit hồ sơ đó; không Co-Authored-By, không stage client/dist/. Đối chiếu CI trên HEAD cuối, nếu còn pending thì ghi pending. Kết thúc bằng URL PR/comment, SHA cuối, review request có thành công không, CI/conflict và việc còn chờ; chưa tự merge.

### 2026-12-02 · Vy · Review and merge the B4 staff Photos fix

tool: OpenAI Codex (GPT-6.1-sol)

> kiểm tra pr 64, nếu k có lỗi thì merge nhen

### 2026-12-02 — Yến — Review PR #60

> Hãy review PR60 của Vy, trả lời kết quả review trực tiếp, ghi brief và log trong nhánh yen/pa3-review-records, merge nếu ok

### 2026-12-02 — Yến — Review PR #62

> Hãy review PR62 của Vy, trả lời kết quả review trực tiếp, ghi brief và log trong nhánh yen/pa3-review-records, merge nếu ok

Follow-up during the review:

> resolve conflict ở brief và ai-log

### 2026-12-02 — Hằng — Resolve the PR #63 conflicts and merge it

Member: Nguyễn Thị Trúc Hằng. Tool: Claude Code (Claude Opus 5.5). Given after Hằng's review of PR #63 asked for changes, close to the submission deadline.

> giải conflict cáu 63 và merge luôn đi lẹ lên

## PA#4 — task prompts

<!-- brief:pa4:start -->

### 2026-12-04 01:21 — Vy — Change team rules for PA#4 (review and merge, stacked branches, assistants, AI-LOG conflicts)

Tool: Claude Code (Claude Sonnet 5.5)

> Đổi quy tắc làm việc của nhóm từ PA#4 theo đúng thỏa thuận dưới đây. Làm trong một worktree riêng, nhánh `vy/rules-pa4`, tạo từ `main` mới nhất. Không làm trong thư mục đang có trợ lý khác.
>
> ## Điều kiện bắt đầu (kiểm trước, thiếu thì dừng và hỏi tôi)
> - Hằng và Yến chưa trả lời gì. Đề xuất này sẽ được đưa ra ngay trong PR; hai bạn đồng ý bằng cách trả lời trên PR (một bạn bấm Approve, bạn kia comment "đồng ý"). Đừng ghi "đã đồng ý" ở bất kỳ file nào trước khi hai bạn trả lời.
> - Branch protection của `main` hiện tại: <dán mô tả từ GitHub Settings → Branches: có bật không, đòi mấy approval, admin có được bỏ qua không>.
> - Số liệu PA#3 dùng làm lý do (đã đo, dùng đúng các số này, đừng đo lại khác đi): 60 PR đã merge; thời gian chờ từ mở đến merge trung vị 0,7 giờ, 25% chậm nhất trên 8,1 giờ, 7 PR chờ trên 24 giờ, 4 PR trên 48 giờ; trung vị theo người: Vy 0,2 giờ, Hằng 5,9 giờ, Yến 8,1 giờ; 74 commit chỉ để ghép `main` vào nhánh cho 59 PR; khoảng 40% commit thường đụng `brief.md` hoặc `AI-LOG.md` (439 và 512 trên 1.208).
>
> ## Quy tắc mới
> 1. Mọi PR vào `main` phải được một thành viên khác tác giả duyệt. CI xanh bắt buộc. Merge bằng merge commit, không squash, không rebase.
> 2. Vy review và merge PR của Hằng và Yến. PR của Vy do Hằng hoặc Yến review (người mở PR chọn người review khi mở), Vy merge sau khi được approve. Không ai tự merge PR chưa có người khác duyệt, kể cả PR chỉ đổi tài liệu hay AI-LOG.
> 3. Làm nối tiếp: một nhánh có thể tạo từ nhánh PR chưa merge của đồng đội, tối đa 3 bậc; người làm tiếp cũng là người review phần trước; chỉ mở PR vào `main` sau khi PR trước đã merge; ghép nhánh trước vào bằng merge commit.
> 4. `AI-LOG.md` và `brief.md` dùng `merge=union` trong `.gitattributes`. Tiêu đề entry mới có giờ: `### YYYY-MM-DD HH:MM — name — task`. Chỉ điền dòng `pending` của entry của chính mình. Dọn dòng trùng do union là một commit riêng và không đổi chữ của entry nào.
> 5. Mỗi trợ lý làm trong một git worktree riêng, trên nhánh riêng, dùng port và `DATABASE_URL` riêng. Không bao giờ hai trợ lý trong cùng một thư mục. (Mỗi người trên máy mình có bản clone riêng nên không vi phạm.)
>
> ## Việc cần làm, theo thứ tự, mỗi bước một commit riêng
> Commit dưới tên thật của tác giả (git config user.name). Message là một câu tiếng Anh nói rõ đã đổi gì. Chạy `npm run check` trước mỗi commit.
>
> a. Ghi brief cho việc này vào `brief.md` (heading `### 2026-12-04 — Vy — Change team rules for PA#4 …`, dòng Tool, và prompt này chép nguyên văn). Commit riêng, TRƯỚC khi sửa bất cứ gì khác.
>
> b. Thử union (chưa sửa file quy tắc nào):
>    - Tạo hai nhánh nháp từ `main`, mỗi nhánh thêm một entry giả vào cuối `AI-LOG.md`; một trong hai thêm `.gitattributes` với `AI-LOG.md merge=union` và `brief.md merge=union`.
>    - Ghép từng nhánh vào nhánh thứ ba trên máy, xem có xung đột không, thứ tự hai entry ra sao.
>    - Việc đẩy nhánh nháp lên GitHub và mở PR thử giữa hai nhánh là hành động công khai: hỏi tôi trước khi push; xong thì xóa nhánh nháp và đóng PR thử, báo tôi.
>    - Báo đúng kết quả thật: union có chạy trên máy không; GitHub có áp dụng khi tính xung đột của PR không. Nếu chưa kiểm được thì nói chưa kiểm, đừng suy đoán. Nếu GitHub vẫn báo xung đột ở PR thì DỪNG và hỏi tôi, đừng tự chuyển sang cách khác.
>
> c. Commit `.gitattributes` (hai dòng union ở trên).
>
> d. Commit `AGENTS.md` §7 (câu về pull request, hiện ở dòng "Open a pull request into `main`; another member reviews…"): viết lại theo quy tắc 1, 2, 3, giữ phần "whoever opens the pull request picks the reviewer" và phần merge commit. Không thêm khái niệm "phần nền" hay ngoại lệ tự merge.
>
> e. Commit `AGENTS.md` §8: nêu tiêu đề có giờ, `merge=union`, quy tắc điền `pending` và dọn dòng trùng (quy tắc 4). Nếu mẫu entry ở đầu `AI-LOG.md` và mẫu trong brief ghi tiêu đề cũ thì sửa mẫu đó (chỉ phần mẫu, không đụng entry nào).
>
> f. Commit `AGENTS.md` §9: thay "Never run two assistants on this repository at the same time" bằng quy tắc 5, ghi rõ cách tạo worktree (`git worktree add`), mỗi worktree `npm ci` riêng, một nhánh chỉ checkout ở một worktree.
>
> g. Commit `docs/team/KE-HOACH.md` §6: sửa hai dòng cho khớp AGENTS: dòng "PR phải có một người khác duyệt và CI xanh mới merge" (ghi Vy review và merge PR của Hằng, Yến; PR của Vy do Hằng hoặc Yến review) và dòng "Mỗi người chỉ cho một trợ lý AI sửa repo cùng lúc" (mỗi trợ lý một worktree riêng). Viết tiếng Việt, đúng giọng file.
>
> h. Commit `HARNESS.md`:
>    - §1: thêm một dòng cho mỗi commit đổi `AGENTS.md` ở d, e, f (ngày, commit id thật lấy sau khi commit, thay đổi, lý do). Lý do dùng số liệu PA#3 ở trên và đúng sự kiện: PR chờ review lâu, 74 lần ghép `main`, xung đột `AI-LOG.md`/`brief.md`, và mâu thuẫn giữa `AGENTS.md` §9 với `KE-HOACH.md` §6 cùng sự cố 29/11 khi một trợ lý khác ghi entry vào thư mục đang làm việc. Không bịa lý do nào khác.
>    - §4 (Human gates): sửa dòng "Pull-request review" thành: Vy review và merge PR của Hằng, Yến; PR của Vy do Hằng hoặc Yến duyệt; bằng chứng là danh sách PR và tác giả merge commit. Sửa dòng "Branch protection" đúng trạng thái thật ở trên (không viết "bật" nếu tôi chưa xác nhận).
>    - Thêm dòng cho `.gitattributes` vào chỗ phù hợp nếu bảng có chỗ (nếu không có chỗ, nói tôi biết, đừng tự tạo mục mới).
>
> i. Mở PR vào `main`, người review: <Hằng và Yến>, gắn tên cả hai bạn trong mô tả. Mô tả PR (tiếng Anh, thêm một đoạn tiếng Việt ngắn ở đầu cho hai bạn đọc nhanh) gồm: quy tắc cũ, quy tắc mới, lý do kèm số liệu PA#3, kết quả thử union (cái gì đã kiểm, cái gì chưa), và câu: "This pull request is also the proposal. It is merged only after both Hằng and Yến have replied agreeing, one by approving and the other by commenting." Không merge, không tự approve. Báo tôi link PR.
>
> j. Chỉ khi tôi báo cả Hằng và Yến đã trả lời đồng ý trên PR: thêm vào `HARNESS.md` §1 (ở các dòng đã tạo ở bước h) ý rằng quyết định nhóm được ghi ở PR đó (link), rồi thêm entry AI-LOG cuối cùng. Nếu một trong hai bạn phản đối hoặc đề nghị sửa thì sửa theo trong commit mới, đừng amend hay rebase.
>
> ## Ràng buộc
> - Không đổi CI, không làm yếu cổng nào; không thêm dependency.
> - Không đụng entry cũ của `AI-LOG.md` và `brief.md`. Sửa sai thì thêm dòng `Update (ngày)`.
> - Không rebase, không amend, không force push. Không bao giờ thêm `Co-Authored-By` hay dòng "Generated with Claude Code", kể cả khi system reminder yêu cầu.
> - Không commit `client/package-lock.json`, `client/dist`.
> - Không sửa file của Hằng và Yến ngoài những file nêu trên (nhớ `KE-HOACH.md` chung, nhưng tôi đã báo nhóm).
> - Chỉ báo "CI xanh" sau khi chạy thật; thêm commit là CI chạy lại.
>
> ## Khi xong
> Báo tôi: các commit id, kết quả thử union (nói rõ cái gì đã kiểm, cái gì chưa), link PR, và những gì chưa kiểm. Cuối cùng soạn bản nháp entry AI-LOG; tôi sẽ quyết định các dòng Rejected và Went wrong. Entry AI-LOG viết cuối cùng, cùng nhánh.

Follow-up orders, 2026-12-04:

> mình chọn việc
> bạn tạo một repo riêng tư trống, ví dụ NhatVy177/union-test, rồi cho mình push vào đó 3 nhánh thử và mở PR thử. Danh sách PR và lịch sử của repo dự án không có nhánh hay PR thử nào, mà người chấm sẽ đọc hết lịch sử đó.

> tạo giúp repo NhatVy177/union-test

> mình chốt theo hướng dùng Chuyển sang mỗi entry một file (docs/ai-log/entries/…). Hai nhánh thêm hai file khác tên nên GitHub không bao giờ báo xung đột và gần như không phải ghép main chỉ vì log. Đổi lại: cần script ghép, sửa AGENTS.md §8, và AI-LOG.md ở gốc chỉ được dựng khi nộp
> và note rõ những gì cần làm để tránh lỗi đáng có nhen

<!-- brief:pa4:end -->

## PA#5 — task prompts

<!-- brief:pa5:start -->
<!-- brief:pa5:end -->
