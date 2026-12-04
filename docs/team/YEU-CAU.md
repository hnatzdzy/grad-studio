# Yêu cầu của thầy — tóm tắt cho nhóm

> Tài liệu nội bộ, tiếng Việt, để cả nhóm đọc nhanh. Nguồn gốc: *Final project — milestones and rubrics (CQ2024/31)*, *GradStudio final project brief*, rubric PA#2. **Khi file này khác rubric trên Classroom, rubric đúng.** Mục nào ghi ⚠️ là chưa có đề chi tiết, phải đối chiếu khi thầy đăng.
>
> Lưu ý: thầy yêu cầu **mọi tài liệu chấm điểm viết bằng tiếng Anh** (AGENTS.md, brief.md, AI-LOG.md, FRONTEND.md, BACKEND.md, HARNESS.md, SELF_ASSESSMENT_REPORT.md, docs/api/). Chữ trên giao diện được dùng tiếng Việt. Các file trong `docs/team/` là ghi chú nội bộ.

## 1. Tổng quan

| PA | Nội dung | Trọng số | Hạn (22:00) | Ghi chú |
| --- | --- | --- | --- | --- |
| PA#1 | Ý tưởng + wireframe | 3% | 18/10 | Đã chấm |
| PA#2 | Prototype responsive | 3% | 11/11 | Đã nộp, chờ điểm |
| **PA#3** | **Front end React, chạy trên contract + mock** | **7%** | **Thứ Tư 2/12** | Giao ở buổi 8 (19/11) |
| **PA#4** | **Back end Express, cùng contract, server thật** | **7%** | **Thứ Tư 16/12** | Đề đăng sau |
| **PA#5** | **Harness + hồ sơ AI + bản build cuối** | **5%** | **Thứ Tư 23/12** | Đề đăng sau — **bắt đầu ghi ngay** |
| **PA#6** | **Demo + vấn đáp cá nhân** | **15%** | Slide + video: **23/12**; demo **24/12 hoặc 31/12** | Không có tự đánh giá |

Tổng phần đồ án còn lại: **34%** điểm môn. PA#6 nặng nhất và chấm **từng người**.

Chuỗi phụ thuộc: PA#3 viết contract và làm giao diện trên mock → PA#4 thay mock bằng Express **cùng cổng**, **không sửa front end** → PA#5 nộp bản build cuối cùng với các gate đã kiểm nó → PA#6 chấm bản build đó chạy trên laptop.

## 2. 11 tính năng phải có (F1–F11)

Màn hình, bố cục, chữ là nhóm tự chọn. Cái được chấm là **chạy được**.

