# PA#3 criterion 3 — Data screens and mock modes

Application source at `f0794b8` on the branch carrying the prior catalogue, Admin inbox and routing changes. Each browser session served the production build with only `/api` forwarded. A fresh isolated Node mock process ran in each configured mode. The live demo was separate.

## Results

- **112/112 mode checks across 28 screens and data panels.** Slow displayed a loading state and then the expected content. Error displayed a message and Retry. After forwarding the browser to the normal mock, Retry recovered in the same document. Empty lists showed their empty state. Detail objects still rendered where the successful empty-mode API response kept the object.
- **12/12 structural empty-list checks.** Each list had real rows or photos in normal mode and zero visible items in empty mode. [Item counts and requests](empty-list-item-counts.json)
- **4/4 session recovery checks.** In global error mode the role guard detected the 500 from the session endpoint and showed Retry. The browser made no protected data request before the guard recovered. After switching back to normal, Retry restored the same route for customer, Admin, staff and Superadmin. [Session evidence](auth-restore.json)
- **Zero initial duplicate GETs and zero idle API requests** on all 28 cases. The quiet observation window was 3 seconds after the initial requests settled, with no input or scrolling during that window.
- A separate check stopped and restarted the mock on the same port. The guest package list showed the configured states, and Retry recovered the package list and the protected customer booking list. [Process restart evidence](mock-restart.json)

For the screen matrix, session restoration went to the normal mock while data requests went to the requested mode. In the session-recovery cases the session endpoint went to the error mock as well. For an independently loaded footer, thread, resource panel or notification popover, only its endpoint switched modes. The JSON evidence records the actual upstream mode and HTTP status of each request. Authentication headers and request bodies were excluded.

The evidence supports a draft **10/10** for criterion 3. The application source and self-assessment document were left untouched in this verification task.

## Evidence by role

- [Public catalogue and footer](public.json)
- [Customer](customer.json)
- [Admin](admin.json)
- [Staff](staff.json)
- [Superadmin](superadmin.json)

## Screen matrix

