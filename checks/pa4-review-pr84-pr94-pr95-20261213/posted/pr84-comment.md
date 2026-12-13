# PR #84 reply

Posted under Hằng's account (TrucHang676) as issue comment; id 7656301129; https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7656301129

Body as sent:

@NhatVy177 @hnatzdzy @liberosis121 Vy, Yến ơi, cảm ơn Vy đã kiểm lại #84 trên `8074641c` và gửi bằng chứng HTTP rất rõ nha! Hằng gửi lại những gì đã kiểm để hai bạn đối chiếu.

**Review đã đăng (COMMENT, chưa Approve)**

- #94: https://github.com/hnatzdzy/grad-studio/pull/94#pullrequestreview-6314274916. Không có lỗi chặn; có hai góp ý nhỏ và cách xử lý conflict `BACKEND.md` mục Not done khi ghép vào #84. Hằng sẽ chốt riêng phần Approve và merge.
- #95: https://github.com/hnatzdzy/grad-studio/pull/95#pullrequestreview-6314279414. HTTP và file ICS đúng contract, đúng RFC 5545 trong phạm vi đã kiểm. Còn một finding: export chỉ nhận đúng 2 mốc (hoặc 1) và tự đặt tên theo vị trí, trong khi đề xuất cho phép 1–10 mốc có label. Chưa ai import thật vào Google Calendar.

**Đối chiếu #84 tại `8074641c`**

- Artifact `pa4-contract-results` của push `48970972339`: 174/175 ví dụ, 13/14 file, lỗi duy nhất `gallery.md:443` với `expected=200`, `status=200`, `problems=[]`, đúng một note. Khớp kết quả Vy báo.
- Chạy HTTP riêng trên bản sao `8074641c`, DB test riêng (không phải lượt của Vy): Linh và Tuấn 200 `image/jpeg`, Content-Length và số byte thực đều 51139, SHA-256 `f4cace546d54a53eb701d1b3829ea231ef1becb3215090d2906453c70d4c821f`, mở đầu `FFD8`, kết thúc `FFD9`, trùng từng byte với `mock/data/previews/ph-GS-1020-001.jpg`; chưa đăng nhập 401, customer2 404, Thảo 403. Lượt này không chạy lại full server.
- #94 chưa vào main nên ngoại lệ **chưa có hiệu lực**. #92 `d2b30078` vẫn Draft và chưa có trong #84; Hằng không tự ghép. Mọi kết quả trên chưa bao gồm #92, #94 hay bước xử lý conflict.
- Mô tả #84 vẫn trỏ `7d945ff`. Hằng đề xuất cập nhật sau khi chốt SHA cây cuối, lượt này chưa sửa.

**Trạng thái phía Hằng**

- Source của Hằng đã push hết tới `8074641c`. Local chỉ có thêm một commit brief chưa push (`a21ea759`, chỉ là tài liệu), file checklist kiểm tay `docs/team/HANG-MANUAL-CHECKLIST-20261212.md` (tài liệu, chưa commit) và hồ sơ review của lượt này đang chờ Hằng duyệt commit. `client/dist/` là bản build local, không commit.
- Kiểm tay còn mở, chưa đóng nhờ CI hay ngoại lệ: ô ngày/giờ native, ảnh F9 bị thanh dưới che, trình đọc màn hình, trình duyệt khác, cảm ứng và sandbox thanh toán trên cây cuối.

Về đề nghị Vy nhận phần tích hợp còn lại trên nhánh #84, Hằng sẽ trả lời riêng sau khi chốt nha. Cảm ơn Vy và Yến nhiều!
