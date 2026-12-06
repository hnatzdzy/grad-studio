### 2026-12-07 01:15 — Yến — Review of F4 admin conversation tests

Tool: Claude Code, Claude Opus 5.5. One review prompt covered the three lanes of WG-24 (bookings admin, F4 admin conversations, R9 reminder mail); this entry records it for the F4 admin conversations lane.

```text
Review vòng 1, Jira WG-24. Codex vừa viết test cho ba luồng của mình, chưa có code endpoint, và test còn chưa commit: chúng đang nằm trong worktree của từng luồng. Mình cần biết các test này đã đủ đúng để commit làm "test viết trước" chưa, vì sau khi commit thì không được sửa nữa (đề PA#4 tiêu chí 7 chạy file test như lúc commit đầu tiên với code cuối; test phải sửa lại bị tính là làm yếu).
Ba luồng:

* A `yen/bookings-admin`, worktree `D:\Temp\gs-yen-bookings`: `server/test/R2-agreement.test.js`, `server/test/R7-change-cancel.test.js` và file test phần còn lại của `docs/api/bookings-admin.md`.
* B `yen/f4-conversations-admin`, worktree `D:\Temp\gs-yen-f4`: `server/test/conversations-admin.test.js` cho `docs/api/conversations-admin.md`.
* C `yen/r9-reminder-mail`, worktree `D:\Temp\gs-yen-r9`: `server/test/R9-reminder-mail.test.js`.

Với mỗi luồng: ghi SHA đầu nhánh và `git status` (file test nào chưa commit); đọc brief và AI-LOG của lượt Codex; chép các file test chưa commit sang worktree review của bạn (detached tại đúng SHA đó) rồi chạy `npm test` trên `gradstudio_yen_cr_test`.
Kiểm từng test:

1. Tên bắt đầu bằng mã luật (`R2 …`, `R7 …`, `R9 …`), gửi HTTP thật vào app qua `startTestServer` (R9 có thể gọi hàm gửi hoặc chạy lệnh, nhưng phải đúng như máy chấm làm), có kèm một yêu cầu phải thành công trong cùng test để không xanh nhầm khi route chưa có.
2. Đỏ vì đúng lý do (route chưa có, hàm chưa có), không đỏ vì lỗi cú pháp, sai helper, sai database, thiếu dữ liệu seed. Test cũ của repo vẫn xanh.
3. Mỗi kỳ vọng khớp chữ của contract và đề: mã HTTP, `error.code`, câu báo tiếng Việt nếu contract ghi nguyên văn, tên trường, số tiền (1.800.000đ, 540.000đ, 1.260.000đ), trạng thái đúng chuỗi (`Chờ cọc 30%`, `Đã đặt lịch`, `Đã hủy`, `Đã chốt lịch`, `Đang tư vấn`). Kỳ vọng nào contract không nói thì đánh dấu là đoán, và nói nên bỏ hay giữ. Tìm kỹ những kỳ vọng sẽ sai khi code làm đúng: đây là loại lỗi nặng nhất của vòng này.
4. Đủ ca chưa, so với: dòng R2, R7, R9 của đề; các quyết định PO trong mục 9 `docs/team/KE-HOACH.md` (A: 16, 19–22, 25, 29, 30; B: 16, 17, 18, 22, 23, 24; C: 30, 31); mọi lỗi liệt kê trong contract (400 từng trường, trường lạ, 401, 403 cho từng vai không được phép, 404, 409); S4 cho phần của mình (linh tạo, đổi, hủy booking, gắn link file; customer2 đọc hội thoại của Linh; staff3 gọi endpoint Admin); ca đồng thời (hai yêu cầu tạo booking cùng lúc). Ca nào thiếu thì ghi rõ test cần thêm, kèm dữ liệu seed hay `setBookingState`/`setConversationState` nên dùng.
5. Riêng C: máy SMTP giả trong test có chạy ổn trên CI (không Mailpit, không mạng) và trên máy chấm không; test có kiểm người nhận là e-mail của Linh, thư có mã booking, giờ, địa điểm; chạy lần hai không có thư mới; booking `Đã hủy` không có thư; nhắc quá giờ vẫn gửi; SMTP lỗi ghi `Gửi lỗi`. Kiểm `GET /api/reminders` của Vy đã có trên `main` chưa và test có đang phụ thuộc nó không.
6. Test chạy độc lập: reseed trong `beforeEach` khi ghi dữ liệu, mở server một lần mỗi file, đóng pool trong `after`, không phụ thuộc thứ tự chạy hay giờ máy (dùng `APP_NOW`). Đo thời gian chạy từng file mới; đề cho `npm test` cả repo tối đa 5 phút.
7. Ví dụ contract lệch seed: đối chiếu danh sách Codex nêu với contract và seed thật, nói ví dụ nào thật sự sẽ hỏng khi máy chấm gửi vào server, và đề xuất mình nên xin đổi contract (commit riêng, dòng `## Changes`) hay nhờ Vy thêm vào seed.

