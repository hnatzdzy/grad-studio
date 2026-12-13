@NhatVy177 Cảm ơn Vy đã soạn lại BACKEND.md rất cẩn thận và tách rõ main, integration và bằng chứng cũ. Mình đã review PR #90 tại head `8bfd59cd6dbe5cc9d8ecb7390a428346689feaa3` (base `7d945ffed266e9f2ed2a0d7e9045bf84a65113a7`), đủ 13 file trong diff.

**Kết luận trong phạm vi review tài liệu:** không thấy lỗi chặn. Có 2 chỗ nhỏ về độ chính xác và 2 nit (chi tiết ở inline):

1. **Thấp (độ chính xác):** `BACKEND.md` dòng 20 và dòng 611 ghi lỗi binary là `gallery.md:442`, nhưng log CI mà dòng 20 trích lại báo `gallery.md:443`.
2. **Thấp (mô tả bằng chứng):** `smoke.mjs` chép `.env.example` vào thư mục tạm, nhưng npm script không đọc bản đó. Câu "không đọc file `.env` riêng" trong README chỉ đúng khi bản copy nguồn không có `server/.env`.
3. **Nit:** `smoke.mjs` chỉ chặn theo đuôi tên DB `_test`, không chặn host.
4. **Nit:** `root-tests.tap` là output của spec reporter (`ℹ tests 224`), không phải TAP. Đổi đuôi file, hoặc ghi chú trong README, sẽ đỡ nhầm khi đọc.

**Đã đối chiếu với code và Git (đọc, không chạy):**
- **Ancestry:** `origin/main` đúng là `4239197`.
  - Các commit `e2af9da`, `c544f2f`, `0d5e3c1`, `bf8da48`, `6eb01ff`, `f5c34b2`, `f9dbc33`, `41376d0`, `9940703`, `499480a`, `61d14b1`, `dfeabd6` có trong `7d945ff` và không có trong main.
  - `6a0a1a1`, `4427cc8`, `8a1b0b6` có trong cả hai.
  - `e38834f` (#87), `e476d06` (#88) và `e878b4e` (#89) không có trong main lẫn integration.
  - Ba commit expiry gallery/staff không có trong `7503ebf`, nên câu "benchmark trước bản sửa expiry" là đúng.
- **Migration:** main có 11 file; integration có 13 file (thêm 010 và 100).
- **Code:**
  - config: TTL 1–2147483647 và 300–2592000, mặc định return URL là 4173;
  - JWT `12h`;
  - `paymentExpired` và `gatewayDeadline` chỉ chấp nhận URL VNPay sandbox do server lưu;
  - gallery/staff lấy giờ thật sau khoá booking, còn thao tác chỉ đọc lấy giờ lúc đọc;
  - `bookings-admin.js:isExpired` dùng `new Date()` và repository dùng `CURRENT_TIMESTAMP`, không có fallback URL. Mục ghi chú cho Yến mô tả đúng điều này;
  - Admin bell: feed một query, sắp xếp ổn định; Superadmin bị 403;
  - script npm và proxy Vite khớp với lệnh client trong BACKEND.md.
- **Số liệu:**
  - focused 89/89 và clock 8/8 (tổng 97), pr84-review 46/46, root 224/224;
  - contract 174/175 trên 14 file, chỉ fail ở `gallery.md:443`;
  - smoke 18 request, khởi động 410 ms;
  - #88: 643/643 và 224/224 tại `7503ebf`; #89: 308/308, 46 endpoint (42 protected) tại `aeffe7c`.
  - Tất cả khớp với transcript và report. Đây là kết quả do Vy/Codex chạy, review này không chạy lại.
- **Sandbox:** câu chữ khớp với trích dẫn trong brief 23:51: ZaloPay quét QR và VNPay nhập thẻ. Không suy ra VNPay QR hay G1–G11 đạt, và vẫn ghi thiếu SHA, mã payment/booking và trạng thái cuối. Tốt.

**CI (đọc log thật):**
- Run `48599046029` trên head này: `gates` SUCCESS. Job `backend` FAILURE chỉ ở bước PA4 contract: server 652/652, `PA#4 ALL FILES: 13/14 files passed`, `FAIL gallery.md:443 GET /api/previews/ph-GS-1020-001 → 200`.
- Run `48585957060` trên `7d945ff` cho đúng kết quả đó.
- Lỗi binary vẫn mở. Checker và runner không đổi; review này không đề xuất ngoại lệ thay nhóm.

**Đã chạy cho review này:**
- `git diff --check 7d945ff 8bfd59c`: sạch.
- Prettier `--check` trên các file thay đổi: đạt.
- ESLint và `node --check` cho `smoke.mjs`: đạt.

**Không chạy:** `smoke.mjs` (reseed và dọn process group kiểu Linux), test server, contract, sandbox, browser.

Review này ở dạng COMMENT, không Approve, không merge. Một lần nữa cảm ơn Vy nhé!
