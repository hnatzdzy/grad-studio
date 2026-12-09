### 2026-12-09 12:32 — Hằng — Add red regressions for gallery and staff gateway expiry

Nhánh `hang/pa4-staff-gallery-api`. Contract staff đã commit `0f0b341`, hồ sơ `a1d89bd`, gallery contract `e8f3d68`. Kiểm tra HEAD thực tế sau commit brief này. Tôi giao bạn viết và chạy regression trước khi sửa source. Không triển khai fix, không merge/stage/commit/push; giữ client/dist/ nguyên trạng.

## Lỗi cần tái hiện

`gallery-state.js loadState()` và `paymentDto()` chỉ dùng business now; repository gallery còn chưa đọc gateway deadline. Khi APP_NOW tháng 10 nhưng hạn cổng thật đã qua, direct gallery và khóa staff có thể vẫn xem khoản là pending/live. Payments kiểm tra thêm hạn thật; không được gọi payments/booking read trước assertion rồi nhận nhầm kết quả xanh.

Đọc contract gallery/staff/payment và ma trận trong AI-LOG 12:24. Không audit lại toàn bộ F9. File đề xuất: `server/test/gallery-staff-payment-expiry.test.js`, fixture riêng `server/test/fixtures/gallery-staff-payment-expiry.js` nếu cần. Chỉ thêm test/fixture và AI-LOG mới, không sửa test đã commit, shared helper, seed, source, contract hoặc dependency.

## Thiết kế test

- Dùng HTTP thật, DB test `127.0.0.1:55437/gradstudio_test`, GS-1020 và các demo role đúng quyền. Dùng helper hiện có. Tạo attempt VNPay qua API với test env không gọi sandbox; sau đó fixture SQL tham số hóa, scope đúng booking/payment, đặt metadata hạn cổng về quá khứ để tái hiện. Business now phải vẫn trước hạn. Không giả receipt/paid chỉ bằng UI hoặc response stub. Giữ metadata nhất quán, mô tả rõ trường nào fixture đổi và vì sao.
- Tách test gallery, staff read và PATCH theo từng job shoot/makeup để assertion đầu đỏ không che mất đường mutation. Mỗi ca reset trạng thái độc lập. Không cần ép cả ma trận thành số lượng test cố định.
- Đã qua hạn cổng nhưng chưa tới hạn business: direct GET gallery trả khoản Thất bại, selection không khóa, không mở Nhận ảnh; GET staff hết notice hold/allowedStatuses mở; PATCH từ Hoàn thành về Đang làm thành công. Kiểm DB không ghi lateReceipt hay làm paid, không tự hoàn thành booking/conversation. Với GET, kiểm không thay đổi dữ liệu nghiệp vụ; với PATCH, kiểm đúng job đổi và chỉ side effect contract cho phép.
- Control còn hạn: gallery pending, staff hold đúng message/details deadline, PATCH ngược 409, same-status 200. Nhiều khoản lịch sử: expired/failed không che khoản live; lấy hạn muộn nhất trong các khoản thực sự live, không lấy expired gateway chỉ vì business now còn sớm. Sau khi không còn live thì hết hold.
- Paid trước hạn rồi thời gian trôi: vẫn paid, selection khóa và rule 6 giữ nguyên. Seed/legacy không có real gateway link: vẫn dùng business clock, trước hạn live và tại hạn expired. Không sửa trạng thái paid thành expired.
- Mốc đúng bằng deadline cổng: phải có clock được kiểm soát tại nơi production đọc giờ. Đặt SQL thành CURRENT_TIMESTAMP rồi gửi HTTP sau đó chỉ chứng minh đã quá hạn, không phải bằng nhau. Không viết test so sánh hàm giả độc lập rồi gọi đó là coverage production. Có thể dùng công cụ test clock có sẵn nếu kiểm soát đúng nguồn giờ mà không sửa helper/source. Nếu chưa có điểm inject phù hợp (ví dụ giờ PostgreSQL), ghi rõ ca equality chưa phủ, đề xuất seam tối thiểu cho lượt fix; không sửa source trước commit regression đỏ, không skip test để giả đủ coverage. Hoàn thành các regression HTTP khác trước, không dừng toàn bộ vì điểm này.

## Kiểm tra và hồ sơ

Chạy targeted file mới tuần tự; phân biệt đỏ do assertion nghiệp vụ với lỗi setup. Sau đó chạy staff-jobs, R5, S5 và R6 hiện có tuần tự để kiểm fixture không làm hỏng test cũ. Bốn ca R6 PO37 thiếu guard là baseline đã biết, không sửa expected/skip. Không cần thử merge Vy hoặc full suite trong lượt này. Chạy npm run check và diff check.

Tự ghi entry AI-LOG theo đồng hồ: file thực tế, ca nào chạy tới assertion nào, đỏ/qua vì sao, giới hạn equality nếu có, chưa sửa source. Không ghi mọi test phải đỏ: control xanh là bình thường. Không gửi tin nhóm.

Sau review và Hằng duyệt, Codex stage đúng file để commit:

1. File test mới và fixture thực sự cần: `Test gallery and staff holds against expired gateway deadlines`.
2. AI-LOG mới, có thể cùng brief fix tiếp theo: `Record the gateway expiry regressions before the source fix`.

Chỉ sau commit test đỏ mới giao sửa source. Không dùng request payments để expire row trước gallery/staff, không sửa contract để hợp thức hóa bug.
