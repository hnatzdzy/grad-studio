### 2026-12-16 17:34 — Hằng — Improve focus and error borders on the sign-in and sign-up forms

## Phạm vi tôi giao bạn

Tôi giao bạn sửa phần viền và chỉ báo focus của ô nhập lỗi trên [PR #98](https://github.com/hnatzdzy/grad-studio/pull/98#pullrequestreview-6369342386). Tôi đã [báo Vy](https://github.com/hnatzdzy/grad-studio/pull/98#issuecomment-7767543799) sẽ nhận phần này. Bạn làm trong worktree `D:/BaiTapKi1Nam4/Web/Project/pr98-vy-ui-polish`, nhánh `vy/ui-polish`. Giữ nguyên repo chính, các bản review và hồ sơ của Vy.

Đọc CODEX.md ở workspace cha, AGENTS.md, CLAUDE.md và hướng dẫn áp dụng trong worktree. Kiểm tra branch, HEAD, index, working tree và head GitHub. Mốc đã review là `d357083e5de5886dc729cc071345c4a16e670de3`. Commit brief này nằm sau mốc đó. Nếu có thay đổi khác, đối chiếu và báo tôi trước khi sửa. Không tự đồng bộ nhánh, không chạy agent khác.

## Thay đổi cần làm

- Chỉ sửa source trong `client/src/components/auth/auth.css`. Ở ô có `aria-invalid="true"`, bỏ phần ghi đè `outline-color` để khi dùng bàn phím, `:focus-visible` giữ outline `--paper`. Giữ nguyên độ dày và khoảng cách outline.
- Làm sáng viền ô lỗi. Ưu tiên dùng lại `--auth-error-text` nếu đạt ở mọi trạng thái kiểm. Rà các chỗ dùng `--auth-error`, chỉ bỏ biến cục bộ hoặc sửa chú thích nếu không còn đúng. Giữ màu chữ lỗi `#ffe0dc`, bố cục, trạng thái thường, hành vi form và luồng xác thực.
- Không sửa token dùng chung, server, contract, test, checker, workflow hay hồ sơ của người khác.

## Cách kiểm

1. Đối chiếu [góp ý tại dòng CSS](https://github.com/hnatzdzy/grad-studio/pull/98#discussion_r4944387266) và evidence cũ tại `../review-98-d357083e/`. Dùng Chrome headless và dữ liệu cục bộ. Không gọi Google, OAuth, gateway hay SMTP thật. Không truy cập hoặc reset DB cho lượt CSS này.
2. Trên `/dang-nhap` và `/dang-ky`, kiểm 360, 768, 1280 px với chữ gốc 16 và 32 px. Lần lượt tắt khối Google, giả lập nút sẵn sàng và giả lập lỗi. Xác nhận trạng thái thực sự hiện trên DOM. Dùng bàn phím gửi form trống, kiểm focus ô lỗi đầu, Tab và Shift+Tab, cả lúc ô lỗi mất focus và khi hết lỗi. Kiểm tràn ngang, cắt chữ và vòng focus bị che.
3. Đo trước và sau trên nền thực tế, đặc biệt ô Họ và tên ở 1280/32. Mục tiêu của tôi là chữ lỗi ít nhất 4,5:1, viền lỗi và outline ít nhất 3:1 với nền kề. Báo riêng viền, outline và vùng khử răng cưa. Khi Google tắt, cùng ảnh cũ cho 2,76:1 nếu tính cả nửa pixel sát mép bo tròn và 3,04:1 khi bỏ vùng đó. Khi Google hiện, một phần outline còn khoảng 2,92–2,96:1. Ghi cách lấy mẫu và trường hợp thấp nhất, không suy rộng một pixel thành kết luận WCAG cho cả trang.
4. Chạy `npm run check`, build client và `npm run logs:check`. Phân biệt hai file tổng hợp chờ V7 với lỗi entry. Lưu script đo, ảnh và kết quả mới ngoài repo tại `../pr98-auth-focus-evidence/`. Dừng các tiến trình bạn mở. Ghi rõ Chrome headless, cỡ chữ bằng stylesheet và Google giả lập. Không ghi là tôi đã kiểm tay.

## Bàn giao

Báo tôi diff, bằng chứng, lệnh đã chạy và phần chưa kiểm. Bạn không stage, commit, push, đăng GitHub, Approve hay merge. Tôi sẽ duyệt riêng commit CSS sau khi Codex đối chiếu. Khi có hash CSS thật, bạn ghi entry Claude trong ngày cho tôi ở `docs/ai-log/entries/pa4/` theo §8, dùng giờ máy, đúng công cụ và model, dẫn brief này và hash thật. Ghi rõ gợi ý giữ viền ở lượt trước và cách phép đo mới phát hiện vấn đề. Tôi sẽ duyệt commit AI-LOG riêng. Không sửa hai file tổng hợp ở gốc.

Sau khi push, SHA cuối cần được review độc lập, kiểm CI và HTTP JPEG theo §7 trước khi xét Approve và merge. Đây là bước riêng sau lượt sửa CSS.
