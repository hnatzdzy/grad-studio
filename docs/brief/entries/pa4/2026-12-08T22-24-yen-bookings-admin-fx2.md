### 2026-12-08 22:24 — Yến — Bookings admin fixes after the second code review

Tool: Claude Code, Claude Opus 5.5. The standing constraint block of the first test brief (`2026-12-07T00-38-yen-bookings-admin-tests.md`) still applies.

```text
FX sau review vòng 2 WG-43, luồng A `yen/bookings-admin` (worktree `D:\Temp\gs-yen-bookings`, PR nháp #77). Review ở `D:\Temp\gs-yen-review-out\vong-2\REVIEW-WG-43.md`, mục "Luồng A" (A-1 → A-6). Đọc mục đó trước khi làm.

Ràng buộc chung:
- Không sửa file test đã commit (`R2-agreement`, `R7-change-cancel`, `R7-gateway-expiry`, `bookings-admin`).
- Không sửa hàm dùng chung của Vy, seed, migration, `client/`, `ci.yml`, `checks/`.
- Mỗi việc một commit riêng. Mỗi lượt có brief/AI-LOG theo quy ước `docs/brief/entries/pa4/` và `docs/ai-log/entries/pa4/`, giờ trong tên file khớp giờ commit.

Việc cần làm:

0. Hồ sơ review: copy nguyên văn (không sửa byte nào) hai file
   `D:\Temp\gs-yen-review-out\vong-2\A\brief-2026-12-08T21-56-yen-review-bookings-admin-code.md` → `docs/brief/entries/pa4/`
   `D:\Temp\gs-yen-review-out\vong-2\A\ai-log-2026-12-08T21-56-yen-review-bookings-admin-code.md` → `docs/ai-log/entries/pa4/`
   Commit riêng.

1. A-2: `BACKEND.md` dòng R7 (khoảng dòng 155). Thêm:
   - luật: khoản `Chờ thanh toán` chỉ khóa đổi giờ/hủy khi hạn thật của cổng (`gateway_expires_at`, so với giờ thật, không phải `APP_NOW`) còn ở phía trước; hết hạn thì `isExpired`/`expirePayments` cho qua;
   - 4 tên test của `server/test/R7-gateway-expiry.test.js`: "R7 reschedule is allowed once a real gateway deadline has passed", "R7 cancel is allowed once a real gateway deadline has passed", "R7 reschedule stays locked while the real gateway deadline is ahead", "R7 cancel stays locked while the real gateway deadline is ahead" (copy đúng tên trong file test, đừng gõ lại theo trí nhớ).
   Commit tài liệu riêng.

[A-1 — CHỈ THÊM KHỐI NÀY NẾU YẾN VÀ VY CHỐT PHƯƠNG ÁN (a)]
2. A-1 (a): sửa dữ liệu mock PA#3 để trạng thái đầu giống seed PA#4, cho tới khi `node checks/run-mock-contract.mjs` ra 0 FAIL mà không đổi ví dụ trong `docs/api/*.md`:
   - GS-1024 đã nối `conv-linh-1024`;
   - có hội thoại `conv-offer-accepted` (khách Hoa, đề xuất Premium đã đồng ý 26/10, Mai 13:00–14:00, Tuấn và Phòng B 14:00–16:00, chưa có booking);
   - GS-1022 có `editing: null`.
   Lấy giá trị đúng từ seed PA#4 trong `server/`, không tự bịa. Commit riêng, ghi trong message là sửa mock theo quyết định với Vy (và Hằng, vì mock dùng chung). Chạy `npm test` trong `mock/` (nếu có) và `run-mock-contract.mjs`, ghi kết quả.
[HẾT KHỐI A-1]

3. Chạy lại sau các commit trên:
   - `npm ci --ignore-scripts`, `npm test` toàn bộ trên DB test của bạn (số test, pass/fail, thời gian);
   - seed mới, `npm start`, `contract-check --only bookings-admin.md`, seed lại, chạy với `--strict-values`;
   - `node checks/run-mock-contract.mjs`;
   - `npm run check`.

4. Ghi AI-LOG cho lượt FX: SHA, file, kết quả thật của mọi lệnh. Nếu bước Contract check trên mock vẫn đỏ (vì chưa chốt A-1 hoặc Vy chưa sửa CI) thì ghi thật số FAIL, không che.

5. Push. Báo lại job `gates` của PR #77: xanh hết, hay đỏ ở bước nào. Không mở PR khỏi trạng thái nháp khi `gates` chưa xanh cả bước Server tests.

Không làm:
- A-3 (SQL hết hạn chép từ payments) — chờ Vy có hàm dùng chung "hết hạn các khoản của một booking".
- A-4 (PO 36, `withBookableProposal`, 409 "Khách đã gửi yêu cầu đổi giờ") — chờ nhánh `vy/po36-proposal-invalidation` merge, khi đó làm contract → test mới → code ở lượt khác.

Báo lại: danh sách SHA, kết quả từng lệnh, trạng thái CI PR #77.
```
