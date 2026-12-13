### 2026-12-09 12:44 — Hằng — Fix gateway expiry in gallery reads and staff holds

Nhánh `hang/pa4-staff-gallery-api`. Test đỏ đã commit `ad704ee`, AI-LOG `8048e0f`; kiểm tra HEAD sau commit brief này. Codex đã tự chạy file regression trước commit: 9 test, 3 qua, 6 đỏ đúng assertion nghiệp vụ. Contract gallery `e8f3d68`, staff `0f0b341`. Tôi giao bạn sửa source để regression xanh, không làm lại contract hoặc thay expected.

## Phạm vi và cách sửa

- Hai file dự kiến: `server/src/repositories/gallery.js` và `server/src/services/gallery-state.js`. Nếu cần thêm file Hằng phải giải thích lý do; không mở rộng sang F9 UI, payments service/repository, shared helper, app/context, migration hoặc seed. Không merge nhánh Vy, không stage/commit/push; client/dist/ để nguyên.
- Repository hiện chỉ lấy `expires_at` mà không xét hạn cổng. Đọc metadata hạn cổng và tính hết hạn thật ngay trong truy vấn bằng đồng hồ PostgreSQL, phù hợp phép so sánh `gateway_expires_at <= CURRENT_TIMESTAMP` của payments. Dùng tham số cho mọi giá trị truyền vào. Không cần thêm clock hook toàn app hoặc sửa startTestServer chỉ để fix hai file này.
- Dùng một kết quả xác định expired thống nhất cho live/liveUntil và paymentDto. Pending hết hạn nếu đã đạt điều kiện expiry của payments (business deadline, hoặc gateway deadline khi có). Null gateway deadline giữ luật seed/legacy theo business clock, không coi mọi payment đều có cổng thật. Tại hạn là hết hạn, không dùng so sánh strictly-after.
- Gallery DTO và staff hold cùng thấy khoản expired ngay, không gọi endpoint payments/booking trước. Chỉ các khoản thực sự live được tính vào liveUntil và notice; dữ liệu lịch sử có nhiều pending vẫn phải đúng. Giữ định dạng deadline `+07:00` và message theo contract.
- Ưu tiên tính trạng thái hiệu lực khi đọc, không ghi status hoặc lateReceipt, không thêm payment row. Pending hết hạn hiển thị Thất bại/settledAt theo contract; paid giữ paid và không đổi settledAt cũ. Không dùng hạn đã qua để tự suy ra paid chưa hợp lệ hoặc xóa một settlement hợp lệ.
- Giữ booking lock trước mutation, thứ tự lỗi/auth, no-op, rule 6/7/9, selection và report provenance. Không đổi luật R5/F8, không mở Nhận ảnh vì expired. Chưa thay các contract/tests khác cho qua.

## Bằng chứng và mốc đúng tại hạn

Giữ nguyên test và fixture `ad704ee`; sáu ca đỏ phải xanh và chạy tới assertion cuối, kể cả staff assertions trong ca nhiều khoản. Không sửa metadata fixture để làm xanh.

Ca gateway equality trước đây chưa phủ, không phải lý do bắt buộc đổi helper Vy. Nếu dùng CURRENT_TIMESTAMP trong repository, có thể kiểm mốc này bằng test DB bổ sung gọi repository production trong cùng một transaction: PostgreSQL cố định CURRENT_TIMESTAMP tại transaction start. Đặt gateway deadline bằng CURRENT_TIMESTAMP trong transaction đó, business now còn trước hạn; gọi hàm repository thật bằng cùng PoolClient. Kiểm đúng equality và các mốc trước/sau, null gateway, trạng thái paid ở tầng quyết định thích hợp. Không dùng SQL test tự viết thay hàm production rồi nhận là test implementation. Đây là kiểm tra tầng repository, không gọi nó là HTTP equality.

Đặt test bổ sung trong file riêng nếu cần, không sửa chín regression đã commit. Viết/run test bổ sung trước thay đổi source nếu khả thi và ghi baseline thật; kết quả đỏ do thiếu field/API nội bộ phải ghi đúng, không gọi đó là bằng chứng HTTP cũ. Test bổ sung chưa có commit đỏ riêng nên không dựng lịch sử rằng nó đã commit trước source. Khi bàn giao, tách nhóm test bổ sung khỏi nhóm source để Codex review/commit riêng. Nếu có vướng kỹ thuật thực sự, nêu cụ thể; không âm thầm bỏ coverage hoặc tạo helper production chỉ cho test.

## Kiểm tra và bàn giao

- DB chỉ `127.0.0.1:55437/gradstudio_test`; chạy tuần tự, không cổng thật, không chờ hết hạn thật.
- Chạy regression mới 9 ca và test bổ sung nếu có; staff-jobs, R5, S5 và ba file R6. Bốn PO37 thiếu guard là baseline, không skip/sửa.
- Chạy full server suite một lần sau fix để kiểm ảnh hưởng hàm state dùng chung; báo tổng thật và từng failure. Chạy npm run check, diff check. Không tự gọi browser smoke hay contract runner là đã xanh nếu chưa chạy.
- Tự ghi AI-LOG mới với nguồn request, file, cách dùng đồng hồ, kết quả trước/sau, assertion cuối đã chạy, phần chưa phủ. Đính chính đề xuất seam trong log 12:39 chỉ bằng Update nếu cần; không viết lại lịch sử. Không tự sửa BACKEND hoặc giao diện trong lượt fix này.

Commit dự kiến sau Codex review và Hằng duyệt:

1. Test bổ sung equality nếu có: `Test gateway expiry boundaries in the gallery repository`.
2. Hai source file: `Expire gateway attempts consistently in gallery and staff reads`.
3. AI-LOG mới và Update log cũ nếu có: `Record the gallery and staff gateway expiry fix`.

Không tự commit, push hay merge. F9 UI, hook 409 của Vy, PO36 và nghiệm thu vẫn là việc riêng chưa hoàn tất.
