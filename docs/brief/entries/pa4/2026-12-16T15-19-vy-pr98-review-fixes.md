### 2026-12-16 15:19 — Vy — Fix the two blocking points of Hằng's review of PR #98 and two small ones

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Làm trên nhánh vy/ui-polish (PR #98) tại 49e2ed76.
> Đọc AGENTS.md và review mới nhất của Hằng trên 49e2ed76.
>
> Sửa hai điểm chặn approve:
> 1. client/src/components/auth/auth.css: màu lỗi --auth-error phải đạt tương
>    phản tối thiểu 4.5:1 với nền thật của form Đăng nhập/Đăng ký. Đo tỉ lệ ở
>    mọi chỗ dùng biến này, ghi số đo trước và sau.
> 2. Bỏ BOM ở đầu docs/brief/entries/pa4/2026-12-14T19-34-vy-request-history.md,
>    không đổi chữ nào khác. Chạy npm run logs:check để xác nhận hết lỗi heading.
>
> Góp ý nhỏ, làm cùng lượt:
> 3. Cho docs/api/README.md dòng 7 khớp với catalogue.md: bỏ ba khối
>    contract:pa4 hoặc sửa câu README, trong một commit contract riêng, không đổi
>    ví dụ nào. Chạy checker gốc cho catalogue.md cả không strict và strict.
> 4. checks/ui-text-size.browser.mjs: so chiều rộng có tính thanh cuộn để bắt
>    được lưới một cột ở 1280. Chạy lại script.
>
> Ràng buộc:
> - Không đổi server, test, seed, checker, runner, workflow; không làm yếu test.
> - Thứ tự commit: brief nguyên văn prompt này, rồi mỗi phần một commit
>   (contract riêng trước), rồi AI-LOG. Không amend, không force-push.
>
> Cách kiểm xong: npm run check, client build, đo tương phản ở 360/768/1280
> với chữ 16 và 32 px, logs:check, checker catalogue.md hai chế độ. Chưa push,
> báo diff và lịch sử mới cho Vy. Sau khi Vy đồng ý thì push, trả lời review,
> nhờ Hằng kiểm lại theo §7 và approve. Không tự merge.
