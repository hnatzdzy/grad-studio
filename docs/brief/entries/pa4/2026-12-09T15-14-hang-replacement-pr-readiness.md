### 2026-12-09 15:14 — Hằng — Prepare the replacement for PR 80

Ưu tiên ngay việc chuẩn bị PR thay #80 để Yến có thể nhận runner. Không chờ hoàn tất F9 UI, PO36 endpoint hay browser acceptance mới đánh giá PR. Lượt này kiểm tra và chuẩn bị hồ sơ; không triển khai tính năng hoặc tự sửa code/test của Vy/Yến.

## Điểm xuất phát và quyền

- Nhánh `hang/pa4-staff-gallery-api`, HEAD trước brief là `89c241e`. Main đã tích hợp tại `56f075b`; PO37 đã merge tại `eb6d10e`, đủ parent `b392cb0` và `879c92f`. Không merge lại.
- Kiểm Git thực tế trước khi làm. Tracked tree/index sạch ở lần bàn giao, chỉ `client/dist/` untracked. Giữ nguyên thư mục này, không stage/delete/ignore hoặc build ghi vào nó.
- PR #80 vẫn Open/Draft, head `0fa6d01`, nguồn `vy/shared-helper-regressions`. Mô tả bàn giao yêu cầu giữ đầy đủ lịch sử và mở replacement từ nhánh tích hợp; Vy review. Không cherry-pick riêng runner để bỏ ancestry. Chưa đóng #80 hoặc xóa nhánh nguồn.
- Không commit/push, mở/sửa PR, merge hoặc gửi tin nhóm trong lượt này. Chuẩn bị nội dung để Hằng duyệt bước xuất bản riêng. Không chạy thêm agent.

## Bằng chứng hiện có

- Claude lượt trước chạy server 397/397, targeted 26/26, payments contract 8/8; migration ledger có 000–010 và 100. Không nhận các kết quả này là vừa chạy trong lượt mới.
- Codex kiểm index/source và ancestry, tự chạy check trước hai commit; runner trên Windows 6/7, assertion tại `checks/contract-execution.test.mjs:40` nhận signal null thay SIGTERM.
- Codex vừa đọc GitHub: PR #80 có gates SUCCESS trên Ubuntu, backend FAILURE ở head của PR. Đây không phải CI của cây tích hợp hiện tại.
- CI PR #77 tại run `48096302359` đỏ ở contract mock cũ: 124/162 examples, 38 FAIL. Không mặc định runner mới bảo đảm mọi check của #77 sẽ xanh.
- Full PA4 gần nhất trước main/PO37 là snapshot cũ; phải đo lại. Không dùng lỗi cũ để kết luận hiện trạng. Lệch legacy fallback gallery/payments đã có probe logic, chưa có regression DB/HTTP; giữ trong mục hạn chế, không tự sửa hoặc biến probe thành acceptance.

## Việc cần làm ngay

1. Đọc workflow và diff với main, xác minh ancestry PR #80 được giữ. Nếu cần đọc GitHub thì chỉ đọc; báo hash main/nguồn thật đã kiểm. Không gọi fetch/push như một bước ngầm thay đổi lịch sử.
2. Chạy một lần full PA4: `node checks/run-server-contract.mjs --output <absolute-temp-report.json>` với config như backend CI. Chỉ DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; secret ngẫu nhiên và merchant giả, không in secret hoặc gọi gateway thật. Runner reset/seed DB: không chạy song song bất kỳ DB suite nào. Bảo đảm process nhận env đúng; đừng giả định root tự đọc server/.env.
3. Kiểm phần gates còn thiếu trên cây tích hợp: root `npm test`, preserved PA3 contracts bằng một mock mới trên port riêng, và client build ra thư mục tạm ngoài repo. Dùng script hiện có, giữ toàn bộ preserved examples và checksum. Nếu đã có bằng chứng đúng cùng cây code và không có thay đổi liên quan thì dẫn bằng chứng thay vì lặp vô ích. Không chạy lại full server 397 test chỉ để lặp baseline vừa có, trừ phát hiện failure/thay đổi làm mất giá trị baseline.
4. Với runner SIGTERM trên Windows: ghi đúng failure và đối chiếu bằng chứng Ubuntu của source nếu đọc được. Không sửa assertion, skip, workflow hay helper trong lượt này. Nếu không có Linux kiểm cây hiện tại, ghi chưa xác minh; gates upstream xanh không được gọi là kết quả tự chạy của lượt này.
5. Lập bảng mọi failure PA4 theo file/example, expected/actual, nguyên nhân từ code thật, owner, việc cần làm. Phân biệt lỗi API, dependency Admin chưa tích hợp, ví dụ/precondition sai, và giới hạn binary checker. Không sửa checker khóa học, hạ coverage, bỏ examples hoặc làm workflow bỏ qua failure. Không tự merge nhánh Yến.
6. Ghi report `checks/replacement-pr80-readiness-20261209.md`, bao gồm kết quả gates/backend, báo cáo temp, ancestry, blocker và bước nhỏ nhất tiếp theo để tiến tới green. Nếu cần nhánh Admin, nêu hash/phạm vi để Hằng xin phối hợp, chưa thực hiện merge.
7. Ghi bản PR description để review tại `checks/replacement-pr80-description-20261209.md`. Title dự kiến: `Integrate the customer and staff APIs with shared helper and contract runner fixes`. Nêu rõ supersedes #80, giữ history, reviewer Vy, dependencies, validations với người thực hiện và limitations thật. Không nhận đã thay thế/đã merge hoặc CI xanh. Có thể đề xuất mở Draft với failure còn hiển thị; Ready/merge chỉ khi đủ checks và người khác duyệt. Không hứa chỉ cần đưa runner vào là CI #77 xanh.

## Hồ sơ và bàn giao

Tự ghi entry AI-LOG thực tế bằng đồng hồ Asia/Saigon, file trong `docs/ai-log/entries/pa4/`. Request chỉ dẫn đường dẫn brief và commit đã nhận, không ghi ai soạn brief. Phân biệt checks tự chạy, checks Codex và kết quả GitHub. Không sửa root AI-LOG.md/brief.md, không logs:build.

Chạy `npm run check` và diff check cho hồ sơ mới. Dừng trước stage/commit/push. Báo kết quả thật, file mới, nhóm commit và blockers; nếu có thể mở Draft ngay thì nêu rõ, không tự xuất bản. Không yêu cầu Hằng chép AI-LOG thay.