| # | Tính năng | Ai dùng | Phải chạy được | Luật server (PA#4) |
| --- | --- | --- | --- | --- |
| F1 (G1) | Trang chủ + danh mục | Khách vãng lai | Dịch vụ, gói, giá, dịch vụ thêm, ảnh mẫu, đánh giá. Không cần đăng nhập | — |
| F2 (G2) | Đăng nhập + vai trò | Mọi người | Tài khoản demo cho 4 vai trò; mỗi vai trò vào trang chủ riêng, chỉ thấy màn của mình; đăng xuất. Chưa đăng nhập mà mở màn bảo vệ → sang đăng nhập rồi **quay lại đúng màn đó** | S4 |
| F3 (G3) | Hỏi studio | Khách | Chat với studio, hoặc gửi yêu cầu đặt lịch (loại chụp, ngày giờ mong muốn, dịch vụ thêm: makeup, thuê áo). Cái đã gửi hiện trong hội thoại | — |
| F4 (G4) | Hội thoại | Admin | Danh sách hội thoại với trạng thái **Chưa trả lời / Đang tư vấn / Đã chốt lịch / Hoàn thành**; mở một cái và trả lời | — |
| F5 (G5) | Kiểm tra trùng | Admin | Với một khung giờ + người + phòng: có trùng không, **vì sao** ("Mai bận 08:00–12:00"), giờ trống nào thay thế, **bằng chữ**. Đề xuất giờ vào chat | R1 |
| F6 (G6) | Đồng ý + tạo booking | Khách rồi Admin | Khách đồng ý/từ chối giờ đề xuất. Trước đó nút **Tạo booking** bị khóa **và nói lý do**; sau khi đồng ý thì tạo booking, gắn với hội thoại, trạng thái **Chờ cọc 30%** | R2 |
| F7 (G7) | Lịch của tôi + cọc | Khách | Booking: trạng thái, gói, giờ đã thống nhất, giá, cọc 30%, còn lại. Trả cọc qua cổng test: thành công → **Đã đặt lịch**; thất bại → vẫn **Chờ cọc 30%** kèm thông báo. Danh sách nhắc lịch kèm trạng thái gửi email | R3, R4, R8, R9 |
| F8 (G8) | Việc của nhân viên | Staff | Việc được giao: khi nào, ở đâu, làm gì. Cập nhật trạng thái việc; thêm ảnh xem trước vào booking | S4, S5 |
| F9 (G9) | Thư viện ảnh + hoàn tất | Khách | Chọn ảnh, **không quá số gói cho phép (30)**; trả 70% còn lại; khi đã có link file cuối, **Nhận ảnh** → booking **Hoàn thành** | R5, R6 |
| F10 (G10) | Quản lý booking | Admin | Booking kèm trạng thái thanh toán; đổi hoặc hủy (kiểm tra trùng lại ở giờ mới); thêm link file cuối | R7 |
| F11 (G11) | Admin + cài đặt | Superadmin | Tài khoản Admin (danh sách, tạo); cài đặt hệ thống: giờ mở cửa, nhắc lịch trước buổi chụp bao lâu | S4 |

Cột "Luật server" ở trên chỉ cho biết luật nào gắn với tính năng nào. Định nghĩa chính xác chép nguyên văn từ đề PA#4 (`docs/requires/PA4-rubric-express-back-end.md`) ngay dưới đây; mỗi luật đúng cho yêu cầu gửi thẳng vào API, không chỉ cho cú bấm trên giao diện.

**Luật server ép (R1–R9)**

| Rule | What must hold |
| --- | --- |
| R1 — Clash check by person and room | For Oct 24, 2026: make-up with Mai at 09:00 clashes, and the answer names Mai and 08:00–12:00 and offers a free time; make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free. A booking in Đã đặt lịch blocks its people and room; one in Chờ cọc 30% does not (brief, section 3). |
| R2 — A booking only after the customer agrees | Creating a booking from a conversation whose time the customer has not agreed is refused with 409. After agreement the booking is created linked to that conversation, in Chờ cọc 30%. |
| R3 — The server decides the money | The price comes from the package; the deposit (30%, 540.000đ) and the remainder (70%, 1.260.000đ) are computed by the server. A request that sends another price or amount is refused or ignored. |
| R4 — The deposit holds the slot, and only then | A successful deposit re-checks the people and the room. Still free: the booking becomes Đã đặt lịch, staff are assigned, and a reminder is set before the earliest milestone, as far ahead as the Superadmin's setting says (24 hours unless changed). Taken in the meantime: it stays in Chờ cọc 30% and says why. A failed payment changes nothing. |
| R5 — Photo choice | Only the booking's customer chooses, only from that booking's previews, and never more than the package allows (30). |
| R6 — Steps in order | The remaining 70% can be paid only after the shoot and the photo choice. Nhận ảnh works only when everything is paid and the file link is there, and makes the booking Hoàn thành. Any other jump between statuses is refused with 409. |
| R7 — Changes and cancellations | An Admin moving a booking to a new time gets the R1 check at that time, and a clash is refused with its reason. A cancelled booking frees its people and room. |
| R8 — A real payment gateway | The deposit and the remainder are paid through the gateway's sandbox with its test card or test account, and the booking moves only when the server has confirmed the payment with the gateway: a forged or tampered result (another amount, a changed or missing signature) is refused, the same result sent twice is applied once (the second answer is a success or a 409, never a 500, and nothing changes: status, jobs, reminders), and a cancelled or failed payment changes nothing. |
| R9 — Reminder e-mails | The reminder of R4 reaches the customer's e-mail address, naming the booking, the time and the place. Running the reminders again sends nothing new, and a cancelled booking gets none. The same reminder is listed in the customer's account. |

