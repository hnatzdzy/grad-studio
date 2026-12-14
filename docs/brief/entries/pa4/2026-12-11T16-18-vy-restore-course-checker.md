### 2026-12-11 16:18 — Vy — Restore the original PA4 checker on PR 91

Tool: Codex, GPT-6.2 Astra.

> Trên PR #91, hoàn tác riêng thay đổi khiến CI dùng adapter. Khôi phục runner PA4 gọi trực tiếp checker gốc như ở 311a1df. Gỡ adapter và test riêng của adapter. Giữ nguyên chức năng review, test nghiệp vụ, API ảnh, contract và seed.
>
> Chạy lại checker gốc và báo đúng kết quả, kể cả khi CI đỏ. Đính chính trên PR rằng 196/196 là kết quả chạy bằng adapter. Nếu phát hiện lỗi ứng dụng, báo file, cách tái hiện và đề xuất sửa để mình duyệt trước. Không tự đổi luật kiểm.
>
> Ghi brief trước khi sửa, AI-LOG sau khi kiểm. Commit và push vào PR #91, giữ lịch sử Git, không tự merge.
