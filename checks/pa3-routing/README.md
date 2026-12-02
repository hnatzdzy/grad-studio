# PA#3 criterion 2 — Routing verification

Code verified at `d938033` on the branch that includes the catalogue build and Admin inbox updates. Chromium used the production build and a fresh mock per run. The static preview forwarded only `/api`. Other origins were blocked.

## Results

- All 25 distinct route patterns in [FRONTEND.md](../../FRONTEND.md#4-routes) are represented in **40/40** browser cases. The duplicate Admin conversations table row was counted once. The matrix covers canonical pages, legacy aliases, query variants, missing payment IDs and an unknown route. Every case opened directly, reloaded, followed a rendered app link within the same document and used browser history Back.
- **18/18 auth and role checks** passed. These include protected return paths and UI logout for all four roles, 12 wrong-role combinations with no protected data requests, an off-origin return path and the logout regression below. [Auth evidence](auth-and-updates.json)
- **4/4 special cases** passed. Both payment routes without an ID explained how to recover and made no payment request. A payment result reload only read data. Linh was denied access to An’s gallery. [Special cases](auth-and-updates.json)
- **2/2 action checks** passed. A message and the new GS-1024 booking link appeared in the current document after submitting. The booking link opened the new booking. [Action checks](auth-and-updates.json)
- Chromium observed **434 authenticated API requests** in the route matrix, all with a Bearer header. Raw tokens were excluded. Client source uses one [AuthProvider](../../client/src/auth/AuthContext.jsx), read through [useAuth](../../client/src/auth/useAuth.js). [Structured route evidence](routes.json)

## Reproduced and fixed

After Linh signed out and followed **Về trang chủ → Gói chụp → Gói Tốt nghiệp Premium → Gửi yêu cầu đặt lịch** in the same document, the old build opened `/dang-nhap` without the form’s return path. The sign-out marker persisted in the shared context and affected later protected links. [Before](logout-before.json)

The login screen now consumes that marker and keeps the logout notice for that visit. Later protected links retain their return path. The same sequence returned to `/yeu-cau?packageId=pkg-tot-nghiep-premium` with Premium selected after login. The evidence supports a draft claim of **10/10** on this build.

## Route matrix

Cells show the content checked on the route. Redirect rows also show the actual URL. The linked screen column records the next route and its data before using Back.

| Requested route | Demo account | Direct | Reload | Followed link to | Back | Result |
| --- | --- | --- | --- | --- | --- | --- |
| `/dang-nhap` | guest | `Đăng nhập` | `Đăng nhập` | `/dang-ky` with `Tạo tài khoản` | `Đăng nhập` | Pass |
| `/dang-ky` | guest | `Tạo tài khoản` | `Tạo tài khoản` | `/dang-nhap` with `Đăng nhập` | `Tạo tài khoản` | Pass |
| `/` | guest | `Kỷ yếu lớp` | `Kỷ yếu lớp` | `/goi` with `Gói Tốt nghiệp Premium` | `Kỷ yếu lớp` | Pass |
| `/goi` | guest | `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | `/goi/pkg-tot-nghiep-premium` with `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | Pass |
| `/goi/pkg-tot-nghiep-premium` | guest | `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | `/goi` with `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | Pass |
| `/goi/pkg-ky-yeu` | guest | `Gói Kỷ yếu lớp` | `Gói Kỷ yếu lớp` | `/goi` with `Gói Tốt nghiệp Premium` | `Gói Kỷ yếu lớp` | Pass |
| `/goi/pkg-chan-dung-cv` | guest | `Gói Chân dung CV` | `Gói Chân dung CV` | `/goi` with `Gói Tốt nghiệp Premium` | `Gói Chân dung CV` | Pass |
| `/goi/pkg-does-not-exist` | guest | `Không tìm thấy gói` | `Không tìm thấy gói` | `/goi` with `Gói Tốt nghiệp Premium` | `Không tìm thấy gói` | Pass |
| `/routing-audit-unknown` | guest | `Không tìm thấy trang` | `Không tìm thấy trang` | `/` with `Kỷ yếu lớp` | `Không tìm thấy trang` | Pass |
| `/chat` | linh | `trò chuyện` | `trò chuyện` | `/chat?conversationId=conv-linh-pending` with `Em muốn chụp tốt nghiệp` | `trò chuyện` | Pass |
| `/chat?conversationId=` | linh | `trò chuyện` | `trò chuyện` | `/chat?conversationId=conv-linh-pending` with `Em muốn chụp tốt nghiệp` | `trò chuyện` | Pass |
| `/chat?conversationId=conv-linh-pending` | linh | `Em muốn chụp tốt nghiệp` | `Em muốn chụp tốt nghiệp` | `/lich-chup` with `GS-1020` | `Em muốn chụp tốt nghiệp` | Pass |
| `/yeu-cau` | linh | `Gửi yêu cầu đặt lịch` | `Gửi yêu cầu đặt lịch` | `/chat` with `trò chuyện` | `Gửi yêu cầu đặt lịch` | Pass |
| `/yeu-cau?packageId=pkg-tot-nghiep-premium` | linh | `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | `/goi/pkg-tot-nghiep-premium` with `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | Pass |
| `/yeu-cau?packageId=pkg-tot-nghiep-premium&conversationId=conv-linh-pending` | linh | `Gói Tốt nghiệp Premium` | `Gói Tốt nghiệp Premium` | `/chat?conversationId=conv-linh-pending` with `Em muốn chụp tốt nghiệp` | `Gói Tốt nghiệp Premium` | Pass |
| `/lich-chup` | linh | `GS-1020` | `GS-1020` | `/lich-chup/GS-1020` with `Chân dung CV` | `GS-1020` | Pass |
| `/khach-hang` | linh | `/lich-chup` with `GS-1020` | `/lich-chup` with `GS-1020` | `/lich-chup/GS-1020` with `Chân dung CV` | `/lich-chup` with `GS-1020` | Pass |
| `/lich-chup/GS-1020` | linh | `Chân dung CV` | `Chân dung CV` | `/chon-anh/GS-1020` with `Chọn ảnh cần chỉnh` | `Chân dung CV` | Pass |
| `/thanh-toan-thu` | linh | `khoản thanh toán` | `khoản thanh toán` | `/lich-chup` with `GS-1020` | `khoản thanh toán` | Pass |
| `/thanh-toan-thu/pay-9005` | linh | `GS-1020` | `GS-1020` | `/ket-qua-thanh-toan/pay-9005` with `GS-1020` | `GS-1020` | Pass |
| `/ket-qua-thanh-toan` | linh | `khoản thanh toán` | `khoản thanh toán` | `/lich-chup` with `GS-1020` | `khoản thanh toán` | Pass |
| `/ket-qua-thanh-toan/pay-9005` | linh | `GS-1020` | `GS-1020` | `/lich-chup/GS-1020` with `Chân dung CV` | `GS-1020` | Pass |
| `/thong-bao` | linh | `GS-1020` | `GS-1020` | `/lich-chup/GS-1020` with `Chân dung CV` | `GS-1020` | Pass |
| `/chon-anh/GS-1020` | linh | `Chọn ảnh cần chỉnh` | `Chọn ảnh cần chỉnh` | `/lich-chup/GS-1020` with `Chân dung CV` | `Chọn ảnh cần chỉnh` | Pass |
| `/nhan-anh/GS-1020` | linh | `Nhận ảnh` | `Nhận ảnh` | `/lich-chup/GS-1020` with `Chân dung CV` | `Nhận ảnh` | Pass |
| `/quan-tri` | thao | `/admin/hoi-thoai` with `Khách đang chờ` | `/admin/hoi-thoai` with `Khách đang chờ` | `/admin/booking` with `GS-1022` | `/admin/hoi-thoai` with `Khách đang chờ` | Pass |
| `/admin/hoi-thoai` | thao | `Khách đang chờ` | `Khách đang chờ` | `/admin/booking` with `GS-1022` | `Khách đang chờ` | Pass |
| `/admin/hoi-thoai?conversationId=conv-linh-pending` | thao | `Mã hội thoại: conv-linh-pending` | `Mã hội thoại: conv-linh-pending` | `/admin/booking` with `GS-1022` | `Mã hội thoại: conv-linh-pending` | Pass |
| `/admin/booking` | thao | `GS-1022` | `GS-1022` | `/admin/booking/GS-1022` with `GS-1022` | `GS-1022` | Pass |
| `/admin/booking/GS-1022` | thao | `GS-1022` | `GS-1022` | `/admin/booking` with `GS-1022` | `GS-1022` | Pass |
| `/staff/viec-cua-toi` | tuan | `việc ảnh` | `việc ảnh` | `/staff/anh` with `GS-1020` | `việc ảnh` | Pass |
| `/nhan-vien` | tuan | `/staff/viec-cua-toi` with `việc ảnh` | `/staff/viec-cua-toi` with `việc ảnh` | `/staff/anh` with `GS-1020` | `/staff/viec-cua-toi` with `việc ảnh` | Pass |
| `/staff/anh` | tuan | `GS-1020` | `GS-1020` | `/staff/anh-xem-truoc/job-GS-1020-shoot` with `GS-1020` | `GS-1020` | Pass |
| `/staff/cong-viec/job-GS-1020-shoot` | tuan | `GS-1020` | `GS-1020` | `/staff/anh-xem-truoc/job-GS-1020-shoot` with `GS-1020` | `GS-1020` | Pass |
| `/staff/cong-viec/job-GS-1020-edit` | tuan | `GS-1020` | `GS-1020` | `/staff/viec-cua-toi` with `việc ảnh` | `GS-1020` | Pass |
| `/staff/anh-xem-truoc/job-GS-1020-shoot` | tuan | `GS-1020` | `GS-1020` | `/staff/cong-viec/job-GS-1020-shoot` with `GS-1020` | `GS-1020` | Pass |
| `/staff/cong-viec/job-GS-1022-makeup` | mai | `GS-1022` | `GS-1022` | `/staff/viec-cua-toi` with `việc ảnh` | `GS-1022` | Pass |
| `/he-thong` | superadmin | `/he-thong/tai-khoan` with `Tài khoản Admin` | `/he-thong/tai-khoan` with `Tài khoản Admin` | `/he-thong/cai-dat` with `GIỜ MỞ CỬA` | `/he-thong/tai-khoan` with `Tài khoản Admin` | Pass |
| `/he-thong/tai-khoan` | superadmin | `Thảo` | `Thảo` | `/he-thong/cai-dat` with `GIỜ MỞ CỬA` | `Thảo` | Pass |
| `/he-thong/cai-dat` | superadmin | `GIỜ MỞ CỬA` | `GIỜ MỞ CỬA` | `/he-thong/tai-khoan` with `Thảo` | `GIỜ MỞ CỬA` | Pass |
