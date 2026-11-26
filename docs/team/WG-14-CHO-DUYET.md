# WG-14 — Kết luận của Vy trước WG-15

Yến đã đối chiếu câu trả lời của Vy với PO 16–31 và kế hoạch §9 trên `main` (`1a3ceb6`). Nhánh `yen/admin-api` nhận các quyết định bằng merge commit `0a0f2ab`. Hai contract có 10 endpoint cho A1–A4. Draft PR #9 chờ Yến xác nhận và Vy duyệt.

## Những điểm đã chốt

| Tình huống | Contract sau khi sửa |
| --- | --- |
| Bắt đầu trên mock mới hoặc mở giao diện | Giữ tên và thứ tự file. Trong `conv-linh-1024`, đề xuất `prop-linh-afternoon` đã được Linh đồng ý, chưa có booking. Thảo tạo GS-1024 đúng một lần ở `bookings-admin.md`. Ví dụ tạo lần hai trả 409. Mở riêng `conv-linh-pending` để thấy nút khóa và lý do. |
| Gói, giá và dữ liệu dùng chung | Đề xuất lưu `packageId`, giá, extras và `headcount` nếu tính theo người. Khi tạo, server lấy đúng đề xuất đang được đồng ý. Booking có `customerName`, `extras`, `price`, `deposit`, `remaining` và ba phân công. A2/A3 đọc `booking.status` trên từng booking và `payments[].type/status` trên từng lần thanh toán. Nhóm chưa có giao dịch chỉ hiện lời giải thích. |
| Giờ cũ vừa bị chiếm | Đề xuất, tạo và đổi giờ đều kiểm người/phòng và giờ mở cửa hiện tại, cho phép ngày quá khứ và trả lý do bằng chữ. Trước khi có booking, Thảo được thay cả đề xuất đã đồng ý. Hội thoại về `Đang tư vấn`, Linh phải đồng ý đề xuất mới. |
| Đổi giờ sau khi đã thu cọc | Nếu booking còn `Chờ cọc 30%` và đã thu cọc, server kiểm lại người/phòng ở giờ mới. Còn trống thì giữ chỗ, chuyển `Đã đặt lịch`, tạo ba việc và nhắc lịch. Ví dụ đổi và hủy dùng GS-1023. Khách không trả lại tiền cọc. |
| Khóa đổi và hủy | Trong thời hạn của một khoản `Chờ thanh toán` (cọc hoặc phần còn lại), cả hai thao tác trả 409 kèm lý do và giờ hết hạn. Việc chụp `Đang làm` hoặc `Hoàn thành` cũng khóa đổi giờ. Gói và giá khóa từ lúc tạo. |
| Việc, nhắc và giao ảnh | Thảo chọn Mai trang điểm, Tuấn chụp và chỉnh ảnh. Khi đổi lịch đã đặt, thay nhắc chưa gửi; giữ lịch sử nhắc đã gửi và thêm nhắc mới. Hủy nhả người/phòng, giữ việc có chữ “Booking đã hủy” và khóa cập nhật. Thảo chỉ gắn link khi đã trả đủ và việc chỉnh ảnh `Hoàn thành`. Ví dụ gắn link dùng GS-1022. |
| Thử các chế độ | Cả hai contract chừa `?mode=` cho bốn chế độ mock. Query nghiệp vụ lạ trả 400. |

## Phụ thuộc còn mở trên main

- **Vy** sẽ dùng cùng đối tượng booking trong `bookings-customer.md`. File này chưa có. `payments.md` chưa có `expiresAt`. Khi Vy thêm trường này, Yến cập nhật ví dụ từng phần tử `payments[]` theo đúng kiểu, giá trị và quy tắc hết hạn của Vy. Khi cọc thành công bị trùng giờ, mock hiện ghi giao dịch đã thu nhưng chưa bật `depositPaid`; phần của Vy và thao tác đổi giờ của Yến phải bảo lưu cùng khoản cọc.
- **Vy** phụ trách `GET /api/availability/resources` (ID, tên và vai trò) và kiểm giờ mở cửa trong availability. Trên main mới có `POST /api/availability/check` và cài đặt giờ mở cửa. Chờ contract danh sách để Hằng nối `staff:mai` với `u-mai`. Contract nhắc lịch của Vy còn chờ cập nhật theo PO 30. Phần tính lại nhắc khi đổi giờ trong `mock/server.mjs` thuộc WG-15.
- **Hằng** xác nhận ID thật của Gói Tốt nghiệp Premium (hai contract đang dùng tạm `pkg-tot-nghiep-premium`), giá kỷ yếu cố định hay theo người, đơn giá và giới hạn `headcount` nếu theo người. Chưa có `catalogue.md`, `conversations-customer.md`, `staff-jobs.md` hay `gallery.md`. Hai phía dùng `conversationId`, `proposalId` và `currentProposal.status`; phía khách trả lời đề xuất. Cần khớp phân công theo tài khoản, trạng thái việc chỉnh ảnh và thao tác Nhận ảnh khi các contract của Hằng có mặt.

## Kiểm tra

Review độc lập ngày **2026-11-26 — Yến — Review the WG-14 contracts before the mock** ghi nhận 39/54 ví dụ đạt và 15 ví dụ Admin trả 404 trước khi sửa. [AI-LOG của lần review](../../AI-LOG.md#2026-11-26--yến--review-the-wg-14-contracts-before-the-mock)

Sau hai commit contract `e62f50b` và `3204b37`, một lần chạy toàn bộ ví dụ trên cùng mock mới cho kết quả **39/58**, đủ **21/21 endpoint** có ví dụ. Có 19 phản hồi 404 do chưa có handler WG-15 (11 booking, 8 hội thoại). Bốn ví dụ thêm kiểm thiếu người chỉnh ảnh, khóa hủy khi đang thanh toán, đề xuất ngoài giờ và thay đề xuất đã đồng ý. Các ví dụ thanh toán đang chạy với GS-1024 có sẵn trong `mock/data/bookings.json`. Kiểm luồng từ lần tạo thật đến thanh toán và nhắc lịch chờ WG-15 thay seed và bổ sung handler. Việc đọc duyệt contract của Yến và Vy đang chờ.

[Contract booking](../api/bookings-admin.md), [contract hội thoại](../api/conversations-admin.md), [quyết định PO](PO-DECISIONS.md) và [phân công §9](KE-HOACH.md).
