# PR #95 review

Posted under Hằng's account (TrucHang676) as review COMMENTED on commit `af941c69e8152016dc17c4eebdc07bc4edb9085f`; id 6314279414; https://github.com/hnatzdzy/grad-studio/pull/95#pullrequestreview-6314279414

Body as sent:

@NhatVy177 @hnatzdzy Vy ơi, Hằng đã review #95 tại `af941c69`. Cảm ơn Vy đã làm tải lịch theo đề xuất, đi đúng thứ tự contract → test đỏ → API → UI và để lại bằng chứng rất đầy đủ nha!

**Phạm vi và nền**

- Đã đọc description, contract `calendar.md`, README bảng endpoint, route/controller/service/repository, test 7 ca, API client, `BookingCalendarExport`, CSS, phần thêm vào `BookingDetailPage.jsx` và thư mục evidence.
- Merge-base với #84 là `1a01e62`. 14 commit của `8074641c` chưa có trong nhánh chỉ thêm file `checks/` và entry brief/AI-LOG, không trùng file nào với #95; `git merge-tree` ghép sạch. Vì vậy không thiếu code nền, nhưng CI `48835518171` chỉ là CI của `af941c69`, chưa phải CI của cây đã ghép.
- K8: chỉ thêm 1 import và 1 dòng `<BookingCalendarExport>` ngay dưới `<Milestones>`, không đụng thanh toán, gallery hay lịch hiện có.

**Đã kiểm (bản sao tạm, DB test riêng `127.0.0.1:55437`, Node 22.20.0)**

- `npm run check` đạt. `server/test/booking-calendar.test.js` 7/7. Không chạy lại full suite.
- HTTP trên `af941c69`, export clock `2026-10-23T14:00+07:00` giống evidence: Linh tải GS-1020 được 200, `text/calendar; charset=utf-8`, `attachment; filename="GS-1020.ics"`, `private, no-store`, `nosniff`, 723 byte, SHA-256 `d7af8581…a2400`, **trùng từng byte** với `green/GS-1020-360.ics` (cả ba file 360/768/1280 cùng hash). CRLF, không có LF đơn, UTF-8 hợp lệ, dòng dài nhất 75 octet. Trang điểm 01:30–02:00Z, chụp 02:00–03:00Z (08:30–09:00 và 09:00–10:00 giờ Việt Nam), Phòng B. Không có e-mail, tiền, token hay link ảnh.
- Quyền: không đăng nhập 401; customer2, Thảo, Mai, Tuấn, Superadmin 403; GS-1024 Chờ cọc, GS-1020 Đã hủy và Hoàn thành đều 409 `INVALID_STATUS`; mã không tồn tại 404; mã sai định dạng và query lạ 400. Thứ tự kiểm (auth → role → input → tìm → chủ → trạng thái) và mã lỗi khớp contract, cũng khớp `bookings-customer.md` (403 cho booking người khác).
- JPEG trên cùng SHA: Linh 200 `image/jpeg` 51139 byte, SHA-256 `f4cace54…c821f`, khớp `mock/data/previews/ph-GS-1020-001.jpg`; chưa đăng nhập 401, customer2 404, Thảo 403. (Lượt đầu quên truyền `uploadDir` khi seed nên Linh bị 500; đó là lỗi setup, đã chạy lại đúng và không tính lượt đầu.)
- Định dạng đối chiếu RFC 5545: gập dòng ≤ 75 octet, tiếp dòng bằng một dấu cách (§3.1); escape `\\ ; , \n`, không escape dấu hai chấm (§3.3.11); DATE-TIME UTC có `Z` (§3.3.5); UID và DTSTAMP có trong mọi VEVENT (§3.8.4.7, §3.8.7.2); DTEND không bao gồm (§3.6.1); PRODID và VERSION (§3.6); UTF-8 (§3.1.4, §8.1). Code đạt các điểm này, và gập dòng không cắt giữa ký tự nhiều byte.
- CI `48835518171` và artifact `pa4-contract-results`: gates success, server 687/687, backend failure; 178/180 ví dụ, 13/15 file; đúng hai lỗi `calendar.md:35` và `gallery.md:443`, cả hai `expected=200`, `status=200`, `problems=[]`, đúng một note. Bốn ví dụ lỗi JSON của calendar đều PASS. Số trong evidence khớp file: server đỏ 0/7 → xanh 7/7, full 687/687, root 224/224, browser 30/30, Nu `messages: []`.

**Finding**

