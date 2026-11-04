# GradStudio — PA#2 responsive prototype

## 1. Team

| Student ID | Full name |
| --- | --- |
| 23120192 | Nguyễn Nhật Vy |
| 23120193 | Trần Kim Yến |
| 23120201 | Nguyễn Thị Trúc Hằng |

## 2. How to open it

**Open `index.html`** trong Chrome, Edge hoặc trình duyệt hiện đại. Không cần mạng, server, npm hay bước build. CSS, font và ảnh đều là file local. JavaScript có thể tắt hoàn toàn; ứng dụng không có script.

Luồng chính: **Dịch vụ → Xem studio xử lý yêu cầu → Tạo booking · Xem lịch của Linh**. Footer có ba liên kết chuyển màn/vai trò. Màn 3 mở thông tin khoản cọc bằng HTML `details/summary`; chưa thực hiện thanh toán.

Ngày 24/10/2026 là dữ liệu cố định từ PA#1, không phải lịch trống thực tế ở ngày mở trang.

## 3. Screens

| File | PA#1 source | What the user wants / does | Link destinations |
| --- | --- | --- | --- |
| [index.html](index.html) | [Màn 1](docs/pa1/01-customer-services-chat.png) | Linh muốn tìm gói tốt nghiệp có makeup và hỏi giờ 09:00; xem gói, đọc tư vấn, tiếp tục sang phía studio. | “Xem studio xử lý yêu cầu” → `scheduling.html`; “Lịch chụp của tôi” → `appointment.html`; logo/Dịch vụ → `index.html`; Xem gói → `#goi-chup`; Chat/các link tư vấn → `#tu-van`. |
| [scheduling.html](scheduling.html) | [Màn 2](docs/pa1/02-admin-scheduling.png), [Linh đồng ý](reference/02b-admin-linh-agrees.png), [form đầy đủ](reference/02c-admin-booking-ready.png) | Thảo muốn giải quyết trùng lịch, kiểm tra Linh đồng ý 14:00 và tạo booking chờ cọc. Đọc tài nguyên, hội thoại và form mẫu chỉ đọc. | Submit “Tạo booking · Xem lịch của Linh”, Booking của Linh → `appointment.html`; logo → `index.html`; Hội thoại → `scheduling.html`; Xem hội thoại → `#hoi-thoai`; Kiểm tra booking → `#booking`. |
| [appointment.html](appointment.html) | [Màn 3](docs/pa1/03-customer-appointment.png) | Linh muốn xem giờ đã thống nhất, biết cần đến lúc nào và khoản cọc bao nhiêu. Xem timeline và mở khoản cọc. | Xem lại cuộc trao đổi → `scheduling.html#hoi-thoai`; Dịch vụ/logo/Quay lại dịch vụ → `index.html`; Lịch chụp của tôi → `appointment.html`. Thanh toán cọc là disclosure tại chỗ, không có trang thứ tư. |

Mọi trang: skip link → `#main`; footer “1. Dịch vụ / 2. Studio / 3. Lịch chụp” → `index.html` / `scheduling.html` / `appointment.html`. Fragment trỏ tới nội dung có thật, không phải `href="#"` giữ chỗ. Các `details` khác mở hội thoại/giờ tham khảo tại chỗ.

## 4. Changed since PA#1

Baseline là bản PA#1 đã sửa do nhóm cung cấp, giữ nguyên file và byte ảnh; chưa độc lập xác minh bản từng nộp Classroom. Feedback nguyên văn trong [brief.md](brief.md). Mỗi dòng là một thay đổi và lý do.

