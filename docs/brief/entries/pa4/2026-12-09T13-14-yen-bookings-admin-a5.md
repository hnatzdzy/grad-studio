### 2026-12-09 13:14 — Yến — Admin late receipt display

Tool: OpenAI Codex (gpt-6.2-astra)

```text
Mình là Yến. Cập nhật từ tin hôm qua: trong lúc chờ, Claude Code đã làm thay FX vòng 6, code PO 39 và một lần đổi contract. Từ lượt này bạn làm luồng A, Claude Code chỉ review. Vẫn worktree `D:\Temp\gs-yen-bookings`, nhánh `yen/bookings-admin`, chưa push.



Đọc trước khi làm:

1. `git log --oneline b987b52..HEAD` (HEAD phải là `7ab3ca2`) và `git status` (phải sạch).
2. Hai cặp brief/AI-LOG: `2026-12-09T00-01` / `00-11` (`yen-bookings-admin-fx6`) và `2026-12-09T12-35` / `12-46` (`yen-bookings-admin-list-receipt`); cặp review vòng 6 đã chép ở `0c16296`.
3. `D:\Temp\gs-yen-review-out\vong-6\REVIEW.md` mục luồng A.

Tóm tắt:

- Test PO 39 đã commit (`65717a2`, 9 test sau lần thay). Test hồi quy đọc snapshot ở `021e788`. Code ở `61d14b1`: `lateReceipt`, và detail/list đọc trong `REPEATABLE READ READ ONLY`.
- Ca "danh sách bỏ `lateReceipt`" của review vòng 6 mâu thuẫn với test cũ `5ddacdc` (phần tử danh sách bằng chi tiết). Mình chọn: danh sách cũng có `lateReceipt`. Contract đổi ở `c3b18ce`. Test danh sách được thay ở `0d75e5e`, mình duyệt việc thay test đã commit này. Code ở `dfeabd6`.
- Hiện 303/303, contract 12/12 cả strict. Bước mock PA#3 của CI vẫn đỏ, chờ runner của Vy, không phải việc của bạn.
- Không sửa bất kỳ file test nào đã commit.

Việc lượt này là A5 phần giao diện. Phần code server đã xong: không đổi `server/`, trừ khi thấy lỗi, khi đó dừng và báo.

- Brief trước.
- Trong chi tiết booking Admin (`client/src/pages/admin/BookingDetailPage.jsx`, `BookingPanel.jsx`, theo chỗ đang hiện thanh toán), mỗi khoản có `lateReceipt` hiện một khối dễ thấy:
  - dòng chính `Đã nhận sau hạn: 540.000đ`, dùng hàm định dạng tiền sẵn có;
  - nhãn hoặc chip `Nhận sau hạn`;
  - dòng phụ là `note` lấy từ API;
  - cổng, mã giao dịch, giờ nhận theo dạng `Nhãn: giá trị`.
- Không nối chữ bằng `·`, `•`, `|`, `—` (AGENTS.md §5). Không chỉ dùng màu. Tương phản ≥ 4.5:1. Spacing từ token.
- Khoản này không cộng vào số đã trả trên màn. `lateReceipt` null hoặc vắng (mock PA#3 không có) thì không hiện gì, màn không lỗi.
- Danh sách booking (A2) không đổi giao diện. Không sửa `mock/`, `docs/api/mock/`, `checks/`. Commit giao diện riêng.
- Chạy `npm test` trong `server/` (`DATABASE_URL=...gradstudio_yen_bk_test`), `contract-check --only bookings-admin.md --strict-values` trên seed mới, `npm run check` và `npm run build` ở gốc.
- Thử màn:
  - server trên 3001 (chỉ khi 3001 trống), `npm run dev` ở `client/`, đăng nhập Thảo;
  - tạo một khoản nhận sau hạn bằng luồng F7 thật trên database chạy thử (như test, ký kết quả cổng sau hạn);
  - mở thẳng `/admin/booking/<mã>` và tải lại, ở 360, 768, 1280; phóng chữ 200 %;
  - rà PO 38: GS-1023 `Chờ cọc 30%` có cọc hợp lệ hiện đã nhận cọc, không lẫn với nhận sau hạn;
  - chạy client với mock PA#3 (`node mock/server.mjs`), mở cùng route: không lỗi.
- AI-LOG, tự kiểm, gửi mình: SHA, ảnh hoặc mô tả màn ở 3 khổ, kết quả thật từng lệnh. Chưa push. Lượt sau mình gửi CR vòng 7 cho Claude Code rồi A6 (PO 36).

Ràng buộc chung giữ như tin trước, thêm: được sửa `client/` trong phạm vi màn chi tiết booking Admin của mình; không sửa component dùng chung của người khác, cần đổi thì dừng và báo.

```
