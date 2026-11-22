# brief.md — what we actually gave the assistant

The PA#2 brief is in the history (`git show 3c17687:brief.md`); this file replaces it for PA#3.

This file holds the prompts we gave our assistants, **in the order we gave them**, pasted before the work they started. It is not a summary written afterwards. The standing constraints live in `AGENTS.md`; each section below adds what a milestone or task needed on top of them.

---

## PA#3 — standing brief (paste before the first line of React code)

> Status: draft written 2026-11-18. Finalise and paste into the assistant before the first React commit (sprint 1), then record the date here.

You are helping a three-person team build the front end of GradStudio for PA#3. Read `AGENTS.md` first; everything in it applies.

**What to build.** The whole main flow G1–G11 for four roles, as a React app made with Vite in `client/`, with `react-router`. Every screen's data comes from the API described in `docs/api/`, served during PA#3 by `mock/server.mjs` on port 3001 (`PORT`; Vite forwards `/api` to it in both `server.proxy` and `preview.proxy`). In PA#4 the same contract will be served by Express on the same port, so the front end must not depend on anything mock-specific.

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
