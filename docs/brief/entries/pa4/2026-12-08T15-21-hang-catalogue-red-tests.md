### 2026-12-08 15:21 — Hằng — Write failing HTTP tests for the catalogue API

Tool: Claude Code (model to be recorded when the task is performed).

> Tiếp tục WG-26 trên `hang/pa4-customer-api`: viết test HTTP đỏ cho F1 trước khi triển khai endpoint. Catalogue độc lập với PO 36 nên không chờ Vy/Yến. Contract chuẩn là `docs/api/catalogue.md`; đọc schema/seed và helper test hiện có, dùng PostgreSQL 17 test đã chuẩn bị.
>
> Tạo `server/test/catalogue.test.js`, gọi app thật qua HTTP với helper có sẵn, mở server một lần mỗi file. Kiểm tra:
>
> - GET /api/catalogue công khai, không cần token; Authorization sai/hết hạn vẫn không che catalogue theo contract. Kiểm tra shape, thứ tự dữ liệu, giá fixed/perPerson, giới hạn số người, fromPrice và các danh sách phục vụ UI.
> - GET /api/catalogue/packages/{packageId}: ba gói seed trả dữ liệu đúng, gồm serviceName, samplePhotos, extras và reviews đúng service; mã không tồn tại trả 404 với đúng error shape/message. Theo đúng tên trường trong contract, không suy đoán từ brief này.
> - API đọc CSDL thật: thay đổi một giá trong CSDL test bằng truy vấn có tham số, rồi đọc HTTP để chứng minh giá và fromPrice phản ánh dữ liệu mới; khôi phục trạng thái bằng seed trong setup test, không sửa file seed.
> - Không lộ trường nội bộ như includesMakeup nếu contract không công khai nó. Phân biệt chế độ mock với Express: `?mode=empty` ở server thật được bỏ qua theo contract, không ép Express giả lập mock.
>
> Không tự đặt thêm quy tắc 400 cho query/body/path chưa được contract xác định. Nếu thấy khoảng trống cần sửa contract trước để đáp ứng rubric, báo cụ thể trước khi viết assertion dựa trên quy tắc mới. Ca lỗi không được coi là bằng chứng tốt nếu chỉ qua vì endpoint chưa tồn tại: kiểm tra cả request thành công và error body của resource.
>
> Chạy riêng file mới với Node test, nạp server/.env như npm test, và dùng CSDL test đã xác nhận. Báo từng nhóm thất bại vì route chưa có hoặc behavior thiếu, không gọi lỗi setup/import/kết nối là test đỏ nghiệp vụ. Baseline 149/149 đã chạy ở lượt trước, không cần chạy lại toàn bộ suite chỉ để thấy endpoint mới chưa có.
>
> Chỉ viết test, không tạo endpoint/stub, không sửa source, helper chung, contract, seed, mock hoặc UI để test xanh. Không thêm dependency. Dừng để tôi commit test đỏ trước khi giao code. Không tự commit/push. Tự ghi file AI-LOG của lượt này trong docs/ai-log/entries/pa4/ bằng giờ thật; ghi số test và nguyên nhân fail thực tế, không chỉ đưa nháp trong chat, không dựng lại log ở root. Cuối lượt nêu file thay đổi, lệnh đã chạy, kết quả, lệnh stage và commit message tiếng Anh.
