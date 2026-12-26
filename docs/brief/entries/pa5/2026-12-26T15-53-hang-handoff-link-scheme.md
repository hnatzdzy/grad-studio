### 2026-12-26 15:53 — Hằng — Refuse or store hand-off links the database accepts, never a 500

- **Tool:** Claude Code, Claude Opus 5.6.
- **Request:**

## Việc tôi giao bạn

Yến kiểm lại bản `final` (`82d128b1`) và báo link bàn giao ảnh viết hoa `HTTPS://` có thể trả lỗi 500, ở `server/src/controllers/staff-jobs.js:151`. Yến mới đọc code, chưa chạy thử. Đây là phần F8 của tôi nên tôi nhận sửa. Tôi muốn nhân viên dán link hợp lệ thì lưu được, dán link sai thì nhận lỗi 400 có câu hướng dẫn, không gặp lỗi 500.

Đọc CODEX.md ở workspace cha, AGENTS.md, CLAUDE.md và quy định áp dụng. Làm trong repo chính, nhánh `hang/handoff-link-scheme` tách từ `main` tại `82d128b1`. Kiểm nhánh, HEAD và working tree trước khi sửa. Không tự đồng bộ nhánh, không chạy agent khác.

## 1. Contract trước

Trong `docs/api/staff-jobs.md`, phần `POST /api/staff/jobs/{jobId}/editing/report`, ghi rõ link phải bắt đầu bằng `https://`, không phân biệt hoa thường, và phần này được lưu, trả về bằng chữ thường. Phần còn lại của link giữ nguyên. Thêm một dòng `## Changes` có ngày thực. Giữ nguyên endpoint, mã lỗi, câu báo lỗi và các ví dụ.

## 2. Test đỏ trước khi sửa

Thêm test qua HTTP vào `server/test/staff-jobs.test.js`, chạy trên code chưa sửa và lưu kết quả đỏ. Không sửa hay nới test cũ.

- `HTTPS://` và `Https://` trả 200, lưu thành `https://`, đường dẫn và tham số phía sau giữ nguyên chữ hoa thường. Gửi lại cùng link viết hoa vẫn là lần gửi lặp, không tăng version.
- Link thiếu gạch chéo như `https:files.example.org/x` và `https:/files.example.org/x` trả 400 đúng trường `handoffUrl`, dữ liệu không đổi.

## 3. Sửa code

Chỉ sửa `handoffUrlOf` trong `server/src/controllers/staff-jobs.js`. Không đổi migration, ràng buộc của database, mock, giao diện hay contract khác. Lỗi link ảnh cuối của Admin ở `bookings-admin.js` là phần của Yến, bạn không đụng vào. Nếu thấy cần sửa rộng hơn thì dừng và báo tôi.

## Cách kiểm

- Chạy test staff jobs trước và sau khi sửa, rồi toàn bộ server tests, `npm test` ở gốc và `npm run check`. Chạy `npm run logs:check`, phân biệt hai file tổng hợp chờ dựng lại với lỗi entry.
- Dùng container `gradstudio-hang-pg17-test` nhưng tạo database thử riêng cho lượt này. Không reset hoặc ghi vào `gradstudio_test`. Chạy tuần tự, xong thì xóa database vừa tạo. Không gọi Google, gateway hay SMTP thật, không in secret.
- Lưu log ngoài repo ở `../handoff-link-scheme-evidence/`. Ghi rõ phần chưa chạy. Không ghi là tôi đã kiểm tay.

## Bàn giao

Viết entry AI-LOG của tôi trong ngày ở `docs/ai-log/entries/pa5/`, để trống hash cho đến khi có commit thật. Không sửa hai file tổng hợp ở gốc. Giữ nguyên các file chưa theo dõi đang có trong repo.

Báo tôi diff, kết quả đỏ và xanh, phần chưa kiểm và cách chia commit. Bạn không stage, commit, push, mở PR hay đăng GitHub khi tôi chưa cho phép. Giải thích ngắn nguyên nhân để tôi tự trả lời được khi vấn đáp.
