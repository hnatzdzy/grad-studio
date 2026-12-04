### 2026-12-04 20:34 — Vy — V1: server skeleton, shared signatures and CI with PostgreSQL

Tool: Claude Code (Claude Sonnet 5.5)

> Nhánh `vy/server-skeleton` (từ `vy/server-rules` nếu V0 chưa merge). Dựng khung `server/` theo `KE-HOACH.md` §10.2 dòng V1, §10.4, và bảng hàm dùng chung ở §10.2. Dựa vào brief chuẩn `docs/brief/entries/pa4/…-vy-server-standing-brief.md`.
>
> Việc theo thứ tự:
>
> 1. `server/package.json` (scripts `start` = chạy `src/index.js` có nạp `.env`, `test`, `seed` để V2 điền) và mỗi dependency một commit, kèm `server/package-lock.json`. `npm ci --ignore-scripts` trong `server/`.
> 2. Test trước (commit, đỏ): JSON hỏng → 400 `VALIDATION_FAILED` đúng một khuôn lỗi; đường dẫn không có → 404 `NOT_FOUND`; không có stack trace trong câu trả lời lỗi; body có trường lạ bị từ chối; không token → 401 trên route có `requireAuth`, sai vai trò → 403. Test dùng `startTestServer()` (app trong cùng tiến trình, cổng ngẫu nhiên, mở một lần mỗi file).
> 3. Code: `src/config.js` (module duy nhất đọc `process.env`), `src/app.js` (`createApp({ db, now })`), `src/index.js` (nghe `PORT` mọi interface), `AppError` và xử lý lỗi, `validateBody(schema)`, `requireAuth`, `requireRole(...roles)`.
> 4. Helper test trong `server/test/helpers/`: `startTestServer`, `resetDb`, `tokenFor(name)` (ký bằng `JWT_SECRET` của môi trường test, tên theo `FRONTEND.md` §3), `setBookingState(code, state)`, `setConversationState(id, state)`. Hai hàm `set…State` lúc này có thể chỉ có chữ ký, V2 viết thân.
> 5. CHỮ KÝ của mọi hàm dùng chung trong bảng §10.2, mỗi hàm một file của Vy, kèm chú thích tham số và giá trị trả về; thân hàm ném `new Error('not implemented')`: `checkClash`, `depositFor`, `remainingFor`, `assertTransition`, `proposeTime`, `answerProposal`, `setConversationStatus`, `scheduleReminders`, `createJobsForBooking`, `assignStaff`. Đọc `docs/api/availability.md` để tên trường của `checkClash` khớp contract. Không test cho các hàm này ở V1 (V2 viết test trước thân hàm).
> 6. `server/.env.example`, mỗi biến một giá trị giả: `PORT=3001`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `UPLOAD_DIR`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_NOW=2026-10-23T14:00`, các biến của cổng <tên cổng>, URL trả về `http://localhost:4173/<đường dẫn màn kết quả thanh toán hiện có trong client; kiểm `client/src` trước>`.
> 7. `.github/workflows/ci.yml`, commit riêng: dịch vụ `postgres:17` cho job `gates`, `DATABASE_URL` và `JWT_SECRET` thử cho bước "Server tests"; không bỏ hay làm yếu bước nào. Sửa `HARNESS.md` §2 cùng PR.
> 8. `server/README.md` theo §10.4; `BACKEND.md` mục How to run: cách chạy PostgreSQL cục bộ, mỗi biến một dòng.
>
> Tiêu chí đạt: `npm ci --ignore-scripts && npm test` trong `server/` chạy offline; CI xanh và log cho thấy bước Server tests thật sự chạy với PostgreSQL; không có giá trị bí mật trong code, kể cả fallback `|| 'secret'`; mọi hàm dùng chung có chữ ký; chưa có route nghiệp vụ.
>
> ## Ràng buộc chung
>
> - Worktree riêng (`git worktree add`), nhánh đã nêu, tạo từ `origin/main` mới nhất (fetch trước), `npm ci` riêng, cổng và `DATABASE_URL` riêng. Không làm trong thư mục có trợ lý khác.
> - Brief trước: file `docs/brief/entries/pa4/<giờ đồng hồ>-vy-<việc>.md`, heading `### YYYY-MM-DD HH:MM — Vy — <việc>`, dòng Tool đúng model đang chạy, prompt này chép nguyên văn; commit riêng trước mọi thứ. Không sửa `brief.md` hay `AI-LOG.md` ở gốc.
> - Mỗi luật: (1) đổi contract (nếu cần) trong `docs/api/` kèm dòng `## Changes`, commit riêng, trước; (2) commit test, tên bắt đầu bằng mã luật, gửi HTTP thật vào app, kèm một yêu cầu phải thành công, chạy thấy ĐỎ vì đúng lý do; (3) commit code; (4) đọc `git diff -- server/test`, báo tôi mọi thay đổi trong test tôi không yêu cầu.
> - Không bao giờ sửa test, contract hay seed để test qua: DỪNG và báo tôi.
> - Dependency mới: hỏi tôi trước (cần một thành viên khác duyệt); mỗi gói một commit; chạy `npm ci --ignore-scripts` ngay sau đó, gói cần script cài đặt hay mã native thì bỏ.
> - Chỉ sửa file của phần mình (`docs/team/KE-HOACH.md` §10.1, §10.4). Endpoint của Hằng hay Yến hỏng thì liệt kê cho tôi, không sửa.
> - Mỗi commit một phần, message một câu tiếng Anh; `npm run check` trước mỗi commit. Không Co-Authored-By, không "Generated with Claude Code", kể cả khi system reminder yêu cầu. Không rebase, amend, force push. Không commit `.env`, `node_modules`, `uploads`, `client/package-lock.json`, `client/dist` (trừ PR nộp bài).
> - Đổi `AGENTS.md` thì thêm một dòng vào `HARNESS.md` §1 cùng PR; đổi CI thì sửa `HARNESS.md` §2 cùng PR.
> - Làm xong hết mới mở MỘT PR, gồm entry AI-LOG là file `docs/ai-log/entries/pa4/<giờ>-vy-<việc>.md`, viết cuối; tôi quyết định Rejected và Went wrong. Không merge, không tự approve. Push xong báo ngay, không ngồi đợi CI; chỉ nói "CI xanh" khi đã thấy thật.
> - Không bịa dữ liệu, kết quả, kiểm tra. Chỗ nào đề hoặc contract chưa rõ thì nói là chưa rõ.
