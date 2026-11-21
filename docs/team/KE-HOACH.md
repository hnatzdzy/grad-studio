# Kế hoạch sprint và phân công

> Tài liệu nội bộ. Ai làm xong việc thì **tick `[x]` trong cùng commit/PR với việc đó** (không tick dồn), để lịch sử khớp với thực tế.
> Cập nhật lần cuối: 18/11/2026 — viết lại sau khi có rubric PA#3–PA#6.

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

Giữ nguyên theo ý nhóm: **Figma toàn bộ + nền tảng backend đến 21/11**, mỗi người làm **trọn luồng của mình cả giao diện lẫn API**, Vy lead.

## 2. Ai sở hữu tính năng nào

Người sở hữu viết **contract → mock → màn React → endpoint Express → test** cho tính năng đó, và là người trả lời chính khi giám khảo hỏi về nó. Người review PR là người thứ hai phải hiểu nó.

| Tính năng | Chủ | Review | Luật server |
| --- | --- | --- | --- |
| F1 Trang chủ + danh mục | **Hằng** | Yến | — |
| F2 Đăng nhập + vai trò (khung route, guard, trang chủ từng vai trò) | **Vy** | Hằng | S4 |
| F3 Hỏi studio (chat + gửi yêu cầu, phía khách) | **Hằng** | Vy | — |
| F4 Hội thoại (phía Admin) | **Yến** | Hằng | — |
| F5 Kiểm tra trùng — **hàm tính trùng + gợi ý giờ** (mock + server) | **Vy** | Yến | R1 |
| F5 Kiểm tra trùng — **màn Admin** (chọn giờ/người/phòng, hiện lý do, đề xuất vào chat) | **Yến** | Vy | R1 |
| F6 Đồng ý/từ chối giờ (phía khách) | **Hằng** | Yến | R2 |
| F6 Tạo booking (phía Admin, nút khóa + lý do) | **Yến** | Hằng | R2 |
| F7 Lịch của tôi (màn khách) | **Hằng** | Vy | — |
| F7 Cổng thanh toán test, cọc 30%, kiểm tra lại tài nguyên, nhắc lịch + email | **Vy** | Hằng | R3, R4, R8, R9 |
| F8 Việc của nhân viên + đăng ảnh xem trước | **Hằng** | Yến | S4, S5 |
| F9 Chọn ảnh (≤ 30), trả 70%, Nhận ảnh → Hoàn thành | **Hằng** | Vy | R5, R6 |
| F10 Quản lý booking: danh sách, đổi/hủy (gọi hàm trùng của Vy), link file cuối | **Yến** | Vy | R7 |
| F11 Superadmin: tài khoản Admin, cài đặt | **Yến** | Vy | S4 |
| Harness: CI, format, lint, contract-check, HARNESS.md | **Vy** | cả nhóm | — |
| B5 (phần làm thêm) | chọn ở sprint 1 | | |

Tạm tính khối lượng: Vy = nền tảng + F2 + F5 lõi + F7 thanh toán + harness; Hằng = F1, F3, F6a, F7 màn, F8, F9; Yến = F4, F5 màn, F6b, F10, F11.

## 3. Các sprint

Mỗi sprint kết thúc bằng **demo chéo**: mỗi người chạy phần của **người khác** trên máy mình. Đây là "human gate" cho PA#5 → ghi kết quả vào `HARNESS.md`.

### Sprint 0 — Figma + nền tảng (16/11 → Thứ Bảy 21/11)

Mục tiêu: có thiết kế để code, có repo + gate để mọi commit sau đều đi qua CI.

**Vy**
- [x] Repo theo cấu trúc này, tiếp tục repo PA#2 (HUONG-DAN.md §1); rules file `AGENTS.md` mới được commit trước mọi code PA#3
- [ ] `npm install` ở gốc, đẩy `package-lock.json`; CI xanh lần đầu; bật branch protection cho `main` (xem HUONG-DAN.md)
- [ ] Bắt đầu `HARNESS.md` (đã có khung) — ghi ngày bật CI
- [ ] Schema SQLite + dữ liệu seed GS-1024 (`server/db/`) + `docs/design/data-model.md`
- [ ] Danh sách tài khoản demo 4 vai trò (đặt trong `docs/api/README.md`)
- [ ] Duyệt toàn bộ Figma (21/11)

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

**21/11 — Demo chéo 1 (30 phút):** xem Figma theo câu chuyện GS-1024; Vy chạy thử đăng nhập/seed. Ghi biên bản ngắn vào HARNESS.md.

### Sprint 1 — Contract + mock + khung React (Chủ nhật 22/11 → Thứ Tư 25/11)

