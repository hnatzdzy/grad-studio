### 2026-12-11 09:08 — Hằng — Follow up tagged PR comments and review requests

## Request and authorization

Tôi giao bạn đọc và xử lý các comment tag `@TrucHang676`, các yêu cầu nhờ tôi review và phản hồi mới liên quan đồ án PA#4 trên repo `NhatVy177/grad-studio`. Bạn review bằng code, diff, transcript và CI đúng SHA; không chỉ xác nhận theo lời bàn giao hoặc ảnh. Ưu tiên các cập nhật mới ở #77, #89, #90 và yêu cầu ở #86, #84 được liệt kê dưới đây. Nếu có yêu cầu liên quan khác, lập danh sách và phân loại trước khi mở rộng kiểm tra.

Tôi cho phép bạn đăng phản hồi tiếng Việt dạng comment hoặc review **COMMENT** vào đúng PR/thread liên quan sau khi kiểm chứng. Khi reply Vy, tag **@NhatVy177**; khi reply Yến, tag **@liberosis121**. Nếu phản hồi cần cả hai cùng phối hợp thì tag cả hai. Viết lịch sự, thân thiện, có cảm ơn; không dòng ghi công agent, co-author hoặc sign-off. Không hứa tôi đã chạy hoặc duyệt việc chưa xảy ra.

Quyền này không bao gồm Approve, Request changes, resolve thread, merge GitHub, merge vào nhánh local, push, đổi base/Draft, sửa mô tả PR hoặc tự sửa source của Vy/Yến. Khi một comment đề nghị ghép nhánh, bạn review và bàn giao SHA/nhóm file/điều kiện để tôi quyết định bước tích hợp. Không coi đề nghị của người khác là quyền push/merge tôi đã cấp.

## Read first and preserve the workspace

Đọc CODEX.md ở workspace cha, ưu tiên bàn giao mới nhất và quy tắc bắt buộc từ 11/12/2026; sau đó AGENTS.md, các brief/report liên quan. Không gọi agent khác.

- Workspace: `D:/BaiTapKi1Nam4/Web/Project/grad-studio`.
- Local branch lúc Codex kiểm: `hang/pa4-staff-gallery-api`, HEAD `0afecf3e5c7ec93f9236162ce581006d3e716f0a`. Brief này cần được commit trước khi giao bạn; kiểm HEAD thực tế và index khi bắt đầu.
- Hai file đang modified từ lượt đăng review #90 đã hoàn tất: `checks/pr90-backend-docs-review-20261211.md` và `docs/ai-log/entries/pa4/2026-12-11T00-09-hang-review-backend-docs-pr90.md`. Codex đã kiểm diff và đọc lại review trên GitHub; chưa được duyệt commit hai file này. Giữ nội dung có sẵn, không quy nó thành thay đổi do lượt mới của bạn. Nếu cần bổ sung, chỉ thêm phần có ngày giờ/phạm vi rõ và bàn giao delta riêng.
- `client/dist/` untracked phải giữ nguyên. So danh sách/hash đầu và cuối bằng cùng cách tính; không so aggregate hash từ thuật toán khác rồi kết luận file thay đổi.
- Không checkout/reset/stash/amend/rebase. Dùng Git objects/API/export tạm để đọc target; không tạo worktree hoặc chạy song song. Dùng `safe.directory` theo command, không sửa config toàn cục. Không in secret/private environment.

## Intake and current snapshots

Các SHA dưới đây là snapshot Codex đọc từ GitHub khoảng 09:08–09:10 ngày 11/12/2026 (+07). Kiểm lại head/base, review và comment khi bắt đầu từng mục, rồi trước khi đăng. Nếu head đổi, review phần mới trước khi kết luận; không đăng kết luận cho SHA cũ như thể áp dụng head mới. Kiểm comment/review của tài khoản tôi để tránh đăng trùng. Không chỉ dùng search mentions vì kết quả search có thể thiếu; đọc issue comments, review summaries và inline threads của các PR liên quan, gồm phân trang.

### PR #89 — refreshed S4 assertions and report

