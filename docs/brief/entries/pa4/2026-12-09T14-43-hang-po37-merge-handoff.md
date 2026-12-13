### 2026-12-09 14:43 — Hằng — Merge the PO37 payment branch into the API branch

Tôi giao bạn thực hiện merge local nhánh PO37 của Vy, rồi kiểm tra tích hợp. Nhánh làm việc `hang/pa4-staff-gallery-api`; mốc trước commit brief này là `56f075b`. Main `6dcd8c4` đã được merge trong commit đó. Kiểm tra HEAD thực tế trước khi làm, không quay lại mốc cũ.

## Quyền và phạm vi

Tôi đã duyệt để bạn khởi tạo merge bằng `--no-ff --no-commit`, kiểm tra và resolve conflict nếu có trong phạm vi tích hợp. Dừng trước merge commit để Codex review index và kết quả rồi commit theo quy trình của tôi. Không push, không tạo/merge PR GitHub, không rebase/reset/stash hoặc đổi nhánh. Giữ nguyên `client/dist/`, không stage nó. Không tự triển khai F9 UI, PO36 endpoint hoặc thay logic thanh toán của Vy trong lượt merge.

Nhánh nguồn: `origin/vy/f7-po37-payment-guard`, hash đã kiểm tra `879c92f0a34cca44c2e7e0465e1eef3cd111ab46`. Fetch nhánh để xác minh. Nếu remote đã tiến thêm, đọc và báo diff mới trước; không âm thầm merge hash khác. Có thể tiếp tục merge đúng hash đã duyệt ở trên nếu vẫn có object. Không merge main thêm lần nữa.

Trước merge, kiểm working tree/index và mọi tiến trình test dùng DB. Nếu có file người khác vừa sửa, không ghi đè hoặc gom vào index. Snapshot đã kiểm tra trước brief: tracked tree sạch, chỉ client/dist/ untracked. Merge-tree với nguồn trên không conflict; đây không phải bằng chứng đã merge thật.

## Nội dung phải giữ

- Nhánh Vy gồm contract PO37, guard chống tạo thêm attempt cùng booking/type khi còn hạn (kể cả đổi cổng/concurrent), migration `010-backfill-gateway-deadlines.sql`, migrate script, clock/backfill tests, runner fixes và thay đổi client payment. Đọc diff thực tế, không chỉ lấy riêng guard rồi bỏ lịch sử.
- Giữ nguyên main đã tích hợp: helper PO36, migration 009 và availability; giữ migration 100/report provenance của Hằng. Không sửa migration đã có để né conflict.
- Giữ fix gallery/staff `c33193c` và regression `ad704ee`, boundary test `f2d791b`. Gallery/staff vẫn phải hết hold theo hạn cổng thật khi business clock tháng 10, không cần đọc payment trước. Bốn R6 PO37 đã commit `0ae7c45` phải xanh nhờ guard, không đổi expected/skip.
- Payment code của Vy mới dùng `paymentExpired`/`gatewayDeadline`, có fallback đọc link VNPay cũ và migration 010 backfill. Kiểm tích hợp với gallery/staff và migrations; không mặc định mọi phép xét hạn đã tương đương chỉ vì suite xanh. Nếu phát hiện khác biệt, báo case cụ thể và tách fix lượt sau, không sửa test/fixture cho qua.
- Hook `usePaymentStart` của nhánh này tự navigate khi gặp PO37 409. F9 hiện vẫn thiếu dialog/resume và chưa có tùy chọn giữ lỗi tại màn. Merge không đồng nghĩa F9 đã hoàn tất; không tự đổi hook trong lượt này. Chưa có bằng chứng Vy bàn giao tùy chọn đó.

## Kiểm tra sau merge

- Chỉ dùng DB test `127.0.0.1:55437/gradstudio_test`, không reset DB khác. Không in secret, không gọi gateway thật; dùng env test của helper. Migration 010 phải áp dụng qua cơ chế dự án, kiểm schema_migrations có 009, 010, 100. Không sửa helper/seed để ép suite qua.
- Chạy tuần tự các test R6 PO37, R8 PO37/clock-backfill và hai file gallery expiry để kiểm nhanh; sau đó full server suite một lần. Nếu full suite đã chạy đúng tất cả thì không lặp lại các targeted test vô lý. Báo số test thật và từng failure. Baseline trước merge main đã được kiểm: 389 test, 385 qua, chỉ 4 R6 PO37 đỏ.
- Chạy `npm run check`, diff check và `node --test checks/*.test.mjs` theo runner mới. Có thể chạy PA4 payments contract bằng runner trong repo với output ngoài repo, cấu hình như CI, không sandbox thật. Gallery binary và Admin endpoints thiếu là các hạn chế đã biết; không nhận full PA4 đã xanh nếu chưa có bằng chứng.
- Nếu conflict: đọc cả hai phía, giữ routers/quyền/thứ tự middleware và chức năng hai bên; giải thích từng resolution. Chỉ stage đường dẫn conflict đã resolve. Không stage file test/log mới chỉ để làm mất trạng thái untracked.
- Trước bàn giao, kiểm `git diff --cached --stat`, `git diff --cached --check`, diff working tree và MERGE_HEAD. Với file không resolve, xác minh không làm mất nội dung bên nguồn. Nêu rõ staged merge gồm những gì, file ngoài merge là gì.

## Hồ sơ và điểm dừng

Tự ghi entry AI-LOG thực tế theo đồng hồ, ở ngoài index merge. Phần Request chỉ dẫn đường dẫn brief và commit liên quan, không ghi ai soạn brief. Phân biệt kết quả bạn tự chạy với baseline nêu trong brief; không nhận các kiểm tra trước là bạn vừa chạy. Ghi hash nguồn, HEAD/MERGE_HEAD, conflict, kết quả migrations/tests, các phần chưa làm.

Dừng khi đã merge vào working tree/index và kiểm tra xong, chưa commit/push. Codex sẽ review và chốt các nhóm:

1. Merge commit giữ đủ hai parent, message đề xuất `Merge the PO37 payment guard into the API branch`.
2. AI-LOG mới, tách khỏi index merge: `Record the PO37 payment integration checks`.

Nếu phát sinh lỗi mới, giữ bằng chứng và báo cụ thể, không tự sửa source của Vy hoặc sửa test cũ. F9 UI, PO36 endpoint, BACKEND và browser acceptance vẫn là các bước tiếp theo.
