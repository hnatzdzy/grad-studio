### 2026-12-08 19:06 — Yến — Bookings admin push to the draft pull request

Tool: Claude Code, Claude Opus 5.5. The standing constraint block of the first test brief (`2026-12-07T00-38-yen-bookings-admin-tests.md`) still applies.

```text
Lượt A3 đã xong. Giờ push code của luồng A lên PR draft #77.

1. Ghi brief của lượt trước, như mọi lượt.
2. Fetch `origin/main`. Nếu `main` đã đi tiếp sau `7b9564a` thì merge vào nhánh bằng merge commit (không rebase, không amend); có xung đột thì dừng và báo mình.
3. Trên HEAD cuối, chạy và lập bảng (lệnh, kết quả thật, đạt hay không):
   - `npm run check` ở gốc;
   - trong `server/`: `npm ci --ignore-scripts`, rồi `npm test` trên `gradstudio_yen_bk_test`: xanh hết, không `.skip`, `.only`, `todo`;
   - `contract-check --only bookings-admin.md` và `--strict-values` trên server mới seed cổng 3101;
   - `npm run seed` hai lần cho cùng kết quả;
   - ba file test giống hệt bản ở `5ddacdc`; `git diff 5ddacdc -- server/test docs/api server/db` chỉ có phần đến từ merge `main`;
   - thứ tự commit: test → code → các AI-LOG; mỗi lượt có brief và AI-LOG.
   Một mục chưa đạt thì dừng, không push, báo mình.
4. Viết AI-LOG của lượt (kèm bảng trên), commit, rồi push thường lên nhánh của PR #77. Không force push.
5. Giữ PR ở draft, không đánh dấu Ready for review. Cập nhật mô tả PR cho đúng hiện trạng: code đã có (SHA commit code), test xanh, phần còn lại (review code, PO 36, bước Contract check của CI). Không ghi mã Jira, không thêm chữ ký công cụ AI.
6. Chờ CI chạy xong, đọc log, rồi báo mình: SHA đã push, bảng ở bước 3, từng bước CI xanh hay đỏ kèm lý do thật. Bước Contract check có thể vẫn đỏ vì CI chạy mock liền mọi file: không sửa contract, mock, CI hay test vì chuyện đó, chỉ báo lại.
```
