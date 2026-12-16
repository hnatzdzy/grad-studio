### 2026-12-15 23:49 — Vy — Plan option 2 for the contract:pa3 examples, verify Vy's ZaloPay payment

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Dựa trên kết quả V6, chuẩn bị phương án 2 cho contract:pa3.
>
> Liệt kê chính xác 9 request và các khối cần chuyển.
> Đối chiếu bản trong docs/api/mock/pa3/ để bảo đảm
> giữ đầy đủ request, response và kỳ vọng PA#3.
>
> Đề xuất diff để docs/api/*.md dùng trực tiếp với Express
> và checker gốc; tài liệu PA#3 vẫn kiểm được bằng mock.
> Không làm Express giả lập mode=error.
>
> Gửi phương án lên PR liên quan, nhờ Hằng/Yến kiểm
> phạm vi trước khi thực hiện. Chưa sửa contract hoặc runner.
>
> Giữ nguyên kết quả V6 đã ghi.
> Chuẩn bị lại hướng dẫn kiểm G1–G11 trên localhost:4173,
> ghi rõ SHA và DB v6_ui để tôi không kiểm nhầm.
> Không seed lại DB này.
>
> Mình đã thanh toán ZaloPay sandbox thật thành công.
>
> Kiểm giao dịch trong môi trường mình đã dùng,
> đối chiếu mã booking, số tiền, mã giao dịch,
> trạng thái cuối và SHA nếu xác định được.
> Không đưa secret vào bằng chứng.
>
> Ghi đây là kiểm tay của mình, bạn xác minh dữ liệu.
> Nếu khác bản V6 thì giữ bằng chứng riêng,
> không tính thành đã kiểm trên SHA V6.
> Không yêu cầu thanh toán lại nếu bằng chứng đã đủ.
