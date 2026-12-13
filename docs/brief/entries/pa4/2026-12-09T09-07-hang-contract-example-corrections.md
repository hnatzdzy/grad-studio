### 2026-12-09 09:07 — Hằng — Correct catalogue and gallery contract examples

Tool: Claude Code (record the actual model in the AI-LOG).

> Tôi tiếp tục nhánh `hang/pa4-staff-gallery-api` sau lượt tích hợp PR #80. Chỉ bắt đầu khi merge và hai sửa test S4/R6 đã được tôi duyệt và Codex commit xong; kiểm tra hash thật, không tự commit/merge/push. Không giao lại endpoint đã làm. Baseline JSON `%TEMP%/pa4-contract/full.json` mà Codex đã đọc: PA4 6/14 file qua; không được ghi toàn PA4 xong vì server tests xanh.
>
> Lượt này sửa tài liệu của tôi trước, chưa sửa source/mock/test/seed/helper/runner. File cho phép: `docs/api/catalogue.md`, `docs/api/gallery.md`; thêm AI-LOG entry riêng và một bản ghi chẩn đoán theo các quy tắc dưới đây. Không sửa `docs/api/mock/pa3/` hoặc checksum manifest, checker gốc, CI, dependency hay API của Vy/Yến.
>
> `catalogue.md`: hai ví dụ `?mode=empty` là mock-only, không phải hành vi Express. Dùng cơ chế marker `contract:pa3` đã có của nhánh Vy để xác định đúng scope của từng cặp request/response này. Giữ nguyên các ví dụ bình thường chạy trên Express, không đổi semantics API hoặc thêm mock mode vào server. Kiểm tra quy tắc marker bằng `checks/contract-view.mjs`, bảo đảm không loại nhầm văn bản hoặc mất coverage hai endpoint catalogue. Snapshot PA3 đã bảo tồn vẫn giữ nguyên. Thêm Changes ngày thật, giải thích phân biệt target thay vì nói sửa API.
>
> `gallery.md`: thay literal `Authorization: Bearer token-u-linh` ở ví dụ lưu selection bằng `Authorization: Bearer {{token:linh}}`. Đọc cặp response và thứ tự trước nó để kiểm lại state, note/version thực sự chạy được; không tự đổi expected hoặc bỏ assertion khác nếu phát sinh mismatch. Ghi Changes riêng cho sửa ví dụ token.
>
> Giữ ví dụ GET preview trả JPEG thật và giữ endpoint trong coverage. Codex đã đọc checker gốc: nó luôn đọc response bằng text; có body expected thì parse JSON, không có body thì strict coi bytes thật là mismatch. Vì vậy không thêm JSON `…` làm body ảnh, không đổi API trả JSON/ảnh rỗng, không xóa ví dụ hoặc sửa runner để che ca đỏ trong lượt tài liệu này. Xác minh bằng HTTP riêng status, Content-Type, magic bytes, quyền sở hữu và header nosniff; ghi đây là supplemental binary verification, không gọi là checker pass. Đề xuất cách xử lý runner/checker cho Vy bằng bản ghi kỹ thuật, chưa triển khai khi chưa chốt phạm vi.
>
> Các lỗi `staff-jobs.md` và `conversations-customer.md` cần một bản ghi chẩn đoán ngắn trong `checks/`, chưa sửa các file contract đó trong lượt này. Với từng nhóm ví dụ lỗi, ghi trạng thái seed đầu file, chuỗi request phụ thuộc, endpoint nào chưa có, và phương án ví dụ PA4 dùng state sẵn có hoặc prerequisite API thật. Giữ các tình huống nghiệp vụ quan trọng (PO34 hold/expiry/paid, PO26, report provenance), không chỉ chuyển hàng loạt sang PA3 hoặc bỏ ca để số xanh đẹp. Không sửa seed/helper để giả vờ endpoint phụ thuộc đã tồn tại. Phân biệt ca có thể chuyển sang GS-1020/GS-1022 sẵn trong seed với ca cần thanh toán ký thật ở test hoặc endpoint của Yến. Thay đổi contract tiếp phải được commit trước code gọi nó.
>
> Chạy tuần tự: catalogue và gallery `--only` bằng runner PA4 với DB test đúng `127.0.0.1:55437/gradstudio_test`, cấu hình gateway test theo CI, output vào thư mục tạm ngoài repo; không in secret/khóa test và không gọi sandbox thật. So số ví dụ trước/sau, giải thích mỗi ca bị phân scope. Gallery vẫn có thể còn fail binary đã nêu; giữ bằng chứng response. Sau đó full PA4 runner để có baseline mới và phân loại owners, không dừng ở targeted xanh. Chạy kiểm marker, PA3 snapshot/mock trên process mới port riêng, `npm run check`, `git diff --check`; không chạy đồng thời hai runner reset cùng DB. Không rebuild root AI-LOG/brief hoặc đụng client/dist.
>
> Nếu có lỗi mới ngoài scope thì dừng phần sửa liên quan và báo request/expected/actual cụ thể, vẫn hoàn thành phần độc lập. Tự ghi AI-LOG thực tế: tool/model thật, file đổi, check tự chạy, phần chưa chạy/bị chặn, giới hạn binary và dependencies còn đỏ; không rewrite entry cũ. Trong entry tích hợp 20:37, nếu cần làm rõ ai khởi tạo merge thì thêm Update: Codex khởi tạo theo phê duyệt của tôi, không ghi Claude đã làm bước Git đó.

Commit preparation (after Hằng approves):

- Branch: `hang/pa4-staff-gallery-api`.
- This brief may share the integration records commit with the existing 20:37 AI-LOG, after the merge and the separate S4/R6 correction commits.
- Proposed records message: `Record the PR 80 integration and request contract example corrections`.
- Next turn's two contract files form a separate contract commit: `Clarify catalogue mock examples and correct the gallery token`.
- The diagnostic and new AI-LOG form a later records commit; Codex will propose exact file paths from the actual output. Do not stage source or generated reports with either commit.
