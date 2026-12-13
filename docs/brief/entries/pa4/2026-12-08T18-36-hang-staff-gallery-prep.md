### 2026-12-08 18:36 — Hằng — Prepare the staff and gallery API

Tool: Claude Code (record the actual model in the AI-LOG).

> Tiếp tục WG-25/WG-27 trên nhánh `hang/pa4-staff-gallery-api`, bắt đầu từ nhánh customer-api đã commit. Lượt này chuẩn bị contract F8/F9 và thêm Multer đã được Vy duyệt; chưa viết test hoặc endpoint trước khi tôi commit các phần chuẩn bị.
>
> Đọc AGENTS.md, kế hoạch §10, PO 34/35, docs/api/staff-jobs.md, gallery.md, payments.md, schema/seed, transitions.js và helper hiện có. Chỉ rà phần cần làm, không khảo sát lại toàn dự án. Các quyết định nghiệp vụ thường lệ tôi được tự chốt rồi thông báo nhóm; đừng tạo vòng xin duyệt cho việc đã có trong PO. Helper/schema chung vẫn do Vy xử lý.
>
> Cập nhật contract thuộc tôi để khớp PO 34: Chụp ảnh và Trang điểm không được chuyển ngược trong lúc còn khoản 70% pending còn hạn; sau khi ghi nhận thanh toán thành công thì khóa ở Hoàn thành; Chỉnh ảnh chỉ bắt đầu sau khi trả 70%; danh sách ảnh khóa theo lựa chọn đã lưu gần nhất khi khoản được ghi nhận thành công. Kiểm tra cả các endpoint chỉnh ảnh chi tiết đã được duyệt trong staff-jobs.md, không bỏ sót khi lập danh sách endpoint. Ghi rõ hết hạn dùng APP_NOW, tiền nhận sau hạn không tính paid theo PO 35. Cập nhật error shape, ví dụ HTTP và Changes cần thiết; không tự đổi payments.md/helper/seed của Vy.
>
> Vy đã đồng ý thêm Multer, yêu cầu commit dependency riêng và kiểm npm ci --ignore-scripts. Thêm dependency vào server/package.json và lock bằng phiên bản phù hợp đã kiểm chứng, rồi chạy npm ci --ignore-scripts. Không thêm gói khác. Không implement upload trong lượt dependency. File dependency tách khỏi contract để tôi commit riêng, ghi phê duyệt của Vy và kết quả cài đặt thật vào AI-LOG; không hỏi lại quyền.
>
> Chuẩn bị bảng endpoint và ca HTTP đỏ cho R5-photo-choice.test.js, R6-steps.test.js, S5-upload.test.js cùng ca resource staff/gallery cần thiết. Dùng helper trạng thái cho phần Nhận ảnh để không chờ thanh toán; ca trả 70% quá sớm phải gọi API thật của Vy và giữ đỏ nếu endpoint chưa có, không skip hoặc giả lập pass. Nếu phát hiện helper thiếu hoặc schema không hỗ trợ, báo lời gọi/tình huống và thay đổi tối thiểu gửi Vy, tiếp tục phần độc lập.
>
> Không sửa code endpoint, UI, mock, test cũ, seed hoặc helper chung. Không tự commit/push hoặc đổi nhánh. Tự tạo file AI-LOG thực tế trong docs/ai-log/entries/pa4/ theo giờ thật, không đưa nháp thay file và không build log root. Chạy npm run check và git diff --check; cuối lượt nêu đúng file cần commit theo nhóm contract, dependency, hồ sơ, và phần còn thiếu. Sau khi commit chuẩn bị, lượt tiếp theo viết test HTTP đỏ trước code.