- OPEN, không Draft; head `87886057023009a651cb46ef440052386754616f`, base `7d945ffed266e9f2ed2a0d7e9045bf84a65113a7`, 8 file theo metadata.
- Yêu cầu của Vy: https://github.com/NhatVy177/grad-studio/pull/89#issuecomment-7594891052.
- Đọc review/đính chính trước và bốn inline comments `4875194165`, `4875194172`, `4875194182`, `4875194197`. Hướng cập nhật nền đúng là merge commit, không rebase pushed history; câu rebase cũ đã được đính chính.
- Đối chiếu merge `223c52fd210d6ad1ddd3610ffb8a81f1fa1371a8`, assertions `60f0ef2dac95371f261928e3b301e345c5e08203`, report/log `8788605` với head đã review trước. Kiểm assertion cũ có được giữ; Tuấn đọc PNG đúng bytes, Thảo 403; error.code cho 401/403; đúng hai provider IDs; snapshot DB/files trước/sau GET. Kiểm claims về source/contract/seed/dependency không đổi theo diff thật.
- Kiểm transcript mới có đúng 20 file, 308/308, không skip/todo và nguồn SHA; không biến số case không tăng thành kết luận chưa thêm assertion. Giữ historical TAP và attribution. Đối chiếu brief/AI-LOG có update giải thích việc mở PR đúng thực tế.
- Reply @NhatVy177 bằng kết quả từng góp ý, findings còn lại nếu có, checks bạn tự chạy so với chỉ đọc. Không tự tích hợp #89.

### PR #77 — new Admin reschedule/cancel expiry fix

- OPEN/Draft; head `c0ce3490ec1b26f3d506f0e7f2b992bc49dfd894`. Base main `4239197898bc8e597bc9faee8e18beb17b60e6e7`. PR có cả cây tích hợp, nên review delta mới so với nền liên quan, không coi toàn bộ PR là source mới của Yến.
- Yến bàn giao: https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7595012319.
- Vy vừa phản hồi: https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7607280799. Vy báo replay đỏ 9/21, 12 fail; sau sửa 5 file R7/R8 57/57; đó là checks của Vy, không nhận là bạn tự chạy.
- Lần tích hợp cũ #77 head `7503ebf` đã xong bằng `4c67cfd`. Phần mới cần review là test-first `60f7b7b`, source `8a4602e6e7e41cb893aa945370bf972d7f36b15e` và hồ sơ tới `c0ce349`. Không giao merge lại phần cũ hoặc coi fix mới đã nằm #84.
- Đọc code/test/evidence/AI-LOG đầy đủ của phần mới; kiểm đúng ownership service/repository Admin, dùng shared `paymentExpired`/`gatewayDeadline`, lấy cùng một actual time sau booking lock cho cả quyết định và persistence. Settlement vẫn giữ thời điểm receipt trước lock. Không sửa shared helper.
- Kiểm HTTP/DB cho schedule/cancel, cọc và remaining theo eligibility thật; biên bằng deadline; request chờ khóa qua hạn; legacy null metadata với URL server đã xác thực; lỗi 409 đúng deadline và dữ liệu bất biến khi từ chối. Phân biệt fixture HMAC test với giao dịch sandbox thật.
- Đọc test đỏ và bằng chứng sau sửa; xác minh CI đúng head (Yến trỏ run `48606320229`), server 673/673 và binary còn FAIL theo log thật. Đọc giới hạn runner Windows, không tự sửa test/runner để xanh. Không bắt buộc lặp full suite chỉ để xác nhận transcript.
- Lập đề xuất tích hợp local bằng merge commit, nêu ancestry/delta/conflict nếu kiểm được read-only và checks cần sau merge. Dừng trước thực hiện merge. Reply Yến tag @liberosis121; nếu cần Vy xác nhận phối hợp thì tag thêm @NhatVy177. Nêu rõ đã review gì và còn chờ tôi duyệt ghép, không báo đã tích hợp fix mới.

### PR #90 — follow up the posted review after documentation corrections

- OPEN, không Draft; head mới `e63351bf4419103bebc879144f4cb39c99ee8c36`, base `7d945ff`, 15 file theo metadata. Review cũ tại `8bfd59c` đã đăng thành công: https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6284912483.
- Vy nhờ review lại: https://github.com/NhatVy177/grad-studio/pull/90#issuecomment-7607294090.
- Đọc diff `8bfd59c..e63351b`, đủ file mới, và đối chiếu bốn góp ý cũ: hai dòng current CI dùng `gallery.md:443`; README nói đúng env copy/server env; ghi rõ guard `_test` không pin host và yêu cầu DB cô lập; chú thích `root-tests.tap` là spec reporter nhưng giữ bytes/tên lịch sử.
- Kiểm không relabel/rerun số liệu cũ, không đổi smoke helper/checker/contract nếu báo chỉ sửa tài liệu. Không đòi sửa nit bằng code nếu cách ghi rõ giới hạn đã giải quyết góp ý.
- Không đăng lại review payload cũ hoặc lặp ba inline cũ. Reply @NhatVy177 nêu góp ý nào đã được giải quyết theo diff thật, phần nào còn mở. Không Approve trong lượt này.

