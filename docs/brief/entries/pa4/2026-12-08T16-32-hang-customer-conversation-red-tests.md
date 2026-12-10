### 2026-12-08 16:32 — Hằng — Write failing customer conversation HTTP tests

Tool: Claude Code (model to be recorded when the task is performed).

> Tiếp tục WG-26 trên `hang/pa4-customer-api`: viết test HTTP đỏ cho phần F3/F6 đã xác định trong `docs/api/conversations-customer.md`. Không chờ phần helper PO 36 để làm các endpoint đọc hội thoại, gửi tin, định tuyến yêu cầu và trả lời đề xuất hiện có.
>
> Tạo `server/test/conversations-customer.test.js`, dùng app thật, PostgreSQL test riêng và helper hiện có. Đọc contract, schema/seed, conversation-core.js trước khi viết. Kiểm tra các nhóm:
>
> - GET danh sách và chi tiết: chỉ dữ liệu của khách đăng nhập, shape và thứ tự theo contract, thiếu/sai token 401, sai vai trò 403, không tồn tại 404, không được đọc hội thoại người khác; validation và thứ tự lỗi đúng contract.
> - POST messages: text và bookingRequest; định tuyến từ hội thoại đang mở, có booking, Hoàn thành và khi cần tạo hội thoại mới theo contract. Lấy ID phát sinh từ response. Kiểm tra nội dung lưu ở CSDL và đọc lại qua HTTP. Body/trường lạ, gói, extras, headcount và ngày giờ theo quy tắc đã xác định; request thất bại không để lại message/hội thoại mới hoặc thay đổi trạng thái.
> - POST proposal-answers: đồng ý và từ chối proposal pending hợp lệ; trả lại detail đúng và lưu trạng thái/message; từ chối sai chủ, sai proposal, proposal đã thay, đã trả lời hoặc hội thoại đã có booking. Dùng helper/fixture trong test để chuẩn bị trạng thái, không gọi endpoint Admin chưa tồn tại. Kiểm tra hai lần trả lời cùng đề xuất không tạo hai câu trả lời thành công.
> - Chat text đơn thuần không chấp nhận hoặc hủy thỏa thuận. Không viết test ép bookingRequest thay đổi lịch giữ proposal pending/accepted như hành vi cuối cùng: phần này thuộc PO 36, sẽ có contract và test riêng trước code sau khi đồng bộ helper.
>
> Không tự quyết lại PO 36 hoặc gửi thêm danh sách câu hỏi duyệt. Các lựa chọn Hằng đã trao đổi cho hướng tiếp theo là invalidated cho proposal hết hiệu lực, kể cả pending khi yêu cầu thay đổi có ảnh hưởng lịch/giá; trường hợp chỉ đổi trang phục so với yêu cầu khách trước đó giữ thỏa thuận. Chúng chưa được đồng bộ vào contract/helper, nên lượt này không viết assertion/code dựa trên chúng và không coi PO 36 hoàn thành. Nếu shared helper mới đã xuất hiện trong nhánh, báo chính xác commit và tác động, không tự đổi phạm vi lượt test này.
>
> Mỗi nhóm từ chối có đối chứng thành công để không qua chỉ vì route chưa tồn tại. Chỉ chạy file mới; kiểm tra lỗi setup/import/kết nối riêng, sửa lỗi test của chính lượt này trước khi commit. Không sửa seed, helper chung, contract, test catalogue, code endpoint, mock hoặc UI. Không thêm dependency, không skip test.
>
> Chạy npm run check và git diff --check. Tự ghi file AI-LOG thực tế trong docs/ai-log/entries/pa4/, giờ từ đồng hồ, các lỗi test gặp và kết quả đỏ đúng nguyên nhân. Không dựng lại log root, không tự commit/push. Cuối lượt nêu file đổi, số test, lý do fail, phần PO 36 còn chưa được kiểm và lệnh commit test riêng. Dừng để tôi commit test trước khi triển khai endpoint.
