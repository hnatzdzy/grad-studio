# Kế hoạch sprint và phân công

> Tài liệu nội bộ. Ai làm xong việc thì **tick `[x]` trong cùng commit/PR với việc đó** (không tick dồn), để lịch sử khớp với thực tế.
> Cập nhật lần cuối: 7/12/2026 — bổ sung quyết định PO 34–36 và phần việc liên quan ở §10.1. Trước đó 4/12/2026: chia việc PA#4 để không ai phải chờ ai (mục 10). Ngày 25/11/2026: Vy nhận thêm màn F8 và F11, bỏ cột Review, dời hạn contract sang 27/11, mock sang 28/11 và màn sang 30/11 (mục 8). Ngày 22/11/2026: chia lại chủ tính năng và phân công PA#4–PA#6 (mục 7).

**24 December 2026.** The 23 December PA#5 dates below describe the original plan. See the [current course deadline and source](../../HARNESS.md#release-check) and the separate [PA#5 JPEG review decision](#pa5-jpeg-review-decision).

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

## 6. Quy tắc làm việc (tóm tắt — bản đầy đủ chuyển từ `AGENTS.md` sang mục cuối của file này)

- Một việc = một nhánh `<tên>/<việc>` = một PR = **ít nhất một commit dưới tên người làm** + **một file entry AI-LOG cùng PR** (`docs/ai-log/entries/pa4/…`, xem `docs/ai-log/README.md`). Trong PR tính năng **không sửa** `AI-LOG.md` và `brief.md` ở gốc; hai file đó được dựng lại từ các file entry lúc nộp.
- Mọi PR cần **một người khác tác giả duyệt** và **CI xanh** mới merge, kể cả PR chỉ đổi tài liệu. Vy review và merge PR của Hằng và Yến; PR của Vy do Hằng hoặc Yến review, rồi Hằng hoặc Yến merge được. Không ai push thẳng vào `main`.
- Ngày 12/12/2026, nhóm chốt ngoại lệ tạm thời cho điều kiện CI xanh tại [AGENTS.md §7, nay ở mục cuối](#former-agentsmd-7-git). Chỉ xét khi quyết định merge nếu lỗi duy nhất là so sánh nội dung JPEG đã xác minh. Tệp lịch cần PR và bằng chứng riêng. Backend vẫn ghi FAIL. Mỗi SHA phải được kiểm lại và có người khác tác giả duyệt. Dừng khi có hướng dẫn từ môn học hoặc lúc 22:00 ngày 23/12/2026 giờ Việt Nam (gia hạn ngày 15/12, xem quy định đầy đủ bên dưới), tùy mốc nào đến trước.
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

## 10. Kế hoạch PA#4 (chốt ngày 4/12)

Vy chốt ngày 4/12. Mục này **bổ sung** cho Sprint 3 (mục 3), không thay nó: Sprint 3 nói ai làm gì, mục này thêm thứ tự, người review, mốc theo ngày, các hàm dùng chung và rủi ro. Hạn nộp PA#4 là **Thứ Tư 16/12, 22:00** (nộp trước 20:00 để chạy `marking.env`); PA#5 và slide/video PA#6 là 23/12, khớp đề trong `docs/requires/` và Sprint 4. Mọi tên file `server/…` và tên hàm dưới đây là đề xuất, chốt khi review PR đầu tiên chứa chúng.

**Nguyên tắc: không ai phải chờ ai.** Phần nào hai người cùng cần, hoặc làm hai người đụng nhau, thì Vy làm, và làm **trước** khi Hằng và Yến viết code. Sau đó mỗi người chỉ làm phần của mình, trên dữ liệu seed và các hàm có sẵn: làm xong là xong. Vy nhận nhiều việc hơn để đổi lấy điều này.

**Chưa rõ hoặc còn thiếu** (nhóm bổ sung hoặc chốt, đừng đoán):

- Mỗi người còn bận gì khác trong 4–16/12: chưa có thông tin. Kế hoạch giả định ba người làm được như nhau mỗi ngày; ai bận thì sửa mốc bằng một commit riêng.
- Cổng thanh toán sandbox cho R8: mục 7 giao Vy chọn trước 3/12, nhưng trong repo chưa có tên cổng nào (`BACKEND.md` còn trống, `docs/api/payments.md` chỉ nói "sandbox gateway"). Cần chốt tên cổng, tài khoản thử và `marking.env` trước 7/12 (rủi ro 3).
- Đề PA#4 đòi tài khoản demo `customer2` và `staff3` và biến `APP_NOW` trong `.env.example`. `FRONTEND.md` §3 chưa có hai tài khoản đó, và `APP_NOW` chưa có ở đâu trong repo.
- `docs/team/YEU-CAU.md` còn ghi định nghĩa R1–R9 và S1–S5 là "chưa đăng"; `docs/design/` chỉ có `README.md`, chưa có `data-model.md` như Sprint 0 ghi. `BACKEND.md` đòi mục Data model, nên mô hình dữ liệu sẽ nằm ở đó.

### 10.1 Chia việc theo tính năng và theo luật

Giữ người sở hữu của mục 2: ai làm màn ở PA#3 thì làm luôn phía server của tính năng đó, để lúc vấn đáp ai cũng nói về code của mình. Hai thay đổi so với mục 2: `notifications-admin.md` (đọc dữ liệu của cả ba người) chuyển từ Yến sang Vy; phần lõi dùng chung của hội thoại, booking, việc và nhắc lịch do Vy viết (10.2), còn endpoint vẫn của người sở hữu.

| Tính năng | Chủ | File contract | Luật |
| --- | --- | --- | --- |
| F1 Trang chủ + danh mục | Hằng | `catalogue.md` | — |
| F2 Đăng nhập + vai trò | Vy | `auth.md` | S2, S3 |
| F3 Hỏi studio, F6 đồng ý giờ (phía khách) | Hằng | `conversations-customer.md` | — |
| F4 Hội thoại, đề xuất giờ (phía Admin) | Yến | `conversations-admin.md` | — |
| Chuông thông báo của Admin | Vy | `notifications-admin.md` | — |
| F5 Kiểm tra trùng: hàm và endpoint | Vy | `availability.md` | R1, S1 |
| F6 Tạo booking (Admin) | Yến | `bookings-admin.md` | R2 |
| F7 Lịch của tôi, cọc, cổng thanh toán, nhắc lịch trong tài khoản | Vy | `bookings-customer.md`, `payments.md`, `reminders.md` | R3, R4, R8 |
| F7 Nhắc lịch bằng e-mail | Yến | `reminders.md` (phần gửi) | R9 |
| F8 Việc nhân viên + đăng ảnh xem trước | Hằng | `staff-jobs.md` | S5 |
| F9 Chọn ảnh, Nhận ảnh | Hằng | `gallery.md` | R5, R6 |
| F10 Quản lý booking: đổi giờ, hủy, link file cuối | Yến | `bookings-admin.md` | R7 |
| F11 Superadmin | Vy | `admin.md` | — |
| Bảng ca S4 cho cả server, bộ chạy mọi ví dụ contract | Vy | mọi file | S4 |

Mỗi luật có **đúng một người sở hữu**: người đó viết test của luật và trả lời khi giám khảo hỏi về luật đó. Test đặt trong `server/test/`, tên test bắt đầu bằng mã luật (ví dụ `R3 deposit amount comes from the package`).

| Luật | Chủ | Nơi server ép luật (đề xuất) | File test (đề xuất) |
| --- | --- | --- | --- |
| R1 Trùng người/phòng | Vy | `services/availability.js` | `R1-clash.test.js` |
| R2 Booking chỉ sau khi khách đồng ý | Yến | `services/bookings-admin.js` (tạo booking) | `R2-agreement.test.js` |
| R3 Tiền do server tính | Vy | `services/money.js` | `R3-money.test.js` |
| R4 Cọc giữ chỗ, kiểm tra lại | Vy | `services/payments.js` | `R4-deposit.test.js` |
| R5 Chọn ảnh | Hằng | `services/gallery.js` | `R5-photo-choice.test.js` |
| R6 Các bước theo thứ tự | Hằng | `services/gallery.js` (Nhận ảnh) và `assertTransition` của Vy; bước trả 70% trong `services/payments.js` của Vy gọi cùng hàm đó | `R6-steps.test.js` |
| R7 Đổi giờ, hủy | Yến | `services/bookings-admin.js` (đổi/hủy) | `R7-change-cancel.test.js` |
| R8 Cổng thanh toán thật | Vy | `services/gateway.js` | `R8-gateway.test.js` |
| R9 E-mail nhắc lịch | Yến | `services/reminder-mail.js` và `npm run reminders` | `R9-reminder-mail.test.js` |
| S1 Truy vấn ghép chuỗi | Vy | `repositories/` (chỉ truy vấn có tham số; tên cột sắp xếp/lọc kiểm theo danh sách) | `S1-injection.test.js` |
| S2 Bí mật trong code | Vy | `config.js` (thiếu `JWT_SECRET` thì dừng) | `S2-secret.test.js` |
| S3 CORS | Vy | `app.js` | `S3-cors.test.js` |
| S4 Kiểm tra chủ sở hữu | Vy | `middleware/auth.js`; mỗi chủ endpoint đặt kiểm tra trong truy vấn của mình | `S4-ownership.test.js` (bảng ca của đề) |
| S5 Upload | Hằng | `middleware/upload.js` | `S5-upload.test.js` |

#### Bổ sung theo quyết định PO 34–36 (ghi nhận 07/12/2026)

Đối chiếu [quyết định PO 34–36](PO-DECISIONS.md) trước khi làm các phần dưới đây. Khi cần đổi hành vi API, người sở hữu cập nhật contract và commit trước, rồi bổ sung ca kiểm tra theo §10.5.

| Quyết định | Người phụ trách và việc cần làm |
| --- | --- |
| **34 · G8–G9 · Trả 70% và việc nhân viên** | **Hằng (API F8 và F9):** `staff-jobs.md` cần chặn chuyển ngược Chụp ảnh và Trang điểm trong lúc khoản 70% còn hạn, trả 409 kèm giờ hết hạn. Kiểm tra lại việc chuyển ngược sau thất bại hoặc hết hạn, khóa danh sách ảnh đã lưu gần nhất khi khoản được ghi nhận thành công (`gallery.md`), giữ Chụp ảnh và Trang điểm ở `Hoàn thành` sau khi đã trả, và chỉ cho bắt đầu Chỉnh ảnh sau khi đã ghi nhận trả 70%. **Vy (F7 và giao diện F8 N1–N3):** phối hợp dùng trạng thái và hạn từ thanh toán; hiển thị lý do khóa trên màn Staff và khóa lại nút trả 70% khi booking không còn đủ điều kiện. |
| **35 · G7, G9 · Kết quả thanh toán đến sau hạn** | **Vy (F7, `payments.md`):** dùng thời điểm nhận kết quả đã xác minh, lưu khoản thực thu đến muộn để đối soát mà không ghi có cho booking, kể cả khi khách đã tạo khoản mới. Dùng cùng hạn cho hệ thống và cổng thanh toán. **Yến (F10):** phối hợp với Vy để Admin thấy số tiền đã xác minh và nhãn `nhận sau hạn` trong phần theo dõi thanh toán. Studio hoàn tiền ngoài hệ thống. |
| **36 · G3, G5–G6 · Đổi yêu cầu trước khi tạo booking** | **Hằng (F3/F6 phía khách, `conversations-customer.md`):** yêu cầu đặt lịch mới khác ngày, giờ hoặc gói làm mất hiệu lực giờ cũ ngay; chat thường không tự đổi trạng thái. **Yến (F4/F6 phía Admin, `conversations-admin.md`, `bookings-admin.md`):** chặn tạo bằng giờ cũ và hiện lý do, chỉ mở lại sau khi khách đồng ý đề xuất mới. Khi chỉ thêm Thuê trang phục, giữ giờ đã chốt và ghi extra lúc tạo; nếu cần thêm nhân sự hoặc thời gian, kiểm tra lịch rồi đề xuất lại. **Vy:** phối hợp nếu cần cập nhật phần lõi hội thoại hoặc hàm kiểm tra trùng dùng chung. |

#### Bổ sung quyết định PO 37–39 về thanh toán (ghi nhận 08/12/2026)

Nguồn và nguyên văn nằm ở [PO-DECISIONS.md, dòng 37–39](PO-DECISIONS.md). Vy yêu cầu ghi nhận nội dung đã chọn trong chat; link câu hỏi/trả lời và ngày đăng Facebook chưa được cung cấp. Đây là ghi chú công việc cần thực hiện, không phải xác nhận các API đã đạt. Không sửa API/contract của đồng đội trong task tài liệu này.

| Chủ | Ảnh hưởng và việc cần làm |
| --- | --- |
| **Vy — F7, R8; PO 37** | UI hiện đã có **Tiếp tục khoản thanh toán**, nhưng `services/payments.js:create` chưa chặn thêm khoản đang chờ cùng booking/cùng đợt. Bổ sung kiểm tra phía server trong transaction có khóa booking, trước khi tạo đơn ở bất kỳ cổng nào; từ chối 409 kèm giờ hết hạn, kể cả khi đổi VNPay/ZaloPay. Rà cả cọc và 70%, nhiều tab/gửi lặp/đồng thời, cho tạo lại sau hết hạn hoặc kết quả hủy/thất bại đã xác minh. Không coi đóng tab/mất mạng là thất bại; không bắt buộc thêm API hủy chủ động. Dùng hạn đồng bộ với từng cổng, không ép chung 15 phút. Contract thanh toán đổi thì Vy commit trước code, thêm test đỏ trước triển khai. |
| **Vy — F7, R4; PO 38** | Luồng hiện có đã giữ booking `Chờ cọc 30%` khi nhận cọc nhưng kiểm lại bị trùng, ghi cọc đã thanh toán và ẩn nút trả cọc lại. Rà/test đủ thông tin đã nhận cọc, số tiền, studio liên hệ đổi giờ ở danh sách/chi tiết khách; bảo vệ bằng server, không chỉ ẩn nút. Không tự thay giao diện hoặc thêm trạng thái nếu nội dung hiện tại đã rõ. |
| **Yến — F10, API/màn booking Admin; PO 38–39** | Phối hợp bảo lưu cọc hợp lệ khi đổi lịch theo PO 19; phân biệt với khoản nhận sau hạn không ghi có. `paymentOut` ở nhánh Admin đã đọc chưa xuất `lateReceipt`, và UI hiện có chưa hiện nhãn/số tiền nhận sau hạn. Bổ sung contract DTO rồi API và **chi tiết booking**: số tiền đã xác minh, nhãn nhận sau hạn, ghi chú hoàn tiền ngoài hệ thống. Danh sách là tùy chọn, không làm màn theo dõi riêng. Không biến khoản này thành cọc/70% đã thanh toán hay dùng nó để tự chuyển booking. Không trả toàn bộ dữ liệu gateway ra client. Test cả trường hợp khoản cũ nhận sau hạn nhưng khoản mới đã thanh toán. |
| **Vy phối hợp Yến — dữ liệu PO 39** | F7 đã lưu `gateway_response.lateReceipt` với số tiền đã xác minh, provider, transactionId, receivedAt và nhãn; tiền đến muộn không đổi booking. Vy duy trì tính đúng/idempotent của bản ghi; Yến chọn DTO an toàn của resource mình và hiển thị phần Admin. Không giao phần UI Admin cho Vy và không yêu cầu chức năng hoàn tiền trong hệ thống. |
| **Hằng — F9, luồng trả 70%/test tích hợp R6; PO 37, 39** | `ChoosePhotosPage` hiện dùng `usePaymentStart` chung của Vy. Rà khi đã có khoản 70% còn hạn thì tiếp tục khoản cũ; nếu nhận 409 do tab khác tạo trước thì hiển thị thông báo và cập nhật từ API, không tự tạo giao dịch khác hoặc đổi cổng để né chặn. Phần chống trùng vẫn do Vy sửa ở thanh toán dùng chung. Khi kiểm R6 chỉ công nhận phần 70% đã ghi nhận hợp lệ, không coi `lateReceipt` là đã trả đủ. Không phát sinh thay đổi độc lập cho F1/F3/F6/F8 hay luật R5 chỉ từ ba câu trả lời này; chỉ sửa phần tích hợp nếu rà thấy thiếu. |

Mốc bàn giao: mỗi người cập nhật contract thuộc resource mình trước code và dùng test đỏ theo §10.5. Những nhận xét về code trên là kết quả đọc `origin/main` ở `6a0a1a1` và nhánh `origin/yen/bookings-admin` ở `715b96c`; phải kiểm lại khi triển khai trên nhánh mới nhất. Không tính ghi chú này là đã sửa xong các phần nêu trên.

### 10.2 Phần nền của Vy, và mọi thứ dùng chung

**PO 36 — bàn giao helper ngày 8/12:** Vy bổ sung migration và thao tác dùng chung theo [hợp đồng nội bộ PO36](../design/po36-conversation-core.md). Hằng gọi vô hiệu hóa trước khi lưu bookingRequest mới, cùng transaction và khóa hội thoại; truyền phân loại trang phục từ server, không lấy từ body khách. Yến tạo booking trong cùng khóa và đọc lại đề xuất hiện tại sau khi khóa, chặn `invalidated`. Contract DTO/endpoint PO36 của hai bạn chưa được gửi ở thời điểm bắt đầu task; phần tích hợp phải kiểm riêng sau, không tính test helper là đã xong API. Giữ nguyên lịch sử và không sửa nhánh PR #80.

Hằng và Yến chỉ phải chờ **hai PR đầu** của Vy. Ngày là hạn merge.

| PR | Nội dung | Hạn merge |
| --- | --- | --- |
| V0 | Rules file và brief chuẩn cho server, **trước dòng code server đầu tiên** (đề PA#4 tiêu chí 8): `AGENTS.md` thêm danh sách "never" của server (không `cors()` không tham số, không sửa test, contract hay seed cho qua, không gói có script cài đặt, không ghép chuỗi vào truy vấn); một entry brief chuẩn của PA#4 (đưa `docs/api/`, R1–R9, S1–S5 làm ràng buộc; thứ tự test đỏ, commit, rồi code; tên CSDL, thư viện, biến trong `.env.example`; cách kiểm xong). Thêm `customer2`, `staff3` vào `FRONTEND.md` §3; chép định nghĩa R1–R9, S1–S5 vào `YEU-CAU.md`; đổi chủ `notifications-admin.md` sang Vy trong bảng Resources của `docs/api/README.md` (commit riêng). Mỗi dòng đổi `AGENTS.md` có một dòng trong `HARNESS.md` §1 | 5/12 |
| V1 | Khung `server/`: `package.json` và `package-lock.json`, `config.js`, `app.js` (`createApp`), bộ lỗi và xử lý lỗi một khuôn, `validateBody`, `requireAuth`, `requireRole`, `.env.example`; **CI có dịch vụ PostgreSQL** (rủi ro 1). Helper test: `startTestServer`, `resetDb`, `tokenFor(name)` (ký token bằng `JWT_SECRET` của môi trường test, nên không ai phải chờ endpoint đăng nhập), `setBookingState`, `setConversationState`. **Chữ ký của mọi hàm dùng chung ở bảng dưới**, thân hàm có thể chỉ ném lỗi "chưa làm", để Hằng và Yến viết test từ 5/12 | 5/12 |
| V2 | **Toàn bộ schema** (mọi bảng, từ `mock/data`); **seed đủ mọi trạng thái của câu chuyện** (7 tài khoản demo, GS-1024, lịch bận của Mai, một hội thoại đã đồng ý và một chưa đồng ý, việc của nhân viên, ảnh xem trước, nhắc lịch, cài đặt mặc định 24 giờ, `APP_NOW`); thân của mọi hàm dùng chung, mỗi hàm có test | 7/12 |

Các hàm dùng chung, Vy viết, người khác chỉ gọi. Ai cần đổi thì báo Vy; Vy đổi trong PR của mình và nhắn nhóm, không ai sửa riêng trong code của mình.

| Hàm (đề xuất) | Ai gọi |
| --- | --- |
| `config` (module duy nhất đọc `process.env`): `port`, `databaseUrl`, `jwtSecret`, `corsOrigin`, `uploadDir`, `smtp`, `appNow` | mọi người |
| `new AppError(status, code, message, details)`; `code` lấy từ bảng trong `docs/api/README.md` | mọi người |
| `createApp({ db, now })`; `now()` trả `APP_NOW` nếu có, không thì giờ thật | mọi test, mọi hàm so ngày với "hôm nay" |
| `validateBody(schema)`: 400 `VALIDATION_FAILED` kèm `details.fields`, từ chối trường lạ | mọi endpoint ghi dữ liệu |
| `requireAuth`, `requireRole(...roles)`, `req.user = { id, role }` (vai trò đọc từ token) | mọi route |
| `startTestServer()`, `resetDb()`, `tokenFor(name)`, `setBookingState(code, state)`, `setConversationState(id, state)` | mọi test |
| `checkClash({ start, end, people, roomId, excludeBookingId })` trả `{ free, clashes, suggestions }`; khoảng nửa mở `[start, end)`; tên trường theo `availability.md` | F5 (Vy), tạo booking và đổi giờ (Yến), kiểm tra lại khi cọc (Vy) |
| `depositFor(price)` (30%, làm tròn 1.000đ), `remainingFor(price, deposit)`; số nguyên đồng | tạo booking (Yến), thanh toán (Vy) |
| `assertTransition(booking, action)` ném 409 `INVALID_STATUS`; `action` gồm `deposit`, `pay-remaining`, `receive`, `cancel`, `reschedule` | thanh toán (Vy), Nhận ảnh (Hằng), đổi giờ và hủy (Yến) |
| Lõi hội thoại: `proposeTime(conversationId, slot)`, `answerProposal(conversationId, proposalId, answer)`, `setConversationStatus(id, status)`; đề xuất mới thay đề xuất cũ | đồng ý giờ (Hằng), đề xuất giờ (Yến), tạo booking (Yến) |
| `scheduleReminders(booking)`: tạo hoặc thay nhắc theo mốc sớm nhất và số giờ cài đặt | cọc (Vy, R4), đổi giờ (Yến) |
| `createJobsForBooking(booking, people)`, `assignStaff(booking)` | tạo booking (Yến), cọc (Vy); Hằng chỉ đổi trạng thái việc và thêm ảnh |

Hàm `mailer.send({ to, subject, text })` chỉ Yến dùng (R9) nên Yến tự viết.

### 10.3 Chỗ còn phụ thuộc, và người review

**Trước 7/12** Hằng và Yến đọc contract, liệt kê ca sai, rồi từ 5/12 viết test đỏ theo chữ ký ở V1. **Từ 7/12** không ai chờ code của ai:

| Chỗ từng phải chờ | Bây giờ |
| --- | --- |
| Đồng ý giờ (Hằng) và đề xuất giờ (Yến) cùng ghi một hội thoại | Cả hai gọi lõi hội thoại của Vy; seed có sẵn đề xuất |
| Tạo booking (Yến, R2) cần "khách đã đồng ý" | Test đặt trạng thái bằng `setConversationState` |
| Đổi giờ (Yến, R7) cần hàm trùng | `checkClash` có từ V2 |
| R9 (Yến) cần nhắc lịch và số giờ cài đặt | Có trong seed và `scheduleReminders` |
| Nhận ảnh (Hằng, R6) cần đã trả đủ và có link file | Test đặt trạng thái bằng `setBookingState` |
| Ca "trả 70% quá sớm" trong test R6 của Hằng gọi thanh toán của Vy | Test đỏ tới khi thanh toán của Vy xong (11/12), nhưng Hằng không phải ngồi chờ: làm hết phần còn lại |
| Bảng ca S4, bộ chạy contract, chuông thông báo cần endpoint của cả nhóm | Vy chờ, Hằng và Yến không |

**Người review.** V1 do Hằng review, V2 do Yến review, **trong ngày** vì cả nhóm đang chờ hai PR này. Các PR sau của Vy luân phiên Hằng và Yến, và mỗi người review PR của Vy có hàm mình gọi, để hiểu nó khi vấn đáp. PR của Hằng và Yến do Vy review và merge (mục 6). Chờ review không chặn việc: được tạo nhánh tiếp từ nhánh chưa merge của mình, hoặc từ nhánh V1, V2 trước khi chúng merge (tối đa 3 bậc).

### 10.4 Chia file để ít đụng nhau

`server/README.md` ghi sẵn cấu trúc `routes → controllers → services → repositories`; V1 cập nhật README cho khớp những điều dưới đây.

- **Mỗi resource một bộ file**, tên theo file trong `docs/api/`: `routes/<resource>.js`, `controllers/<resource>.js`, `services/<resource>.js`, `repositories/<resource>.js`. Chủ resource (bảng 10.1) là người duy nhất sửa bộ file đó. Các hàm dùng chung (10.2) nằm trong file riêng của Vy.
- **Một file đăng ký route dùng chung**, `routes/index.js`: mỗi người chỉ thêm **một dòng** cho resource của mình.
- **Schema theo migration có số**, `db/migrations/NNN-<tên>.sql`. Toàn bộ bảng do Vy viết ở V2 (dải 000–099). Nếu sau đó ai cần thêm cột, thêm bằng migration trong dải của mình: Hằng 100–199, Yến 200–299.
- **Seed** do Vy viết ở V2, chia file theo resource (`db/seed/<resource>.js`, thứ tự trong `db/seed/index.js`); mỗi file xóa các dòng của nó rồi thêm lại trong một giao dịch, để `npm run seed` cho cùng một trạng thái trên CSDL rỗng và CSDL đã seed.
- **Test theo luật hoặc resource** trong `server/test/` (tên ở 10.1); helper chung ở `server/test/helpers/`, chỉ Vy sửa.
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

Thứ trong tuần: 4/12 Thứ Sáu, 6/12 Chủ nhật, 13/12 Chủ nhật, 16/12 Thứ Tư. Mỗi lần CI chạy khoảng 5 phút (bước Mock tests chiếm khoảng 4 phút, đo ngày 4/12). Ở PA#3, thời gian từ mở PR đến merge của PR do Hằng và Yến mở có trung vị 5,9 và 8,1 giờ; kế hoạch giả định review xong trong 24 giờ (đề xuất, chưa phải quy tắc), riêng V1 và V2 review trong ngày.

| Ngày | Vy | Hằng | Yến |
| --- | --- | --- | --- |
| 4–5/12 | Chọn cổng thanh toán, mở tài khoản sandbox. V0 và V1 merge | Đọc contract, liệt kê ca sai cho R5, R6, S5; review V1 | Đọc contract, liệt kê ca sai cho R2, R7, R9 |
| 5–7/12 | V2: schema, seed, các hàm dùng chung | Viết test đỏ theo chữ ký ở V1 | Viết test đỏ theo chữ ký ở V1; review V2 |
| 8–9/12 | F2 đăng nhập (S2, S3); F5 endpoint (R1, S1); bộ chạy ví dụ contract | F1 `catalogue`; F3 và F6 phía khách | F4 `conversations-admin` |
| 9–10/12 | F7: `bookings-customer`, bắt đầu thanh toán | F8 `staff-jobs`, upload S5 | F6 tạo booking (R2) |
| 10–11/12 | F7: cổng thật (R3, R4, R8) | F9: chọn ảnh R5, Nhận ảnh R6 | F10 đổi giờ, hủy (R7), link file cuối |
| 11–12/12 | F11, `notifications-admin`, nhắc lịch trong tài khoản, bảng ca S4; build lại `client/dist/` trên server thật | Điền dòng R5, R6, S5 và mục Uploads trong `BACKEND.md` | R9 e-mail nhắc lịch, thử với Mailpit; điền dòng R2, R7, R9 trong `BACKEND.md` |
| 13/12 (CN) | **Demo chéo 3** trên API thật: GS-1024 đi hết luồng, tải lại giữa chừng vẫn còn dữ liệu, thử hai luật và một truy cập trái vai trò | Cùng demo | Cùng demo |
| 14/12 | Chạy thử theo cách chấm từ **bản sao sạch**, không mạng: `node:22-slim` 1 CPU 1 GB, `postgres:17`, Mailpit, `npm ci --ignore-scripts`, `APP_NOW`; gửi mọi ví dụ và mọi kiểm tra trong `BACKEND.md`. Lập danh sách lỗi theo chủ | Chạy lại bước đó trên máy mình; sửa lỗi của mình | Sửa lỗi của mình |
| 15/12 | **Chỉ sửa lỗi.** `BACKEND.md` đủ 10 mục, tự đánh giá, PR dựng lại `AI-LOG.md` và `brief.md` (`npm run logs:build`, `logs:check`) | Sửa lỗi; dòng tự đánh giá của phần mình | Sửa lỗi; dòng tự đánh giá của phần mình |
| 16/12 | Zip (có `.git`, có `client/dist/`, không `node_modules`, không `.env`, không `uploads`), tên file có tổng điểm tự chấm. Nộp **trước 20:00**, kèm `marking.env` bên cạnh zip. 20:00–22:00 chỉ dùng nếu bản nộp có lỗi | | |

Mốc 9/12 của Sprint 3 ("endpoint của mình chạy, có test cho ca sai") đọc là: mỗi người có ít nhất một endpoint chạy với test; đủ mọi endpoint là 12/12.

PA#5 làm song song: mỗi sự cố, mỗi lần gate đỏ ghi vào `HARNESS.md` §3 **ngay trong ngày**, mỗi thay đổi `AGENTS.md` có một dòng ở §1 cùng PR. B5 viết contract từ 17/12 (mục 5).

### 10.7 Rủi ro và cách giảm

| # | Rủi ro | Cách giảm |
| --- | --- | --- |
| 1 | CI có bước "Server tests" chạy ngay khi `server/package.json` xuất hiện, nhưng CI chưa có PostgreSQL: mọi PR sau V1 đỏ nếu quên | V1 thêm dịch vụ `postgres:17` vào `.github/workflows/ci.yml` trong một commit riêng của chính PR đó; không bỏ qua hay tắt test để CI xanh |
| 2 | **V2 trễ thì cả nhóm trễ**: mọi người chờ schema, seed và các hàm dùng chung | V1 có sẵn chữ ký của mọi hàm, nên Hằng và Yến viết test từ 5/12; V1 và V2 được review trong ngày; Vy không nhận việc khác trước khi V2 merge |
| 3 | Cổng thanh toán chưa chốt; thiếu `marking.env` chạy được thì R8 tính là chưa làm; máy chấm không nhận callback từ cổng | Vy chốt cổng và mở tài khoản sandbox trước 7/12; xác nhận bằng chữ ký của kết quả trả qua trình duyệt hoặc bằng API hỏi trạng thái (không chỉ IPN/webhook); ghi tên cổng, host sandbox và thẻ thử vào `BACKEND.md`; thử một lần thanh toán thật trong ngày chốt |
| 4 | Vy nhiều việc nhất (phần nền, mọi hàm dùng chung, 4 tính năng và chuông thông báo, 9 luật, bảng S4, nộp bài) và review mọi PR của Hằng và Yến | Đây là lựa chọn của Vy để không ai phải chờ. Một vòng review mỗi PR; nếu Vy trễ quá một ngày ở F7 hoặc F11, nhóm chia lại bằng commit riêng |
| 5 | Chỉ Vy hiểu các hàm dùng chung, trong khi vấn đáp PA#6 hỏi từng người | Mỗi người review PR của Vy có hàm mình gọi (10.3); ở demo chéo 13/12 mỗi người giải thích một hàm dùng chung mà mình gọi, AI tắt; Sprint 5 giữ buổi giải thích code của nhau |
| 6 | Hàm dùng chung đổi giữa chừng làm vỡ code của người khác | Chỉ Vy đổi, trong PR của mình, nêu trong mô tả PR và nhắn nhóm |
| 7 | Hai trợ lý đụng cùng file (`routes/index.js`, `package.json`, `package-lock.json`) | Mỗi trợ lý một worktree (mục 6); `routes/index.js` mỗi người thêm một dòng; `package-lock.json` chỉ đổi trong commit thêm dependency, sau khi merge `main` |
| 8 | `npm test` phải xong trong 5 phút trên 1 CPU và 1 GB: test của mock cộng lại khoảng 273 giây khi chạy từng file (đo 4/12, mỗi test mở một server riêng) | Test server mở app một lần cho mỗi file (`startTestServer` trong `before`) và đưa CSDL về seed giữa các test; đo thời gian `npm test` của server ngay sau V2; không sửa test của mock trong đợt này |
| 9 | Gói cần script cài đặt hoặc mã native làm `npm ci --ignore-scripts` hỏng ở máy chấm | Dùng `bcryptjs`, không dùng `bcrypt`; chạy `npm ci --ignore-scripts` sau mỗi dependency mới (10.4) |
| 10 | Trợ lý sửa test cho qua, hoặc test "xanh" khi endpoint chưa có | 10.5 bước 2 và 4; đọc `git diff -- server/test` sau mỗi yêu cầu; người review từ chối PR có commit "code" sửa file test |
| 11 | Quên dựng lại `AI-LOG.md` và `brief.md`, hoặc brief PA#4 không có brief chuẩn | Dựng lại ngày 15/12 theo `docs/ai-log/README.md`; `npm run logs:check` phải đạt; brief chuẩn nằm ở V0, trước code server |
| 12 | Mỗi người cần một PostgreSQL riêng và `DATABASE_URL` riêng | Thêm cách chạy PostgreSQL cục bộ vào `BACKEND.md` ở V1; không dùng CSDL đám mây (chuỗi kết nối có mật khẩu là bí mật, S2) |

### 10.8 Kế hoạch này giữ được tiêu chí nào, kiểm bằng gì

| Tiêu chí | Cách kế hoạch giữ | Kiểm bằng |
| --- | --- | --- |
| PA#4-1 Contract được phục vụ (15) | Bộ chạy mọi ví dụ trong `docs/api/` vào server (Vy); đổi contract thì commit riêng, trước code, có dòng ở `## Changes` | Chạy theo cách chấm ngày 14/12 |
| PA#4-2 Luật R1–R9 (15) | Mỗi luật một chủ, một file test (10.1) | Bảng "Rules and checks" của `BACKEND.md`, test pass |
| PA#4-3 Cả luồng trên API thật (10) | `client/dist/` build lại 12/12, demo chéo 13/12, khởi động lại server không seed ngày 14/12 | Đi G1–G11 với tài khoản demo |
| PA#4-4 Cấu trúc, CSDL, seed (5) | 10.4: mô-đun theo resource, migration, seed chạy lại được | Chạy `npm run seed` hai lần, so trạng thái |
| PA#4-5 JWT và vai trò (10) | F2 của Vy; test cho token sai khóa, `alg: none`, hết hạn, sửa nội dung | Test của F2 |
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

Chỗ đề chưa nói rõ: nhiều ví dụ trong `docs/api/` hiện giả định dữ liệu của mock. Đề cho phép một file mở đầu bằng các yêu cầu tạo trạng thái mà seed không có, kèm một dòng dưới `## Changes`; việc rà từng ví dụ vào server làm khi bộ chạy contract xong (8–9/12), chưa ước được ở đây.

## Rules moved from AGENTS.md: git, never, done (in English, as written)

Moved here word for word from `AGENTS.md` on 20 December 2026, when the rules file was cut to a two-minute read for PA#5 (see `HARNESS.md`, *Rules file timeline*). A reference to "AGENTS.md §n" in an older document means the section of the same number below.

### Former AGENTS.md §7. Git

- Branch per task: `<name>/<task>`, e.g. `vy/f5-clash-check`, `hang/f9-gallery`, `yen/f10-manage-bookings`.
- Commit under the real author's name (`git config user.name`). An assistant never commits as itself and does not add `Co-Authored-By` lines; AI use is recorded in `AI-LOG.md`.
- **One commit per part**: contract, mock, screen, endpoint, test each in their own commit. The message is an English sentence saying what changed (`Add deposit endpoint to payments contract`), never `update` or `fix`.
- Commit **before** each request to the assistant, so each of its changes is its own diff. Contract, then mock, each committed before the front-end code that uses them.
- Before every commit: `npm run check` passes.
- Open a pull request into `main` and name the reviewer in its description (whoever opens the pull request picks the reviewer; see `docs/team/KE-HOACH.md` §6). **Every pull request is approved by a member other than its author, whatever it changes.** Vy reviews and merges the pull requests of Hằng and Yến; a pull request of Vy is reviewed by Hằng or Yến, and either of them may merge it once it is approved and CI is green. Nobody merges a pull request that no other member has approved. CI must be green. Merge with **a merge commit** (no squash, no rebase) so commit ids quoted in `AI-LOG.md` stay valid.
- **Temporary PA#4 exception to the green CI requirement only (12 December 2026).** [Vy](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7649420240), [Yến](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7649791542) and [Hằng](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7651085601) agreed to the following manual review procedure. It takes effect once this policy lands on `main` and expires at **22:00 on 23 December 2026 (Vietnam time, UTC+7)** or upon course guidance, whichever comes first. Then the ordinary green CI rule applies. It first expired at 22:00 on 16 December 2026; on 15 December 2026, after the PA#4 hand-in moved to 23 December, the three members agreed outside GitHub to extend it to the new hand-in time (as Vy reported), and Hằng and Yến confirm that on the pull request that makes this change. Nothing else in the procedure changed.
  1. Keep the original checker, `--strict-values`, runner, workflow and branch protections intact. Report backend **FAIL**. Only the team’s merge decision may allow the strict body mismatch for the JPEG example in `gallery.md` (`GET /api/previews/ph-GS-1020-001`). Consider the iCalendar example in `calendar.md` (`GET /api/bookings/GS-1020/calendar`) separately only after its own PR, SHA, evidence and review. Identify each example by request and expected response, even if line numbers move.
  2. An independent reviewer must verify the exact PR head SHA, record the CI run ID, server test counts, every failing result and its detail on the PR, and approve that revision. The expected and actual HTTP status must both be 200. The only allowed diagnostic is `value: the example shows no body, the answer has …` for the verified file bytes. All other examples, endpoints, gates, build and server tests must pass.
  3. Attach sanitized HTTP evidence on that SHA for access controls, status, Content-Type and actual file contents. Record who reviewed and authorized the decision. Stop for missing evidence, any other error or expiry. Recheck after every SHA change. Keep prior failures in the record. All other review and merge requirements remain in force.
- A branch may start from an unmerged branch of a teammate, at most three levels deep, so that a member does not wait for a merge. The member who continues also reviews the earlier part. Open the pull request of the later branch into `main` only after the earlier one is merged, and bring the earlier branch in with a merge commit, never a rebase.

### PA5 JPEG review decision

**24 December 2026 · scope agreed, activation requires a public record on [#113](https://github.com/hnatzdzy/grad-studio/pull/113).** [Vy proposed the scope](https://github.com/hnatzdzy/grad-studio/pull/113#issuecomment-7997589549), [Yến accepted with verification conditions](https://github.com/hnatzdzy/grad-studio/pull/113#issuecomment-7997922319) and [Hằng agreed](https://github.com/hnatzdzy/grad-studio/pull/113#issuecomment-8019225845). The PA#4 rule above expired at 22:00 on 23 December. That record stands.

- **Start.** [Hằng proposed recording the decision on #113 itself](https://github.com/hnatzdzy/grad-studio/pull/113#issuecomment-8020017640). [Vy agreed and asked Yến to confirm that mechanism](https://github.com/hnatzdzy/grad-studio/pull/113#issuecomment-8020514035). Use the later GitHub creation time (Vietnam time, UTC+7) of the #113 comment linking this decision commit and the last of the three explicit confirmations of that mechanism. Record the links and actual start time on #113. Until both conditions are documented, including Yến's separate confirmation, require green CI. No backdating. Once effective, reviewers may apply this decision to #113 itself before it reaches `main`.
- **Limits.** Only #113, the PA#5 root log rebuild PR and the final PA#5 evidence PR qualify. Stop at **22:00 on 30 December 2026 (UTC+7)** or earlier course guidance, whichever comes first. This internal cutoff neither sets nor extends the course deadline. No other PR or PA#6 qualifies.
- **Only permitted mismatch.** For the team's green CI merge condition only, inspect `GET /api/previews/ph-GS-1020-001` (`gallery.md:444`, identified by request and response if lines move). Require expected/actual 200/200, `ok: false`, `problems: []` and exactly one known JPEG body note, `value: the example shows no body, the answer has …`. Report backend **FAIL**. Keep the checker, `--strict-values`, runner, workflow and branch protections unchanged.
- **Each PR, each HEAD.** An independent reviewer verifies and records the full SHA, push and pull request CI runs, both artifacts, server test counts and the exact failure. Attach sanitized HTTP results for all eight access cases, including statuses, MIME types, byte counts, SHA-256 and byte comparison with the seed for both authorized images. All other examples, coverage, tests, build and gates must pass. Stop for other errors, missing evidence or expiry. Require fresh evidence and independent approval on each new SHA. Record the reviewer and merge decision separately. Agreement on this procedure grants neither approval nor permission to merge.

#### Extension of the PA5 JPEG review decision (26 December 2026)

**Scope agreed on [#116](https://github.com/hnatzdzy/grad-studio/pull/116); activation requires a public record there.** [Yến proposed it](https://github.com/hnatzdzy/grad-studio/pull/116#issuecomment-8089489064), [Hằng agreed](https://github.com/hnatzdzy/grad-studio/pull/116#issuecomment-8089552794) and [Vy agreed](https://github.com/hnatzdzy/grad-studio/pull/116#issuecomment-8097283767) at 23:03:11 on 26 December 2026 (UTC+7). The decision above stays as it was, with its dates and its limits. This section only widens *Limits* of that decision. Everything else in the decision applies unchanged.

- **Why.** After the `final` tag, Yến's check of that build found faults in code that the first scope did not cover. Fixing them needs pull requests that the *Limits* of 24 December exclude ("No other PR … qualifies"), and a new log rebuild and final evidence PR after them.
- **Limits.** In addition to the three PRs named above, these qualify: the pull requests that fix faults in the `final` build before the hand-in, which are #116 and #117, and one by Vy if there is one; the PA#5 root log rebuild PR that follows them; and the PA#5 final evidence PR that follows that. This pull request (#118), which records this section, qualifies as well, on the same conditions: [Vy asked](https://github.com/hnatzdzy/grad-studio/pull/118#issuecomment-8098041439) at 23:40:56 on 26 December 2026, [Hằng agreed](https://github.com/hnatzdzy/grad-studio/pull/118#issuecomment-8098086501) at 23:43:05 and [Yến agreed](https://github.com/hnatzdzy/grad-studio/pull/118#issuecomment-8098592571) at 00:08:23 on 27 December 2026 (UTC+7), so #118 qualifies from 00:08:23 on 27 December. Stop at **22:00 on 30 December 2026 (UTC+7)** or earlier course guidance, whichever comes first. This internal cutoff neither sets nor extends the course deadline. No other PR or PA#6 qualifies. No retroactive effect.
- **Start.** Use the later GitHub creation time (Vietnam time, UTC+7) of the #116 comment linking the commit that records this section and the last of the three confirmations (Vy's, at 23:03:11 on 26 December 2026). Record the links and the actual start time on #116. Until then, require green CI. No backdating. The start is 23:13:59 on 26 December 2026 (UTC+7), the creation time of [comment 8097500589](https://github.com/hnatzdzy/grad-studio/pull/116#issuecomment-8097500589) on #116. The extension applies from that start, whether or not this section has reached `main`.
- **Each PR, each HEAD.** *Each PR, each HEAD* of the decision above applies in full: the full SHA, the push and pull request CI runs, both artifacts, the server test counts, the exact failure, and the sanitized HTTP results of all eight access cases, checked by a reviewer who is not the author, and checked again on each new SHA. The author's own evidence is an input, not the review. Agreement on this extension grants neither approval nor permission to merge.

### PA6 JPEG decision for #122 (2 January 2027)

**Only [#122](https://github.com/hnatzdzy/grad-studio/pull/122); agreed by Vy and Hằng. Yến does not take part.** The PA#5 decision and its extension above stay as they were and do not apply to PA#6.

- **Record.** [Vy asked both members](https://github.com/hnatzdzy/grad-studio/pull/122#issuecomment-8272226311) on 1 January 2027. [Hằng agreed with five conditions](https://github.com/hnatzdzy/grad-studio/pull/122#issuecomment-8272404937) and [Vy agreed](https://github.com/hnatzdzy/grad-studio/pull/122#issuecomment-8275835226). Yến did not answer. On 2 January [Hằng replaced condition 5](https://github.com/hnatzdzy/grad-studio/pull/122#issuecomment-8297970863), which required Yến's agreement: #122 merges when Vy and Hằng agree. Conditions 1–4 stay.
- **Start.** The GitHub creation time of Vy's comment on #122 that confirms this replacement and links the commit of this section. No backdating.
- **Limits.** #122 only, at its final HEAD. This is not a decision for PA#6 as a whole: any other pull request needs green CI or its own agreement of all three members.
- **Only permitted mismatch.** `GET /api/previews/ph-GS-1020-001` (`gallery.md:444`, identified by request and response if lines move), on both the push and the pull request run: expected and actual 200, with exactly one body note, `value: the example shows no body, the answer has …`. Server tests, client, gates, build and all other examples pass. Any other error stops the merge.
- **Unchanged.** The checker, `--strict-values`, the runner, the workflow and branch protection. Backend is reported **FAIL**, never PASS.
- **Each HEAD.** A new commit on #122, this record included, needs the check again by Hằng before the merge.

### Former AGENTS.md §9. Never

- Never rewrite pushed history (`push --force`, `rebase`, `commit --amend`, `filter-branch`).
- Never commit `node_modules/`, `.env`, `*.db`, `server/uploads/` or the folder in `UPLOAD_DIR`, or the payment gateway's credentials (they go only into `server/.env` and `marking.env`).
- Never call `cors()` with no options; with the Vite proxy the app needs no CORS, and an allowed origin is read from `CORS_ORIGIN`.
- Never build a query from strings (template strings or `+` with request data); request data goes in as parameters, and a sort or filter field name is checked against a list.
- Never change a test, the contract or the seed to make something pass. Stop and say so.
- Never add a package that needs an install script or native code (`bcrypt`, `sharp`, `better-sqlite3`, an ORM that downloads an engine).
- Never add a dependency, a framework or a CDN link without a team member's approval.
- Never fake a feature: no hard-coded success, no button that only changes the UI when the API should decide.
- Never edit another member's feature without telling them.
- Never run two assistants in the same working copy. Each assistant works in its own git worktree (`git worktree add ../<folder> -b <name>/<task> origin/main`) on its own branch, runs its own `npm ci`, and uses its own port and `DATABASE_URL`. A branch is checked out in one worktree only. Assistants of different members, each in their own clone, and several assistants of one member, each in their own worktree, may run at the same time.
- Never make up prompts, checks, results or someone else's work in any document.

### Former AGENTS.md §10. Done means checked

A task is done only when:

1. `npm run check` passes (and `npm test` once tests exist).
2. The relevant part of the GS-1024 story works with the real role's demo account.
3. Front end: `npm run build`, then `npx vite preview` with the network off; each route opened **directly** (not by clicking from home) at 360 / 768 / 1280 px; mock modes `slow`, `error`, `empty` each show the right state and Retry recovers in `normal`; the mock's request log matches the contract; Accessibility pane shows the landmarks and labels; W3C checker on the rendered `<html>` from DevTools shows 0 errors.
4. Back end: the contract examples for the endpoint pass; the failure case of each rule it enforces is tested.
5. `docs/api/` and the entry files of the brief and of `AI-LOG.md` (§8) are updated in the same branch.
