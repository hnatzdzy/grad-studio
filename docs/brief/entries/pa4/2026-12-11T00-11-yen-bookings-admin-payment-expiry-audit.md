### 2026-12-11 00:11 — Yến — Bookings Admin payment expiry audit

Tool: OpenAI Codex (GPT-6.1-sol).

Tôi là Yến. Vy đã review lại PR #84 tại `7d945ff` và nhờ tôi rà cách xử lý hạn thanh toán khi Admin **đổi lịch** hoặc **hủy lịch**. Vy chưa kết luận hai endpoint này có lỗi. Hãy audit cả hai luồng, sửa nếu tái hiện được lỗi, rồi bàn giao trực tiếp trên GitHub. [Review của Vy trên #84](https://github.com/NhatVy177/grad-studio/pull/84#pullrequestreview-6284419875)



**1. Xác nhận nhánh và ghi brief trước khi làm.** Làm ở `D:\Temp\gs-yen-bookings`, nhánh `yen/bookings-admin` của #77. Kiểm tra `git status`, giữ các thay đổi local đang có, fetch và đối chiếu head mới nhất của #77 và #84. Mốc Vy đã review là #84 `7d945ff`, đã chứa #77 `7503ebf` và #86 `4d2495d`. Đọc quy ước PA4 của repo. Tạo entry riêng trong `docs/brief/entries/pa4/`, ghi đúng giờ, tên Yến, công cụ/model thực tế và **nguyên văn prompt này**. Commit brief riêng trước khi audit, viết test hoặc sửa source. Chỉ ghi prompt Yến gửi vào phiên thực thi này, giữ lịch sử trao đổi của phiên điều phối ngoài brief và AI-LOG.



**2. Rà cả hai endpoint trên cây tích hợp.** Lần theo từng luồng từ lúc nhận request, chờ khóa booking, đọc payment, xét hạn đến lúc ghi dữ liệu. Trên #77, bắt đầu từ `server/src/repositories/bookings-admin.js` với `gateway_expires_at <= CURRENT_TIMESTAMP` và `server/src/services/bookings-admin.js` với `new Date()`. Đối chiếu với contract, quy tắc thời gian nghiệp vụ và hai helper `paymentExpired` / `gatewayDeadline` trên #84. Xác định thời điểm thực sự được dùng sau khi lấy khóa, liệu SQL và Node có thể kết luận khác nhau về cùng payment, và cách xử lý bản ghi cũ có `gateway_expires_at` rỗng nhưng URL VNPay hợp lệ chứa deadline.



**3. Kiểm bằng HTTP thật và PostgreSQL riêng.** Chạy cho **cả đổi lịch lẫn hủy lịch**. Với mỗi endpoint, kiểm payment còn hạn, đúng tại biên hết hạn, request đến trước hạn nhưng lấy được khóa sau hạn, và bản ghi legacy chỉ có deadline trong URL VNPay. Với ca chờ khóa, dùng transaction riêng giữ khóa booking, xác nhận request đang chờ rồi mới nhả khóa sau deadline. Ghi kết quả mong đợi theo contract, HTTP status/body thực tế và trạng thái booking/payment sau request. Ca bị từ chối phải được kiểm cả việc dữ liệu có bị thay đổi hay không.



**4. Nếu xác nhận lỗi, sửa trên #77.** Đưa phần tích hợp cần thiết từ #84 vào nhánh A theo cách merge commit nhóm đã thống nhất. Theo quy trình review test của Yến, cho thấy test hồi quy đỏ vì đúng lỗi và commit test trước commit sửa source. Giới hạn bản sửa ở Admin bookings, tái sử dụng helper chung khi phù hợp. Giữ nguyên quy tắc dùng thời điểm nhận trước khóa của settlement. Chạy lại các test liên quan, toàn bộ server suite, contract `bookings-admin.md` trên seed mới và các gate theo quy ước repo. Nếu audit cho thấy hành vi đã đúng, kết thúc bằng bằng chứng của từng endpoint và SHA cây đã kiểm.



**5. Ghi AI-LOG và bàn giao.** Tạo entry riêng trong `docs/ai-log/entries/pa4/` cho lượt này, kể cả khi kết quả chỉ là audit. Ghi đúng model, SHA cây đã kiểm, phát hiện, SHA test và bản sửa nếu có, lệnh đã chạy, kết quả thật và phần còn mở. Commit AI-LOG, push thường lên `yen/bookings-admin`, giữ Draft và đối chiếu CI đúng head vừa push. Báo riêng kết quả local và CI.

- **Nếu có bản sửa**, comment trực tiếp trên **PR #77**, tag **@NhatVy177** để review và **@TrucHang676** để ghép lại vào #84. Ghi rõ endpoint nào bị ảnh hưởng, ca tái hiện, **SHA commit đã sửa lỗi**, head đã push, kết quả cho cả đổi và hủy lịch, cùng link CI.
- **Nếu audit xác nhận hành vi đúng**, comment trực tiếp trên **PR #84**, tag **@NhatVy177** để trả lời đúng yêu cầu review. Ghi **SHA cây tích hợp đã kiểm**, kết quả HTTP và trạng thái dữ liệu của từng endpoint, kèm link đến entry AI-LOG trên #77. Nếu còn ca chưa kiểm được, nói rõ ca nào và lý do.

Sau khi đăng, gửi lại tôi **link bình luận GitHub**, SHA đã kiểm, SHA bản sửa nếu có và kết luận ngắn cho từng endpoint.

