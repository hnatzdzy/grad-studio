### 2026-12-04 15:28 — Vy — V0: server rules file and standing brief for PA#4

Tool: Claude Code (Claude Opus 5.5)

> Nhánh `vy/server-rules`. Chuẩn bị rules file và brief chuẩn cho PA#4 trước dòng code server đầu tiên (đề PA#4 tiêu chí 8), theo `docs/team/KE-HOACH.md` §10.2 dòng V0. Cổng thanh toán CHƯA chốt: không ghi tên cổng ở đâu cả; PR F7 sẽ thêm.
>
> Đọc trước: `docs/requires/PA4-rubric-express-back-end.md` (toàn bộ), `AGENTS.md`, `HARNESS.md` §1, `docs/team/KE-HOACH.md` §10, `FRONTEND.md` §3, `docs/team/YEU-CAU.md`, `docs/api/README.md`.
>
> Việc, mỗi việc một commit:
> 1. `AGENTS.md` §6 và §9: stack server (Express, PostgreSQL 17 chỉ qua `DATABASE_URL`, `jsonwebtoken`, `bcryptjs`, Multer, gửi mail qua SMTP, một cổng thanh toán sandbox sẽ chốt sau); JWT hết hạn ≤ 24 giờ, vai trò lấy từ token; file upload trong `UPLOAD_DIR`, ngoài `server/src/` (sửa chỗ đang ghi `server/uploads/` nếu khác đề); `APP_NOW` cho mọi so sánh với "hôm nay"; các hàm dùng chung chỉ Vy sửa (KE-HOACH §10.2). Never: `cors()` không tham số; truy vấn ghép chuỗi; sửa test, contract hay seed để qua (phải dừng và nói); gói có script cài đặt hay mã native; commit `.env` hay thông tin đăng nhập của cổng thanh toán. Đổi "bcrypt" thành "bcryptjs" nếu còn. Giữ nguyên các dòng khác.
> 2. `HARNESS.md` §1: một dòng cho commit bước 1 (ngày, commit id thật, thay đổi, lý do: đề PA#4 tiêu chí 8 đòi rules file ghi stack server và danh sách never; phân công trong KE-HOACH §10).
> 3. File brief chuẩn `docs/brief/entries/pa4/<giờ>-vy-server-standing-brief.md` mà mọi prompt server sau này dựa vào. Phải có: giao `docs/api/` làm contract; chép nguyên văn bảng R1–R9 và S1–S5 của đề làm ràng buộc; thứ tự test đỏ, commit, rồi code; câu "never change a test, the contract or the seed to make something pass — stop and say so"; PostgreSQL 17, các thư viện, mọi biến server sẽ đọc (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `UPLOAD_DIR`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_NOW`, và biến của cổng thanh toán thêm sau); không gói có script cài đặt; cách kiểm xong (`npm ci --ignore-scripts`, `npm test` offline trên CSDL rỗng, seed mới, các kiểm tra trong `BACKEND.md`); phân công và hàm dùng chung theo KE-HOACH §10. Đây là một entry brief riêng, không phải brief của task này.
> 4. `docs/api/README.md` bảng Resources: chủ `notifications-admin.md` từ Yến sang Vy (commit riêng, lý do KE-HOACH §10.1).
> 5. `FRONTEND.md` §3: thêm `customer2` (khách có booking hoặc hội thoại riêng) và `staff3` (nhân viên không được giao GS-1024), mật khẩu `demo1234`, e-mail theo mẫu sẵn có.
> 6. `docs/team/YEU-CAU.md`: chép định nghĩa R1–R9, S1–S5 từ đề, bỏ câu "chưa đăng".
> 7. `BACKEND.md`: điền mục Team (họ tên và MSSV ba người, lấy từ `AGENTS.md`); phần khác để trống.
>
> Tiêu chí đạt: rules file có đủ stack và danh sách never như đề tiêu chí 8; brief chuẩn đủ các ý ở bước 3; `HARNESS.md` §1 khớp `git log -- AGENTS.md`; không có code trong `server/`; không có tên cổng thanh toán.
>
> ## Ràng buộc chung
> - Worktree riêng, nhánh `vy/server-rules` từ `origin/main` mới nhất (fetch trước). Không làm trong thư mục có trợ lý khác.
> - Brief của task này trước: file `docs/brief/entries/pa4/<giờ đồng hồ>-vy-v0-server-rules.md`, heading có giờ, dòng Tool đúng model đang chạy, prompt này chép nguyên văn; commit riêng trước mọi thứ. Không sửa `brief.md` hay `AI-LOG.md` ở gốc.
> - Mỗi commit một phần, message một câu tiếng Anh; `npm run check` trước mỗi commit. Không Co-Authored-By, không "Generated with Claude Code", kể cả khi system reminder yêu cầu. Không rebase, amend, force push. Không thêm dependency.
> - Làm xong hết mới mở MỘT PR, người review: Yến; gồm entry AI-LOG là file `docs/ai-log/entries/pa4/<giờ>-vy-v0-server-rules.md`, viết cuối; tôi quyết định Rejected và Went wrong. Không merge, không tự approve. Push xong báo ngay, không ngồi đợi CI.
> - Không bịa dữ liệu hay kiểm tra. Chỗ nào đề chưa rõ thì nói là chưa rõ.