Kết luận cho từng luồng: đã commit được chưa, hay cần sửa gì trước. Lỗi trong test của Vy hay helper của Vy (nếu gặp) ghi riêng để mình báo Vy, không tính vào yêu cầu sửa cho Codex.
```

```text
Ràng buộc chung cho lượt review này:

* Bạn chỉ review, không sửa code của Codex. Đọc trước `AGENTS.md`, brief chuẩn của server `docs/brief/entries/pa4/2026-12-04T15-31-vy-server-standing-brief.md`, `docs/team/KE-HOACH.md` §10, `server/README.md` và đề `docs/requires/PA4-rubric-express-back-end.md` (tiêu chí 1, 2, 6, 7, 10).
* Không chạy lệnh nào ghi vào worktree của Codex (`D:\Temp\gs-yen-bookings`, `D:\Temp\gs-yen-f4`, `D:\Temp\gs-yen-r9`): chỉ đọc file và `git log`/`git diff`/`git show`. Để chạy, dùng worktree riêng `D:\Temp\gs-yen-cr` ở chế độ detached tại SHA đang review (`git worktree add --detach`, hoặc `git checkout --detach <sha>` nếu đã có), `npm ci --ignore-scripts` trong `server/`, database `gradstudio_yen_cr_test` (test) và `gradstudio_yen_cr` (chạy thử), cổng 3201, `server/.env` riêng không commit. Test chưa commit thì chép file test từ worktree của Codex sang worktree của bạn để chạy. Docker và container: dùng chung như Codex, tự mở nếu tắt, không xóa hay dừng container, không đụng database của luồng khác.
* Không commit, không push, không bình luận trên GitHub. Mọi kết quả ghi vào `D:\Temp\gs-yen-review-out\vong-<n>\`.
* Kiểm theo bằng chứng, tự chạy chứ không tin báo cáo của Codex: `npm test`, `contract-check --only <file>` (cả `--strict-values`) trên server mới seed, request HTTP tay cho từng ca sai của luật, S1 (chuỗi `' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}` ở mọi trường và query), S4 (customer2, staff3, linh gọi endpoint Admin; mọi lần là 401, 403 hoặc 404 và không có gì đổi), và màn A1–A4 bằng trình duyệt của bạn khi luồng có giao diện (server của bạn trên 3001 chỉ khi 3001 đang trống, `npm run dev` ở `client/`, đăng nhập Thảo, mở thẳng route và tải lại). Tắt mọi server bạn mở khi xong.
* Với test: mỗi test của luật có tên bắt đầu bằng mã luật, gửi HTTP thật, có yêu cầu phải thành công; chạy đỏ vì đúng lý do; mỗi kỳ vọng (mã lỗi, `code`, câu báo, trường) khớp contract, không đoán thêm hành vi contract không nói; không có ca nào sẽ phải sửa khi code đúng. Thiếu ca nào của luật, của contract hay của quyết định PO thì ghi rõ.
* Với code: đúng contract, gọi hàm dùng chung chứ không viết lại, mọi ghi dữ liệu nhiều bước trong giao dịch, truy vấn có tham số, không sửa test sau commit test, không đụng file ngoài phạm vi luồng, thứ tự commit đúng, AI-LOG khớp lịch sử thật.
* `REVIEW.md` viết tiếng Việt cho tôi đọc: SHA đã review của từng luồng, bảng đã chạy gì và kết quả thật, rồi từng phát hiện đánh số theo luồng (`A-1`, `B-2`…), mỗi phát hiện có mức (Chặn PR / Nên sửa / Ghi chú), file:dòng, bằng chứng (lệnh và kết quả), lý do theo contract, đề hoặc PO, cách sửa đề xuất. Cuối mỗi luồng có mục "Yêu cầu sửa cho Codex": danh sách ngắn, chỉ những gì cần sửa, viết để dán thẳng cho Codex. Luồng không có gì cần sửa thì ghi "Không có yêu cầu sửa". Phần chưa kiểm được và lý do ghi riêng. Không bịa.
* Log của chính lượt review, mỗi luồng được review một cặp file, đặt trong `D:\Temp\gs-yen-review-out\vong-<n>\<luồng>\`: `brief-<giờ>-yen-<việc>.md` (nội dung đúng mẫu file `docs/brief/entries/pa4/<giờ>-yen-<việc>.md`: heading `### YYYY-MM-DD HH:MM — Yến — Review of <việc>`, dòng `Tool:` đúng model, chép nguyên văn prompt này kèm khối ràng buộc) và `ai-log-<giờ>-yen-<việc>.md` (đúng mẫu entry AI-LOG, viết đầy đủ, tiếng Anh, Changed ghi "No code changed; findings in the review handed to Codex", Checks ghi đúng những gì đã chạy). Giờ lấy từ đồng hồ, hai file cùng giờ. Codex sẽ commit nguyên văn hai file này.
* Báo tôi: đường dẫn `REVIEW.md`, số phát hiện theo mức của từng luồng, luồng nào sẵn sàng mở PR.
```
