### 2026-12-09 10:42 — Hằng — Review F9 remaining-payment continuation and R6 integration

Tool: Claude Code (record the actual model in the AI-LOG).

> Tôi nhận thêm bàn giao của Vy, nguyên văn:
>
> Hằng ơi, PO 37–39 chủ yếu ảnh hưởng thanh toán của Vy và Admin của Yến. Hằng giúp rà luồng trả 70% ở F9/test tích hợp R6: có khoản còn hạn thì tiếp tục khoản cũ, nhận 409 thì hiện đúng thông báo, không tạo thêm khoản hay đổi cổng để né chặn.
> Logic chống trùng Vy sửa trong phần thanh toán chung. Khoản nhận sau hạn không được coi là đã trả đủ để mở Nhận ảnh. Không phát sinh màn mới hay đổi luật R5/F8 từ ba câu này nhé.
>
> Giữ mục tiêu PA#4 và các việc đã làm. Nhánh `hang/pa4-staff-gallery-api`, HEAD local lúc chuẩn bị brief `46874f7`; hai contract staff-jobs/conversations-customer và hồ sơ lượt 10:18 đang chờ tôi duyệt commit. Không bắt đầu lượt sửa file mới trước khi chúng được commit, không trộn diff đang dở. Không tự commit/merge/push, không dùng thêm agent. Tôi duyệt thì Codex tự stage/commit.
>
> **Lượt này audit và chuẩn bị test, chưa sửa source.** Đọc Git, contract payments/gallery hiện tại và phần mới nhất Vy đã bàn giao nếu đã có trong repo/ref local. PO-DECISIONS local lúc Codex kiểm chỉ tới 36; không tự bịa nội dung riêng của 37/38/39 hoặc ghi đã đồng bộ contract mới. Tin nhắn trên là phạm vi được giao, chưa cho biết exact error code/message/details của chính sách chống trùng mới. Đừng tự gán message cho API của Vy. Nếu chưa có contract chính thức cho một assertion thì ghi thiếu cụ thể, làm phần audit/test độc lập trước; không sửa payment contract/service/helper của Vy.
>
> Codex đã xác nhận các điểm cần rà bằng code local:
> - `ChoosePhotosPage.jsx` gọi `payment.start('remaining')` qua `usePaymentStart` chung.
> - `ChoosePhotosView.jsx` hiện dùng canPayRemaining/draft/saving để bật nút và hiển thị pay.error.message, chưa có nhánh tiếp tục khoản pending.
> - `BookingDetailPage.jsx` đã có link `/thanh-toan-thu/{id}` để tiếp tục khoản pending. `getPayment` trả payment/provider/redirectUrl, route thanh toán có xử lý trạng thái mới nhất.
> - Hook `usePaymentStart` có trạng thái `choosing`/`choice`; F9 container/view chưa render `PaymentProviderDialog`. Ghi nhận gap nối luồng hiện có, không xây dialog hoặc màn mới. Hook/dialog chung thuộc phần F7 của Vy, chỉ gọi API/component có sẵn, không tự sửa ownership của Vy.
> - R6 hiện có ca Nhận ảnh bị chặn với fixture payment thất bại/late, nhưng fixture đó không chứng minh đường HTTP xác minh kết quả tới muộn của cổng. Không ghi là đã test signed late settlement end-to-end.
>
> Lập bảng hành vi F9 theo các trạng thái: remaining pending còn hạn, pending đã hết hạn theo server, failed, paid, và verified late receipt. Khoản còn hạn phải đi tiếp ID/provider cũ qua API/route hiện có, không POST tạo mới, không mở chọn cổng khác. Đừng dùng Date.now của browser hoặc APP_NOW để tự ghi payment thất bại/paid; đọc lại server khi vào tiếp tục hoặc tại deadline. Draft chọn ảnh được giữ; R5 vẫn cho lưu lựa chọn tới khi server ghi nhận paid. Không khóa selection chỉ vì đang pending. Giữ điều kiện backend cho Nhận ảnh; có tiền thực thu muộn không đồng nghĩa remainingPaid.
>
> Với 409, hiện đúng error.message từ API, giữ draft/state hợp lệ, có thể reload dữ liệu server nhưng không tự retry POST hoặc chuyển provider/fallback để né. Kiểm cả double click và phản hồi đến sau chuyển booking/logout. Không tự diễn giải mọi 409 là duplicate: invalid step, đã paid, expired, cancellation phải theo response/contract thực tế. Nếu response có paymentId dùng đúng shape được công bố; không đoán field hay điều hướng sang ID của booking khác.
>
> Chuẩn bị test R6 bằng HTTP và helper test sẵn có của Vy: khoản remaining còn hạn không bị tạo thêm, thử provider khác không né chặn, xử lý lại sau expired/failed theo contract mới, paid không tạo thêm, và signed success tới sau hạn không mở Nhận ảnh dù đã có final link. Snapshot payment rows scoped GS-1020, booking/conversation/selection bất biến khi bị chặn; lateReceipt được ghi theo contract Vy và không tính paid. Không gọi sandbox thật, không sửa shared seed/helper, không mock production success hoặc skip để xanh. Dùng test clock/seam sẵn có để tới hạn; không chờ thực 15 phút và không sửa đồng hồ máy.
>
> Chỉ thêm test mới khi expected đủ căn cứ contract hiện hành của Vy. Nếu policy mới chưa được commit/bàn giao, viết test matrix vào hồ sơ và ghi rõ test nào chờ contract; không viết một assertion status/message tự đặt rồi gọi là yêu cầu PO. Ca nào đã chạy xanh trên code hiện có là coverage bổ sung, không dựng lại lịch sử đỏ. Ca đỏ thật phải ghi đúng nguyên nhân và giữ test trước code; lỗi thuộc payment service thì báo Vy, không tự triển khai thay. Không thay test hiện có để hợp thức hóa hành vi sai.
>
> UI: chuẩn bị checklist hoặc regression harness bằng công cụ sẵn có, không thêm runner/dependency. Cần kiểm network từ F9: có pending còn hạn → không có POST /payments; 409 → không có POST tự thử lại/khác provider; chỉ mở provider dialog khi thật sự tạo attempt mới; nhận ảnh không bật từ late receipt. Chưa sửa UI ở lượt này; cuối lượt đề xuất nhóm file F9 tối thiểu và bước source tiếp theo để tôi review rồi Codex soạn brief triển khai. Nếu cần mở rộng interface component chung của Vy, nêu cụ thể để phối hợp.
>
> Chạy targeted R6 và các test mới thực sự đã viết, `npm run check`/diff check trên DB test đúng 127.0.0.1:55437/gradstudio_test; reset tuần tự, output ngoài repo, không in secrets. Tự ghi AI-LOG thật cuối lượt (model/thời gian từ đồng hồ), phân biệt code review, HTTP test, browser smoke và các phần chưa chạy/chờ Vy. Không nhận F9 hoặc PA#4 xong khi mới có audit. BACKEND.md, PO36, browser nghiệm thu và race selection/payment vẫn còn theo dõi riêng; không mở rộng luật từ tin nhắn này.

Commit preparation:

- Branch: `hang/pa4-staff-gallery-api`.
- The pending contract commit remains: `Make staff and customer conversation examples follow fresh Express state` (only the two contract files).
- The pending records commit may include the existing diagnosis, 10:18 AI-LOG, Update to 09:25 entry, and this brief. Proposed message: `Record fresh-seed contract verification and request the F9 payment review`.
- New R6 test paths will be proposed from actual output and committed separately before any source change that makes a red test pass. Audit/AI-LOG records form a separate commit. No client/dist, secrets, uploads or temporary reports are staged.
