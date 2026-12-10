### 2026-12-08 16:43 — Hằng — Remove an unintended PO 36 assumption from routing tests

Tool: Claude Code (model to be recorded when the task is performed).

> Review phát hiện file test F3/F6 chưa commit vẫn ép hành vi PO 36 dù báo cáo nói không có assertion như vậy. Trong test `F3 with an open thread: the services page, a booked thread and a finished thread`, vòng lặp kiểm `c.status === before.status` và `c.currentProposal` bằng `before.currentProposal` cho mọi case, gồm bookingRequest đổi ngày đi vào conv-linh-pending. Điều này vô tình bắt server giữ nguyên proposal pending sau khi yêu cầu thay đổi.
>
> Sửa đúng phạm vi: các assertion giữ nguyên status/currentProposal chỉ áp dụng với tin text. Với bookingRequest trong nhóm test định tuyến, giữ kiểm tra conversationId, số tin, kind/text, bookingCode, không tạo hội thoại thừa và không ghi vào hội thoại đã Hoàn thành; không khẳng định status/currentProposal trước khi contract/helper PO 36 được đồng bộ. Rà các test khác trong file để loại bỏ cùng giả định ngoài phạm vi nếu có, không giảm kiểm tra quyền, validation, atomicity của trả lời proposal hoặc persistence.
>
> Chạy lại riêng file test: xác nhận vẫn đỏ vì thiếu route, không phải setup. Không thêm test chỉ để tăng số lượng, không viết endpoint. Sửa trước khi commit test đỏ nên phải ghi rõ đây là sửa lỗi test trong giai đoạn red, không sửa test để code xanh.
>
> Entry `2026-12-08T16-40-hang-customer-conversation-red-tests.md` đã tồn tại nhưng chưa commit: giữ lịch sử, bổ sung dòng Update với giờ thực tế ghi lỗi review phát hiện, thay đổi và kết quả chạy lại. Sửa/ghi chú chính xác phạm vi câu "After each refusal ... compared with a snapshot": không nhận snapshot kiểm mọi trường dữ liệu hoặc từng request nếu code chỉ so một số cột hay ở cuối nhóm. Không viết lại kết quả lần chạy trước hoặc ghi "nothing went wrong".
>
> Chạy npm run check và git diff --check, báo các dòng sửa và kết quả. Không sửa contract, seed, source, helper, mock, UI, không tự commit/push. Sau lượt này tôi sẽ commit test đỏ rồi giao triển khai endpoint.
