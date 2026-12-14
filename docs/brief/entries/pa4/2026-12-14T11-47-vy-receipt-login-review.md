### 2026-12-14 11:47 — Vy — Preserve ZaloPay identifiers and Google sign-in focus

- **Tool:** OpenAI Codex, GPT-6.
- **Request:**

> Tiếp tục PR #97, nhánh vy/b5-google-login-payment-receipts.
>
> Đọc toàn bộ review mới nhất của Hằng và Yến
> trên 0bf70e41.
>
> 1. Sửa lỗi mã giao dịch ZaloPay bị làm tròn.
> - Giữ nguyên từng chữ số từ JSON gateway đến DB
>   và biên nhận.
> - Hỗ trợ ID dạng chuỗi và số nguyên vượt
>   Number.MAX_SAFE_INTEGER.
> - Không dùng String() sau khi số đã mất độ chính xác.
> - Không suy đoán hoặc tự sửa mã giao dịch lịch sử.
> - Regression đi từ phản hồi gateway qua queryOrder,
>   lưu DB đến API biên nhận.
> - Giữ nguyên nghiệp vụ thanh toán và đối soát.
>
> 2. Sửa lỗi focus Google Login.
> - Lỗi nền không lấy focus khỏi trường đang nhập.
> - Lỗi sau thao tác chủ động đưa focus về nút
>   Thử lại với Google nếu focus đang ở body
>   hoặc trong khối Google.
> - Không kéo focus khi khách đã chuyển ra ngoài.
> - Kiểm đủ B6, B3d, B3e, R1 và R2 của Hằng.
> - Giữ hành vi sửa mật khẩu sai đã đạt.
>
> Đọc AGENTS.md, ghi brief trước.
> Contract đổi thì commit riêng trước test/code.
> Commit regression đỏ trước triển khai.
> Tách commit sửa hai chức năng.
> Ghi AI-LOG bằng kết quả thật.
>
> Không thêm dependency, sửa seed, checker,
> workflow hoặc hạ kỳ vọng test.
>
> Chạy check, build, server tests, strict contract,
> kiểm 360/768/1280 và chữ phóng 200%.
> Mock Google và gateway, không giao dịch thật.
>
> Push vào #97, theo dõi CI, trả lời từng nhận xét
> và nhờ Hằng, Yến review lại.
> Giữ Draft, không tự merge.

[Receipt review](https://github.com/hnatzdzy/grad-studio/pull/97#issuecomment-7685356152) and [focus review](https://github.com/hnatzdzy/grad-studio/pull/97#discussion_r4907685461). The receipt contract already specifies a text transaction ID. No endpoint change.