### PR #86 and #84 — close the communication gap using existing evidence

- #86 vẫn OPEN/Draft tại `4d2495db7b72b5b0a3cfca48e34e0bd27dafc151`. Yến nhờ ghép/kiểm Express: https://github.com/NhatVy177/grad-studio/pull/86#issuecomment-7590311612.
- Việc này đã làm: merge #86 bằng `47d75bc`; đọc `checks/pr86-focus-guard-review-20261210.md` và evidence `checks/pr86-focus-guard-review/`. Guard Express 48/48 và các kết quả khác thuộc lượt Claude cũ, không phải rerun hiện tại. Xác minh ancestry và URL/blob evidence có thể truy cập trước khi trỏ nguồn.
- Nếu chưa có reply đáp đúng yêu cầu này, phản hồi @liberosis121 rằng đã tích hợp và kiểm trên cây nào, dẫn commit/report thật cùng giới hạn. Không chạy lại harness/merge chỉ vì comment chưa được trả lời; không đóng các minor Admin F2/F3/F4 bằng suy đoán.
- Published #84 vẫn OPEN/Draft tại `7d945ff`, khác local chứa CSS/evidence mới. Chưa được duyệt push local. Không dẫn file local chưa publish như thể người khác đã đọc được trên GitHub; nêu commit local và trạng thái chưa push nếu cần.
- Phản hồi yêu cầu mới của Vy ở #84 về Admin expiry sau khi review #77; phân biệt fix #77 mới chưa tích hợp với gallery/staff expiry và focus đã xong. Không coi comment cũ nhờ push là quyền push tôi đã cấp.

## Verification and communication rules

Bạn ưu tiên review source/diff, raw transcripts và CI đúng SHA. Có thể chạy syntax/format/lint và targeted tests khi cần để phân xử finding. Chỉ dùng DB test `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; kiểm process/session trước, tuần tự, không reset DB đang được dùng. Không chạy full suite nhiều lần, gateway/SMTP thật hoặc script smoke Linux reseed trên Windows. Nếu cần export target hoặc temp artifacts, giữ riêng, dọn đúng tài nguyên do bạn tạo.

Giữ binary `gallery.md:443` là FAIL theo log thực tế. Không sửa course checker/runner/API/contract/seed, bỏ strict hoặc tự chốt ngoại lệ. Coverage xanh và docs được sửa không làm toàn PA4/CI xanh. Không nhắc một fix đã kiểm trên nhánh khác như thể đã ở local/main/published #84.

Mỗi phản hồi chỉ đăng sau khi có bằng chứng, tag đúng người, nêu SHA/phạm vi/giới hạn rõ. Bạn được dùng reply inline hoặc một summary COMMENT phù hợp, nhưng không lặp cùng nội dung ở nhiều nơi. Dùng UTF-8 body-file/structured API, kiểm head ngay trước post, đọc lại sau post và lưu URL/id thật. Nếu lỗi server, kiểm có tạo kết quả hay chưa trước khi quyết định retry; không probe/spam hoặc báo thành công khi chưa có readback.

## Local handover for my review

- Report mới trong `checks/`, tên theo clock thực tế. Lập bảng từng yêu cầu: URL gốc, người gửi, SHA được review, đã hoàn tất từ trước hay việc mới, bằng chứng, kết luận, reply URL và phần còn cần tôi quyết định. Nếu chưa xử lý hết, ghi đúng mục còn mở và lý do.
- Nêu riêng đề xuất Approve nào đủ điều kiện về nội dung để tôi cân nhắc, cùng trạng thái CI; không thực hiện Approve. Nêu riêng đề xuất merge local #77/#89/#90 và thứ tự/phụ thuộc nếu phù hợp; chưa thực hiện. Không hứa CI xanh hoặc quyết định binary thay tôi.
- Bạn tự ghi Claude AI-LOG thực tế với clock Asia/Saigon; Request chỉ trỏ brief này và commit chứa brief. Ghi đúng ai chạy checks và ai chỉ đọc evidence. Không viết/dự thảo Codex AI-LOG, không sửa root logs/logs:build.
- Chạy `npm run check`, kiểm whitespace đúng file bàn giao (kể cả untracked), giữ byte/hash payload cũ và `client/dist/`. Ghi delta lượt mới riêng với hai file modified có sẵn.
- Bàn giao để tôi review: findings theo mức độ, kết quả checks, reply URLs, danh sách file/English commit messages và các quyết định còn mở. Dừng trước stage/commit/push và mọi merge.
