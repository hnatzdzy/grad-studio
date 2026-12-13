### 2026-12-08 18:19 — Hằng — Implement the customer conversation API

Tool: Claude Code (model to be recorded when the task is performed).

> Làm phần F3/F6 đã xác định trên nhánh hang/pa4-customer-api để 30 test trong server/test/conversations-customer.test.js xanh. Trước khi sửa source, xác nhận test đỏ đã commit và ghi mã commit thật. Giữ nguyên test; không sửa contract, seed, helper chung hoặc test khác để qua.
>
> Triển khai bốn endpoint theo docs/api/conversations-customer.md: GET danh sách, GET chi tiết, POST messages và POST proposal-answers. Dùng bộ routes/controllers/services/repositories/conversations-customer.js, thêm import và đăng ký router trong routes/index.js. Nếu cần validator hoặc mapper riêng cho resource thì đặt trong cấu trúc hiện có, không thêm dependency.
>
> Đọc dữ liệu từ PostgreSQL, tham số hóa dữ liệu đầu vào trong SQL. Middleware xác thực JWT và vai trò customer; kiểm quyền sở hữu trước khi trả dữ liệu hoặc ghi. Validation, shape, thời gian +07:00, thứ tự hội thoại/tin nhắn và thông báo lỗi bám contract, không chỉ khớp fixture. Ngày giờ phải tồn tại thực tế, không để Date tự chuẩn hóa ngày sai. Dùng now từ app, không lấy đồng hồ máy thay APP_NOW.
>
> Gửi tin và định tuyến phải trong giao dịch: hội thoại Hoàn thành không nhận tin mới; yêu cầu mới từ booking đi đúng hội thoại mở; tránh hai request đồng thời tạo hai hội thoại mở cho cùng khách. Chọn khóa ổn định khi chưa có hội thoại để khóa, trong repository thuộc phần của tôi; giữ thứ tự khóa nhất quán và nêu cách làm khi báo cáo. Request bị từ chối không để lại thay đổi từng phần. Trả lời đề xuất phải gọi answerProposal của Vy thay vì viết lại logic của nó, truyền cùng transaction client khi cần để ghi và đọc detail nhất quán.
>
> PO 36 còn thiếu contract/helper đồng bộ: không tự thêm invalidated vào schema hoặc sửa helper của Vy. Không coi việc 30 test xanh là đã hoàn thành PO 36. Làm các endpoint hiện có, ghi rõ đường bookingRequest đổi yêu cầu chưa thực thi PO 36 để bổ sung tiếp; không tự biến hành vi tạm thành quyết định nghiệp vụ, không thêm assertion đóng băng nó. Nếu helper mới đã có trong nhánh thì đối chiếu commit và báo tác động trước khi tích hợp ngoài phạm vi này. Không tự hỏi lại các lựa chọn tôi đã chốt, chỉ nêu phụ thuộc kỹ thuật còn thiếu.
>
> Kiểm tra: chạy riêng 30 test, khi xanh chạy toàn bộ suite server một lần, npm run check và git diff --check. So git diff từ commit test đỏ đối với server/test để chứng minh test không đổi. Dùng CSDL test riêng hiện có, không dùng DB demo. Không in secrets. Nếu test sai thật hoặc shared helper thiếu khả năng cần thiết thì nêu ca cụ thể, không sửa cho qua; tiếp tục phần độc lập.
>
> Smoke qua HTTP các luồng chính bằng API thật và tài khoản demo. Browser nếu có thì thử chat, gửi yêu cầu, đồng ý/từ chối giờ; không đổi UI trong lượt này. Nếu chỉ thử HTTP thì ghi đúng, không gọi đó là nghiệm thu giao diện. Không chạy demo trên CSDL đang bị test reset. Không để vấn đề browser làm chậm phần endpoint đã kiểm được.
>
> Tự tạo file AI-LOG trong docs/ai-log/entries/pa4/ bằng giờ thật, ghi commit test, lỗi gặp, check thực tế và PO 36/UI còn thiếu. Không dựng lại log root. Không tự commit/push, không stage .env hoặc client/dist/. Cuối lượt đưa file đổi và lệnh commit: code endpoint riêng, hồ sơ riêng.