| Screen and path | Role | Normal request check | Slow indication | Error retries | Empty evidence |
| --- | --- | --- | --- | --- | --- |
| Home service list `/` | Visitor | 0 idle / 0 duplicate | Đang tải dịch vụ | 1 on the same page | Studio chưa mở dịch vụ nào. |
| Packages list `/goi` | Visitor | 0 idle / 0 duplicate | Đang tải danh sách gói | 1 on the same page | Studio chưa mở gói chụp nào |
| Package detail `/goi/pkg-tot-nghiep-premium` | Visitor | 0 idle / 0 duplicate | Đang tải chi tiết gói | 1 on the same page | Gói Tốt nghiệp Premium / Gói này chưa có ảnh mẫu. |
| Public services in the footer `/goi/pkg-tot-nghiep-premium` | Visitor | 0 idle / 0 duplicate | Đang tải dịch vụ… | 1 on the same page | Studio chưa mở dịch vụ nào. |
| Chat inbox `/chat` | Customer (linh) | 0 idle / 0 duplicate | Đang tải danh sách cuộc trò chuyện | 1 on the same page | Bạn chưa nhắn với studio |
| Chat thread `/chat?conversationId=conv-linh-pending` | Customer (linh) | 0 idle / 0 duplicate | Đang tải danh sách cuộc trò chuyện | 1 on the same page | Cuộc trò chuyện chưa có tin nhắn. / Đang tư vấn |
| Booking request catalogue form `/yeu-cau?packageId=pkg-tot-nghiep-premium` | Customer (linh) | 0 idle / 0 duplicate | Đang tải danh sách gói | 1 on the same page | Studio chưa mở gói chụp nào trong danh mục |
| Customer booking list `/lich-chup` | Customer (linh) | 0 idle / 0 duplicate | Đang tải lịch chụp… | 1 on the same page | Bạn chưa có lịch chụp nào. |
| Customer booking detail `/lich-chup/GS-1020` | Customer (linh) | 0 idle / 0 duplicate | Đang tải chi tiết booking… | 1 on the same page | Chân dung CV / Chưa có lần thanh toán nào. |
| Customer reminders `/thong-bao` | Customer (linh) | 0 idle / 0 duplicate | Đang tải nhắc lịch… | 1 on the same page | Bạn chưa có nhắc lịch nào. |
| Test gateway with a payment ID `/thanh-toan-thu/pay-9005` | Customer (linh) | 0 idle / 0 duplicate | Đang tải khoản thanh toán… | 1 on the same page | Thông tin thanh toán / GS-1020 |
| Payment result `/ket-qua-thanh-toan/pay-9005` | Customer (linh) | 0 idle / 0 duplicate | Đang xác nhận kết quả thanh toán… | 1 on the same page | Thanh toán thành công / GS-1020 |
| Photo selection `/chon-anh/GS-1020` | Customer (linh) | 0 idle / 0 duplicate | Đang tải ảnh xem trước… | 1 on the same page | GS-1020 / Chưa có ảnh xem trước |
| Photo receipt `/nhan-anh/GS-1020` | Customer (linh) | 0 idle / 0 duplicate | Đang tải… | 1 on the same page | GS-1020 / Chưa tới bước nhận ảnh |
| Admin inbox `/admin/hoi-thoai` | Admin (thao) | 0 idle / 0 duplicate | Đang tải… | 1 on the same page | Chưa có hội thoại nào. |
| Admin selected thread `/admin/hoi-thoai?conversationId=conv-linh-pending` | Admin (thao) | 0 idle / 0 duplicate | Đang tải… | 1 on the same page | Mã hội thoại: conv-linh-pending / Hội thoại chưa có tin nhắn. |
| Admin resource assignment `/admin/hoi-thoai?conversationId=conv-linh-1024` | Admin (thao) | 0 idle / 0 duplicate | Đang tải danh sách nhân viên… | 1 on the same page | Studio chưa có nhân viên nào để phân công. |
| Admin booking list `/admin/booking` | Admin (thao) | 0 idle / 0 duplicate | Đang tải danh sách booking… | 1 on the same page | Chưa có booking nào. |
| Admin booking detail `/admin/booking/GS-1022` | Admin (thao) | 0 idle / 0 duplicate | Đang tải chi tiết booking… | 1 on the same page | GS-1022 / Chưa có mốc lịch nào. / Chưa có giao dịch nào. |
| Admin notification popover `/admin/booking` | Admin (thao) | 0 idle / 0 duplicate | Đang tải thông báo… | 1 on the same page | Chưa có thông báo nào. |
| Staff work schedule `/staff/viec-cua-toi` | Staff (tuan) | 0 idle / 0 duplicate | Đang tải việc của bạn… | 1 on the same page | Bạn chưa có việc nào được giao. |
| Staff photography queue `/staff/anh` | Staff (tuan) | 0 idle / 0 duplicate | Đang tải việc ảnh… | 1 on the same page | Bạn không có việc chụp hoặc chỉnh ảnh được giao. |
| Staff shoot-job detail `/staff/cong-viec/job-GS-1020-shoot` | Staff (tuan) | 0 idle / 0 duplicate | Đang tải công việc… | 1 on the same page | Chi tiết công việc / GS-1020 |
| Staff makeup-job detail `/staff/cong-viec/job-GS-1022-makeup` | Staff (mai) | 0 idle / 0 duplicate | Đang tải công việc… | 1 on the same page | Chi tiết công việc / GS-1022 |
| Staff editing-job detail `/staff/cong-viec/job-GS-1020-edit` | Staff (tuan) | 0 idle / 0 duplicate | Đang tải ảnh cần chỉnh… | 1 on the same page | Chỉnh ảnh / GS-1020 |
| Staff preview upload and photo list `/staff/anh-xem-truoc/job-GS-1020-shoot` | Staff (tuan) | 0 idle / 0 duplicate | Đang tải việc và ảnh xem trước… | 1 on the same page | GS-1020 / Chưa có ảnh xem trước |
| Admin account list `/he-thong/tai-khoan` | Superadmin (superadmin) | 0 idle / 0 duplicate | Đang tải tài khoản Admin… | 1 on the same page | Chưa có tài khoản Admin. |
| Studio settings `/he-thong/cai-dat` | Superadmin (superadmin) | 0 idle / 0 duplicate | Đang tải cài đặt… | 1 on the same page | Giờ mở cửa / Nhắc trước mốc sớm nhất của buổi |
