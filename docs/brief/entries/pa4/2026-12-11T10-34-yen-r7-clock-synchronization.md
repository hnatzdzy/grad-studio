### 2026-12-11 10:34 — Yến — R7 clock synchronization

Tool: OpenAI Codex (gpt-6.1-sol).

Tôi là Yến. Hãy xử lý phản hồi mới của Hằng trên PR #77 về ca `R7 Admin cancel deposit persists expiry after waiting across the gateway deadline`. Làm trên nhánh `yen/bookings-admin`, worktree `D:\Temp\gs-yen-bookings`. Đọc [bình luận của Hằng](https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7608524281) trước khi bắt đầu.

**1. Ghi brief.** Kiểm tra `git status`, fetch và xác nhận head #77. Mốc Hằng kiểm là `c0ce349`, source `8a4602e`, commit test đỏ `60f7b7b`. Cây `5a9d40d` chỉ có trên máy Hằng, nên dùng head đã push của #77 và ghi rõ SHA thực sự kiểm. Tạo entry brief PA4 theo quy ước repo, ghi nguyên văn prompt thực thi này, đúng giờ và model, rồi commit brief riêng trước khi sửa. Giữ lịch sử phiên điều phối ngoài brief và AI-LOG.

**2. Xác minh điểm chập chờn.** Đọc `afterLockWait`, `waitUntilActualTimePasses` và assertion ở `server/test/R7-admin-payment-expiry.test.js:173` tại SHA Hằng nêu. Chạy lặp ca hủy cọc trên Node 22/PostgreSQL riêng. Quan sát lúc request thực sự bị chặn, deadline, `clock_timestamp()` của PostgreSQL và thời gian Node ngay trước khi nhả khóa. Giữ độ chính xác gốc khi đối chiếu timestamp. Ghi rõ lần nào tự tái hiện được, lần nào là kết quả Hằng báo. Ba lượt xanh riêng lẻ chưa giải thích được lần full suite đỏ.

**3. Sửa đúng phạm vi.** Nếu xác nhận điều kiện chờ có thể kết thúc khi PostgreSQL đã qua deadline mà Node chưa tới, tôi đồng ý cho sửa riêng phần đồng bộ thời gian của test đã commit. Giữ khóa cho tới khi **cả hai đồng hồ đã quan sát tới hoặc qua deadline**, dùng điều kiện chờ có timeout và ghi giá trị quan sát được nếu timeout. Giữ bằng chứng request đã chờ khóa từ trước deadline, các assertion HTTP và trạng thái payment lưu trong DB sau khi nhả khóa. Không dùng sleep cố định, retry cả test để lấy kết quả xanh, skip hoặc nới kỳ vọng. Commit phần ổn định test riêng để Vy và Hằng thấy chính xác thay đổi so với `60f7b7b`. Nếu bằng chứng chỉ ra lỗi sản phẩm, tách ca tái hiện và bản sửa source theo quy trình test trước code.

**4. Kiểm sau sửa.** Chạy lặp các ca chờ khóa cho đổi lịch, hủy cọc và hủy khoản 70%, sau đó chạy cả file R7 và full server suite với `--test-concurrency=1`. Ghi số lượt và mọi lần fail. Trên bản sao riêng, kiểm rằng regression sau khi chỉnh bước chờ vẫn bắt được hành vi sai của source trước `8a4602e`. Chạy `npm run check` và các gate liên quan.

**5. Ghi AI-LOG và bàn giao ngay trên #77.** Tạo và commit entry AI-LOG PA4, ghi môi trường, SHA, kết quả trước/sau, giới hạn tái hiện và lý do chỉnh test đã commit. Push thường lên chính #77, giữ Draft, đối chiếu CI của head vừa push. Sau đó **comment trên PR #77, tag `@TrucHang676` và `@NhatVy177`**. Nêu nguyên nhân đã xác minh, **SHA commit giải quyết vấn đề**, head đã push, số lượt chạy, kết quả full suite và link CI. Nhờ Hằng lấy đúng head mới rồi chạy lại full suite trên cây tích hợp của Hằng. Nếu chưa xác minh được nguyên nhân hoặc chưa có bản sửa, báo trung thực SHA đã kiểm, số lượt chạy và dữ liệu còn cần từ Hằng. Gửi lại tôi link bình luận và SHA.

