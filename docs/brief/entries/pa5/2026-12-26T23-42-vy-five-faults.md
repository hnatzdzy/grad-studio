### 2026-12-26 23:42 — Vy — Fix five faults found in the final build

- **Tool:** Claude Code, Claude Opus 5.6.
- **Request:**

> thực hiện việc sửa 5 lỗi code đã nêu trước đó giúp mình

- **The five faults**, as listed to Vy in the message before this request, from Yến's check of `final` (`82d128b1`) and #116:

> Gửi ký tự NUL (\u0000) vào đăng nhập, đăng ký, chat… thì server trả 500, đúng ra phải là 400.
> Mất kết nối database giữa lúc đang lưu thì server tắt luôn.
> Đang dùng mà phiên đăng nhập hết hạn thì chỉ hiện "Thử lại", bấm hoài không được. Đúng ra phải về trang đăng nhập.
> Đổi lịch từ ngày A sang B rồi về lại A (mail nhắc ngày A đã gửi) thì nhắc lịch ngày B vẫn còn.

> luồng trả cọc có cùng deadlock với tạo booking. `lockItems` trong `server/src/repositories/payments.js` dùng `FOR UPDATE`; tái hiện được, lệnh xác nhận cọc trả 500 (`40P01`).

- **Agreed way of working:** one pull request, failing test first, then the fix; stop before the push so that Vy can check.
