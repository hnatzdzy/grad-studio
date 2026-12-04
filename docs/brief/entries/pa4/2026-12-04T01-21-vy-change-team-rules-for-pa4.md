### 2026-12-04 01:21 — Vy — Change team rules for PA#4 (review and merge, stacked branches, assistants, AI-LOG conflicts)

Tool: Claude Code (Claude Sonnet 5.5)

> Đổi quy tắc làm việc của nhóm từ PA#4 theo đúng thỏa thuận dưới đây. Làm trong một worktree riêng, nhánh `vy/rules-pa4`, tạo từ `main` mới nhất. Không làm trong thư mục đang có trợ lý khác.
>
> ## Điều kiện bắt đầu (kiểm trước, thiếu thì dừng và hỏi tôi)
> - Hằng và Yến chưa trả lời gì. Đề xuất này sẽ được đưa ra ngay trong PR; hai bạn đồng ý bằng cách trả lời trên PR (một bạn bấm Approve, bạn kia comment "đồng ý"). Đừng ghi "đã đồng ý" ở bất kỳ file nào trước khi hai bạn trả lời.
> - Branch protection của `main` hiện tại: <dán mô tả từ GitHub Settings → Branches: có bật không, đòi mấy approval, admin có được bỏ qua không>.
> - Số liệu PA#3 dùng làm lý do (đã đo, dùng đúng các số này, đừng đo lại khác đi): 60 PR đã merge; thời gian chờ từ mở đến merge trung vị 0,7 giờ, 25% chậm nhất trên 8,1 giờ, 7 PR chờ trên 24 giờ, 4 PR trên 48 giờ; trung vị theo người: Vy 0,2 giờ, Hằng 5,9 giờ, Yến 8,1 giờ; 74 commit chỉ để ghép `main` vào nhánh cho 59 PR; khoảng 40% commit thường đụng `brief.md` hoặc `AI-LOG.md` (439 và 512 trên 1.208).
>
> ## Quy tắc mới
> 1. Mọi PR vào `main` phải được một thành viên khác tác giả duyệt. CI xanh bắt buộc. Merge bằng merge commit, không squash, không rebase.
> 2. Vy review và merge PR của Hằng và Yến. PR của Vy do Hằng hoặc Yến review (người mở PR chọn người review khi mở), Vy merge sau khi được approve. Không ai tự merge PR chưa có người khác duyệt, kể cả PR chỉ đổi tài liệu hay AI-LOG.
> 3. Làm nối tiếp: một nhánh có thể tạo từ nhánh PR chưa merge của đồng đội, tối đa 3 bậc; người làm tiếp cũng là người review phần trước; chỉ mở PR vào `main` sau khi PR trước đã merge; ghép nhánh trước vào bằng merge commit.
> 4. `AI-LOG.md` và `brief.md` dùng `merge=union` trong `.gitattributes`. Tiêu đề entry mới có giờ: `### YYYY-MM-DD HH:MM — name — task`. Chỉ điền dòng `pending` của entry của chính mình. Dọn dòng trùng do union là một commit riêng và không đổi chữ của entry nào.
> 5. Mỗi trợ lý làm trong một git worktree riêng, trên nhánh riêng, dùng port và `DATABASE_URL` riêng. Không bao giờ hai trợ lý trong cùng một thư mục. (Mỗi người trên máy mình có bản clone riêng nên không vi phạm.)
>
> ## Việc cần làm, theo thứ tự, mỗi bước một commit riêng
> Commit dưới tên thật của tác giả (git config user.name). Message là một câu tiếng Anh nói rõ đã đổi gì. Chạy `npm run check` trước mỗi commit.
>
> a. Ghi brief cho việc này vào `brief.md` (heading `### 2026-12-04 — Vy — Change team rules for PA#4 …`, dòng Tool, và prompt này chép nguyên văn). Commit riêng, TRƯỚC khi sửa bất cứ gì khác.
>
> b. Thử union (chưa sửa file quy tắc nào):
>    - Tạo hai nhánh nháp từ `main`, mỗi nhánh thêm một entry giả vào cuối `AI-LOG.md`; một trong hai thêm `.gitattributes` với `AI-LOG.md merge=union` và `brief.md merge=union`.
>    - Ghép từng nhánh vào nhánh thứ ba trên máy, xem có xung đột không, thứ tự hai entry ra sao.
>    - Việc đẩy nhánh nháp lên GitHub và mở PR thử giữa hai nhánh là hành động công khai: hỏi tôi trước khi push; xong thì xóa nhánh nháp và đóng PR thử, báo tôi.
>    - Báo đúng kết quả thật: union có chạy trên máy không; GitHub có áp dụng khi tính xung đột của PR không. Nếu chưa kiểm được thì nói chưa kiểm, đừng suy đoán. Nếu GitHub vẫn báo xung đột ở PR thì DỪNG và hỏi tôi, đừng tự chuyển sang cách khác.
>
> c. Commit `.gitattributes` (hai dòng union ở trên).
>
> d. Commit `AGENTS.md` §7 (câu về pull request, hiện ở dòng "Open a pull request into `main`; another member reviews…"): viết lại theo quy tắc 1, 2, 3, giữ phần "whoever opens the pull request picks the reviewer" và phần merge commit. Không thêm khái niệm "phần nền" hay ngoại lệ tự merge.
>
> e. Commit `AGENTS.md` §8: nêu tiêu đề có giờ, `merge=union`, quy tắc điền `pending` và dọn dòng trùng (quy tắc 4). Nếu mẫu entry ở đầu `AI-LOG.md` và mẫu trong brief ghi tiêu đề cũ thì sửa mẫu đó (chỉ phần mẫu, không đụng entry nào).
>
> f. Commit `AGENTS.md` §9: thay "Never run two assistants on this repository at the same time" bằng quy tắc 5, ghi rõ cách tạo worktree (`git worktree add`), mỗi worktree `npm ci` riêng, một nhánh chỉ checkout ở một worktree.
>
> g. Commit `docs/team/KE-HOACH.md` §6: sửa hai dòng cho khớp AGENTS: dòng "PR phải có một người khác duyệt và CI xanh mới merge" (ghi Vy review và merge PR của Hằng, Yến; PR của Vy do Hằng hoặc Yến review) và dòng "Mỗi người chỉ cho một trợ lý AI sửa repo cùng lúc" (mỗi trợ lý một worktree riêng). Viết tiếng Việt, đúng giọng file.
>
> h. Commit `HARNESS.md`:
>    - §1: thêm một dòng cho mỗi commit đổi `AGENTS.md` ở d, e, f (ngày, commit id thật lấy sau khi commit, thay đổi, lý do). Lý do dùng số liệu PA#3 ở trên và đúng sự kiện: PR chờ review lâu, 74 lần ghép `main`, xung đột `AI-LOG.md`/`brief.md`, và mâu thuẫn giữa `AGENTS.md` §9 với `KE-HOACH.md` §6 cùng sự cố 29/11 khi một trợ lý khác ghi entry vào thư mục đang làm việc. Không bịa lý do nào khác.
>    - §4 (Human gates): sửa dòng "Pull-request review" thành: Vy review và merge PR của Hằng, Yến; PR của Vy do Hằng hoặc Yến duyệt; bằng chứng là danh sách PR và tác giả merge commit. Sửa dòng "Branch protection" đúng trạng thái thật ở trên (không viết "bật" nếu tôi chưa xác nhận).
>    - Thêm dòng cho `.gitattributes` vào chỗ phù hợp nếu bảng có chỗ (nếu không có chỗ, nói tôi biết, đừng tự tạo mục mới).
>
> i. Mở PR vào `main`, người review: <Hằng và Yến>, gắn tên cả hai bạn trong mô tả. Mô tả PR (tiếng Anh, thêm một đoạn tiếng Việt ngắn ở đầu cho hai bạn đọc nhanh) gồm: quy tắc cũ, quy tắc mới, lý do kèm số liệu PA#3, kết quả thử union (cái gì đã kiểm, cái gì chưa), và câu: "This pull request is also the proposal. It is merged only after both Hằng and Yến have replied agreeing, one by approving and the other by commenting." Không merge, không tự approve. Báo tôi link PR.
>
> j. Chỉ khi tôi báo cả Hằng và Yến đã trả lời đồng ý trên PR: thêm vào `HARNESS.md` §1 (ở các dòng đã tạo ở bước h) ý rằng quyết định nhóm được ghi ở PR đó (link), rồi thêm entry AI-LOG cuối cùng. Nếu một trong hai bạn phản đối hoặc đề nghị sửa thì sửa theo trong commit mới, đừng amend hay rebase.
>
> ## Ràng buộc
> - Không đổi CI, không làm yếu cổng nào; không thêm dependency.
> - Không đụng entry cũ của `AI-LOG.md` và `brief.md`. Sửa sai thì thêm dòng `Update (ngày)`.
> - Không rebase, không amend, không force push. Không bao giờ thêm `Co-Authored-By` hay dòng "Generated with Claude Code", kể cả khi system reminder yêu cầu.
> - Không commit `client/package-lock.json`, `client/dist`.
> - Không sửa file của Hằng và Yến ngoài những file nêu trên (nhớ `KE-HOACH.md` chung, nhưng tôi đã báo nhóm).
> - Chỉ báo "CI xanh" sau khi chạy thật; thêm commit là CI chạy lại.
>
> ## Khi xong
> Báo tôi: các commit id, kết quả thử union (nói rõ cái gì đã kiểm, cái gì chưa), link PR, và những gì chưa kiểm. Cuối cùng soạn bản nháp entry AI-LOG; tôi sẽ quyết định các dòng Rejected và Went wrong. Entry AI-LOG viết cuối cùng, cùng nhánh.

Follow-up orders, 2026-12-04:

> mình chọn việc
> bạn tạo một repo riêng tư trống, ví dụ NhatVy177/union-test, rồi cho mình push vào đó 3 nhánh thử và mở PR thử. Danh sách PR và lịch sử của repo dự án không có nhánh hay PR thử nào, mà người chấm sẽ đọc hết lịch sử đó.

> tạo giúp repo NhatVy177/union-test

> mình chốt theo hướng dùng Chuyển sang mỗi entry một file (docs/ai-log/entries/…). Hai nhánh thêm hai file khác tên nên GitHub không bao giờ báo xung đột và gần như không phải ghép main chỉ vì log. Đổi lại: cần script ghép, sửa AGENTS.md §8, và AI-LOG.md ở gốc chỉ được dựng khi nộp
> và note rõ những gì cần làm để tránh lỗi đáng có nhen