| Change | Why / evidence |
| --- | --- |
| Ba file HTML tĩnh với dữ liệu có sẵn, liên kết tương đối; bỏ tự chuyển sau hai giây. | PA#2 chấm với JS off và mở từ folder; submit form dẫn ngay sang file màn 3. |
| Màn 2 mở khi Linh đã đồng ý 14:00; vẫn ghi yêu cầu 09:00 và nguyên nhân trùng. | Feedback yêu cầu thấy khoảnh khắc dẫn sang màn 3; hai ảnh bổ sung làm căn cứ, không bỏ bước khách đồng ý. |
| Bỏ chiều cao cố định và vùng cuộn riêng của chat/form; dùng cuộn trang. | Ảnh PA#1 cắt mất form; [scheduling-1280.png](screenshots/scheduling-1280.png) có cả lời đồng ý và nút tạo booking. |
| Thay lịch tài nguyên theo trục giờ bằng bảng chữ ≥16 px, tên người/phòng và giờ đầy đủ. | Feedback nhãn nhỏ/bị cắt; không ellipsis, đọc được ở 360 px; giữ xung đột sáng và phương án chiều. |
| Các giờ khác thành danh sách tham khảo trong `details`; bỏ chọn giờ và mô phỏng đồng ý/từ chối. | Dữ liệu cố định, không giả thay đổi booking bằng CSS/JS. |
| Giữ Linh nổi bật, bốn hội thoại khác trong `details`; bỏ tìm kiếm và lọc hội thoại. | Ưu tiên luồng chính trên điện thoại, không thêm chức năng giả. |
| Giữ chat mẫu; bỏ soạn/gửi tin và báo giá tương tác; thêm link rõ vai trò từ màn 1 sang studio. | Static HTML không gửi tin thật; main flow dùng anchor. |
| Form có nhãn thật và dữ liệu chỉ đọc; makeup đánh dấu sẵn; bỏ lựa chọn thuê áo và sửa giá. | Không gợi ý chỉnh sửa sẽ được lưu; form thống nhất với màn sau. |
| Thống nhất loại buổi chụp “Tốt nghiệp cá nhân”, gói “Tốt nghiệp Premium” và trả 70% sau buổi chụp. | Feedback/bản proposal đã sửa; giữ 1.800.000đ tổng, 540.000đ cọc, 1.260.000đ còn lại. |
| Ghi giờ đến 12:50, trước makeup 13:00; chụp 14:00. | Làm rõ “sớm 10 phút”, tránh hiểu thành 13:50. |
| Màn 3 dùng `details/summary` mở khoản cọc; bỏ modal và giả lập thành công/hủy. | Không cần JS; chưa trả tiền nên luôn “Chờ cọc”, không tuyên bố giữ lịch. |
| Bộ lọc lịch chụp thành số liệu tĩnh; bỏ reset demo. | Chỉ một booking mẫu, không có state cần reset. |
| Thay bản đồ minh họa/link chỉ đường bằng thẻ studio. | Chưa có địa chỉ thật; không tạo đích giả. |
| Header nền kem, avatar chữ cái; bỏ menu tài khoản/chuông và các menu ngoài ba màn. | Dễ đọc và gọn trên điện thoại; không còn đích rỗng. Desktop giữ logo → menu → tài khoản. |
| Điều hướng ba màn ở footer trong luồng trang, thay nút nổi góc màn hình. | Không đè nội dung/nút ở 360 px; link cao ≥44 px. |
| Hero một ảnh thay slideshow; chat nằm trong grid, xuống dưới ở màn nhỏ. | Không JS, không nổi che nội dung. |
| Giữ stock Unsplash đã xác định trong PA#1, tải local và ghi nguồn/license; avatar dùng chữ cái. | Feedback yêu cầu minh họa hoặc stock có nguồn; [assets/README.md](assets/README.md) ghi file thực dùng. Không nhận là ảnh nhóm chụp hoặc khẳng định có model release. |
| Hoàn thiện gói/ba bước dưới hero, thêm tên gói tiếng Việt dài; không thêm review/portfolio giả. | PA#1 mô tả vùng dưới nhưng ảnh chỉ chụp đầu trang; nội dung dùng để kiểm tra wrap. |
| Mobile một cột; tablet dịch vụ hai cột/thẻ cuối ngang; desktop ba cột. Admin một/hai/ba cột, lịch chụp một/hai cột. | Xem ảnh đầu ở 768 px thấy tên gói bị bó hẹp khi chia ba cột; sửa trong `b2a6e46`. |
| Font tiêu đề Playfair Display local, thân chữ hệ thống; chữ/nút lớn hơn, màu phụ đậm hơn, thêm focus/skip link. | Sửa fallback tiếng Việt trong ảnh kiểm tra; body ≥16 px, tap ≥44 px, contrast ≥4.5:1. |
| Focus của CTA trên hero dùng viền sáng; nút thanh toán disabled giữ nguyên màu khi hover. | Lượt kiểm tra bàn phím/state sâu phát hiện viền cũ thiếu tương phản và hover khiến nút chưa hoạt động trông như đang hoạt động; sửa ở `b010cb7`. |

