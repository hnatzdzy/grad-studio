### 2026-12-10 22:41 — Hằng — Integrate the reviewed Admin focus guard from PR #86

Hằng đã duyệt **merge local #86 tại4d2495d**. Bạn thực hiện merge --no-ff --no-commit, kiểm index và xác nhận trên working tree thật rồi bàn giao Codex commit. Không tự commit/push hoặc mergeGitHub. Làm tuần tự trong workspace chính, không agent khác hoặc phương án song song đã hủy.

## Baseline and approved target

- Đọc CODEX.md ở workspace cha và AGENTS.md. Branch hang/pa4-staff-gallery-api, HEAD trước commit brief **39125cb25ed5aaf92d369152fbf1796046c6899b**, tracked/index sạch, không MERGE_HEAD, chỉ client/dist untracked. Brief được commit trước handoff; xác minh actualHEAD và baseline ancestor. Không reset/stash/checkout hoặc thay file của task khác.
- Target được duyệt **4d2495db7b72b5b0a3cfca48e34e0bd27dafc151**, yen/f4-conversations-admin (#86), OPEN/Draft. Codex vừa xác minh head; bạn kiểm lại trước merge. Nếu remote đổi, báo hash/delta và dừng phần phụ thuộc, không tự dùng head khác.
- Incoming gồm c0a1364 và4d2495d, chỉ client/src/pages/admin/BookingPanel.jsx và ConversationsPage.jsx. AdminPO36 gốc8e4314f đã có. #77 đã tích hợp tại4c67cfd; O1/refresh/F1–F5/expiry/F9 và mọi hồ sơ phải giữ nguyên.
- Review đã chốt tại d5dba74(harness/evidence) và39125cb(report+ClaudeAIlog): checks/pr86-focus-guard-review-20261210.md, checks/pr86-focus-guard-review/. Synthetic tree từ4867f11 là91f37b7c03beccaa58af0f90232caddc2f35bad8, chỉ2Adminfiles, blobs đúngtarget. Các commit hồ sơ/brief mới làm root tree khác, không đòi root tree thực bằng91f37b7.
- Claude review đã chạy guard48/48 (8cases),main49/49,text20049/49,extra29/29,baseline335/335,Nu51HTML0errors0warnings. Codex đối chiếu source/trees/JSON/8hold201/hash/check, không rerunExpress. CurrentharnessSHA256052c1ecf2ca404d5eb40cb05edd771eaa561b7a833974bf8d3a920e402152b33. Không ghi đây là lượt runtime bạn mới chạy trên cây merge thật.
- F1focus-steal đã được chứng minh sửa trên cây thử. F2logtarget/status,F3errorfocusbodypreexisting,F4onBookedtry còn nonblocking; không sửa product source của Yến hay mở scope để làm đẹp số liệu.

## Merge and verification

1. Ghi HEAD/tree/status và hashdist đầu lượt; bảo đảm không assistant/process khác đang ghi repo hoặc dùng DBtest. Tính merge-tree HEADactual + target và ghi incoming paths trước thao tác.
2. Chạy **git merge --no-ff --no-commit 4d2495db7b72b5b0a3cfca48e34e0bd27dafc151** trên branch đúng. Không squash/rebase/cherry-pick hoặc merge commit tự động. Nếu conflict/unexpectedpaths, report và dừng resolve/commit; không tự sửa source của ai hoặc abort/reset trạng thái để che vấn đề.
3. Kiểm MERGE_HEAD đúngtarget, không unmergedpaths, index chỉ2Adminpaths ở trên; mỗi blob khớptarget. Index tree phải khớp merge-tree tính từ actualHEAD, còn mọi path khác giữHEAD. Đặc biệt chứng minh server/contracts/tests/customerUI không đổi và #77 vẫn ancestor. Không stage hồ sơ/evidence mới vào index merge.
4. Build client ra temp ngoài repo, chạy npm run check và staged whitespace. Dùng build workingtree đãmerge để chạy **run guard** của harness review hiện có trên Express thật (8requiredcases), fresh seed riêng; outputmới **checks/pr86-focus-guard-integration/**, không overwrite review/baseline evidence. Status201/responsehold thật và focus Li+nh giữsearch/đúnglog/link khiđứngchờ phải được đo lại, không chỉ copy kết quảcũ.
5. Không cần chạy lại toàn bộ main/text200/extra/baseline hoặc fullserver/PA3/PA4 chỉ để lặp nếu2incomingblobs đúngcâyreview và không cóconcernmới. Chứng minh product-tree equivalence ngoài hồ sơ; nếu phát hiện sai khác hoặc regression, chạy checks liên quan có lýdo và report, không sửa assertions/source cho xanh. Fullserver652/652,PA3162/162,PA4174/175 binary443FAIL là Claude lượt#77 với serverpaths không đổi; CI mới saupush là việc riêng, chưa có quyềnpush.
6. Nếu có Nu/capture mới, lưu rawHTML/hash/version/messages đúng, giữ byte/newlineexceptions. Không coi AX/CDP là người kiểmscreenreader/DevTools. F3focuserrorbody cũ không được nhận là guard đãsửa.

## Environment and handover

- DB chỉ **127.0.0.1:55437/gradstudio_test**, containergradstudio-hang-pg17-test. Dừng Express/mock và kiểm sessions trước reset, mỗi scenario/test tuần tự; không chạy song song hoặc dùng worktreeparallel/leasecancelled. Không gateway/SMTP/secret/token output. Build/UPLOAD_DIR/profiles/temp exports riêng ngoài repo; không đụng client/dist; hash99files đầu/cuối và dọn đúng tài nguyên bạn mở. Báo container/process state thật.
- Tạo report **checks/pr86-focus-guard-integration-20261210.md**, evidence riêng: beforeHEAD/MERGE_HEAD/indextree/blobs, source-path equivalence, actualchecks/counts, F1controls, knownlimits/cleanup. Giữ hồ sơ cũ; nếu cần thêm dated Update, không rewrite lịch sử. Test nào chỉ đọc từreview/Claude#77/Codex/Vy/Yến/mock/CI phải tách đúng attribution.
- Bạn tự Claude AI-LOG thực theo clockAsia/Saigon; Request chỉ brief này và commit chứa brief. Không CodexAIlog/draft, không rootlogs/brief/logs:build. Không gửi tin cho ai; chỉ soạn nếu cần Hằng gửi.
- **Dừng trước commit/push.** Giữ merge index đúng2incomingpaths, không git add hồsơmới. Bàn giao HEAD/MERGE_HEAD/status/index tree và3nhóm: merge; integrationreport/evidence; ClaudeAIlog. Message merge ASCII: **Merge the Admin focus guard for conversation actions (#86)**. Codex reviewindex/check rồi commit theo quyền localmerge đãduyệt; hồsơ chốt riêng. Không nhờ Hằng tự chạycommit, không AI co-author/sign-off.
- Quyền localmerge này không bao gồm push, đổiDraft/updatePR/comment hoặc mergeGitHub. Giữ #84Draft và backendbinaryFAIL cho tới kếtquả/quyếtđịnhhợplệ, không bypasschecker/gate.
