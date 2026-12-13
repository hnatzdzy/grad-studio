### 2026-12-09 11:04 — Hằng — Review the F9 audit and clarify the gallery payment contract

Tôi đã review audit 10:58 và hai file test mới trên HEAD `11823d6`, nhánh `hang/pa4-staff-gallery-api`. Bạn làm phần chỉnh nhỏ và contract dưới đây; chưa sửa source, helper, seed hay mock, chưa merge/commit/push. Giữ nguyên `client/dist/`.

## Chốt hướng F9

- Giữ `canPayRemaining` là điều kiện nghiệp vụ để trả phần còn lại (booking, cọc, shoot, lựa chọn đã lưu, chưa trả đủ). Nó không bảo đảm POST tạo khoản mới được nhận khi đang có khoản live. Giữ giá trị hiện tại và R5/F8; sửa mô tả field và câu khẳng định giống toàn bộ điều kiện POST trong gallery.md.
- Xóa khẳng định payments cho tạo thêm khi pending đối với Express. PO37: dùng khoản live từ server để hiện “Tiếp tục thanh toán”, đến `/thanh-toan-thu/{id}` để đọc lại trạng thái và cổng gốc. Không POST mới, không chọn cổng khác. Không dùng đồng hồ trình duyệt để tự coi khoản đã hết hạn; không khóa selection vì pending.
- Khi POST bị 409, hiện nguyên `error.message` và cung cấp đường tiếp tục nếu đúng lỗi PO37 với details theo contract; không tự đổi trang làm mất thông báo/draft, không retry POST. Đây là quyết định cho F9 theo lời Vy đã chuyển, không cần hỏi lại Hằng chọn phương án nào.
- Hook trên snapshot nhánh Vy đang tự navigate với 409 có paymentId/expiresAt. Hai file F9 không thể tự hiển thị lỗi đã bị hook nuốt. Ghi rõ phụ thuộc này và soạn đoạn đề nghị Vy hỗ trợ lựa chọn xử lý conflict ở caller (giữ hành vi các màn khác), trả error cho F9. Không tự sửa/copy hook hay gửi tin cho Vy.
- Chọn dùng GET booking customer đã có để cấp dữ liệu thật cho PaymentProviderDialog hiện hữu; không mở rộng gallery DTO, không đổi dialog hoặc thêm màn. Lượt source sau phải có loading/error/Retry, hủy request khi đổi route/session và tránh request trùng. Điều chỉnh checklist audit: ngoài GET providers còn có GET booking cho dữ liệu dialog, tùy thời điểm tải; điều cần cấm trước chọn cổng là POST payment.

## Việc trong lượt này

1. Hai test mới chưa commit: trong ca late receipt của `R6-remaining-payment.test.js`, bỏ việc quay `now = START` sau khi đã tới deadline. Tạo attempt mới tại deadline hoặc sau đó; xác minh vẫn 201. Trong `R6-PO37-remaining-checkout.test.js`, kiểm tra HH:MM thực sự khớp `payment.expiresAt` theo giờ Việt Nam, không chỉ regex hai chữ số. Dùng formatter độc lập trong test, không gọi helper production để sinh expected. Không sửa test cũ.
2. Sửa riêng `docs/api/gallery.md` theo quyết định trên; bổ sung Changes và nguồn contract payment `eb6aa4d` chưa được merge. Rà đoạn clock: deadline cổng được lưu theo receipt/gateway clock của payments, không khẳng định mọi deadline Express theo APP_NOW. Không đổi API chỉ để khớp ví dụ. Nếu thêm ví dụ pending/resume, đặt đúng marker PA4 và thứ tự fresh seed; giữ snapshot PA3.
3. Audit là hồ sơ lịch sử: bổ sung mục follow-up với quyết định và giới hạn mới, không biến các check cũ thành check đã chạy sau sửa. AI-LOG 10:58 chỉ append Update nếu cần; tự ghi entry AI-LOG mới thực tế, chỉ rõ ai review và ai sửa.

## Kiểm tra và commit đề xuất

Chạy tuần tự ba file R6 trên đúng DB test `127.0.0.1:55437/gradstudio_test`; không gọi gateway thật. Bốn test PO37 vẫn phải đỏ vì nhánh chưa có guard; không skip hoặc đổi expected. Chạy `npm run check`, diff check và test contract-targets/checksum PA3. Không cần lặp thử merge-tree nếu chỉ sửa mô tả; nếu chạy thêm phải ghi đúng snapshot và kết quả.

Giữ nhánh hiện tại. Codex sẽ review và stage sau khi Hằng duyệt; bạn không tự commit:

1. Hai test R6 mới: `Test R6 remaining payment attempts, late receipts and PO37 live checkout refusal`.
2. Chỉ `docs/api/gallery.md`: `Clarify remaining payment eligibility and resuming live checkouts`.
3. Audit, AI-LOG liên quan và brief review này: `Record the F9 payment review and checkout integration decisions`.

Contract PO37 đã tồn tại trong commit của Vy và test ghi rõ dependency; giữ test đỏ trên nhánh tích hợp là có chủ đích. Không đưa PR vào main trước khi dependency và các check liên quan xanh. Merge nhánh Vy là thao tác riêng cần Hằng duyệt sau review, chưa được thực hiện trong brief này. Chưa giao sửa source F9 đến khi contract được commit và interface xử lý 409 của Vy được xác minh.
