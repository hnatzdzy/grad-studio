# Kế hoạch sprint và phân công

> Tài liệu nội bộ. Ai làm xong việc thì **tick `[x]` trong cùng commit/PR với việc đó** (không tick dồn), để lịch sử khớp với thực tế.
> Cập nhật lần cuối: 4/12/2026 — thêm mục 10, kế hoạch PA#4 (đề xuất). Trước đó 25/11/2026: Vy nhận thêm màn F8 và F11, bỏ cột Review, dời hạn contract sang 27/11, mock sang 28/11 và màn sang 30/11 (xem mục 8). Lần trước, 22/11: chia lại chủ tính năng và phân công PA#4–PA#6 (mục 7).

## 1. Thay đổi so với bản phân công cũ (16/11)

Bản cũ dồn **cả front end lẫn back end** vào hạn **6/12**. Rubric mới chia khác:

| Bản cũ | Rubric thật | Đã đổi thành |
| --- | --- | --- |
| Hạn chung 6/12 | PA#3 **2/12** (chỉ front end + mock), PA#4 **16/12** (back end), PA#5 + slide/video **23/12**, demo **24/12 hoặc 31/12** | 5 sprint theo đúng các hạn |
| Không có contract API / mock | PA#3 tiêu chí 5 (15đ): `docs/api/` **commit trước code gọi nó**, mock **chỉ dùng module có sẵn của Node**, 4 chế độ | Thêm **Sprint 1 — Contract + mock** trước khi code giao diện |
| Gate (format, lint, CI) không có | PA#5 tiêu chí 2 (25đ): gate phải **chạy suốt dự án và fail được** | Dựng CI ngay sprint 0, ghi HARNESS.md từ hôm nay |
| Deploy lên host public | PA#6 chạy **trên laptop** | **Bỏ** |
| Đăng nhập Google, kích hoạt email, quên mật khẩu, hồ sơ/avatar | F2 chỉ cần **tài khoản demo** 4 vai trò, đăng xuất, chuyển hướng | **Bỏ** (có thể làm sau nếu dư giờ) |
| Danh mục có tìm/lọc/sắp xếp/phân trang | F1 chỉ cần hiện dịch vụ, gói, giá, extras, ảnh mẫu, đánh giá | **Bỏ** phần tìm/lọc/phân trang |
| Chat real-time Socket.IO | Mock **không được dùng package npm** → không có Socket.IO lúc PA#3 | Chat bằng REST (gửi + tải lại / poll vài giây). Real-time là ứng viên **B5** |
| Passport.js | PA#4 chỉ yêu cầu **JWT + vai trò** | `jsonwebtoken` + `bcryptjs` trực tiếp, ít thư viện hơn, dễ giải thích hơn khi vấn đáp |
| Báo cáo doanh thu (A9) | Không nằm trong F1–F11 | Ứng viên **B5** (xem mục 5) |
| Staff (F8) do Yến làm | Yến đang gánh 6/11 tính năng, Hằng 4 | **F8 chuyển sang Hằng**: ảnh xem trước của nhân viên (F8) và chọn ảnh của khách (F9) là cùng một thư viện, một người làm trọn thì dễ giải thích hơn |

Giữ nguyên theo ý nhóm: **Figma toàn bộ (hạn 22/11)**, mỗi người làm **trọn luồng của mình cả giao diện lẫn API**, Vy lead. Từ 22/11 chủ tính năng và lịch được chia lại: xem mục 2 và mục 7.

## 2. Ai sở hữu tính năng nào

Chia **theo tính năng F1–F11**, không theo vai trò người dùng: người sở hữu viết **contract → mock → màn React → endpoint Express → test** cho tính năng đó, và là người trả lời chính khi giám khảo hỏi về nó. Một luồng nhiều vai trò (F5, F6) có hai người ở hai phía; chỗ giao nhau là contract trong `docs/api/`. Người duyệt PR là một thành viên khác, chọn khi mở PR.