## 5. Not wired yet

| Feature/control | State in PA#2 |
| --- | --- |
| Chat thật, tìm khách, đổi hội thoại, lọc booking | Chỉ đọc mẫu; bỏ input/filter giả. Hội thoại phụ là nội dung tham khảo. |
| Kiểm tra trùng lịch, chọn người/phòng theo dữ liệu sống | Kết quả ghi trong HTML, chưa có backend/thuật toán. |
| Lưu booking, đăng nhập/đăng xuất, phân quyền | Submit chỉ mở `appointment.html`, không lưu hoặc truyền thay đổi qua trang sau. |
| Thanh toán trực tuyến trong disclosure | Disabled có giải thích; không giao dịch, không đổi trạng thái. |
| Sửa/hủy lịch, email, trả 70%, gallery/chọn/nhận ảnh | Ngoài ba màn này, chưa triển khai. |
| Lịch tổng, nhân sự, tài nguyên, Superadmin, chỉ đường | Menu/đích chưa hoạt động đã được bỏ. |

**Ưu tiên để phản hồi phạm vi:** PA#2 hoàn thành ba màn trên. Lõi đề xuất cho các mốc tiếp theo: khách xem dịch vụ/yêu cầu, Admin đối chiếu thợ–phòng và tạo booking, khách xem booking/trạng thái cọc. Nhân viên/phòng cấu hình sẵn, chưa cần giao diện đăng nhập riêng Nhân viên/Superadmin. Chat realtime, cổng thanh toán hai đợt, email tự động và gallery là mở rộng sau khi lõi ổn định. Đây là đề xuất assistant để nhóm chốt, không phải tuyên bố đã làm hoặc sửa lịch sử PA#1 trong `PROPOSAL.md`.

## 6. CSS

- Plain CSS trong [styles.css](styles.css), không framework; người dùng giao assistant chọn trong `brief.md`.
- Spacing `--space-1/2/3/4/6/8/12/16`: **4/8/12/16/24/32/48/64 px**. Border, outline, radius, kích thước control là giá trị chức năng, không phải spacing ngẫu nhiên.
- Mobile first; breakpoint **48rem (768 px)** và **68.75rem (1100 px)**. Container fluid, `max-width:75rem`; grid `minmax(0, …)`, child `min-width:0`. Không fixed content width, overflow masking hay `!important`.
- Body 16 px, line-height 1.65; heading từ 24 px; control min-height 44/48 px; chữ wrap, không ellipsis.
- [contrast-results.json](checks/contrast-results.json) dùng luminance sRGB, mọi cặp chữ/nút ≥4.5:1, kể cả cận dưới hero.
- Điểm nhấn lần lượt: tiếp tục tư vấn, tạo booking, xem khoản cọc. Các điều khiển phụ dùng text-link/secondary.

## Verification and limits

Chrome `file://`, JS off: **9/9** lần kiểm tra đạt. Có [screenshots](screenshots/README.md), [browser report](checks/browser-results.json), accessibility tree và Nu File upload thật trong [checks](checks/README.md).

Lượt kiểm tra sâu [interaction-results.json](checks/interaction-results.json): **18** lượt trang trên Chrome/Edge ở ba độ rộng, offline, JS off, không chèn/sửa DOM của trang; **186** link được click thật và **6** luồng Tab/Enter/Space. Đo thêm text contrast từ CSS thực tế, focus, overlap các vùng nội dung và giá trị form có bị cắt không.

Public `validator.w3.org/nu` trả Cloudflare HTTP 403. Official Nu **26.11.3 (93ef029)** chạy local báo **0 lỗi, 0 cảnh báo** cả ba trang; có ảnh UI File upload. Không ghi đây là upload W3C public thành công. Nhóm cần kiểm tra lại public W3C và DevTools Accessibility trước khi nộp; chưa có xác nhận sinh viên đã làm các bước thủ công đó.
