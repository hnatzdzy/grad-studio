### 2026-12-06 01:37 — Vy — Repair the PA#3 to PA#4 payment contract transition

Tool: Codex (GPT-6).

User request (Markdown line-break escapes omitted):

> Tiếp tục trên nhánh vy/f7-real-payments, không tạo nhánh/PR mới.
>
> Rà và sửa việc chuyển thanh toán từ PA#3 sang PA#4:
> - PA#3: mock vẫn chạy được luồng thanh toán mô phỏng.
> - PA#4: Express chỉ ghi nhận thanh toán sau khi xác minh VNPay; tuyệt đối không nhận outcome=success không có kiểm chứng.
>
> Đọc rubric, contract và CI trước. Xác định cách kiểm đúng từng milestone, không trộn giả định của mock với gateway thật.
>
> Ưu tiên sửa phần F7 gây ra 22 lỗi contract. Không tự sửa contract/code của Hằng hoặc Yến. Nếu bắt buộc đổi phần dùng chung, trình rõ file, nội dung và lý do để tôi chốt trước.
>
> Không đổi test/seed, bỏ ví dụ hoặc tắt gate chỉ để xanh.
> Viết brief trước khi sửa; thực hiện rồi ghi AI-LOG bằng kết quả thật.
> Chạy lại contract, test server/mock, build và kiểm sandbox.
> Chỉ mở một PR khi các kiểm tra bắt buộc đạt; không tự merge.
>
> Giữ nguyên ví dụ booking mode=error theo quyết định trước, ghi rõ đây là điểm chưa đạt riêng trên Express.

The existing PA#4 standing brief remains applicable. Inspecting the checker confirms it executes every HTTP example without milestone selection, but accepts a separate repository view through `--repo`. Before any shared CI/contract change, prepare an exact proposal and demonstrate it in a temporary view. No shared-file approval is inferred from the request.

- **Update (2026-12-06):** Vy approved the reviewed phase-specific contract/CI diff in this conversation: “Đồng ý áp dụng diff, tiếp tục kiểm tra”. Approved scope: the PA#3 payment overlay, its runner and one CI command, plus docs/api/README.md and HARNESS.md explanations. No teammate contract, existing test, seed, signed Express payment contract or booking mode example may be changed.
