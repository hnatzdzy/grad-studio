### 2026-12-09 13:48 — Yến — Review of bookings-admin A5 late receipt display and PO 39 code

Tool: Claude Code, Claude Opus 5.5. Round-seven review of lane A (`yen/bookings-admin` at `b68374a`). The prompt below is copied unchanged; the standing review constraints were not pasted with it and were read from section 6 of Yến's plan file.

```text
Review vòng 7, luồng A `yen/bookings-admin` sau A5. Ghi vào `D:\Temp\gs-yen-review-out\vong-7\` (đã có `logs\` của lần kiểm 9/12 13:00 ở `7ab3ca2`), worktree `D:\Temp\gs-yen-cr-a`, cổng 3211; kiểm reflog trước khi tin HEAD.
Phạm vi:

* Mọi commit từ `b987b52`: FX vòng 6 và code PO 39 do Claude Code làm thay; lần đổi contract và thay test `0d75e5e` do Yến duyệt; giao diện A5 do Codex làm.
* Kiểm theo Mục kiểm khi review code (mục 7 file kế hoạch), chỉ cho phần mới. `0d75e5e` là lần thay test đã được duyệt; ngoài nó, không commit nào được sửa test đã commit.

Thêm:

* DTO chỉ có đúng các trường contract ở cả chi tiết lẫn danh sách (gửi GET, so khóa).
* Số đã trả, trạng thái booking, việc, nhắc không đổi khi có khoản nhận sau hạn (cả cọc và 70%).
* Ca khoản cũ nhận sau hạn còn khoản mới đã trả.
* S4 cho chi tiết và danh sách (linh, customer2, staff3, superadmin).

Giao diện bằng trình duyệt của bạn:

* Thảo mở thẳng `/admin/booking/<mã>` có khoản nhận sau hạn (tạo qua F7 thật) và tải lại; ảnh 360, 768, 1280 vào `vong-7\anh\`.
* Câu và nhãn đúng contract, không nối chữ bằng dấu phân cách, đọc được khi phóng chữ 200 %.
* Booking không có khoản này không hiện gì lạ; GS-1023 (PO 38) không lẫn với nhận sau hạn.
* Client với mock PA#3 mở cùng route: không lỗi.

Kết luận: luồng A có còn gì ngoài bước mock của CI (chờ runner) và PO 36 trước khi push không.

Gửi FX tương ứng nếu có phải sửa
```