1. **Export chỉ nhận đúng 2 mốc (có trang điểm) hoặc 1 mốc, và tự đặt tên theo vị trí** (comment ở `services/calendar.js`). Contract đề xuất cho phép 1–10 mốc theo thứ tự thời gian, mỗi mốc có `label` riêng (`conversations-admin.md` dòng 167, `controllers/conversations-admin.js:36`). Booking hợp lệ có 3 mốc, hoặc gói trang điểm gộp trong 1 mốc, sẽ bị 409 "Lịch chụp chưa có đủ các mốc giờ hợp lệ." dù đang Đã đặt lịch. Tái hiện bằng fixture SQL (không qua API Admin): thêm mốc `position 2` "Chụp ngoại cảnh" cho GS-1020 → 409. Đổi `label` mốc 0 thành "Trang điểm và làm tóc" → `GET /api/bookings/GS-1020` trả nhãn mới nhưng file .ics vẫn ghi "Trang điểm", nên lịch đã nhập khác với thẻ K8.
2. **Nhỏ, về hồ sơ:** description ghi full server 687/687 trong 213,98 giây, còn `full-server.tap` và README đã commit ghi 194,864 giây. Nếu là hai lượt khác nhau thì Vy ghi rõ lượt 213,98 giây ở đâu, hoặc sửa lại một trong hai cho khớp.
3. **Nhỏ:** `full-server.tap`, `root.tap`, `server-*.tap`, `contract.log.txt` được lưu UTF-16LE nên GitHub hiện là binary, khó review trên web. Lần sau lưu UTF-8 sẽ tiện hơn; không cần sửa các file đã commit.
4. **Nhỏ, UI:** link hướng dẫn dùng `hl=en` và mở tab mới mà không báo trước (comment gắn dòng).

**Giới hạn**

- Chưa ai import thật vào Google Calendar (README cũng ghi NOT VERIFIED). Lượt review này không đăng nhập tài khoản lịch thật. Người kiểm cần: import `GS-1020-360.ics` vào một lịch riêng trên Google Calendar web, xem giờ 08:30–09:00 và 09:00–10:00 ngày 17/10/2026, tiếng Việt hiển thị đúng, rồi import lại xem có tạo trùng không.
- Lượt review này không chạy lại browser 30/30, Nu hay full 687/687; các số đó là của Vy, đã đối chiếu với file evidence. Chưa kiểm tay screen reader, chữ phóng 200%, touch hay trình duyệt khác. Ảnh 360 trong evidence cho thấy thẻ không tràn.
- #94 chưa vào main nên ngoại lệ chưa có hiệu lực. ICS cần review độc lập và bằng chứng trên SHA cuối sau khi ghép nền; review này chưa phải approve.

**Kết luận:** API và file ICS đúng contract và RFC trong phạm vi đã kiểm, quyền không rò dữ liệu, request chỉ đọc. Trước khi xét nhận, nhờ Vy chốt finding 1: cho export theo từng mốc đã lưu (dùng `label`, UID theo vị trí như `GS-1020-m0@…`), hoặc thống nhất giới hạn số mốc ở cả contract đề xuất lẫn contract lịch (sửa contract trong commit riêng trước code). Review này để COMMENT, #95 vẫn Draft. Cảm ơn Vy nha!

## Inline comment: server/src/services/calendar.js:46 (RIGHT)

Finding 1: điều kiện `b.items.length !== (b.makeup_required ? 2 : 1)` cùng với `makeup = b.makeup_required && index === 0` (dòng 64) và SUMMARY cố định (dòng 71) giả định mọi booking chỉ có mốc trang điểm rồi mốc chụp. Contract đề xuất cho phép 1–10 mốc có `label` (`conversations-admin.md` dòng 167; `controllers/conversations-admin.js:36` chặn ở 10). Fixture SQL thêm mốc thứ 3 cho GS-1020 → 409 "Lịch chụp chưa có đủ các mốc giờ hợp lệ."; đổi label mốc 0 → .ics vẫn ghi "Trang điểm". Đề xuất: mỗi `booking_items` một VEVENT, SUMMARY `${code}: ${label}` (escape), UID theo `position` (vẫn ổn định khi đổi giờ vì `PATCH …/schedule` cập nhật theo position), chỉ 409 khi không có mốc nào. Nếu nhóm muốn giữ mô hình trang điểm/chụp thì cần ghi giới hạn vào contract (commit riêng trước code) và chặn từ lúc tạo đề xuất.

## Inline comment: docs/api/calendar.md:11 (RIGHT)

Liên quan finding 1: "one VEVENT for each stored makeup/shoot milestone" và "UIDs are stable per booking and milestone kind" là mô hình hẹp hơn contract đề xuất (1–10 mốc có label). Khi chốt hướng, nhờ Vy cập nhật câu này trong commit contract riêng. Ngoài ra, RFC 5545 §3.8.7.2 định nghĩa DTSTAMP khi không có METHOD là thời điểm thông tin được sửa lần cuối; dùng giờ export như hiện tại là cách làm phổ biến và contract đã ghi rõ, chỉ nêu để Vy biết, không chặn.

## Inline comment: client/src/components/customer/bookings/BookingCalendarExport.jsx:67 (RIGHT)

Nhỏ: giao diện tiếng Việt nhưng link dùng `hl=en`; đổi thành `hl=vi` sẽ hợp hơn. Link có `target="_blank"` nên thêm chữ "(mở tab mới)" hoặc một nhãn ẩn để người dùng trình đọc màn hình biết. Không chặn.