| Tính năng | Chủ | Luật server |
| --- | --- | --- |
| F1 Trang chủ + danh mục | **Hằng** | — |
| F2 Đăng nhập + vai trò (khung route, guard, trang chủ từng vai trò) | **Vy** | S4 |
| F3 Hỏi studio (chat + gửi yêu cầu, phía khách) | **Hằng** | — |
| F4 Hội thoại (phía Admin) | **Yến** | — |
| F5 Kiểm tra trùng — **hàm tính trùng + gợi ý giờ** (mock + server) | **Vy** | R1 |
| F5 Kiểm tra trùng — **màn Admin** (chọn giờ/người/phòng, hiện lý do, đề xuất vào chat) | **Yến** | R1 |
| F6 Đồng ý/từ chối giờ (phía khách) | **Hằng** | R2 |
| F6 Tạo booking (phía Admin, nút khóa + lý do) | **Yến** | R2 |
| F7 Lịch của tôi + đặt cọc: màn khách, chi tiết booking, cổng thanh toán test, trang kết quả thanh toán, cọc 30%, kiểm tra lại tài nguyên, danh sách nhắc lịch trong tài khoản | **Vy** | R3, R4, R8 |
| F7 Nhắc lịch bằng e-mail: gửi qua SMTP, `npm run reminders` (PA#4) | **Yến** | R9 |
| F8 Việc của nhân viên + đăng ảnh xem trước — **contract `staff-jobs.md`, mock, endpoint** | **Hằng** | S4, S5 |
| F8 Việc của nhân viên + đăng ảnh xem trước — **màn** (N1–N3) | **Vy** | S4, S5 |
| F9 Chọn ảnh (≤ 30), trả 70%, Nhận ảnh → Hoàn thành | **Hằng** | R5, R6 |
| F10 Quản lý booking: danh sách, đổi/hủy (gọi hàm trùng của Vy), link file cuối | **Yến** | R7 |
| F11 Superadmin: tài khoản Admin, cài đặt (contract `admin.md`, mock, màn, endpoint) | **Vy** | S4 |
| Nền back end (PA#4): Express, PostgreSQL + seed, JWT + vai trò, S1–S3 | **Vy** | S1, S2, S3 |
| Harness: CI, format, lint, contract-check, HARNESS.md | **Vy** | — |
| B5 (phần làm thêm) | chọn ở sprint 1 | |

Tạm tính khối lượng (số màn ước lượng, chỉ để so sánh):

- **Hằng ≈ 6 màn**: F1, F3, F6a, F9 (K1, K3, K5, K6, K11, K12); giữ thêm bốn file contract và mock, endpoint của F8.
- **Yến ≈ 4 màn nặng**: F4, F5 màn, F6b, F10 (A1 gồm cả G4, G5, G6; A2, A3, A4); sang PA#4 thêm R9.
- **Vy ≈ 10 màn + phần nền**: F2 (K4), F7 (K7–K10 và trang thanh toán thử), F8 màn (N1–N3), F11 (S1, S2), hàm trùng F5; phần nền gồm khung mock, khung client, CI, sang PA#4 là khung server và PostgreSQL.

Frame Figma K7–K10 do Hằng vẽ; Vy code F7 theo các frame đó. Vy cũng code N1–N3 và S1, S2 theo các frame đã vẽ, và theo contract `staff-jobs.md` của Hằng cho N1–N3.

**Chủ file contract** (mỗi file một chủ, để hai người không sửa chung một file):

| Chủ | File trong `docs/api/` |
| --- | --- |
| Vy | `auth.md`, `availability.md`, `payments.md`, `reminders.md`, `bookings-customer.md`, `admin.md` |
| Hằng | `catalogue.md`, `conversations-customer.md`, `gallery.md`, `staff-jobs.md` |
| Yến | `conversations-admin.md`, `bookings-admin.md` |

**Note:**  Trạng thái mỗi khoản thanh toán: Chờ thanh toán, Đã thanh toán, Thất bại. Yến thống nhất các nhãn thanh toán của booking theo như 3 trạng thái trên.

Thầy gửi ví dụ theo thứ tự chữ cái, nên `…-admin.md` chạy **trước** `…-customer.md`: ví dụ phía Admin phải chạy được trên dữ liệu có sẵn của mock.

## 3. Các sprint

Mỗi sprint kết thúc bằng **demo chéo**: mỗi người chạy phần của **người khác** trên máy mình. Đây là "human gate" cho PA#5 → ghi kết quả vào `HARNESS.md`.

### Sprint 0 — Figma + nền tảng (16/11 → Chủ nhật 22/11, hạn Figma)

Mục tiêu: có thiết kế để code, có repo + gate để mọi commit sau đều đi qua CI.

**Vy**
- [x] Repo theo cấu trúc này, tiếp tục repo PA#2 (HUONG-DAN.md §1); rules file `AGENTS.md` mới được commit trước mọi code PA#3
- [ ] `npm install` ở gốc, đẩy `package-lock.json`; CI xanh lần đầu; bật branch protection cho `main` (xem HUONG-DAN.md)
- [ ] Bắt đầu `HARNESS.md` (đã có khung) — ghi ngày bật CI
- [ ] Schema PostgreSQL + dữ liệu seed GS-1024 (`server/db/`) + `docs/design/data-model.md`
- [ ] Danh sách tài khoản demo 4 vai trò (đặt trong `docs/api/README.md`)
- [ ] Duyệt toàn bộ Figma (22/11)

**Hằng** — Figma phía khách
- [ ] Tokens chung (cùng Yến): màu kem–nâu, Playfair Display + Be Vietnam Pro, thang spacing, các nhãn trạng thái
- [ ] K1 Trang chủ/Dịch vụ, K3 Chi tiết gói, K4 **Đăng nhập** (bỏ đăng ký/quên mật khẩu), K5 Chat + thẻ đề xuất giờ, K6 Gửi yêu cầu, K7 Lịch chụp của tôi, K8 Chi tiết booking, K9 Kết quả thanh toán, K10 Thông báo/nhắc lịch, K11 Chọn ảnh, K12 Nhận ảnh
- [ ] **Thêm** (vì nhận F8): N1 Việc của tôi, N2 Chi tiết việc, N3 Đăng ảnh xem trước — nếu Yến đã vẽ thì chỉ cần nhận lại file
- [ ] Mỗi màn có frame **360 / 768 / 1280** và spec ngắn (dữ liệu gì, trạng thái loading/lỗi/trống)

**Yến** — Figma phía Admin + Superadmin
- [ ] Tokens chung (cùng Hằng)
- [ ] A1 Hội thoại & xếp lịch (2 trạng thái: đang trùng / sau khi khách đồng ý), A2 Danh sách booking, A3 Chi tiết booking, A4 Đổi/hủy, A6 Tài nguyên (chỉ xem, đủ cho F5)
- [ ] S1 Tài khoản Admin, S2 Cài đặt
- [ ] Frame 360 / 768 / 1280 + spec

Bỏ khỏi Figma (không chấm): K2 danh sách gói có lọc/phân trang, K13 Hồ sơ, K14 mẫu email, A5 lịch tổng, A7 quản lý gói, A8 (gộp vào A2), A9 doanh thu, N4.

**22/11 — Demo chéo 1 (30 phút):** xem Figma theo câu chuyện GS-1024; Vy chạy thử đăng nhập/seed. Ghi biên bản ngắn vào HARNESS.md.

### Sprint 1 — Contract + mock + khung React (Chủ nhật 22/11 → Thứ Bảy 28/11)

Mục tiêu: **contract của mọi endpoint đã commit**, mock chạy được 4 chế độ, khung React có đăng nhập. Chưa ai code màn tính năng trước khi contract của nó được merge. Hằng và Yến bắt đầu viết contract sau khi xong Figma (22/11). Hạn contract là 27/11 và hạn mock là 28/11, theo việc giao trên Jira ngày 25/11.

**Vy**
- [ ] 22/11: mời Hằng và Yến vào repo, chốt các quyết định nhỏ, viết `docs/api/auth.md`
- [ ] `docs/api/README.md`: base URL, xác thực, **một kiểu lỗi**, mã lỗi, quy ước ngày giờ, danh sách tài khoản demo, bảng chủ file contract theo mục 2
- [ ] 23–24/11: `docs/api/availability.md` (kiểm tra trùng)
- [ ] 27/11: `docs/api/payments.md`, `docs/api/reminders.md`, `docs/api/admin.md` (Superadmin)
- [ ] 23–24/11: khung `mock/server.mjs`: router, đọc `mock/data/*.json`, chế độ `normal | slow | error | empty`, token giả theo vai trò
- [ ] 27/11: `docs/api/bookings-customer.md` (sau `bookings-admin.md` của Yến cùng ngày)
- [ ] 28/11: chạy `contract-check` (lấy từ đề PA#3) → thêm vào CI
- [ ] 27/11: `client/`: Vite + React + react-router; `AuthContext`; `RequireRole` (chuyển sang đăng nhập rồi quay lại); `api.js` (gắn token, chuẩn hóa lỗi); component `<AsyncView>` (loading / lỗi + Retry / trống); layout theo vai trò
- [ ] 27/11: `brief.md` mục PA#3 — dán **trước** khi nhờ AI viết dòng code React đầu tiên (tức trước khung `client/`)
- [ ] 28/11: mock cho `payments`, `reminders`, `bookings-customer`, `admin`

**Hằng**
- [ ] 27/11: contract `catalogue.md`, `conversations-customer.md` (gửi tin, gửi yêu cầu, trả lời đề xuất)
- [ ] 27/11: contract `gallery.md`, `staff-jobs.md`
- [ ] 28/11: mock cho các endpoint của mình

**Yến**
- [ ] 27/11: contract `conversations-admin.md` (danh sách, trả lời, đề xuất giờ)
- [ ] 27/11: contract `bookings-admin.md` (tạo, đổi, hủy, link file), làm trước trong ngày vì `bookings-customer.md` của Vy dựa vào nó
- [ ] 28/11: mock cho các endpoint của mình

**Cả nhóm**
- [ ] Chốt **B5** (mục 5): chỉ chọn tính năng, **chưa viết contract** (contract B5 viết từ 17/12, xem mục 5)
- [ ] 27/11 (cuối ngày): Vy review toàn bộ `docs/api/` — một kiểu lỗi, mọi ví dụ trong khối ` ```http `, tên trạng thái đúng brief

### Sprint 2 — Màn React G1–G11 (Thứ Bảy 28/11 → **Thứ Ba 1/12: nộp PA#3**; hạn của thầy là Thứ Tư 2/12, 22:00)

- Mỗi người làm màn của tính năng mình (bảng mục 2). Mỗi màn: **một nhánh, một PR, một entry AI-LOG**.
- Mỗi màn có tải dữ liệu phải thử đủ 4 chế độ mock và **ghi vào AI-LOG** chế độ nào đã thử.
- Mỗi form: `<label>` thật, kiểm tra input ở client, hiện lỗi từ API ở đúng ô.
- Để ngày 1/12 không dồn: viết AI-LOG **ngay trong ngày** mỗi task, và điền phần của mình trong `FRONTEND.md` khi xong màn.

| Ngày | Mốc |
| --- | --- |
| 28–30/11 | Làm màn, mỗi người làm xong mock của một endpoint rồi làm màn dùng nó, không chờ xong hết mock. **Hằng**: F1, F3, F6 khách, F9. **Yến**: F4, F5, F6 Admin, F10. **Vy**: F2, F7, F8 (màn N1–N3), F11. Nếu thiếu thời gian thì cắt theo thứ tự G11, G8, G10 |
| 30/11 | **Demo chéo 2** (đi trọn GS-1024 trên `npx vite preview` với mock `normal`, bằng 4 tài khoản, sửa lỗi theo danh sách) cùng đợt responsive + W3C: mỗi người kiểm màn của mình ở 360/768/1280, chụp vào `screenshots/`, kết quả W3C vào `checks/` |
| 1/12 | **Đóng băng tính năng, hoàn thành và nộp PA#3.** `FRONTEND.md`, `brief.md`, AI-LOG `## PA#3`, `SELF_ASSESSMENT_REPORT.md` (mỗi người viết dòng bằng chứng của phần mình). Vy: `npm run build`, kiểm tra `client/dist/`, zip thư mục (có `.git`, không `node_modules`; tên file có tổng điểm tự chấm), nộp **trước 20:00** |
| 2/12 | **Dự phòng.** Hạn của thầy là 22:00. Chỉ dùng khi bản nộp 1/12 có lỗi; nộp lại trước 20:00 |

### Sprint 3 — Express thay mock (Thứ Năm 3/12 → **Thứ Tư 16/12, 22:00: nộp PA#4**)

Đề PA#4 ở `docs/requires/PA4-rubric-express-back-end.md`. Điểm chính cần nhớ:

- **PostgreSQL** (quyết định ở mục 7), kết nối **chỉ qua `DATABASE_URL`**; không có file CSDL trong repo; `server/db/` có schema; `npm run seed` chạy lại được trên CSDL rỗng và CSDL đã seed.
- Máy chấm cài bằng `npm ci --ignore-scripts`: **không dùng gói cần script cài đặt hay mã native** (dùng `bcryptjs`, không dùng `bcrypt`, `better-sqlite3`, `sharp`).
- Server nghe cổng `PORT` (`3001`); `.env.example` liệt kê mọi biến, không có giá trị thật; thiếu `JWT_SECRET` thì server **dừng** (S2).
- **Test viết trước**: commit thêm test của mỗi luật R1–R9 và S1–S5 phải đứng **trước** commit làm nó qua; test đặt tên bắt đầu bằng mã luật (ví dụ `R3 deposit amount comes from the package`); không `.skip`, không sửa test cho qua.
- Mọi dependency mới (`pg`, `multer`, thư viện gửi mail, …) cần một thành viên khác duyệt trước, thêm trong commit riêng, ghi vào AI-LOG.
- Đổi contract: sửa `docs/api/` và dòng trong `## Changes` **trước** code.
- Cổng thanh toán **sandbox thật** (R8): thông tin truy cập đưa vào `marking.env`, đính kèm Classroom **ngoài zip và không bao giờ vào git**.

**Vy**
- [ ] Chép định nghĩa R1–R9, S1–S5 từ đề PA#4 vào `docs/team/YEU-CAU.md`
- [ ] `server/`: Express cùng cổng mock, cấu trúc routes → controllers → services → repositories, **một module đọc biến môi trường**, một chỗ xử lý lỗi theo một kiểu lỗi, không trả stack trace
- [ ] PostgreSQL: `server/db/schema.sql`, `npm run seed` (tài khoản `linh`, `customer2`, `thao`, `mai`, `tuan`, `staff3`, `superadmin`; biến `APP_NOW`)
- [ ] JWT (hết hạn ≤ 24 giờ) + `bcryptjs` + middleware vai trò; **S2**, **S3** (không mở CORS)
- [ ] Bộ test chạy **mọi ví dụ trong `docs/api/`** vào server (cũng là tiêu chí 1 PA#4)
- [ ] R1 (hàm trùng); F7: R3, R4, R8 (chọn cổng sandbox, ghi vào `BACKEND.md`); F11 (S4)
- [ ] CI có PostgreSQL và chạy `npm test`
- [ ] Rà **S1** (truy vấn tham số hóa) và **S4** (kiểm tra chủ sở hữu) cho cả nhóm

**Hằng**
- [ ] Endpoint + test cho F1, F3, F6 (khách), F8, F9
- [ ] F8: **S5** (upload bằng Multer: kiểm tra byte đầu file, giới hạn kích thước, tên file tự sinh, lưu trong `UPLOAD_DIR`, trả với content-type ảnh); F9: R5, R6

**Yến**
- [ ] Endpoint + test cho F4, F5 (màn, gọi hàm trùng của Vy), F6 (R2), F10 (R7)
- [ ] **R9**: e-mail nhắc lịch qua SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`), `npm run reminders`; chạy lại không gửi thêm, booking đã hủy không nhận; cùng nhắc lịch hiện trong tài khoản khách. Số giờ nhắc trước đọc từ cài đặt của F11

| Ngày | Mốc |
| --- | --- |
| 9/12 | Mỗi người: endpoint của mình chạy, có test cho ca sai của từng luật |
| 13/12 (CN) | **Demo chéo 3**: GS-1024 trên API thật, reload giữa chừng vẫn còn dữ liệu, thử 2 luật + 1 truy cập trái vai trò (tập trước B2–B4 của PA#6) |
| 15/12 | `BACKEND.md`, AI-LOG `## PA#4` (dựng từ các file entry bằng `npm run logs:build`; `npm run logs:check` phải đạt; các bước trong `docs/ai-log/README.md`), tự đánh giá; kiểm tra bản sao sạch (`rm -rf node_modules && npm ci --ignore-scripts`, `npm test`, `npm run seed && npm start`) |
| 16/12 | Nộp trước 20:00, kèm `marking.env` bên cạnh zip |

### Sprint 4 — Bản cuối + hồ sơ (Thứ Năm 17/12 → **Thứ Tư 23/12, 22:00: PA#5 + slide/video PA#6**)

- [ ] B5 hoàn chỉnh qua API và có trong `docs/api/` (Chủ B5): viết contract từ 17/12, rồi endpoint, test và màn
- [ ] Sửa lỗi từ demo chéo 3; **tag `final`** trên commit sẽ demo (Vy) — sau đó chỉ sửa nếu bắt buộc, và gắn lại tag + ghi lý do. Bản demo PA#6 chính là commit nộp ở PA#5
- [ ] `checks/gates-final.txt`: chạy toàn bộ gate trên tag `final` **trong một bản sao sạch** (clone mới, `git checkout final`) và dán kết quả (Vy)
- [ ] `checks/ci-runs.png`: trang Actions đủ dài để thấy chạy của nhiều mốc, **có ít nhất một lần đỏ rồi xanh** (Vy)
- [ ] `HARNESS.md` hoàn chỉnh đủ 7 mục của PA#5: nhóm, gate (mỗi gate có một lần đỏ), cách chạy, dòng thời gian rules file (lấy từ `git log --follow -p -- AGENTS.md`), ít nhất 3 sự cố từ ít nhất 2 mốc (có ít nhất 1 sự cố do gate tự động bắt), human gate, điều sẽ làm khác (cả nhóm; Vy tổng hợp)
- [ ] AI-LOG toàn dự án: mỗi người có entry cho phần mình; không sửa entry cũ, chỉ thêm dòng đính chính có ngày; **dựng lại `AI-LOG.md` và `brief.md` từ các file entry** (`npm run logs:build`, rồi `npm run logs:check` phải đạt) trong một PR riêng trước khi gắn tag `final`
- [ ] Slide ≤ 3 — **Yến**: (1) phạm vi đã làm gồm quyết định của PO và B5, (2) một sơ đồ kiến trúc: front end, API, CSDL, đăng nhập và vai trò, (3) điều chưa chạy
- [ ] Video ≤ 4 phút luồng chính — **Hằng** quay, Vy duyệt
- [ ] 23/12: nộp PA#5 (zip, kèm `SELF_ASSESSMENT_REPORT.md`) và PA#6 (slide + video) trước 20:00

### Sprint 5 — Ôn vấn đáp và demo (24/12 và 31/12, 12:40–16:10, cs2:D105)

- [ ] Mỗi người tự giải thích **toàn bộ** code của một người khác trong 15 phút, AI tắt, người kia hỏi vặn ("vì sao có dòng này", "kiểm tra nó thế nào")
- [ ] Mỗi người chuẩn bị 3 commit "khó nhất" của mình (`git log --author`) và nói được vì sao, thử thế nào
- [ ] Tập lại phần demo từ máy sạch theo README (cài, seed, chạy) dưới 5 phút; thử hai luật làm ca sai và một truy cập trái vai trò
- [ ] Mang **laptop demo** và **laptop thứ hai ở cùng commit `final`** (Hằng hoặc Yến), sạc, cáp HDMI, thẻ sinh viên; PostgreSQL và hai server chạy sẵn **trên máy**, một cửa sổ trình duyệt cho mỗi vai trò, đã đăng nhập; điện thoại phát wifi dự phòng

## 4. Lịch tóm tắt

| Tuần | Thứ Hai–Chủ nhật | Mốc |
| --- | --- | --- |
| 16–22/11 | Sprint 0 → đầu sprint 1 | **22/11** hạn Figma + nền tảng + demo chéo 1 |
| 23–29/11 | Sprint 1 → sprint 2 | **27/11** contract xong · **28/11** mock xong |
| 30/11–6/12 | Sprint 2 → sprint 3 | **30/11** màn xong, demo chéo 2, responsive, W3C · **1/12** nộp PA#3 · **2/12 22:00** hạn của thầy (dự phòng) |
| 7–13/12 | Sprint 3 | **13/12** demo chéo 3 |
| 14–20/12 | Sprint 3 → sprint 4 | **16/12 22:00 PA#4** |
| 21–27/12 | Sprint 4 → demo | **23/12 22:00 PA#5 + slide/video** · **24/12 demo đợt 1** |
| 28/12–3/1 | Sprint 5 | **31/12 demo đợt 2** |

## 5. B5 — phần làm thêm ngoài brief (4 điểm PA#6)

Phải **chạy qua API và có trong `docs/api/`** mới được trọn 4 điểm. **Chọn** tính năng trước 25/11, nhưng **viết contract từ 17/12** (đầu sprint 4), vì người chấm gửi mọi ví dụ trong `docs/api/` vào mock (PA#3) và vào server (PA#4): contract B5 đưa vào sớm thì mock và server phải trả lời được nó khi nộp, và `contract-check` trong CI sẽ đỏ nếu thiếu. Bản demo PA#6 là commit nộp PA#5 (23/12), nên B5 phải xong trước đó. Không chọn thứ nằm trong "Not building" của brief.

| Ứng viên | Công sức | Ghi chú |
| --- | --- | --- |
| **Khách viết đánh giá sau khi Hoàn thành**, hiện lên F1 | Nhỏ | Khớp câu chuyện, một bảng + 2 endpoint. **Đề xuất** |
| Báo cáo doanh thu cho Admin (tổng cọc/còn lại theo tháng) | Vừa | Có từ bản cũ (A9) |
| Thông báo trong tài khoản theo thời gian thực (SSE) | Vừa | SSE dùng được module có sẵn của Node; phải ghi rõ trong contract |

## 6. Quy tắc làm việc (tóm tắt — bản đầy đủ trong `AGENTS.md`)

- Một việc = một nhánh `<tên>/<việc>` = một PR = **ít nhất một commit dưới tên người làm** + **một file entry AI-LOG cùng PR** (`docs/ai-log/entries/pa4/…`, xem `docs/ai-log/README.md`). Trong PR tính năng **không sửa** `AI-LOG.md` và `brief.md` ở gốc; hai file đó được dựng lại từ các file entry lúc nộp.
- Mọi PR cần **một người khác tác giả duyệt** và **CI xanh** mới merge, kể cả PR chỉ đổi tài liệu. Vy review và merge PR của Hằng và Yến; PR của Vy do Hằng hoặc Yến review, rồi Hằng hoặc Yến merge được. Không ai push thẳng vào `main`.
- Làm nối tiếp: được tạo nhánh từ nhánh PR chưa merge của đồng đội (tối đa 3 bậc) để không phải chờ; người làm tiếp review luôn phần trước; chỉ mở PR vào `main` sau khi PR trước đã merge.
- Contract đổi → sửa `docs/api/` **trong commit riêng, trước** commit code.
- Không `push --force`, không rebase nhánh đã push, không gộp/tách lịch sử sau khi làm xong (rubric không tính).
- Mỗi trợ lý AI làm trong **một worktree riêng** (`git worktree add`), nhánh riêng, `npm ci`, cổng và `DATABASE_URL` riêng; không bao giờ hai trợ lý trong cùng một thư mục. Nhiều trợ lý chạy cùng lúc được nếu mỗi trợ lý một thư mục.

## 7. Quyết định ngày 22/11

Quyết định của Vy (nhóm trưởng), có hiệu lực từ 22/11/2026. Hằng và Yến được báo sau khi file này được merge.

1. **Cách chia việc**: theo tính năng F1–F11, mỗi người làm trọn một tính năng (contract, mock, màn, endpoint, test), không theo vai trò người dùng.
2. **F7 chuyển hết sang Vy**: Lịch của tôi, chi tiết booking, trả cọc, kết quả thanh toán, trang thanh toán test, danh sách nhắc lịch. Hằng giữ F1, F3, F6 (khách), F8, F9 (F8 và F9 dùng chung dữ liệu thư viện ảnh nên ở cùng một người).
3. **Tách file contract** để hai người không sửa chung một file: `bookings-admin.md` (Yến) và `bookings-customer.md` (Vy); `conversations-admin.md` (Yến) và `conversations-customer.md` (Hằng). Bảng *Resources* và cột Owner trong `docs/api/README.md` được sửa trong **commit riêng, trước** các commit contract.
4. **Hạn Figma là 22/11.** Xong Figma thì Hằng và Yến viết contract.
5. **PA#3: hoàn thành, build và nộp trong ngày 1/12.** Ngày 2/12 chỉ để dự phòng (hạn của thầy vẫn là 2/12, 22:00). Các hạn PA#4, PA#5, PA#6 của thầy không đổi.
6. **Cơ sở dữ liệu: PostgreSQL**, thay cho SQLite ghi trong bản cũ. Lý do: đề PA#4 yêu cầu PostgreSQL (hoặc MongoDB), kết nối chỉ qua `DATABASE_URL`, không có file CSDL trong repo, và máy chấm cài bằng `npm ci --ignore-scripts` nên gói SQLite dùng mã native không chạy. Dữ liệu GradStudio có quan hệ, và các luật R1, R4, R8 hợp với ràng buộc và giao dịch của PostgreSQL.
7. **R9 (e-mail nhắc lịch qua SMTP, `npm run reminders`) chuyển sang Yến**, vì cài đặt "nhắc trước bao nhiêu giờ" nằm ở F11 của Yến.
8. **Phân công PA#4–PA#6** ở Sprint 3–5 viết theo đề PA#4–PA#6 trong `docs/requires/`. Nếu khối lượng lệch thì chia lại bằng một commit riêng.

Việc còn mở:

- Cổng thanh toán sandbox cho R8 (VNPay, MoMo, ZaloPay, PayOS hoặc Stripe): Vy chọn trước khi bắt đầu Sprint 3 (3/12); tên cổng và tài khoản thử ghi trong `BACKEND.md`.
- B5 (mục 5): chốt trước 25/11.

Lưu ý từ đề PA#4 (không phải quyết định của nhóm): máy chấm chạy offline với CSDL tự khởi động; chuỗi kết nối có mật khẩu của một CSDL đám mây được coi là bí mật (S2); `npm test` chạy trên CSDL rỗng nên mỗi người nên có PostgreSQL riêng trên máy. Cập nhật `AGENTS.md`, `README.md` và `docs/team/YEU-CAU.md` (còn ghi SQLite) làm trong commit riêng.

## 8. Thay đổi ngày 25/11

Quyết định của Vy (nhóm trưởng), có hiệu lực từ 25/11/2026. Việc giao trên Jira là nguồn của các hạn dưới đây. Mục này thay chỗ mục 7 ở những điểm nó nói.

1. **Hằng và Yến đã vẽ nhiều ở Figma**, nên Vy nhận thêm: màn F8 (N1–N3) và toàn bộ F11 (`admin.md`, mock, màn S1 và S2, endpoint). Thay mục 7, điểm 2 (F8 ở Hằng).
2. **F8 tách đôi**: Hằng giữ `staff-jobs.md`, mock và endpoint (cùng dữ liệu ảnh với F9); Vy làm màn N1–N3 theo contract đó.
3. **Bỏ cột Review** trong bảng mục 2. Người duyệt PR là một thành viên khác, chọn khi mở PR (mục 6).
4. **Hạn mới**: khung React và contract của cả ba người 27/11; mock 28/11; màn 30/11; demo chéo 2, responsive và W3C 30/11; nộp PA#3 1/12. Cũ là 25/11 cho contract và mock, 29/11 cho demo chéo 2. Trong Sprint 1, hạn `contract-check` (28/11), review `docs/api/` (27/11) và `brief.md` chuẩn (27/11) do kế hoạch này đặt, Jira chưa ghi ngày.
5. **R9 vẫn ở Yến** (mục 7, điểm 7), nhưng lý do "cài đặt nhắc lịch nằm ở F11 của Yến" không còn đúng. Số giờ nhắc trước nằm trong `admin.md` của Vy, nên Vy và Yến thống nhất tên trường cài đặt trước khi Yến viết R9.
6. **B5** vẫn chốt như ở mục 5 và mục 7, chưa đổi hạn.

## 9. Việc phát sinh từ quyết định PO ngày 26/11

Các quyết định 16–31 trong `docs/team/PO-DECISIONS.md` (đăng ngày 26/11) làm thay đổi một số contract. Mỗi contract sửa trong một commit riêng, có dòng ở `## Changes`, trước mock của nó. Mục này không đổi hạn hay phân công ở các mục trên. Số trong ngoặc là số dòng trong `PO-DECISIONS.md`.

**Vy**

- `payments.md` và mock: khoản cọc đã thu của một booking còn `Chờ cọc 30%` được bảo lưu khi Admin đổi giờ, nên mock phải ghi nhận cọc cả khi kiểm tra lại báo trùng (19). Mỗi khoản thanh toán có thời hạn (gợi ý 15 phút); quá hạn thì tính là `Thất bại` và kết quả gửi tới sau bị từ chối; kết quả thành công đến sau khi booking đã hủy thì ghi `Đã thanh toán`, booking giữ `Đã hủy` (20).
- `availability.md` và mock: lịch ngoài giờ mở cửa bị từ chối, có lý do bằng chữ như khi trùng lịch (22).
- `reminders.md`: nhắc đến hạn khi thời điểm nhắc đã tới hoặc đã qua; đổi lịch thì nhắc chưa gửi bị thay, nhắc đã gửi thì có thêm nhắc mới (30). Số giờ nhắc chỉ áp dụng cho nhắc tạo sau và trạng thái `Gửi lỗi` (31) đã có trong `admin.md` và `reminders.md`. Phần gửi e-mail ở PA#4 (R9, `npm run reminders`) là của Yến (mục 7, điểm 7).

**Yến**

- `bookings-admin.md` và mock: đổi giờ một booking `Chờ cọc 30%` đã có cọc thì kiểm tra lại và sang `Đã đặt lịch` (19); từ chối hủy và đổi giờ khi khách có khoản `Chờ thanh toán` còn hạn (20, 21); giờ mở cửa khi tạo booking và đổi giờ (22); chỉ đổi giờ khi việc chụp ảnh chưa `Đang làm`, gói và giá khóa (25); chọn người cho cả ba việc khi tạo booking, và chỉ gắn link ảnh cuối khi đã trả đủ và việc chỉnh ảnh `Hoàn thành` (29); số người của Kỷ yếu lớp (16, 25). Mock đổi giờ của booking `Đã đặt lịch` phải tính lại nhắc (30).
- R9 ở PA#4: gửi mọi nhắc đã đến hạn, kể cả khi thời điểm nhắc đã qua, như nhắc của GS-1024 (30).

**Hằng**

- `staff-jobs.md`: chuyển giữa ba trạng thái theo thứ tự nào cũng được, hai khóa khi chuyển ngược, việc của booking bị hủy vẫn hiện kèm chữ "Booking đã hủy" và không cập nhật được (26); việc chỉnh ảnh chỉ bắt đầu sau khi khách đã chọn ảnh và trả đủ 70% (29).
- `gallery.md`: chọn từ 1 đến số ảnh của gói (27); khóa danh sách đã lưu gần nhất lúc trả 70% thành công (28); nút trả 70% khóa lại khi việc chụp ảnh bị chuyển ngược (26).

**Hằng và Yến**

- `conversations-customer.md` và `conversations-admin.md`: đề xuất mới thay đề xuất cũ (18); hội thoại quay về `Đang tư vấn` khi Admin đề xuất lại trước khi có booking (23); quy tắc nối tin vào hội thoại và việc mở một hội thoại cụ thể (17, 24); đề xuất giờ ngoài giờ mở cửa bị từ chối (22); số người của Kỷ yếu lớp khi gửi yêu cầu đặt lịch (16).

## 10. Kế hoạch PA#4 (đề xuất ngày 4/12, chờ nhóm chốt)

Đây là đề xuất để cả nhóm đọc rồi chốt, chưa giao việc trên GitHub. Mục này **bổ sung** cho Sprint 3 (mục 3), không thay nó: Sprint 3 nói ai làm gì, mục này thêm thứ tự, người review, mốc theo ngày, các chữ ký hàm dùng chung và rủi ro. Hạn nộp PA#4 là **Thứ Tư 16/12, 22:00** (nộp trước 20:00 để chạy `marking.env`); PA#5 và slide/video PA#6 là 23/12, khớp đề trong `docs/requires/` và Sprint 4. Mọi tên file `server/…` và tên hàm dưới đây là **đề xuất**, chốt khi review PR đầu tiên chứa chúng.

**Chưa rõ hoặc còn thiếu** (nhóm bổ sung hoặc chốt, đừng đoán):

- Mỗi người còn bận gì khác trong 4–16/12: chưa có thông tin. Kế hoạch giả định ba người làm được như nhau mỗi ngày; ai bận thì sửa mốc bằng một commit riêng.
- Cổng thanh toán sandbox cho R8: mục 7 giao Vy chọn trước 3/12, nhưng trong repo chưa có tên cổng nào (`BACKEND.md` còn trống, `docs/api/payments.md` chỉ nói "sandbox gateway"). Cần chốt tên cổng, tài khoản thử và `marking.env` trước 7/12 (xem rủi ro 3).
- Đề PA#4 đòi tài khoản demo `customer2` và `staff3` và biến `APP_NOW` trong `.env.example`. `FRONTEND.md` §3 chưa có hai tài khoản đó, và `APP_NOW` chưa có ở đâu trong repo.
- `docs/team/YEU-CAU.md` còn ghi định nghĩa R1–R9 và S1–S5 là "chưa đăng"; `docs/design/` chỉ có `README.md`, chưa có `data-model.md` như Sprint 0 ghi. `BACKEND.md` đòi mục Data model, nên mô hình dữ liệu sẽ nằm ở đó.
- Người review từng PR chọn khi mở PR (mục 6); bảng chuỗi nhánh ở 10.3 chỉ là gợi ý.

### 10.1 Chia việc theo tính năng và theo luật

Theo người sở hữu ở mục 2. Cột "File contract" là file trong `docs/api/` mà server phải trả lời đúng từng ví dụ.

| Tính năng | Chủ | File contract | Luật |
| --- | --- | --- | --- |
| F1 Trang chủ + danh mục | Hằng | `catalogue.md` | — |
| F2 Đăng nhập + vai trò | Vy | `auth.md` | S4 |
| F3 Hỏi studio (khách) | Hằng | `conversations-customer.md` | — |
| F4 Hội thoại (Admin) | Yến | `conversations-admin.md`, `notifications-admin.md` | — |
| F5 Kiểm tra trùng: hàm và endpoint | Vy | `availability.md` | R1 |
| F5 Kiểm tra trùng: màn Admin gọi hàm | Yến | dùng `availability.md` | R1 |
| F6 Đồng ý giờ (khách) | Hằng | `conversations-customer.md` (`proposal-answers`) | R2 |
| F6 Tạo booking (Admin) | Yến | `bookings-admin.md` | R2 |
| F7 Lịch của tôi, cọc, cổng thanh toán, nhắc lịch trong tài khoản | Vy | `bookings-customer.md`, `payments.md`, `reminders.md` | R3, R4, R8 |
| F7 Nhắc lịch bằng e-mail | Yến | `reminders.md` (phần gửi) | R9 |
| F8 Việc nhân viên + đăng ảnh xem trước | Hằng | `staff-jobs.md` | S4, S5 |
| F9 Chọn ảnh, trả 70%, Nhận ảnh | Hằng | `gallery.md` | R5, R6 |
| F10 Quản lý booking | Yến | `bookings-admin.md` | R7 |
| F11 Superadmin | Vy | `admin.md` | S4 |

Mỗi luật có **đúng một người sở hữu**: người đó viết test của luật, và là người trả lời khi giám khảo hỏi về luật đó. Test đặt trong `server/test/`, tên test bắt đầu bằng mã luật (ví dụ `R3 deposit amount comes from the package`).

| Luật | Chủ | Nơi server ép luật (đề xuất) | File test (đề xuất) |
| --- | --- | --- | --- |
| R1 Trùng người/phòng | Vy | `services/availability.js` | `R1-clash.test.js` |
| R2 Booking chỉ sau khi khách đồng ý | Yến | `services/bookings.js` (tạo booking) | `R2-agreement.test.js` |
| R3 Tiền do server tính | Vy | `services/money.js` | `R3-money.test.js` |
| R4 Cọc giữ chỗ, kiểm tra lại | Vy | `services/payments.js` | `R4-deposit.test.js` |
| R5 Chọn ảnh | Hằng | `services/gallery.js` | `R5-photo-choice.test.js` |
| R6 Các bước theo thứ tự | Hằng | `services/bookingFlow.js` (bảng chuyển trạng thái; chữ ký do Vy chốt, xem 10.2) | `R6-steps.test.js` |
| R7 Đổi giờ, hủy | Yến | `services/bookings.js` (đổi/hủy) | `R7-change-cancel.test.js` |
| R8 Cổng thanh toán thật | Vy | `services/gateway.js` | `R8-gateway.test.js` |
| R9 E-mail nhắc lịch | Yến | `services/reminders.js` và `npm run reminders` | `R9-reminder-mail.test.js` |
| S1 Truy vấn ghép chuỗi | Vy | `repositories/` (chỉ truy vấn có tham số; tên cột sắp xếp/lọc kiểm theo danh sách) | `S1-injection.test.js` |
| S2 Bí mật trong code | Vy | `config.js` (thiếu `JWT_SECRET` thì dừng) | `S2-secret.test.js` |
| S3 CORS | Vy | `app.js` | `S3-cors.test.js` |
| S4 Kiểm tra chủ sở hữu | Vy | `middleware/auth.js` và hàm kiểm tra chủ; mỗi chủ endpoint đặt kiểm tra trong truy vấn của mình | `S4-ownership.test.js` (bảng ca của đề) |
| S5 Upload | Hằng | `middleware/upload.js` | `S5-upload.test.js` |

### 10.2 Phần nền Vy làm trước, và các chữ ký dùng chung

Hằng và Yến chưa viết được endpoint thật khi chưa có khung server, kết nối CSDL, đăng nhập và hàm kiểm tra trùng. Vy làm phần nền thành các PR nhỏ, theo thứ tự dưới đây; **ngày là hạn merge sớm nhất cần có**, không phải ngày mở PR.

| PR | Nội dung | Hạn merge |
| --- | --- | --- |
| V0 | Rules file cho server và brief chuẩn của server, **trước dòng code server đầu tiên** (đề PA#4 tiêu chí 8): `AGENTS.md` thêm danh sách "never" của server (không `cors()` không tham số, không sửa test cho qua, không gói có script cài đặt, không ghép chuỗi vào truy vấn), một entry brief chuẩn của PA#4 (đưa `docs/api/`, R1–R9, S1–S5 làm ràng buộc; thứ tự test đỏ, commit, rồi code; tên CSDL, thư viện, biến trong `.env.example`; cách kiểm xong). Thêm `customer2` và `staff3` vào `FRONTEND.md` §3 và chép định nghĩa R1–R9, S1–S5 vào `YEU-CAU.md`. Mỗi dòng đổi `AGENTS.md` có một dòng trong `HARNESS.md` §1 cùng ngày | 5/12 |
| V1 | Khung `server/`: `package.json` và `package-lock.json`, `config.js`, `app.js` (`createApp`), bộ lỗi và xử lý lỗi một khuôn, hàm kiểm tra body, helper test, `.env.example`; **CI có dịch vụ PostgreSQL** (xem rủi ro 1) | 7/12 |
| V2 | Schema, seed chạy lại được (đủ 7 tài khoản demo, GS-1024, `APP_NOW`), đăng nhập, JWT (hết hạn ≤ 24 giờ), `bcryptjs`, middleware vai trò; S2, S3 và bảng chuyển trạng thái của booking | 8/12 |
| V3 | Hàm kiểm tra trùng R1, hàm tính tiền R3, endpoint `availability`; S1 (hàm truy vấn có tham số, danh sách tên cột sắp xếp/lọc) | 9/12 |
| V4 | Đổi contract `payments.md` trước (cổng sandbox, kết quả có chữ ký, cách xử lý kết quả gửi hai lần), rồi R3 (số tiền), R4 (cọc, kiểm tra lại, tạo nhắc lịch), R8 (cổng thật), `bookings-customer.md` | 11/12 |
| V5 | F11 (`admin.md`), danh sách nhắc lịch của khách, bảng ca S4 (`customer2`, `staff3`, `linh`, `thao`, không token) | 12/12 |

Các chữ ký hàm mà từ hai người trở lên cùng gọi. **Vy chốt, ở PR được ghi trong cột cuối; trong lúc chờ, người khác viết test theo chữ ký này và chỉ đổi khi Vy đã sửa nó trong PR, không sửa riêng trong code của mình.**

| Chữ ký (đề xuất) | Ai gọi | Chốt ở |
| --- | --- | --- |
| `config` (một module duy nhất đọc `process.env`): `port`, `databaseUrl`, `jwtSecret`, `corsOrigin`, `uploadDir`, `smtp`, `appNow` | mọi người | V1 |
| `new AppError(status, code, message, details)`; `code` lấy từ bảng trong `docs/api/README.md` | mọi người | V1 |
| `createApp({ db, now })`; `now()` trả `APP_NOW` nếu có, không thì giờ thật | mọi test, các hàm so ngày với "hôm nay" | V1 |
| `startTestServer()` trả `{ baseUrl, close }`, `resetDb()` đưa CSDL về seed | mọi test | V1 |
| `validateBody(schema)`: 400 `VALIDATION_FAILED` kèm `details.fields`, từ chối trường lạ | mọi endpoint ghi dữ liệu | V1 |
| `requireAuth`, `requireRole(...roles)`, `req.user = { id, role }` (vai trò đọc từ token) | mọi route | V2 |
| `assertTransition(booking, action)` ném 409 `INVALID_STATUS`; `action` là `deposit`, `pay-remaining`, `receive`, `cancel`, `reschedule` | F7, F9, F10 | V2 |
| `checkClash({ start, end, people, roomId, excludeBookingId }, { db })` trả `{ free, clashes, suggestions }`; khoảng nửa mở `[start, end)`; tên trường của kết quả theo `availability.md` | F5 (Vy), tạo booking và đổi giờ (Yến), kiểm tra lại khi cọc (Vy) | V3 |
| `depositFor(price)` (30%, làm tròn 1.000đ) và `remainingFor(price, deposit)`; số nguyên đồng | tạo booking (Yến), thanh toán (Vy) | V3 |
| `reminderDueAt(booking, leadHours)`: mốc sớm nhất trừ số giờ cài đặt | tạo nhắc (Vy, R4), gửi mail (Yến, R9) | V4 |

Hàm `mailer.send({ to, subject, text })` chỉ Yến dùng (R9) nên Yến tự chốt trong PR của mình.

### 10.3 Chuỗi nhánh nối tiếp và người review

Quy tắc ở mục 6: nhánh tạo từ nhánh chưa merge của đồng đội, tối đa 3 bậc đang mở cùng lúc, người làm tiếp review luôn phần trước, PR vào `main` chỉ mở sau khi PR trước đã merge. Mọi PR của Vy do Hằng hoặc Yến review; mỗi người review phần mình làm tiếp, để cả hai cùng hiểu phần nền (cần cho vấn đáp PA#6).

| Nhánh (đề xuất) | Tạo từ | Người làm | Người review | Hạn merge |
| --- | --- | --- | --- | --- |
| `vy/server-rules` (V0) | `main` | Vy | Yến | 5/12 |
| `vy/server-skeleton` (V1) | `main` | Vy | Hằng, vì Hằng viết test đỏ trên nhánh này trước | 7/12 |
| `vy/server-auth-seed` (V2) | `vy/server-skeleton` | Vy | Yến | 8/12 |
| `vy/server-clash-money` (V3) | `main` sau V2 | Vy | Yến, vì Yến gọi hàm trùng | 9/12 |
| `hang/f1-catalogue`, `hang/f3-conversations` | `main` sau V2 | Hằng | Vy | 9–10/12 |
| `yen/f4-conversations-admin` | `main` sau V2 | Yến | Vy | 9/12 |
| `yen/f6-create-booking` (R2) | `vy/server-clash-money` | Yến | Vy, và Yến review V3 | 10/12 |
| `vy/server-payments` (V4) | `vy/server-clash-money` | Vy | Hằng, vì Hằng làm tiếp R6 | 11/12 |
| `hang/f9-gallery-steps` (R5, R6) | `vy/server-payments` | Hằng | Vy, và Hằng review V4 | 12/12 |
| `hang/f8-staff-jobs-upload` (S5) | `main` sau V2 | Hằng | Vy | 11/12 |
| `vy/server-admin-s4` (V5) | `vy/server-payments` | Vy | Yến | 12/12 |
| `yen/f10-f7-reminders` (R7, R9) | `vy/server-admin-s4` | Yến | Vy, và Yến review V5 | 12/12 |

Số bậc mở cùng lúc không quá 3: V3 phải merge (9/12) trước khi `vy/server-payments` và nhánh của Yến ở dưới nó được mở PR. Nếu một PR ở giữa chuỗi chưa merge kịp, người làm tiếp **chờ**, không gộp hai việc vào một PR.

### 10.4 Chia file để ít đụng nhau

`server/README.md` ghi sẵn cấu trúc `routes → controllers → services → repositories`; V1 cập nhật README cho khớp những điều dưới đây.

- **Mỗi resource một bộ file**, tên theo file trong `docs/api/`: `routes/<resource>.js`, `controllers/<resource>.js`, `services/<resource>.js`, `repositories/<resource>.js`. Chủ resource (bảng 10.1) là người duy nhất sửa bộ file đó.
- **Một file đăng ký route dùng chung**, `routes/index.js`: mỗi người chỉ thêm **một dòng** cho resource của mình, trong PR của resource đó.
- **Schema theo migration có số**, `db/migrations/NNN-<resource>.sql`, thay cho một file `schema.sql` mà ai cũng sửa. Dải số cố định: Vy 000–099, Hằng 100–199, Yến 200–299; V2 viết bộ chạy migration theo thứ tự số.
- **Seed theo resource**, `db/seed/<resource>.js`, và `db/seed/index.js` liệt kê thứ tự chạy (mỗi người thêm một dòng). Mỗi seed xóa các dòng của chính nó rồi thêm lại trong một giao dịch, để `npm run seed` cho cùng một trạng thái trên CSDL rỗng và CSDL đã seed.
- **Test theo luật hoặc resource** trong `server/test/` (tên ở 10.1); helper chung ở `server/test/helpers/`, chỉ Vy sửa (V1).
- **Dependency** (`express`, `pg`, `jsonwebtoken`, `bcryptjs` ở V1; `multer` cho S5; thư viện gửi mail cho R9; thêm gì cho cổng thanh toán nếu cần): mỗi gói một commit riêng, một thành viên khác duyệt trước, ghi vào AI-LOG; chạy `npm ci --ignore-scripts` ngay sau khi thêm để chắc gói không cần script cài đặt.

### 10.5 Quy trình cho từng luật

Đề PA#4 tiêu chí 7 và 10 chấm thứ tự commit, nên mỗi luật đi đúng thứ tự này, **trong một nhánh, một PR**:

1. Nếu server cần contract khác, sửa `docs/api/<file>.md` và thêm dòng vào `## Changes` trong **commit riêng, trước** mọi commit code hoặc test của luật.
2. Commit test của luật, tên test bắt đầu bằng mã luật. Chạy nó và thấy nó **đỏ vì đúng lý do**, rồi mới commit. Mỗi test gửi HTTP thật vào app, và có kèm yêu cầu phải thành công (để một test không "xanh" chỉ vì endpoint chưa có).
3. Commit riêng trước mỗi lần nhờ trợ lý, để mỗi thay đổi của nó là một diff riêng.
4. Nhờ trợ lý làm test xanh, rồi **đọc `git diff -- server/test`**. Mọi thay đổi trong test mà mình không yêu cầu bị từ chối; trợ lý không được sửa test, contract hay seed cho qua, mà phải dừng và nói.
5. Một commit cho mỗi resource hoặc luật, message một câu tiếng Anh nói đã đổi gì.
6. Entry AI-LOG của task là **một file** (`docs/ai-log/entries/pa4/…`) cùng PR, viết cuối cùng; dòng "Went wrong" ghi test hay yêu cầu nào bắt được lỗi của trợ lý.
7. Không rebase, không amend, không gộp hay tách lịch sử sau khi xong: đề không tính lịch sử dựng lại.

### 10.6 Mốc theo ngày, tính lùi từ 16/12

Thứ trong tuần: 4/12 Thứ Sáu, 6/12 Chủ nhật, 13/12 Chủ nhật, 16/12 Thứ Tư. Mỗi lần CI chạy khoảng 5 phút (bước Mock tests chiếm khoảng 4 phút, đo ngày 4/12); mỗi PR tính ít nhất một vòng review, và ở PA#3 thời gian từ mở PR đến merge của PR do Hằng và Yến mở có trung vị 5,9 và 8,1 giờ. Kế hoạch giả định review xong trong 24 giờ; đây là đề xuất, chưa phải quy tắc.

| Ngày | Mốc |
| --- | --- |
| 4–5/12 | Nhóm đọc và chốt mục 10. Vy chọn cổng thanh toán sandbox và mở tài khoản thử. V0 merge. Hằng và Yến đọc contract của mình và liệt kê ca sai cho từng luật |
| 6–7/12 | V1 merge (có CI PostgreSQL). Hằng và Yến bắt đầu viết **test đỏ** trên nhánh tạo từ V1 |
| 8/12 | V2 merge: có CSDL, seed, đăng nhập. Bắt đầu viết endpoint thật |
| 9/12 | V3 merge (hàm trùng, tiền). F1 và F4 chạy. **Mốc "endpoint của mình chạy" của Sprint 3 (9/12) không giữ được** khi nền xong ngày 8/12; đề xuất dời mốc đó sang **11/12**, nhóm chốt |
| 11/12 | V4 merge (R3, R4, R8). Mọi endpoint ngoài F9, F10, F11 chạy |
| 12/12 | V5, F9 (R5, R6), F10 (R7), R9 merge. Mọi endpoint có test cho ca sai của luật nó. Vy build lại `client/dist/` trên server thật |
| 13/12 (CN) | **Demo chéo 3** trên API thật: GS-1024 đi hết luồng, tải lại giữa chừng vẫn còn dữ liệu, thử hai luật và một truy cập trái vai trò |
| 14/12 | Chạy thử theo cách chấm, từ **bản sao sạch**, không mạng: `node:22-slim` 1 CPU 1 GB, `postgres:17`, Mailpit, `npm ci --ignore-scripts`, `APP_NOW`; gửi mọi ví dụ trong `docs/api/` và mọi kiểm tra trong `BACKEND.md`. Vy chạy, Hằng hoặc Yến chạy lại trên máy mình. Danh sách lỗi |
| 15/12 | **Chỉ sửa lỗi.** `BACKEND.md` đủ 10 mục, tự đánh giá, PR dựng lại `AI-LOG.md` và `brief.md` (`npm run logs:build`, `logs:check`), tính cả thời gian review và CI của PR đó |
| 16/12 | Zip (có `.git`, có `client/dist/`, không `node_modules`, không `.env`, không `uploads`), tên file có tổng điểm tự chấm. Nộp **trước 20:00**, kèm `marking.env` bên cạnh zip. 20:00–22:00 chỉ dùng nếu bản nộp có lỗi |

PA#5 làm song song: mỗi sự cố, mỗi lần gate đỏ ghi vào `HARNESS.md` §3 **ngay trong ngày**, mỗi thay đổi `AGENTS.md` có một dòng ở §1 cùng PR. B5 viết contract từ 17/12 (mục 5).

### 10.7 Rủi ro và cách giảm

| # | Rủi ro | Cách giảm |
| --- | --- | --- |
| 1 | CI có bước "Server tests" chạy ngay khi `server/package.json` xuất hiện, nhưng CI chưa có PostgreSQL: mọi PR sau V1 đỏ nếu quên | V1 thêm dịch vụ `postgres:17` vào `.github/workflows/ci.yml` trong một commit riêng của chính PR đó; không bỏ qua hay tắt test để CI xanh |
| 2 | Phần nền chậm chặn cả nhóm; mốc 9/12 của Sprint 3 không giữ được (10.6) | V1 chỉ chứa khung; V2 tách riêng; Hằng và Yến viết test đỏ trên nhánh tạo từ V1 từ 6/12 để không ngồi chờ; dời mốc "endpoint chạy" sang 11/12 nếu nhóm đồng ý |
| 3 | Cổng thanh toán chưa chốt; thiếu `marking.env` chạy được thì R8 tính là chưa làm; máy chấm không nhận callback từ cổng | Vy chốt cổng và mở tài khoản sandbox trước 7/12; chọn cách xác nhận bằng chữ ký của kết quả trả qua trình duyệt hoặc bằng API hỏi trạng thái (không chỉ IPN/webhook); ghi tên cổng, host sandbox và thẻ thử vào `BACKEND.md`; thử một lần thanh toán thật trong ngày chốt |
| 4 | Vy là nút thắt: làm phần nền, review mọi PR của Hằng và Yến, và chỉ Vy hiểu server, trong khi vấn đáp PA#6 hỏi từng người | Mỗi chuỗi có một người làm tiếp review phần nền (10.3); một vòng review mỗi PR; ở demo chéo 13/12 mỗi người giải thích một hàm nền cho người kia, AI tắt |
| 5 | Chữ ký dùng chung đổi giữa chừng làm vỡ code của người khác | Chỉ đổi trong PR của Vy, nêu trong mô tả PR và nhắn nhóm; người khác không sửa riêng trong code của mình |
| 6 | Hai trợ lý đụng cùng file (`routes/index.js`, `package.json`, `package-lock.json`) | Mỗi trợ lý một worktree (mục 6); `routes/index.js` mỗi người thêm một dòng; `package-lock.json` chỉ đổi trong commit thêm dependency, sau khi merge `main` |
| 7 | `npm test` phải xong trong 5 phút trên 1 CPU và 1 GB: test của mock cộng lại khoảng 273 giây khi chạy từng file (đo 4/12, mỗi test mở một server riêng) | Test server mở app một lần cho mỗi file (`startTestServer` trong `before`) và đưa CSDL về seed giữa các test; đo thời gian `npm test` của server ngay sau V2; không sửa test của mock trong đợt này |
| 8 | Gói cần script cài đặt hoặc mã native làm `npm ci --ignore-scripts` hỏng ở máy chấm | Dùng `bcryptjs`, không dùng `bcrypt`; chạy `npm ci --ignore-scripts` sau mỗi dependency mới (10.4) |
| 9 | Trợ lý sửa test cho qua, hoặc test "xanh" khi endpoint chưa có | 10.5 bước 2 và 4: yêu cầu thành công trong cùng test; đọc `git diff -- server/test` sau mỗi yêu cầu; người review từ chối PR có commit "code" sửa file test |
| 10 | Quên dựng lại `AI-LOG.md` và `brief.md`, hoặc brief PA#4 không có brief chuẩn | Dựng lại ngày 15/12 theo `docs/ai-log/README.md`; `npm run logs:check` phải đạt; brief chuẩn nằm ở V0, trước code server |
| 11 | PR chờ review lâu: ở PA#3 có 7 PR chờ trên 24 giờ | PR nhỏ, một việc; review trong 24 giờ (đề xuất); làm nối tiếp để người sau không phải chờ merge |
| 12 | Mỗi người cần một PostgreSQL riêng và `DATABASE_URL` riêng (mỗi trợ lý một worktree, một cổng) | Thêm cách chạy PostgreSQL cục bộ vào `BACKEND.md` ở V2; không dùng CSDL đám mây (chuỗi kết nối có mật khẩu là bí mật, S2) |

### 10.8 Kế hoạch này giữ được tiêu chí nào, kiểm bằng gì

| Tiêu chí | Cách kế hoạch giữ | Kiểm bằng |
| --- | --- | --- |
| PA#4-1 Contract được phục vụ (15) | Mỗi ví dụ trong `docs/api/` là một test chạy vào server; đổi contract thì commit riêng, trước code, có dòng ở `## Changes` | Chạy theo cách chấm ngày 14/12 |
| PA#4-2 Luật R1–R9 (15) | Mỗi luật một chủ, một file test (10.1) | Bảng "Rules and checks" của `BACKEND.md`, test pass |
| PA#4-3 Cả luồng trên API thật (10) | `client/dist/` build lại 12/12, demo chéo 13/12, khởi động lại server không seed ngày 14/12 | Đi G1–G11 với tài khoản demo |
| PA#4-4 Cấu trúc, CSDL, seed (5) | 10.4: mô-đun theo resource, migration, seed chạy lại được | Chạy `npm run seed` hai lần, so trạng thái |
| PA#4-5 JWT và vai trò (10) | V2; test cho token sai khóa, `alg: none`, hết hạn, sửa nội dung | Test của V2 |
| PA#4-6 S1–S5 (15) | Chủ từng lỗ hổng (10.1); S4 có bảng ca của đề | Test S1–S5; tìm lịch sử commit để thấy không có bí mật |
| PA#4-7 Test (10) | 10.5: test đỏ trước, không sửa, không `.skip`; `npm test` ≤ 5 phút | Checkout commit thêm test, chạy, thấy đỏ; đo thời gian trên 1 CPU |
| PA#4-8 Brief và rules file (5) | V0 trước code server | Đọc `AGENTS.md` và entry brief chuẩn |
| PA#4-9 AI-LOG (10) | Mỗi task một file entry cùng PR; "Went wrong" ghi test bắt được lỗi; dựng lại 15/12 | `npm run logs:check`; đối chiếu với commit |
| PA#4-10 Lịch sử commit (5) | 10.5: contract, test, code là commit riêng theo thứ tự; không rebase | `git log` từng nhánh |
| PA#5-1 Rules file và lịch sử (15) | Mỗi thay đổi `AGENTS.md` (V0 và sau đó) có một dòng ở `HARNESS.md` §1 cùng PR | `git log --follow -p -- AGENTS.md` khớp §1 |
| PA#5-2 Gate chạy và có thể đỏ (25) | V1 thêm PostgreSQL và test server vào CI; mỗi gate cần một lần đỏ được ghi lại **khi nó thật sự xảy ra**, không dựng ra | `HARNESS.md` §2 và §3, `checks/ci-runs.png` |
| PA#5-3 Tự rà: gate bắt được gì (25) | Ghi sự cố trong ngày, nhất là lỗi mà test server bắt được ở PA#4 | `HARNESS.md` §3 |
| PA#5-4 AI-LOG cả dự án (20) | Như PA#4-9 | `AI-LOG.md` dựng từ các file entry |
| PA#5-5 Human gate (10) | Việc không hoàn tác bằng một lệnh (mở tài khoản sandbox, đính `marking.env`, nộp zip, gắn tag, merge, ngoại lệ tự merge) ghi ở `HARNESS.md` §4: ai làm, ghi ở đâu | Dòng tương ứng trong §4 |
| PA#5-6 Lịch sử harness (5) | Thay đổi CI và rules file đều là commit riêng, message nói đã đổi gì | `git log` của `.github/workflows/ci.yml` và `AGENTS.md` |

Chỗ đề chưa nói rõ: thứ tự gửi ví dụ khi một ví dụ cần trạng thái mà seed không có (đề bảo: mở đầu bằng các yêu cầu tạo trạng thái đó qua API và ghi một dòng dưới `## Changes`), và nhiều ví dụ hiện giả định dữ liệu của mock; việc rà từng ví dụ vào server cần làm khi V2 xong, chưa ước được ở đây.
