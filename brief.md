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

