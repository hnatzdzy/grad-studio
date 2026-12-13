### 2026-12-08 15:38 — Hằng — Implement the public catalogue API

Tool: Claude Code (model to be recorded when the task is performed).

> Triển khai F1 trên nhánh `hang/pa4-customer-api`, làm xanh 15 test HTTP trong `server/test/catalogue.test.js`. Trước khi sửa code, xác nhận file test đã được commit; đọc mã commit từ Git để ghi vào AI-LOG. Không sửa test để xanh. Contract chuẩn là `docs/api/catalogue.md` đã có trước test.
>
> Làm hai endpoint GET /api/catalogue và GET /api/catalogue/packages/{packageId}, theo cấu trúc routes → controllers → services → repositories. Chỉ thêm bộ file catalogue và import/đăng ký router tương ứng trong routes/index.js. Dữ liệu đọc từ PostgreSQL qua truy vấn có tham số; không đọc JSON seed hoặc hard-code dữ liệu trả về. Tính fromPrice từ giá gói hiện tại, bảo toàn thứ tự service/package/extra và các shape của contract; chi tiết chỉ lấy review của đúng service. Không lộ metadata nội bộ, không thêm dependency. API công khai bỏ qua Authorization kể cả sai/hết hạn; mode của mock không làm thay đổi dữ liệu Express.
>
> Theo contract cho status, error shape, message và trường public; không chỉ trả đủ các fixture để qua test. Không đổi contract hoặc thêm quy tắc validation chưa được định nghĩa. Nếu gặp mâu thuẫn thật sự giữa contract và rubric thì nêu cụ thể, không tự sửa contract/test/seed cho qua. Không làm PO 36, không sửa UI, mock, helper chung, auth hoặc phần của Vy/Yến.
>
> Kiểm tra: chạy riêng 15 test catalogue trước; sau khi xanh chạy npm test của server một lần để kiểm hồi quy, npm run check ở root và git diff --check. Kiểm git diff từ commit test đỏ đối với server/test để chứng minh test giữ nguyên. Dùng CSDL test riêng đã cấu hình, không chạy test trên DB demo. Không in secrets.
>
> Smoke các trang F1 hiện có với Express nếu môi trường browser sẵn sàng: danh mục, chi tiết gói, gói không tồn tại và ảnh catalogue. Không để frontend chạy trên CSDL mà suite đang reset; chạy tuần tự hoặc dùng DB demo riêng. Nếu không thể smoke, ghi rõ bước chưa thử; không nhận F1 đã nghiệm thu UI chỉ vì test API xanh. Không tự sửa giao diện hoặc mở rộng scope khi smoke phát hiện vấn đề; báo nguyên nhân và hướng sửa tối thiểu.
>
> Tự tạo file AI-LOG của lượt này trong docs/ai-log/entries/pa4/ bằng giờ thật, ghi mã commit test, kết quả thực tế, lỗi đã sửa và phần chưa kiểm; không chỉ đưa nháp trong chat. Không dựng lại AI-LOG.md/brief.md ở root. Không tự commit/push. Cuối lượt nêu file thay đổi, check đã chạy, giới hạn còn lại và lệnh stage theo nhóm: code endpoint riêng, hồ sơ riêng. Không stage client/dist/ hoặc .env.
