### 2026-12-09 23:56 — Hằng — Integrate the prepared PA4 upload-directory configuration

Chuẩn bị tích hợp local nhánh CI của Vy vào `hang/pa4-staff-gallery-api`. **Chỉ merge sau khi tôi duyệt riêng tin giao lượt này.** Không push, merge GitHub PR, đổi Draft hoặc lấy thêm nhánh khác trong lượt này.

## Baseline và target

- HEAD trước brief: `415e4f875bea37a53cb696bc1bf723c9393b1431`. Tracked tree sạch, chỉ `client/dist/` untracked; giữ nguyên thư mục này.
- Nhánh `vy/ci-pa4-uploads`, target **`2f6631a112d0393ed54eb250e3a0831ffecb1e81`**, dựa trên published #84 `9a251cf` đã nằm trong lịch sử local. Hai commit mới: cấu hình `6eb01ffbb5261e7f672fb2c863024bda39ecc1e6` và AI-LOG `2f6631a`.
- Diff đã đọc: chỉ `.github/workflows/ci.yml` cùng brief/AI-LOG riêng của Vy. PA4 step thêm `UPLOAD_DIR: ${{ runner.temp }}/gradstudio-pa4-uploads` và `mkdir -p "$UPLOAD_DIR"` trước runner. Không có thay đổi API hoặc checker.
- Full server 619/619, PA4 13/14 và các kết quả trong `checks/admin-booking-integration-20261209.md` là lịch sử local, không phải CI của cây mới. Gallery binary-body mismatch còn mở; legacy extras đang do Yến sửa. #86 Admin PO36 vẫn chưa tích hợp, không thêm vào lượt này.

## Thực hiện sau khi được duyệt

1. Kiểm branch/HEAD/index/MERGE_HEAD trước khi làm. Không reset/abort/stash hoặc đụng công việc khác đang chạy. Fetch, xác minh target và ancestry, rồi merge đúng `2f6631a112d0393ed54eb250e3a0831ffecb1e81` bằng `--no-ff --no-commit`. Nếu remote đổi hash hoặc diff khác phạm vi trên thì báo, không tự đổi target.
2. Giữ mọi commit tích hợp local và cấu hình runner/PA3 hiện tại. Nếu có conflict ngoài ba file target thì dừng để review; không chọn nguyên một bên, không sửa helper/test/API của owner khác.
3. Review workflow cuối: UPLOAD_DIR truyền đúng vào tiến trình runner/seed/Express; tạo folder trước khi chạy; fresh seed/server per file, strict values, giữ artifact khi thất bại và toàn bộ ví dụ. Không skip gallery binary hoặc sửa checker để lấy xanh.
4. Chạy npm run check và diff checks; đối chiếu ba file incoming với target. Không reset DB hoặc lặp server/browser suite chỉ vì workflow đổi env. Nếu sẵn môi trường Linux thì có thể kiểm hẹp upload bằng runner hiện hữu, nhưng không kéo image/cài thêm dependency hay gọi gateway chỉ để làm lại bằng chứng của Vy. Chưa có run GitHub trên cây mới thì ghi chưa xác minh CI, không giả lập thành CI pass.
5. Cập nhật riêng dòng theo dõi UPLOAD_DIR trong BACKEND.md: local đã có cấu hình, CI thật còn chờ publish/run; giữ các giới hạn và lịch sử. File này để ngoài merge index.
6. Tự ghi AI-LOG mới theo clock Asia/Saigon; Request chỉ trỏ brief này và commit chứa brief. Tách kiểm tra vừa tự chạy với lịch sử của Claude/Codex/Vy/GitHub. Không sửa root logs/brief, không logs:build, không chạy thêm agent.

Dừng trước commit/push. Index chỉ gồm ba file từ nhánh Vy; BACKEND.md và AI-LOG mới ngoài index. Bàn giao HEAD/MERGE_HEAD, diff, checks và đề xuất merge commit/hồ sơ riêng. Sau review/commit sẽ xin duyệt push #84 và đọc CI thật ở bước riêng; không coi lời nhắn của Vy là quyền tự push.