**Năm lỗ hổng bảo mật (S1–S5)** — người chấm tự gửi từng yêu cầu dưới đây:

| Flaw | What we send | What must happen |
| --- | --- | --- |
| S1 — A query built from strings | `' OR '1'='1`, `'; DROP TABLE users; --` and, for MongoDB, `{"$ne": null}` in the sign-in fields and in every search, filter and sort parameter of the contract | Sign-in fails, lists return no more than they should, nothing answers 500. In `server/src/`, every query takes request data as parameters (placeholders, a query builder, the ODM) — never inside a template string or joined with `+`; a sort or filter field name is checked against a list. |
| S2 — A secret in the code | We search every commit on every branch for `.env` files, connection strings with passwords and JWT keys, and start the server once without `JWT_SECRET` | No real secret in any commit. No secret value in the code, including fallbacks such as `process.env.JWT_SECRET \|\| 'secret'`: without `JWT_SECRET` the server stops with a message instead of starting. `.env.example` lists every variable with a placeholder. A value that only your tests use to make a bad token (`jwt.sign(payload, 'wrong-secret')`) is not a secret. |
| S3 — `cors()` open to every origin | A request with `Origin: http://attacker.example` | No `Access-Control-Allow-Origin: *` and no echo of that origin. With the Vite proxy your app needs no CORS at all; if you allow an origin, read it from `CORS_ORIGIN`. |
| S4 — No ownership check | As customer2: read GS-1024, pay its deposit, choose its photos, read Linh's conversation. As staff3: update GS-1024's job, add previews to it. As linh: create, change or cancel a booking, add a file link. As thao: create an Admin account, change the settings. Without a token, or as customer2: open a preview file of GS-1024. | 403 or 404 every time (401 without a token), and nothing changes. A list returns only what the caller may see: a customer's bookings are their own, a staff member's jobs are their own. |
| S5 — An upload with no limits | A file one byte over your limit; an HTML file named `photo.jpg` sent as `image/jpeg`; a real JPEG named `../../index.js` | The first two are refused (413 or 400, with the error shape; a server that stops reading at the limit may report the file's field only) and nothing is stored: the server checks the file's first bytes, not its name or its declared type. The third is stored under a name the server makes up, inside `UPLOAD_DIR`. A stored file is served with an image content type, never as HTML. No limit at all is a fail. |

### Câu chuyện mẫu bắt buộc (GS-1024)

Linh muốn chụp tốt nghiệp có makeup thứ Bảy **24/10/2026 lúc 09:00**. Thợ makeup **Mai bận 08:00–12:00**, nên studio đề xuất **makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B**. Linh đồng ý trong chat. Admin **Thảo** tạo booking **GS-1024**, gói **Gói Tốt nghiệp Premium** (2 giờ, 30 ảnh chỉnh), loại chụp **Tốt nghiệp cá nhân**, giá **1.800.000đ**, cọc **540.000đ**, còn lại **1.260.000đ**.

Dữ liệu seed và mock phải kể đúng câu chuyện này.

### Những điều brief nhấn mạnh (dễ mất điểm)

- Booking **Chờ cọc** **chưa giữ lịch**. Chỉ khi cọc thành công **và kiểm tra lại tài nguyên** mới chuyển **Đã đặt lịch** (giữ chỗ, phân công, đặt mốc chuẩn bị).
- Khách **không xác nhận giờ lần hai** khi thanh toán.
- Nhắc lịch qua email **và** trong tài khoản, **24 giờ trước mốc sớm nhất** (ở GS-1024 là 13:00 makeup).
- Superadmin **không** tham gia xử lý booking.
- Kỷ yếu lớp: một người đại diện quản lý booking.
- Không dùng ảnh người thật chưa rõ quyền. Không link `#`. Không nút demo ("Màn 1/2/3", "Đặt lại demo", "Mô phỏng…").
- Không báo trùng **chỉ bằng màu**; phải có chữ.

### Không làm (Not building)

Sàn nhiều studio; crawl dữ liệu ngoài; đồng bộ Zalo/Facebook, SMS; app iOS/Android riêng; nhiều chi nhánh; chỉnh ảnh AI, nhận diện khuôn mặt.

## 3. Quy định chung cho mọi PA

- **Nhóm 3 người**, cố định cả kỳ. **Một người nộp** cho cả nhóm, từ tài khoản `<MSSV>@student.hcmus.edu.vn`.
- **Một file zip** của cả thư mục repo, **có thư mục ẩn `.git`**, **không có** `node_modules/` và `.env`. Đừng dùng "Download ZIP" của GitHub (mất `.git`).
- Tên zip: `23120192-23120193-23120201_<tổng điểm tự chấm>.zip` (MSSV tăng dần).
- **SELF_ASSESSMENT_REPORT.md**: mỗi tiêu chí của rubric một dòng, kèm **bằng chứng** (file, mục, commit, tên test), cộng lại đúng số trong tên file. Tiêu chí không có bằng chứng = coi như chưa làm.
- **AI-LOG.md**: **một file cho cả dự án**; mỗi PA thêm một heading `## PA#3 …` với các mục **Changed** và **Rejected** thật.
- **brief.md** và **rules file** (`AGENTS.md`, `CLAUDE.md`) cập nhật mỗi PA; lịch sử git giữ bản cũ.
- **Lịch sử commit được chấm**: **mỗi phần một commit**, **dưới tên người làm**. Lịch sử bị chia/dựng lại sau khi làm xong **không được tính** (chỉ được điểm của mức "commit trộn nhiều phần").
- Tài liệu viết **tiếng Anh**; chữ trên màn hình được tiếng Việt.

### Điều chỉnh trung thực (PA#1–PA#5)

So tổng tự chấm với điểm thật (thang 100):

| Chênh (tự chấm − thật) | Trừ |
| --- | --- |
| trong ±10 | 0 |
| +11 đến +20 | −3 |
| +21 đến +30 | −6 |
| hơn +30 | −10 |
| −21 trở xuống | −3 |
| không có SELF_ASSESSMENT_REPORT.md | −10, bỏ qua tổng trong tên file |

→ Tự chấm **sát thực tế**, đừng tự cho cao cũng đừng hạ quá thấp.

## 4. PA#3 — Front end React (7%, hạn 2/12 22:00)

**Phải làm**

- **Toàn bộ luồng chính G1–G11** cho 4 vai trò, app React tạo bằng **Vite** trong `client/`, có **router**.
- **Đăng nhập** bằng tài khoản demo; mỗi vai trò vào trang chủ riêng; chưa đăng nhập mở màn bảo vệ → đăng nhập → quay lại.
- **Mọi dữ liệu lấy từ API** (không hard-code trong component). Mỗi màn có tải dữ liệu đều có 3 trạng thái: **đang tải**, **lỗi có nút Thử lại (Retry)**, **trống**.
- **Contract trước:** `docs/api/` — mọi endpoint, **một kiểu lỗi chung**, ví dụ viết trong code block ` ```http ` — **commit trước code gọi tới nó**.
- **Mock** `mock/server.mjs` chỉ dùng **module có sẵn của Node** (không Express, không npm package), có 4 chế độ **`normal`, `slow`, `error`, `empty`**.
- Công cụ **`contract-check`** đính kèm đề — chạy nó trên `docs/api/` + mock. ⚠️ Chưa có file, lấy trên Classroom.

**Nộp thêm:** `client/dist/` (đã build), `FRONTEND.md`, `brief.md`, `AI-LOG.md` (`## PA#3`).

**Rubric (100 điểm)**

| # | Tiêu chí | Điểm |
| --- | --- | --- |
| 1 | Toàn bộ luồng chính bằng React | 25 |
| 2 | Routing, đăng nhập, state dùng chung | 10 |
| 3 | Dữ liệu từ API: loading, lỗi, danh sách trống | 10 |
| 4 | Form | 10 |
| 5 | Contract + mock | 15 |
| 6 | Responsive, semantic, hợp lệ | 5 |
| 7 | brief + rules file | 10 |
| 8 | AI-LOG.md | 10 |
| 9 | Lịch sử commit | 5 |

Cách chấm tiêu chí 1–4: **họ serve bản build và tự đi từng bước bằng link/nút của nhóm**. Nên phải test bằng `npm run build` + `npx vite preview`, mở thẳng từng đường dẫn.

**Kế thừa từ PA#2 (vẫn áp dụng cho tiêu chí 6)**: dùng được ở **360, 768, 1280 px**, không cuộn ngang; nút/link đứng riêng cao **≥ 44 px** ở 360 px; chữ thân **≥ 16 px**; tương phản **≥ 4.5:1**; landmark (`header/nav/main/footer`), **một `<h1>`**, không nhảy cấp heading, `<button>` cho hành động, `<a href>`/router link cho chuyển trang, **mọi input có `<label>`**, mọi ảnh có `alt`; **W3C 0 lỗi** (với React: copy outerHTML của `<html>` trong DevTools, thêm `<!DOCTYPE html>`, dán vào Text input — **không** upload `dist/index.html`); CSS/font **gói vào build**, không lấy từ CDN; **không `!important`**, một thang spacing.

## 5. PA#4 — Back end Express (7%, hạn 16/12 22:00)

- **Express server** trả lời **mọi ví dụ** trong `docs/api/`, **trên cổng mock đã dùng** → front end không đổi.
- **R1–R9** do server ép (không chỉ giao diện chặn).
- **Database có seed**: đề yêu cầu **PostgreSQL** (mặc định) hoặc MongoDB; nhóm chọn **PostgreSQL**. Kết nối **chỉ qua `DATABASE_URL`**, không có file CSDL trong repo; `npm run seed` chạy lại được trên CSDL rỗng và CSDL đã seed.
- **Đăng nhập JWT + vai trò**.
- **Đóng 5 lỗ hổng S1–S5** ⚠️ (chi tiết trong đề).
- **Test** cho server; **toàn bộ luồng chạy trên API thật**.
- Nộp thêm `BACKEND.md`, `brief.md`, `AI-LOG.md` (`## PA#4`). **Không nộp** `server/.env` và file upload.

| # | Tiêu chí | Điểm |
| --- | --- | --- |
| 1 | Contract được serve | 15 |
| 2 | Luật R1–R9 | 15 |
| 3 | Toàn luồng trên API thật | 10 |
| 4 | Cấu trúc, DB, seed | 5 |
| 5 | Đăng nhập, JWT, vai trò | 10 |
| 6 | 5 lỗ hổng S1–S5 | 15 |
| 7 | Test | 10 |
| 8 | brief + rules file | 5 |
| 9 | AI-LOG.md | 10 |
| 10 | Lịch sử commit | 5 |

## 6. PA#5 — Harness + hồ sơ AI (5%, hạn 23/12 22:00)

- **Bản build cuối**, gắn tag git **`final`** — chính là bản chạy ở PA#6.
- **Gates** (formatter, linter, test, CI) **đã chạy trong suốt dự án và có thể fail**. Bằng chứng: `checks/gates-final.txt` và `checks/ci-runs.png` (ảnh danh sách các lần chạy CI, có cả lần đỏ).
- **HARNESS.md**: rules file và nó thay đổi thế nào qua thời gian; các gate; harness đã bắt được lỗi gì; các "human gate" (review PR, demo chéo…). AI-LOG.md cho cả dự án.
- **"Bắt đầu HARNESS.md ngay, đừng đợi tháng 12"**: dòng thời gian của rules file và các lần CI đỏ lấy từ lịch sử git — không dựng lại được sau.

| # | Tiêu chí | Điểm |
| --- | --- | --- |
| 1 | Rules file và cách nó thay đổi | 15 |
| 2 | Gate chạy thật và fail được | 25 |
| 3 | Tự review: harness đã bắt được gì | 25 |
| 4 | AI-LOG.md cả dự án | 20 |
| 5 | Human gate | 10 |
| 6 | Lịch sử commit của harness | 5 |

→ **Vì thế CI + prettier + eslint được dựng ngay trong sprint 0.** Mỗi lần CI đỏ thật và cách sửa → ghi một dòng vào HARNESS.md trong ngày.

## 7. PA#6 — Demo + vấn đáp cá nhân (15%)

**Trước buổi (hạn 23/12):** `23120192-23120193-23120201_slides.pdf` (**tối đa 3 slide**) và `..._main-flow.mp4` hoặc link (**tối đa 4 phút**).

**Trong buổi:** nhóm chạy bản build cuối qua luồng chính **trên laptop**; giám khảo (trợ giảng, giảng viên thực hành) hỏi **từng người** về code và quyết định của nhóm. **Tắt AI** khi trả lời; được mở repo, terminal, test, DevTools. Không bắt viết code.

**Điểm mỗi người = 40 (build, chung cả nhóm) + 60 (giải thích, riêng từng người).**

| # | Bản build — 40, chung | Điểm |
| --- | --- | --- |
| B1 | 11 tính năng F1–F11, mỗi cái **qua back end thật**: 2 = chạy; 1 = một phần / phải thử lại / chỉ có trong video; 0 = thiếu hoặc giả | 22 |
| B2 | Reload ở 2 chỗ vẫn giữ dữ liệu; tab Network thấy request | 4 |
| B3 | 2 luật server do giám khảo chọn, thử ca sai → **API từ chối** (chỉ màn hình chặn: 1 thay vì 3) | 6 |
| B4 | Một màn/endpoint của vai trò khác hoặc người khác → **API từ chối** | 4 |
| B5 | Phần nhóm làm **thêm ngoài brief**, ghi ở slide 1: 4 nếu chạy qua API **và có trong `docs/api/`**; 2 nếu chạy nhưng không có trong contract | 4 |

| Điểm | Giải thích — 60, từng người |
| --- | --- |
| 51–60 | Giải thích đúng code được hỏi làm gì, vì sao có, đã kiểm tra thế nào — cả commit của mình, code của nhóm, **cả dòng AI viết** — và trả lời được câu hỏi nối tiếp |
| 39–50 | Đúng code làm gì, nhưng không phải lúc nào cũng nói được vì sao / kiểm tra thế nào, hoặc cần gợi ý |
| 24–38 | Sai một phần, hoặc đọc code thay vì giải thích |
| 9–23 | Giải thích được rất ít, kể cả commit của mình |
| 0–8 | Không nói được code mình commit làm gì, hoặc vắng không lý do |

→ **Code không giải thích được bị trừ vào điểm giải thích, kể cả khi nó chạy.** Mỗi người phải hiểu cả phần của người khác ở mức đọc được.

## 8. Vai trò Product Owner của nhóm mình

Nhóm mình là tác giả ý tưởng → là **product owner** của cả lớp (+0.5 điểm mỗi người).

- Trả lời câu hỏi của các nhóm dưới bài đăng *"GradStudio — questions for the product owners"* trên group Facebook, bắt đầu bằng **#WAD2431**, **trong 2 ngày làm việc**.
- Quyết định phạm vi đăng ở đó **áp dụng cho mọi nhóm** → cân nhắc kỹ, và **ghi lại trong repo** (`docs/team/PO-DECISIONS.md`).
- PO **không** quyết định điểm, hạn, rubric.
- Nhóm mình vẫn bị chấm như mọi nhóm.
