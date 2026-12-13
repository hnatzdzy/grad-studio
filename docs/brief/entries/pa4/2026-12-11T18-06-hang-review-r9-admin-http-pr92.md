### 2026-12-11 18:06 — Hằng — Review PR #92 Admin HTTP reminder coverage

## Request and permissions

Tôi giao bạn review PR #92 bằng diff, code, contract/rubric, raw evidence nếu có và log CI đúng SHA. Đọc lời Yến tag tôi để xác định phần cần phối hợp nhận vào #84. Lượt này chỉ review local và soạn phản hồi để tôi duyệt; chưa đăng comment/review, Approve, Request changes, resolve thread, merge local/GitHub, sửa PR/base/Draft hoặc push.

Đọc CODEX.md ở workspace cha, AGENTS.md và context hiện tại trước. CODEX.md đầu file vẫn là snapshot 00:11; trạng thái Git/GitHub thực tế và các cập nhật của tôi trong phiên này được ưu tiên. Không giao lại expiry/focus hoặc review #91 chỉ vì đọc snapshot cũ. Không gọi agent khác.

## Actual starting state and target

- Repo `D:/BaiTapKi1Nam4/Web/Project/grad-studio`, branch `hang/pa4-staff-gallery-api`. Trước commit brief này local HEAD **`93e0ff3bac62c70ed04b801ec80fa7b51a1f5bfb`**, tracked tree/index sạch. Brief phải được commit trước khi giao bạn; kiểm trạng thái thực tế khi bắt đầu.
- Published #84 là `1a01e62873d93edc6ba41e574c43bf34fecf96f9`, OPEN/Draft. Local chỉ thêm AI-LOG review #91 ở `93e0ff3` so với published tree, không có source/test mới. `93e0ff3` chưa được duyệt push. Kiểm lại thay vì mặc định.
- Giữ nguyên `client/dist/` 99 file và 360 PNG untracked của evidence focus được tôi chọn giữ local, không stage hoặc xóa. So per-file hash đầu/cuối cùng thuật toán. Không sửa global Git config, checkout/reset/stash/amend/rebase hoặc tạo worktree. Đọc qua API/Git objects/export tạm nếu cần, không sửa working tree của PR.
- PR: https://github.com/NhatVy177/grad-studio/pull/92 — Add HTTP reminder coverage for Admin cancellation and rescheduling; tác giả `liberosis121`, OPEN/**Draft** khi Codex đọc.
- Head **`d2b300784afcca776de32928e439c11d7c8dc30e`**, branch `yen/r9-admin-http`; base `hang/pa4-staff-gallery-api` tại **`1a01e62873d93edc6ba41e574c43bf34fecf96f9`**.
- Comment Yến tag tôi/Vy: https://github.com/NhatVy177/grad-studio/pull/92#issuecomment-7618289645. Yến nhờ Vy review và tôi phối hợp nhận coverage R9 vào #84. Đây chưa phải quyền tôi cấp cho bạn merge hoặc Approve.
- Ba commit: `a6fc8e2147566cb8b9f596e095da1c124b43a360` (brief), `c614acbe4734c775db82c0b9b3f81ed4fdf34f6e` (test), `d2b3007` (AI-LOG). API compare Codex đọc: ahead 3, behind 0, merge base đúng `1a01e62`. Không áp nhận định “thiếu 51 commit base/không CI cây gộp” của #91 sang #92 khi ancestry khác nhau.
- #91 lúc viết brief vẫn `ff3bdf2` trên base `1a01e62`, chưa tích hợp; tôi đã đồng ý phạm vi chỉ thêm import và thẻ BookingReview vào BookingDetailPage, chưa Approve/merge #91. Không suy #92 đã được kiểm chung với source #91 hoặc tự ghép #91 vào lượt này.

Kiểm lại head/base, commit/file list và toàn bộ comments/reviews/inline threads lúc bắt đầu, có phân trang. Nếu head đổi, đọc phần mới và cập nhật target/report trước kết luận. Nếu xuất hiện yêu cầu mới ngoài R9, ghi riêng phạm vi và owner, không tự mở rộng sửa code.

## Read all three files and dependencies

1. `server/test/R9-reminder-mail.test.js`: delta +126 dòng, gồm hai test mới và helper local; đọc full file để hiểu beforeEach/afterEach, clock, setup, SMTP receiver, MIME decoding và cách chạy CLI thật.
2. `docs/brief/entries/pa4/2026-12-11T17-46-yen-r9-admin-http.md`.
3. `docs/ai-log/entries/pa4/2026-12-11T17-59-yen-r9-admin-http.md`.

Xác minh source/helper/test cũ/contract/seed/dependency/workflow không đổi theo diff thật. Đọc `docs/requires/PA4-rubric-express-back-end.md` phần kiểm SMTP qua hủy/đổi giờ (mục 10b theo PR), R4/R9 và PO30–31, `docs/api/reminders.md`, bookings-admin contract, code scheduler/mail/booking cancel/reschedule liên quan và helpers test hiện có. Không sửa các file đó.

## Questions to resolve with evidence

