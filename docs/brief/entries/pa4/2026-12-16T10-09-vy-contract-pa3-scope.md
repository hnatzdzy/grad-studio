### 2026-12-16 10:09 — Vy — Take the PA#3-only examples out of the PA#4 contract files

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Tạo nhánh vy/pa4-contract-pa3-scope từ origin/main mới nhất. Chỉ sửa contract.
>
> Bối cảnh: V6 chạy checker gốc docs/requires/contract-check.mjs như người chấm
> và thấy checker không hiểu dấu <!-- contract:pa3 -->, nên 9 ví dụ chỉ dành cho
> mock PA#3 bị gửi tới Express và trượt (không strict 7, strict 9). CI không thấy
> vì runner bỏ các khối đó. Vy chọn phương án 2 trong
> checks/pa4-v6-20261215/pa3-scope-plan.md (nhánh vy/pa4-v6-check, 350630db).
>
> Việc cần làm:
> 1. Bỏ 4 khối contract:pa3 khỏi docs/api/bookings-customer.md, catalogue.md,
>    staff-jobs.md; mỗi chỗ thay bằng một câu trỏ tới docs/api/mock/pa3/. Bỏ cặp
>    dấu contract:pa4 không còn cần quanh ví dụ GS-1020. Sửa câu nói về dấu trong
>    docs/api/README.md. Mỗi file thêm một dòng ## Changes nêu lý do. Xác định
>    khối theo dấu, không theo số dòng; có thể dùng pa3-move.diff làm đối chiếu.
> 2. Trước khi sửa, so nguyên văn cả 9 request và response với docs/api/mock/pa3/
>    và kiểm manifest.json; nếu thiếu cái nào thì dừng và báo.
>
> Ràng buộc:
> - docs/api/ là contract của PA#4; chỉ bỏ ví dụ của mock PA#3 (?mode=error,
>   ?mode=empty, route thanh toán giả), không đổi endpoint, status, field hay
>   luật R1–R9, S1–S5 nào.
> - Không sửa test, seed, checker, runner, workflow, mock/pa3; không cho Express
>   giả lập ?mode= hay route của mock. Nếu thấy cần đổi một ví dụ PA#4 nào khác
>   để qua checker thì dừng và báo, không sửa để cho qua.
> - Thứ tự commit: brief nguyên văn prompt này, rồi một commit contract riêng,
>   rồi AI-LOG. Không amend, không force-push. Không ghi secret.
>
> Cách kiểm xong:
> - node --test checks/contract-targets.test.mjs đạt 4/4.
> - Checker gốc trên Express (Node 22, PostgreSQL 17 tạm, .env từ .env.example,
>   npm ci --ignore-scripts), seed và khởi động lại trước mỗi file, chạy README.md,
>   bookings-customer.md, catalogue.md, staff-jobs.md, không strict và
>   --strict-values: tất cả đạt.
> - npm run check trước mỗi commit; git diff chỉ gồm 4 file docs/api và các entry.
> - Chưa push, báo diff và lịch sử mới cho Vy kiểm. Sau khi Vy đồng ý thì push,
>   mở PR vào main ghi Hằng là reviewer, báo Hằng vì có staff-jobs.md của Hằng.