Mục tiêu: **contract của mọi endpoint đã commit**, mock chạy được 4 chế độ, khung React có đăng nhập. Chưa ai code màn tính năng trước khi contract của nó được merge.

**Vy**
- [ ] `docs/api/README.md`: base URL, xác thực, **một kiểu lỗi**, mã lỗi, quy ước ngày giờ, danh sách tài khoản demo
- [ ] `docs/api/auth.md`, `docs/api/availability.md` (kiểm tra trùng), `docs/api/payments.md`, `docs/api/reminders.md`
- [ ] `mock/server.mjs`: router, đọc `mock/data/*.json`, chế độ `normal | slow | error | empty`, token giả theo vai trò
- [ ] Chạy `contract-check` (lấy từ đề PA#3) → thêm vào CI
- [ ] `client/`: Vite + React + react-router; `AuthContext`; `RequireRole` (chuyển sang đăng nhập rồi quay lại); `api.js` (gắn token, chuẩn hóa lỗi); component `<AsyncView>` (loading / lỗi + Retry / trống); layout theo vai trò
- [ ] `brief.md` mục PA#3 — dán **trước** khi nhờ AI viết dòng code React đầu tiên

**Hằng**
- [ ] Contract: `catalogue.md`, `conversations.md` (phía khách: gửi tin, gửi yêu cầu, trả lời đề xuất), `bookings.md` (phía khách), `gallery.md`, `staff-jobs.md`
- [ ] Mock cho các endpoint trên

**Yến**
- [ ] Contract: `conversations.md` (phía Admin: danh sách, trả lời, đề xuất giờ), `bookings.md` (phía Admin: tạo, đổi, hủy, link file), `admin.md` (Superadmin)
- [ ] Mock cho các endpoint trên

**Cả nhóm**
- [ ] Chốt **B5** (mục 5) và viết contract cho nó
- [ ] 25/11: Vy review toàn bộ `docs/api/` — một kiểu lỗi, mọi ví dụ trong khối ` ```http `, tên trạng thái đúng brief

### Sprint 2 — Màn React G1–G11 (Thứ Năm 26/11 → **Thứ Tư 2/12, 22:00: nộp PA#3**)

- Mỗi người làm màn của tính năng mình (bảng mục 2). Mỗi màn: **một nhánh, một PR, một entry AI-LOG**.
- Mỗi màn có tải dữ liệu phải thử đủ 4 chế độ mock và **ghi vào AI-LOG** chế độ nào đã thử.
- Mỗi form: `<label>` thật, kiểm tra input ở client, hiện lỗi từ API ở đúng ô.

| Ngày | Mốc |
| --- | --- |
| 29/11 (CN) | **Demo chéo 2**: đi trọn GS-1024 trên `npx vite preview` với mock `normal`, bằng 4 tài khoản. Sửa lỗi theo danh sách |
| 30/11 | Đợt responsive + W3C: mỗi người kiểm màn của mình ở 360/768/1280, chụp vào `screenshots/`, kết quả W3C vào `checks/` |
| 1/12 | **Đóng băng tính năng.** `FRONTEND.md`, `brief.md`, AI-LOG `## PA#3`, `SELF_ASSESSMENT_REPORT.md` (mỗi người viết dòng bằng chứng của phần mình) |
| 2/12 | Vy: `npm run build`, kiểm tra `client/dist/`, zip thư mục (có `.git`, không `node_modules`), nộp **trước 20:00** để có 2 tiếng dự phòng |

### Sprint 3 — Express thay mock (Thứ Năm 3/12 → **Thứ Tư 16/12, 22:00: nộp PA#4**)

Đọc đề PA#4 ngay khi có: chép định nghĩa R1–R9, S1–S5 vào `docs/team/YEU-CAU.md`.

**Vy**
- [ ] `server/`: Express **cùng cổng mock** (`3001`, biến `PORT`), cấu trúc routes → controllers → services → repositories, middleware xác thực JWT + phân quyền
- [ ] Bộ test chạy **mọi ví dụ trong `docs/api/`** vào server (đây cũng là tiêu chí 1 PA#4)
- [ ] R1 (hàm trùng), R3/R4/R8/R9 (thanh toán + kiểm tra lại tài nguyên + nhắc lịch/email test), rà S1–S5 cho cả nhóm

**Hằng**: endpoint + test cho F1, F3, F6 (khách), F8 (S5: upload an toàn), F9 (R5, R6)

**Yến**: endpoint + test cho F4, F5 (màn), F6 (R2), F10 (R7), F11 (S4)

| Ngày | Mốc |
| --- | --- |
| 9/12 | Mỗi người: endpoint của mình chạy, có test cho ca sai của từng luật |
| 13/12 (CN) | **Demo chéo 3**: GS-1024 trên API thật, reload giữa chừng vẫn còn dữ liệu, thử 2 luật + 1 truy cập trái vai trò (tập trước B2–B4 của PA#6) |
| 15/12 | `BACKEND.md`, AI-LOG `## PA#4`, tự đánh giá |
| 16/12 | Nộp trước 20:00 |

### Sprint 4 — Bản cuối + hồ sơ (Thứ Năm 17/12 → **Thứ Tư 23/12, 22:00: PA#5 + slide/video PA#6**)

- [ ] B5 hoàn chỉnh qua API và có trong `docs/api/` (Chủ B5)
- [ ] Sửa lỗi từ demo chéo 3; **tag `final`** trên commit sẽ demo (Vy) — sau đó chỉ sửa nếu bắt buộc, và gắn lại tag + ghi lý do
- [ ] `checks/gates-final.txt` (chạy toàn bộ gate trên tag `final`), `checks/ci-runs.png` (Vy)
- [ ] `HARNESS.md` hoàn chỉnh: dòng thời gian rules file (lấy từ `git log -- AGENTS.md`), lỗi harness đã bắt, human gate (cả nhóm)
- [ ] Slide ≤ 3 (slide 1 ghi B5) — Yến; video ≤ 4 phút luồng chính — Hằng quay, Vy duyệt
- [ ] 23/12: nộp PA#5 (zip) và PA#6 (slide + video) trước 20:00

### Sprint 5 — Ôn vấn đáp (24/12 và 31/12)

- [ ] Mỗi người tự giải thích **toàn bộ** code của một người khác trong 15 phút, AI tắt, người kia hỏi vặn ("vì sao có dòng này", "kiểm tra nó thế nào")
- [ ] Mỗi người chuẩn bị 3 commit "khó nhất" của mình và nói được vì sao, thử thế nào
- [ ] Tập lại phần demo: chạy từ máy sạch theo README (cài, seed, chạy) dưới 5 phút

## 4. Lịch tóm tắt

| Tuần | Thứ Hai–Chủ nhật | Mốc |
| --- | --- | --- |
| 16–22/11 | Sprint 0 → đầu sprint 1 | **21/11** Figma duyệt + nền tảng + demo chéo 1 |
| 23–29/11 | Sprint 1 → sprint 2 | **25/11** contract + mock xong · **29/11** demo chéo 2 |
| 30/11–6/12 | Sprint 2 → sprint 3 | **2/12 22:00 PA#3** |
| 7–13/12 | Sprint 3 | **13/12** demo chéo 3 |
| 14–20/12 | Sprint 3 → sprint 4 | **16/12 22:00 PA#4** |
| 21–27/12 | Sprint 4 → demo | **23/12 22:00 PA#5 + slide/video** · **24/12 demo đợt 1** |
| 28/12–3/1 | Sprint 5 | **31/12 demo đợt 2** |

## 5. B5 — phần làm thêm ngoài brief (4 điểm PA#6)

Phải **chạy qua API và có trong `docs/api/`** mới được trọn 4 điểm. Chốt trước 25/11 để kịp viết contract. Không chọn thứ nằm trong "Not building" của brief.

| Ứng viên | Công sức | Ghi chú |
| --- | --- | --- |
| **Khách viết đánh giá sau khi Hoàn thành**, hiện lên F1 | Nhỏ | Khớp câu chuyện, một bảng + 2 endpoint. **Đề xuất** |
| Báo cáo doanh thu cho Admin (tổng cọc/còn lại theo tháng) | Vừa | Có từ bản cũ (A9) |
| Thông báo trong tài khoản theo thời gian thực (SSE) | Vừa | SSE dùng được module có sẵn của Node; phải ghi rõ trong contract |

## 6. Quy tắc làm việc (tóm tắt — bản đầy đủ trong `AGENTS.md`)

- Một việc = một nhánh `<tên>/<việc>` = một PR = **ít nhất một commit dưới tên người làm** + **một entry AI-LOG cùng PR**.
- PR phải có **một người khác duyệt** và **CI xanh** mới merge. Không ai push thẳng vào `main`.
- Contract đổi → sửa `docs/api/` **trong commit riêng, trước** commit code.
- Không `push --force`, không rebase nhánh đã push, không gộp/tách lịch sử sau khi làm xong (rubric không tính).
- Mỗi người chỉ cho **một** trợ lý AI sửa repo cùng lúc.