- **Hủy qua HTTP:** `POST /api/admin/bookings/GS-1024/cancel` có token Thảo, assert 200 và `Đã hủy` trước khi kiểm zero mail. Reminder chưa gửi phải được thay thế; đến hạn cũ không thư. Booking đủ điều kiện độc lập vẫn gửi đúng một thư cho An, chứng minh zero của booking hủy không phải do CLI/SMTP bị tắt. Replay không gửi thêm; GS-1024 không bị ghi gửi nhầm.
- **Đổi giờ qua HTTP:** setup có hai booking không trùng; hành vi dưới test là `PATCH schedule`, không phải SQL/helper thay lịch. Assert success, status và items đúng trước khi kiểm mail. Reminder cũ bị replace, mới tính từ **makeup sớm nhất** (26/10 10:00, không phải shoot 11:00), gửi đúng 25/10 10:00 theo APP_NOW. Kiểm zero ở hạn cũ/trước hạn mới; đúng một thư ở hạn mới, recipient/decoded date/time/room/booking chính xác và không còn nội dung lịch cũ. DB status/sent_at, idempotency và bản ghi đã gửi không đổi sau replay.
- **Độ thật và giới hạn:** lệnh `npm run reminders` thực sự khởi chạy code mail bằng process mới, SMTP receiver test thực sự nhận envelope/data và MIME được decode đúng; không chỉ gọi service giả/mocked transport. Phân biệt SMTP integration với localhost receiver và chứng cứ Mailpit/human delivery: không gọi đây là gửi thư Internet hoặc đã kiểm tay. SQL/helper chỉ chuẩn bị fixture, không thay HTTP action cần chứng minh.
- **Isolation:** per-test seed/clock, `app.app.locals.now` được restore cả khi fail, mailbox/process/socket/DB được đóng đúng; test không gửi nhầm tới host ngoài hoặc nạp private SMTP/gateway từ env. Không đổi giờ máy và không sửa shared helper. Test xanh ngay từ lần đầu là coverage mới, không phải vòng red-first/source fix.
- **Scope:** thêm hai test, không bỏ/nới assertion cũ, skip hay retry-to-green. Raw transcript có được commit không hay chỉ nêu số trong AI-LOG? Phân biệt số tự kiểm qua CI với local 2/2 ×3, nhóm 23/23 và full 682/682 do Yến báo. Không yêu cầu lặp full suite chỉ để biến lời báo thành số bạn tự chạy.
- **Performance:** local 435.728 giây vượt 5 phút và PR ghi rõ giới hạn. Không tự chốt đạt timing target từ CI thường, hoặc sửa test/runner/concurrency để xanh. Không gán 682 tests của #92 cho cây sau ghép #91 chưa được kiểm.

## CI and verification scope

Codex đã đọc run push **`48768809571`** đúng head `d2b3007`: gates SUCCESS; server **682/682**, hai test HTTP mới đều ok; backend FAILURE chỉ bước PA4 strict, `FAIL gallery.md:443`, **13/14 file, 1 failing example**. Metadata đã hoàn tất dù comment Yến lúc Codex đọc còn ghi queued/in progress. Bạn tự đọc log đúng SHA, không nhận đó là test local Codex hoặc bạn đã chạy. Không gán số 174/175 nếu chưa đối chiếu aggregate artifact/log hoặc tổng các resource.

Workflow `pull_request` lọc base main, workflow push chạy trên nhánh; #92 nhắm #84 nên dùng CI push, nhưng head này đã chứa base published. Phân biệt local `93e0ff3` chỉ thêm hồ sơ với source/test CI thực sự đã có. Nếu base/head mới thay đổi, đánh giá lại khả năng áp dụng evidence.

Ưu tiên review đọc source/log; có thể chạy syntax/format/lint cần thiết. Nếu finding cần DB để phân xử, chỉ dùng `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`, tuần tự, kiểm session/process trước reset. **Không copy DATABASE_URL localhost:5432/gradstudio_yen_r9_http_test từ hướng dẫn của Yến sang máy tôi.** Không gateway/SMTP thật. Local SMTP receiver test trên cổng ephemeral được phép, nhưng không sử dụng private merchant/SMTP credentials hoặc in secret. Nếu Docker/DB không sẵn, ghi chưa chạy và tiếp tục các phần đọc độc lập; không tự đổi DB/host hoặc nhận kết quả Yến là bạn tự chạy.

Không cần full server/PA3/PA4/browser rerun nếu không có lý do mới. Không sửa test/source/helper/checker/contract/seed/CI hoặc coi binary đã được miễn. Giữ strict FAIL theo bằng chứng cho tới khi có quyết định thật; PR đang Draft không được tự đổi.

## Handover for my review

Tạo report mới trong checks/ theo clock Asia/Saigon: target/base, file đã đọc, từng yêu cầu Yến, findings có mức độ/file/dòng/trigger/evidence, checks tự chạy so với chỉ đọc, giới hạn và CI URLs. Nêu riêng kết luận nội dung test và trạng thái binary/timing; không dùng blocker của #91 một cách máy móc.

Soạn draft reply tiếng Việt tag **@liberosis121**, cần phối hợp thì thêm **@NhatVy177**, thân thiện/có cảm ơn. Nêu đã review gì, mục nào đạt/còn thiếu, và điều kiện nhận vào #84. **Chưa đăng.** Nếu cần đề nghị tác giả cập nhật comment CI đã cũ thì nói rõ đó là trạng thái mới, không kết luận hồ sơ nói dối từ snapshot lúc CI đang chạy.

Có thể thử `git merge-tree` read-only với local HEAD và đưa danh sách delta/conflict, đề xuất thứ tự/checks cần khi tích hợp; không tạo ref/merge commit hoặc sửa branch. Không tự Approve hoặc merge, reviewer chính Yến đã nhờ là Vy.

Bạn tự ghi Claude AI-LOG thực tế, Request chỉ trỏ brief này và commit chứa brief, đúng ai đã chạy checks. Không viết/dự thảo Codex AI-LOG hoặc sửa root logs. Chạy `npm run check`, kiểm whitespace đúng file hồ sơ (kể cả untracked), giữ byte/hash evidence cũ, 360 PNG local và client/dist/. Bàn giao report/AI-LOG/draft reply, findings, đề xuất nhóm file và English commit messages rồi dừng trước stage, commit, push và mọi thao tác GitHub.
