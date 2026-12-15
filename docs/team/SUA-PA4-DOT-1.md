# Kế hoạch sửa trước khi nộp PA#4 — đợt 1

> Tài liệu nội bộ. Vy chốt ngày 15/12/2026. **Hạn: 22:00 thứ Tư 16/12/2026** (hạn nộp PA#4).
> Đợt 2 (PA#5 và test e2e, 17–21/12) và đợt 3 (bản `final`, slide, video, 22–23/12) sẽ có file riêng.
>
> Nguồn: rubric `docs/requires/PA4-rubric-express-back-end.md`, kiểm trên `main` `0f00df61`.

## Luật chung (AGENTS.md)

- Mỗi người một nhánh `<tên>/<việc>`, **một PR cho cả đợt**, người khác review, merge bằng merge commit.
- Thứ tự commit trong nhánh: entry brief (prompt nguyên văn) → các commit sửa, mỗi phần một commit → entry AI-LOG.
- Không sửa test, contract hay seed để cho qua; không dựng lại lịch sử commit.
- Chưa làm được thì ghi trung thực vào BACKEND.md mục *Not done* hoặc SAR mục *What we did not manage*.

## Thứ tự để không ai phải chờ

1. **Sáng 16/12:** Vy đẩy khung BACKEND.md mới (V3).
2. Hằng và Yến viết phần của mình vào khung đó (H1, Y1). Trong lúc chờ khung, hai bạn làm việc không phụ thuộc: Yến làm Y2, Hằng làm H3 (review #96), cả hai gửi bằng chứng SAR (H2, Y3).
3. **Tối 16/12:** Vy gộp SAR (V4), chạy thử từ bản sạch (V6), dựng lại AI-LOG và brief (V7), nộp.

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
| H3 | Review lại PR #96 (đồng bộ Google Calendar) | **Hằng** | Approve hoặc yêu cầu sửa, **trước 12:00 ngày 16/12** |
| V5 | Quyết định PR #96 | **Vy** | Hằng chưa approve trước 12:00 ngày 16/12 thì **không đưa #96 vào bản nộp PA#4**; phần beyond brief (B5) đã có Google Login, biên nhận, đánh giá, thông báo trong `docs/api/` |
| V4 | `SELF_ASSESSMENT_REPORT.md` cho PA#4, từ bản nháp `checks/pa4-self-assessment-draft-20261211.md`: một hàng mỗi tiêu chí, điểm, bằng chứng, mục *What we did not manage* | **Vy** gộp (dùng H2, Y3) | Tổng điểm bằng số trong tên zip `23120192-23120193-23120201_<tổng>.zip`; chấm sát thực tế (lệch quá ±10 bị trừ) |
| V6 | Chạy thử như người chấm, từ một bản clone sạch: trong `server/` chạy `npm ci --ignore-scripts`, `npm test` trên DB trống, `npm run seed`, `npm start`; build lại `client/dist/`; chuẩn bị `marking.env` (thông tin sandbox VNPay/ZaloPay) | **Vy** | Bốn lệnh chạy được; `client/dist/` mới có trong thư mục zip; `marking.env` nộp **cạnh zip, không trong zip, không vào git** |
| V7 | Dựng lại `AI-LOG.md` và `brief.md` (`npm run logs:build`) trong PR riêng, theo `docs/ai-log/README.md` | **Vy**, **Yến** review | `npm run logs:check` báo khớp; diff chỉ nằm giữa các dòng marker |

## Trước khi nộp (Vy đánh dấu)

- [ ] PR của Hằng và PR của Yến đã merge vào `main`
- [ ] V1–V7 xong
- [ ] Zip có thư mục `.git`, có `client/dist/`, không có `node_modules/`, `server/.env`, file upload
- [ ] `marking.env` đính kèm riêng
