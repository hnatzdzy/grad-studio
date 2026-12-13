### 2026-12-12 22:41 — Vy — Temporary PA#4 merge exception

Tool: OpenAI Codex, GPT-6

> Tạo nhánh vy/pa4-ci-exception từ main mới nhất.
>
> Đọc AGENTS.md, kế hoạch §10, rubric PA#4, PA#5,
> HARNESS.md, BACKEND.md và các comment mới nhất trên #84.
>
> Đọc bản đánh giá của Hằng tại commit 7830527e,
> đặc biệt phần 7, 9A và 10.
>
> Cả Vy, Hằng và Yến đã đồng ý phương án 1.
> Đối chiếu lại các comment xác nhận trên #84.
>
> Thực hiện cập nhật hồ sơ quyết định ngoại lệ tạm thời
> cho quy định CI xanh trong AGENTS.md §7.
>
> Quy định đã chốt:
> - Giữ nguyên checker gốc, strict-values, runner, workflow.
> - Backend CI còn FAIL phải ghi nhận đúng thực tế.
> - Ngoại lệ chỉ áp dụng khi xét merge.
> - JPEG tại GET /api/previews/ph-GS-1020-001.
> - ICS xét riêng khi có PR, SHA và bằng chứng tương ứng.
> - Chỉ chấp nhận lỗi “the example shows no body,
>   the answer has …” khi HTTP status hoàn toàn đúng.
> - Gates, build, server tests và mọi ví dụ khác phải đạt.
> - Có bằng chứng kiểm quyền, status, Content-Type,
>   nội dung file thật trên đúng SHA và approve độc lập.
> - Đổi SHA phải kiểm lại. Có lỗi khác thì dừng merge.
> - Hết hiệu lực lúc 22:00 ngày 16/12/2026 giờ Việt Nam
>   hoặc khi có hướng dẫn môn học, tùy mốc nào đến trước.
>
> Cập nhật:
> 1. Quy định ngoại lệ trong tài liệu quản lý của nhóm.
> 2. HARNESS.md §3, ghi ngày, lý do và phạm vi.
> 3. BACKEND.md phần hạn chế đã xác minh.
> 4. Hồ sơ AI-LOG riêng theo cấu trúc hiện tại, ghi rõ
>    quyết định override §7 và dẫn nguồn xác nhận của cả nhóm.
>
> Giữ nguyên bằng chứng FAIL cũ. Phân biệt rõ kết quả
> lịch sử trên 1a01e62 với head mới 8074641c của #84.
> Không ghi nhận kết quả chưa kiểm hoặc bảo đảm điểm rubric.
>
> Không sửa source, test, contract, seed, checker, harness
> thực thi, workflow hoặc cấu hình bảo vệ nhánh.
> Không triển khai adapter, classifier hoặc bỏ strict.
>
> Ghi brief trước, AI-LOG sau bằng kết quả thật.
> Chạy npm run check và kiểm tra diff.
> Commit, push, tạo PR tài liệu vào main,
> nhờ Hằng review.
>
> Chưa áp dụng ngoại lệ để merge các PR khác.
> Không tự merge.
