### 2026-12-05 02:32 — Vy — F5: the clash check endpoints with R1 and S1, and requireAuth reading the account

Tool: Claude Code (Claude Opus 5.5)

> Nhánh `vy/f5-availability` (từ `vy/f2-auth` nếu F2 chưa merge). F5 theo `KE-HOACH.md` §10.1: contract `docs/api/availability.md`, luật R1 và S1. Dựa vào brief chuẩn `docs/brief/entries/pa4/…-vy-server-standing-brief.md`.
>
> Đọc trước: `docs/api/availability.md` (toàn bộ), `docs/api/README.md` (khuôn lỗi), dòng R1 và S1 trong brief chuẩn, `server/README.md` (cách gọi `checkClash`), `server/src/services/availability.js`.
>
> Việc:
>
> 0. (Tôi cho phép đổi test V1 ở bước này.) `requireAuth` đọc thêm tài khoản trong CSDL: tài khoản không còn hoặc bị khóa (`status = 'locked'`) thì 401 `Bạn cần đăng nhập.`, như `auth.md` (dòng Changes 2026-12-02). Test trước, đỏ; nếu test khung server của V1 phải đổi (vì dùng token của tài khoản không có trong CSDL) thì đổi trong commit riêng, ghi rõ từng thay đổi và lý do, báo tôi. Giữ đúng mọi ca của test V1 (không token, sai khóa, hết hạn, alg none, role lạ, role từ query/header).
> 1. Contract: máy chấm seed lại trước mỗi file contract. Ví dụ nào trong `availability.md` giả định trạng thái do file khác tạo (giờ đóng cửa cuối tuần 20:30 do `admin.md` đổi) thì sửa cho đúng trên seed mới, kèm dòng `## Changes`, commit riêng, trước. Không đổi hành vi đã chốt (khoảng nửa mở, câu báo bằng chữ, gợi ý giờ trống).
> 2. Test trước (commit, đỏ), HTTP thật qua `startTestServer` trên `seededTestDb`:
>    - `R1 …`: ngày 24/10/2026, trang điểm với Mai lúc 09:00 bị trùng, câu trả lời nêu Mai và 08:00–12:00 và đưa giờ trống; trang điểm 13:00–14:00 với Mai và chụp 14:00–16:00 với Tuấn ở Phòng B thì trống; 12:00–13:00 không trùng; booking `Đã đặt lịch` chặn người và phòng, `Chờ cọc 30%` không chặn (dùng `setBookingState`).
>    - Mọi lỗi và câu báo trường của `availability.md`: 400 từng trường (`items[0].end`…), trường lạ, query khác `mode`, JSON hỏng; 401; 403 cho `customer`, `staff`, `superadmin`; 404 resource không có.
>    - `S1 …`: chuỗi `' OR '1'='1`, `'; DROP TABLE users; --` và `{"$ne": null}` trong `resources`, `start`, `end` và trong query → 400 hoặc 404, không 500, không lộ thêm dữ liệu.
> 3. Code: `routes/availability.js`, `controllers/availability.js`, `repositories/availability.js` (đọc danh sách người và phòng), một dòng trong `routes/index.js`; gọi `checkClash`, không viết lại phép kiểm tra trùng. `?mode=` được chấp nhận và bỏ qua.
> 4. Mọi ví dụ của `availability.md` (sau bước 1) chạy đúng trên seed mới: `contract-check --only availability.md`, cả `--strict-values`, seed lại trước mỗi lần chạy; ghi kết quả.
> 5. `BACKEND.md`: dòng R1 trong bảng Rules (file ép luật, tên test, request minh họa dạng http), bổ sung dòng S1 cho endpoint này.
>
> Tiêu chí đạt: test R1, S1 và test của `availability.md` đỏ trước, xanh sau; mọi ví dụ của `availability.md` đúng trên seed mới; màn kiểm tra lịch của Admin (A1) chạy với server thật qua proxy Vite.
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
> - Không bao giờ bịa dữ liệu, kết quả, kiểm tra. Chỗ nào đề hoặc contract chưa rõ thì nói là chưa rõ.
>
> gộp vào prompt F5 thành một bước riêng, nằm ở đầu, có câu cho phép đổi test V1. Mình đã viết sẵn bước 0 trong prompt bên dưới. Nếu muốn để sang F11 thì bạn xóa bước 0 đi.
