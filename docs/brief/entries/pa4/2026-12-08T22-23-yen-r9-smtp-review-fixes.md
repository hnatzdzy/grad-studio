### 2026-12-08 22:23 — Yến — R9 SMTP review fixes

Tool: OpenAI Codex (gpt-6.1-sol).

FX vòng 3, Jira WG-44, luồng C `yen/r9-reminder-mail` (worktree `D:\Temp\gs-yen-r9`, đầu nhánh hiện tại `d2d25b9`). Review: `D:\Temp\gs-yen-review-out\vong-3\REVIEW.md` (mục C-7, C-8, C-9; C-10 đến C-13 chỉ là ghi chú, không sửa).

Thứ tự commit:

1. Brief của lượt này: `docs/brief/entries/pa4/<giờ>-yen-r9-smtp-review-fixes.md`, chép nguyên văn prompt này. Commit riêng.
2. Commit nguyên văn, không sửa chữ nào, hai file log review vòng 3:
   - `D:\Temp\gs-yen-review-out\vong-3\C\brief-2026-12-08T21-34-yen-review-r9-smtp.md` → `docs/brief/entries/pa4/2026-12-08T21-34-yen-review-r9-smtp.md`
   - `D:\Temp\gs-yen-review-out\vong-3\C\ai-log-2026-12-08T21-34-yen-review-r9-smtp.md` → `docs/ai-log/entries/pa4/2026-12-08T21-34-yen-review-r9-smtp.md`
   Hai file vào cùng một commit.
3. C-7: `git fetch` rồi merge `origin/main` (từ `6a0a1a1` trở lên) vào nhánh. Xung đột chỉ ở `BACKEND.md`: giữ nguyên chữ của mục F7 của Vy (`## F7 — Customer bookings, payments and account reminders`). Đặt phần gửi e-mail nhắc lịch của mình thành mục con `### Reminders` ngay sau mục F7, không để `## Tests` thành heading trống nằm ngay trên nó. Không đổi chữ nào của Vy. Sau merge chạy `npm ci --ignore-scripts` và `npm test` ở `server/` trên database test của bạn. Kỳ vọng: toàn bộ pass (review đo được 212/212).
4. C-9: trong `server/src/services/reminder-mail.js`, đổi `} catch {` của lần gửi thư thành `} catch (error) {` và thêm đúng một dòng `console.error` gồm mã booking, `error.code` hoặc `error.responseCode` (cái nào có), và `error.message`. Không in stack, không in mật khẩu hay cấu hình SMTP. Không đổi trạng thái ghi vào database, không đổi `result`, không đổi exit code, không đổi gì khác. Commit riêng.
5. C-8, chỉ sửa `BACKEND.md`, commit riêng:
   - Dời dòng R9 trong bảng "Rules R1–R9" xuống ngay sau dòng R1.
   - Thêm khối **R9.** sau các ví dụ luật đang có, cùng dạng với **R1.** (cặp http như contract):
     a) Tạo trạng thái qua API: dẫn link tới phần "Flow" của mục F7 (Linh cọc GS-1024 qua VNPay sandbox bằng thẻ test NCB). Không chép lại các bước của Vy.
     b) `npm run reminders` trong `server/` in `{"sent":1,"failed":0}`. Ghi rõ với `APP_NOW=2026-10-23T14:00` thì nhắc của GS-1024 (đến hạn 23/10 13:00) đã quá giờ nên được gửi ngay ở lần chạy đầu (PO 30).
     c) Mailpit (`http://localhost:8025`, hoặc `GET /api/v1/messages`): 1 thư tới `linh@gradstudio.test`, tiêu đề `Nhắc lịch booking GS-1024`, nội dung đúng 3 dòng mà lần chạy thật của bạn nhận được.
     d) Cặp http `GET /api/reminders` với `Authorization: Bearer {{token:linh}}` → 200, GS-1024 có `"emailStatus": "Đã gửi"`. Lấy đúng hình dạng từ `docs/api/reminders.md`.
     e) Chạy lại `npm run reminders` → `{"sent":0,"failed":0}`, Mailpit không có thư mới.
     f) Booking đã hủy: ghi vào mục "Not done": "Cancelling through the API waits for the cancel endpoint of `yen/bookings-admin`; `sendReminders` already skips bookings not in `Đã đặt lịch` (tested by `R9 sends no mail for a cancelled booking with a due reminder`)."
   - Trong mục `### Reminders`: thêm một câu nói rằng trong Docker của máy chấm, `SMTP_HOST` là tên máy của Mailpit chứ không phải `localhost`. Thay câu "Confirm GS-1024 and schedule its reminder through the booking flow before expecting its email" bằng một link tới khối **R9.**
   - Kiểm lại toàn bộ khối R9 bằng cách chạy thật: seed `gradstudio_yen_r9`, Mailpit `localhost:1025`, đưa GS-1024 sang `Đã đặt lịch` bằng `setBookingState` + `scheduleReminders` trong script tạm ngoài repo (không cọc thật). Chạy `npm run reminders`, đọc thư qua API Mailpit, gọi `GET /api/reminders` bằng token Linh, chạy lại lần hai. Chép đúng kết quả nhận được, không viết theo trí nhớ.
6. AI-LOG của lượt: `docs/ai-log/entries/pa4/<giờ>-yen-r9-smtp-review-fixes.md` (tiếng Anh, đúng mẫu). Ghi: commit merge và cách giải xung đột, số test và thời gian sau merge, sửa C-9 kèm một dòng lỗi mẫu khi `SMTP_PORT=1`, sửa C-8, kết quả lần chạy Mailpit và `GET /api/reminders`. Mục "Rejected" ghi rằng C-10 đến C-13 là ghi chú, không sửa. Giữ câu "approval pending in the pull request review" cho gói `nodemailer`.

Ràng buộc:
- Không sửa `server/test/` (kể cả `R9-reminder-mail.test.js`), seed, migration, contract trong `docs/api/`, `config.js`, `reminder-schedule.js`, hay bất kỳ file nào của Vy hoặc Hằng, trừ chỗ giải xung đột ở bước 3. Nếu cần sửa một trong các file đó để làm được việc thì dừng lại và báo mình.
- Không thêm gói. Không đổi phiên bản `nodemailer`.
- Trước mỗi commit chạy `npm run check` ở thư mục gốc. Chạy `npm test` ở `server/` sau bước 4 và sau bước 5.
- Không có địa chỉ hay mật khẩu thật nào trong commit.
- Chưa push, chưa mở PR. Gửi mình: SHA đầu nhánh mới, danh sách commit theo thứ tự, số test và thời gian, nội dung thư nhận được.
