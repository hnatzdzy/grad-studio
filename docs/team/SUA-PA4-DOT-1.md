# Kế hoạch sửa trước khi nộp PA#4 — đợt 1

> Tài liệu nội bộ. Vy chốt ngày 15/12/2026. **Hạn: 22:00 thứ Tư 23/12/2026** (hạn nộp PA#4 theo Vy thông báo cho nhóm ngày 15/12, dời từ 22:00 16/12; ngoại lệ JPEG của AGENTS.md §7 gia hạn cùng mốc). Repo chưa lưu thông báo của môn về hạn mới; rubric `docs/requires/PA4-rubric-express-back-end.md` dòng 5 vẫn ghi 16/12.
> Đợt 2 (PA#5 và test e2e, 17–21/12) và đợt 3 (bản `final`, slide, video, 22–23/12) sẽ có file riêng.
>
> Nguồn: rubric `docs/requires/PA4-rubric-express-back-end.md`, kiểm trên `main` `0f00df61`.

## Luật chung (AGENTS.md)

- Mỗi người gom phần sửa của mình vào một PR trên nhánh `<tên>/<việc>`. Riêng V7 dùng một PR chỉ để dựng lại hồ sơ. Mỗi PR cần người khác approve và merge bằng merge commit theo AGENTS.md §7.
- Thứ tự commit trong nhánh: entry brief (prompt nguyên văn) → các commit sửa, mỗi phần một commit → entry AI-LOG.
- Không sửa test, contract hay seed để cho qua; không dựng lại lịch sử commit.
- Chưa làm được thì ghi trung thực vào BACKEND.md mục *Not done* hoặc SAR mục *What we did not manage*.

## Thứ tự để không ai phải chờ

1. **Sáng 16/12**, Vy đẩy khung BACKEND.md (V3) và gửi tên nhánh cùng SHA cho Hằng và Yến. Trong lúc chờ, Hằng làm H3, Yến làm Y2. Hằng gửi H2, Yến gửi Y3 kèm kết quả Y2 cho Vy để gộp SAR (V4).
2. Hằng và Yến có thể dựa vào nhánh V3 để làm H1, Y1 và review phần kế thừa. Nếu V3 chưa vào `main`, dùng merge commit để lấy khung, chờ PR chứa V3 merge rồi mới mở PR của mình vào `main` theo AGENTS.md §7.
3. Sau khi chốt #96 (V5, lúc Vy chốt hồ sơ) và merge các phần sửa của cả ba người, Vy chạy V6 trên `main`. V5 và V6 chỉ có thứ tự này, không có mốc ngày riêng ngoài hạn nộp. Nếu cần sửa, merge phần sửa và kiểm lại trước khi chốt hồ sơ.
4. Khi không còn việc mở cho bản nộp, Vy tạo PR V7 từ `main` mới nhất. Sau khi Hằng review và PR được merge, Vy tạo tag, kiểm lại hồ sơ trên tag rồi đóng gói bản nộp.

## Việc và người làm

| # | Việc | Người | Xong khi |
| --- | --- | --- | --- |
| V1 | Xóa ký tự BOM ở đầu entry `docs/ai-log/entries/pa4/2026-12-11T23-57-vy-customer-header-notifications.md` (file của Vy) | **Vy** | `npm run logs:check` không còn báo lỗi dòng đầu của file này |
| V2 | Chạy `docs/requires/contract-check.mjs` gốc, **không** dùng `--strict-values`, cho `gallery.md` trên Express (seed mới). README của contract-check ghi: câu trả lời không phải JSON thì không cần body, chỉ so mã trạng thái | **Vy** | Kết quả (đạt hoặc lỗi, kèm lệnh đã chạy) ghi vào BACKEND.md *Not done* và HARNESS. Checker, runner và workflow giữ nguyên |
| V3 | Dựng lại BACKEND.md đúng **10 mục** của rubric, mỗi mục một lần; ghi chú lịch sử theo ngày chuyển xuống cuối hoặc bỏ. Vy viết mục 1 Team, 2 How to run, 3 Demo accounts, 4 Data model, 7 Sign-in, 8 Payments and reminders, 9 Product owner decisions (có link bài PO), 10 Not done; và các hàng **R1, R3, R4, R8, S1–S4** của mục 5 | **Vy** (đẩy khung trước, sáng 16/12) | Đủ 10 mục theo thứ tự rubric; mỗi hàng của Vy được chạy lại trên seed mới và khớp |
| H1 | Trong khung của Vy: mục **6 Uploads** (loại file, giới hạn dung lượng, thư mục `UPLOAD_DIR`, ai được mở ảnh) và các hàng **R5, R6, S5** của mục 5 (file chặn luật, tên test, cặp ` ```http ` hoặc dòng `curl` cho upload) | **Hằng** | Hằng tự chạy lại từng request trong các hàng đó trên seed mới và khớp; trạng thái nào seed chưa có thì các request đầu tiên tạo nó qua API |
| Y1 | Trong khung của Vy: các hàng **R2, R7, R9** của mục 5, kèm cách gửi nhắc lịch (`npm run reminders`, biến `SMTP_*`, thư đến mail catcher) | **Yến** | Như H1 |
| Y2 | Kiểm "test viết trước" cho R7 (commit `5ddacdc9`) và R9 (commit `4b125347`): checkout từng commit, chạy file test đó, xem có ít nhất một test mang mã R7/R9 đỏ không | **Yến** | Kết quả thật ghi vào SAR tiêu chí 7 và 10. Nếu không đỏ thì ghi trung thực, không dựng lại lịch sử |
| H2 | Gửi Vy dòng bằng chứng SAR cho phần của Hằng: F1, F3, F6 phía khách, F8, F9, R5, R6, S5 | **Hằng** | Mỗi dòng trỏ tới file, tên test hoặc commit mở được |
| Y3 | Gửi Vy dòng bằng chứng SAR cho phần của Yến: F4, F5 màn hình, F6 phía Admin, F10, R2, R7, R9 | **Yến** | Như H2 |
| H3 | Review lại PR #96 (đồng bộ Google Calendar) | **Hằng** | Approve hoặc yêu cầu sửa |
| V5 | Quyết định PR #96 | **Vy** | #96 chưa được một thành viên khác approve trên SHA cuối khi Vy chốt hồ sơ thì **không đưa #96 vào bản nộp PA#4**; phần beyond brief (B5) đã có Google Login, biên nhận, đánh giá, thông báo trong `docs/api/` |
| V4 | `SELF_ASSESSMENT_REPORT.md` cho PA#4, từ bản nháp `checks/pa4-self-assessment-draft-20261211.md`: một hàng mỗi tiêu chí, điểm, bằng chứng, mục *What we did not manage* | **Vy** gộp (dùng H2, Y3) | Tổng điểm bằng số trong tên zip `23120192-23120193-23120201_<tổng>.zip`; chấm sát thực tế (lệch quá ±10 bị trừ) |
| V6 | Chạy thử từ bản clone sạch theo các bước bên dưới | **Vy** | Ghi kết quả từng bước và phần chưa đạt vào BACKEND.md hoặc SAR trước V7. Bản nộp có `client/dist/` mới. Nộp `marking.env` **cạnh zip, không trong zip, không vào git** |
| V7 | Dựng lại `AI-LOG.md` và `brief.md` (`npm run logs:build`) trong PR riêng, theo `docs/ai-log/README.md` | **Vy**, **Hằng** review | `npm run logs:check` báo khớp; diff chỉ nằm giữa các dòng marker |

## V6 — Chạy thử như người chấm

Theo [rubric PA#4](../requires/PA4-rubric-express-back-end.md), dùng Node 22 slim (1 CPU, 1 GB RAM, tối đa 256 tiến trình), PostgreSQL 17 và Mailpit. Sau khi cài gói, chặn truy cập mạng ngoài trừ các máy chủ sandbox thanh toán qua proxy cho R8. Kiểm thời gian chạy test tối đa 5 phút và server phản hồi trong 30 giây sau `npm start`.

1. Trong `server/`, chạy `npm ci --ignore-scripts`, tạo `.env` từ `.env.example`, cấu hình DB, PORT=3001, JWT_SECRET, SMTP tới mail catcher và thông tin sandbox từ `marking.env`. Chạy `npm test` trên DB trống.
2. Chuyển sang **DB trống khác**, chạy `npm run seed` rồi `npm start`. Kiểm mọi ví dụ trong `docs/api/` và từng kiểm tra ở mục 5 của BACKEND.md. Trước mỗi file contract và mỗi kiểm tra, dừng server, seed lại và khởi động lại. Tạo trạng thái còn thiếu qua API. Ghi riêng kết quả V2 và kết quả CI strict theo AGENTS.md §7.
3. Build lại `client/dist/`, phục vụ tại `http://localhost:4173` và chuyển tiếp `/api` tới Express. Dùng tài khoản demo đi hết G1–G11, gồm thanh toán sandbox, kiểm lý do từ chối trên giao diện, tải ảnh lên và mở ảnh theo quyền.
4. Khởi động lại server **không seed**, kiểm dữ liệu vừa tạo còn nguyên. Đổi `JWT_SECRET` và khởi động lại, dùng phiên cũ để kiểm khi API trả 401 thì giao diện đưa người dùng về đăng nhập kèm thông báo.

## Trước khi nộp (Vy đánh dấu)

- [ ] Các PR công việc của Vy, Hằng và Yến đã merge vào `main` trước khi mở V7
- [ ] PR V7 đã merge và `npm run logs:check` báo khớp trên tag nộp
- [ ] V1–V7 xong
- [ ] Zip có thư mục `.git`, có `client/dist/`, không có `node_modules/`, `server/.env`, file upload
- [ ] `marking.env` đính kèm riêng
