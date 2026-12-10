### 2026-12-08 19:35 — Hằng — Persist report version provenance

Tool: Claude Code (record the actual model in the AI-LOG).

> Tôi tiếp tục trên nhánh `hang/pa4-staff-gallery-api`. Chỉ bắt đầu lượt source này sau khi tôi đã duyệt và Codex đã commit riêng thay đổi trong `server/test/staff-jobs.test.js`: sửa query GS-1020 và regression report đỏ. Kiểm tra Git thực tế, ghi hash commit test thật trong AI-LOG; nếu test chưa commit thì dừng, không tự commit hoặc sửa source trước.
>
> Review đã xác nhận test mới khớp contract: report input 2 → current 3; immediate retry input 2 vẫn 200; chỉ đổi dueDate 3 → 4 thì report với 3 hoặc 2 đều phải 409 và không đổi DB; report current 4 cùng link vẫn idempotent. Claude báo 34/35 targeted xanh, test mới đỏ tại 200 thay vì 409; các assertion sau đó chưa chạy tới. Codex đã đọc diff và tự chạy `npm run check`/`git diff --check` thành công trước khi tạo brief này, chưa tự rerun suite.
>
> Bạn sửa bug ở `server/src/services/staff-jobs.js` và repository gallery: không chấp nhận retry chỉ vì `version === current - 1 && reported && sameLink`. Phải có provenance phiên bản report lưu trong PostgreSQL để chứng minh input đó thuộc report hiện hành và không có mutation sau report. Một phương án là lưu version kết quả khi ghi report, rồi stale retry chỉ hợp lệ khi current vẫn bằng version đó và input bằng version đó trừ một. Bạn chọn cách triển khai rõ ràng tương đương, trong cùng transaction/booking lock hiện có. Không suy từ timestamp, không cache memory, không đưa metadata nội bộ này ra DTO.
>
> Thêm migration mới trong dải của tôi 100–199 chưa dùng (local lúc review mới có 000–007; vẫn kiểm lại trước khi chọn số). Không sửa migration 006 hoặc migration đã tồn tại, shared seed/helper của Vy. Dữ liệu report cũ chưa có provenance không được đoán để cho stale retry qua; report ở current version vẫn theo contract. Kiểm việc migration được áp dụng bằng cơ chế hiện có và không cần sửa helper chung.
>
> Rà mọi đường `recordReport`, `clearReport`, cập nhật selection, thay trạng thái từng ảnh và PO26 whole-job transition. Ghi report mới hoặc thay link tại current phải ghi provenance nhất quán với version sau mutation; xóa report phải xóa provenance. Due-date-only edit giữ report/link nhưng tăng version nên retry input cũ mất hiệu lực. No-op không tăng version. Whole-job completion/reopening phải giữ đúng contract và metadata tương ứng, không bỏ sót đường version-only report. Giữ current-version idempotency và retry ngay sau report; không đổi contract hoặc sửa test để làm xanh.
>
> Chạy targeted staff-jobs để toàn bộ regression mới đi hết, rồi R5/R6/S5 và full server suite trên DB test đã cấu hình. Kiểm tra đích DB và môi trường trước khi chạy; không in secrets, không dùng DB/container của người khác. Chạy `npm run check` và `git diff --check`. Nếu kiểm tra bị môi trường chặn thì ghi rõ chưa chạy/không xác minh, không gọi là pass. Trong lượt này không sửa test đã commit; phát hiện thiếu ca kiểm tra mới thì báo riêng để giữ thứ tự test trước source.
>
> Có bàn giao mới từ PR #80: https://github.com/NhatVy177/grad-studio/pull/80#issuecomment-7516619470 . Vy yêu cầu nhận toàn bộ `vy/shared-helper-regressions` bằng merge commit vào nhánh API của tôi, giữ lịch sử test trước code, rồi mở PR thay thế khi đạt kiểm tra. PR head lúc Codex đọc là `66c0b0244767893ac03b296aeb45e063087b117f`; commit này chưa là ancestor của HEAD local `ac6cfa4`. Nhánh đó đã có API payments và migration 008; vì vậy ba ca R6 đang 404 ở local phải được chạy lại sau tích hợp, không tiếp tục coi thiếu payments là giới hạn cố định. Không tự merge/push/đóng PR/xóa nhánh trong lượt sửa bug này. Nhận nhánh sau khi phần source đang dở đã được review và commit để không trộn thay đổi.
>
> Review có sẵn của tài khoản tôi trên PR #80 chỉ ra test S4 `proposal-answers` đòi 200 nhưng contract là 201; còn góp ý runner không có JSON thì phải ghi FAIL và tiếp tục, và đường dẫn output chưa ignore. Đây là các việc bàn giao theo dõi riêng, không mở scope sửa helper/test/runner của Vy trong lượt này. Không bỏ test hay đổi contract để hợp thức hóa sai lệch. Khi tích hợp, giữ đủ router F1/F3/F6/F8/F9 của tôi và booking/payment/reminder của Vy trong `routes/index.js`.
>
> Tự tạo file AI-LOG thực tế cuối lượt, heading và tên từ đồng hồ, ghi migration/source thực sự đổi, kết quả từng check, mọi lỗi và phần chưa xác minh. Không rewrite entry 19:21 hoặc 19:31; cần đính chính thì thêm Update. Không tự commit/push, không credit AI vào commit. Các phần còn lại vẫn theo dõi: PO36, mock/ví dụ HTTP PO34, BACKEND.md, browser smoke, selection/payment race và đối chiếu progress.editing phía Admin sau tích hợp.

Commit preparation (Codex performs only after my approval):

- Branch: `hang/pa4-staff-gallery-api`.
- First commit, tests only: `server/test/staff-jobs.test.js`.
- Message: `Scope the deadline query and add the failing report retry regression`.
- Second commit, records and next brief: the 19:31 AI-LOG entry and this brief.
- Message: `Record the report retry regression and request persisted version tracking`.
- Keep the 19:21 AI-LOG for the later implementation records commit. Do not stage `client/dist/` or any source in these two commits.

```powershell
git add -- server/test/staff-jobs.test.js
git commit -m "Scope the deadline query and add the failing report retry regression"
git add -- docs/ai-log/entries/pa4/2026-12-08T19-31-hang-editing-report-review-fixes.md docs/brief/entries/pa4/2026-12-08T19-35-hang-report-provenance-fix.md
git commit -m "Record the report retry regression and request persisted version tracking"
```

Source/migration commit paths and message will be proposed from the actual reviewed diff after this turn. No blanket staging, merge, push or branch deletion is included.
