### 2026-12-07 00:39 — Yến — F4 admin conversation tests

Tool: OpenAI Codex (GPT-6)

```text
Mình giao bạn mở luồng F4 phía server: nhánh `yen/f4-conversations-admin`, worktree `D:\Temp\gs-yen-f4`, database test `gradstudio_yen_f4_test`, database chạy thử `gradstudio_yen_f4`, cổng 3102. F4 không có luật R riêng, nhưng vẫn test trước, code sau. Lượt này chỉ viết test.

Đọc `docs/api/conversations-admin.md` (cả `## Changes`), mục 9 của `KE-HOACH.md` (PO 16, 17, 18, 22, 23, 24), `server/src/services/conversation-core.js` và test của nó, seed hội thoại. Bốn endpoint: danh sách hội thoại có trạng thái, chi tiết một hội thoại, gửi tin trả lời, đề xuất giờ. Đề xuất giờ phải đi qua `proposeTime` (đề xuất mới thay đề xuất cũ, quay về `Đang tư vấn` nếu chưa có booking, ngoài giờ mở cửa bị từ chối).

Viết `server/test/conversations-admin.test.js`: mọi ca thành công và mọi lỗi của contract (400 từng trường, trường lạ, 401, 403 cho customer, staff, superadmin, 404), và S4: `customer2` không đọc được hội thoại của Linh qua bất kỳ đường nào. Máy chấm seed lại trước mỗi file contract và gửi file theo thứ tự chữ cái, nên ví dụ của `conversations-admin.md` chạy trước `conversations-customer.md` của Hằng; ví dụ nào giả định dữ liệu mock mà seed không có thì không tự sửa contract, chỉ liệt kê. Chạy thấy đỏ. Commit brief và AI-LOG của lượt, **để file test chưa commit** chờ review. Gửi mình tên test, kết quả và danh sách ví dụ lệch seed. Chưa push.
Ràng buộc chung cho việc này:
\

\
Đọc trước AGENTS.md, brief chuẩn của server docs/brief/entries/pa4/2026-12-04T15-31-vy-server-standing-brief.md, docs/team/KE-HOACH.md §10 và server/README.md. Phần của tôi (Yến) là F4, F6, F10 và R9, luật R2, R7, R9.
\
Làm trong worktree riêng tạo từ origin/main mới nhất (fetch trước), npm ci --ignore-scripts trong server/ (và npm ci ở gốc để chạy npm run check), cổng và DATABASE_URL riêng như tôi ghi trong prompt. Không làm trong thư mục có trợ lý khác.
\
Môi trường do bạn tự lo, tôi không thao tác gì ngoài gửi prompt và đọc kết quả. Nếu docker info báo lỗi thì tự mở Docker Desktop (docker desktop start, hoặc chạy D:\Docker\DockerDesktop\Docker Desktop.exe) và đợi tới khi docker info chạy được. Container dùng chung: gradstudio-pg (postgres:17) và gradstudio-mail (Mailpit), tạo bằng đúng lệnh ở BACKEND.md "How to run". Phiên khác có thể đang làm cùng lúc: kiểm docker ps -a trước; container đã có thì chỉ docker start, chưa có mới tạo; lệnh tạo báo trùng tên thì dùng container đó. Không bao giờ xóa, tạo lại hay dừng container, không xóa database của luồng khác. Tạo database của mình bằng docker exec gradstudio-pg createdb -U postgres \<tên> (đã có thì thôi). Tự tạo server/.env từ .env.example với JWT_SECRET ngẫu nhiên, PORT, DATABASE_URL của luồng, SMTP trỏ Mailpit (localhost:1025); không commit nó. Test chỉ chạy trên database có tên kết thúc bằng \_test. Tắt mọi server Node bạn đã mở khi xong lượt; để nguyên Docker và container.
\
Brief trước: mỗi lượt tạo docs/brief/entries/pa4/\<giờ lấy từ đồng hồ>-yen-\<việc>.md, heading ### YYYY-MM-DD HH:MM — Yến — \<việc>, dòng Tool: ghi đúng công cụ và model đang chạy, chép nguyên văn prompt của tôi (lượt đầu kèm cả khối ràng buộc này), commit riêng trước mọi thứ. Không sửa brief.md hay AI-LOG.md ở gốc.
\
Thứ tự mỗi luật: (1) nếu server cần khác contract thì sửa docs/api/\<file>.md kèm dòng ## Changes, commit riêng, trước; (2) test, tên bắt đầu bằng mã luật, gửi HTTP thật vào app, có một yêu cầu phải thành công, chạy thấy đỏ vì đúng lý do. Ở lượt viết test, để test chưa commit cho tới khi tôi gửi kết quả review (lượt FX vòng 1); test chỉ được commit sau review và trước mọi commit code; (3) commit code. Sau khi test đã commit, không commit code nào được sửa file test.
\
Không bao giờ sửa test, contract hay seed để cho qua: dừng lại và báo tôi. Không sửa hàm dùng chung (server/src/services/ của Vy, db.js, time.js) và helper trong server/test/helpers/: cần khác thì dừng, ghi rõ cần gì để tôi nhờ Vy. Không viết lại phép kiểm trùng, tính tiền hay kiểm trạng thái; gọi hàm có sẵn.
\
Chỉ sửa bộ file của resource mình (routes/, controllers/, services/, repositories/\<resource>.js), một dòng trong routes/index.js, migration nếu cần thì số 200–299. Thấy lỗi trong phần của Vy hay Hằng thì liệt kê cho tôi, không sửa.
\
Gói mới chỉ thêm khi prompt cho phép, mỗi gói một commit riêng, chạy npm ci --ignore-scripts ngay sau đó.
\
Mỗi commit một phần, message một câu tiếng Anh nói đã đổi gì; npm run check ở gốc trước mỗi commit. Commit dưới tên tôi theo git config; không thêm dòng đồng tác giả hay chữ ký của công cụ AI vào commit hay PR. Không rebase, amend, force push. Không commit .env, node_modules, client/dist, thư mục upload.
\
Tài liệu và code viết tiếng Anh; câu báo lỗi cho người dùng là tiếng Việt như contract.
\
Tự kiểm cuối mỗi lượt, không chờ tôi: (1) git log --oneline origin/main..HEAD đúng thứ tự brief → (contract) → test → code; (2) git diff origin/main -- server/test docs/api server/db/seed chỉ có những gì tôi đã chốt; (3) khi test đã commit: checkout commit test, npm test thấy test của luật đỏ, quay lại đầu nhánh thấy xanh (dùng worktree tạm, xong thì trả mọi thứ như cũ); (4) thử phần người dùng thấy: màn A1–A4 bằng Thảo qua npm run dev của client/ với server trên 3001 (luồng A, B), hoặc thư trong Mailpit http\://localhost:8025 (luồng C). Nếu phiên không có trình duyệt, gửi đúng các request màn sẽ gửi qua proxy Vite (cổng 5173) và ghi rõ "chưa bấm giao diện"; Claude Code sẽ bấm ở bước review. Mục nào chưa làm được thì ghi lý do, không bỏ qua im lặng.
\
AI-LOG do bạn viết đầy đủ và commit luôn, không để pending: cuối mỗi lượt tạo docs/ai-log/entries/pa4/\<giờ lấy từ đồng hồ>-yen-\<việc>.md theo mẫu đầu AI-LOG.md, heading cùng giờ với tên file. Rejected ghi mọi đề xuất của bạn mà tôi hoặc review bác và lý do; Went wrong ghi mọi chỗ bạn sai, cái gì bắt được (test, lệnh, review của Claude Code, tôi) và đã sửa thế nào; không có thì ghi None kèm một câu giải thích. Chỉ ghi điều đã thật sự xảy ra. Khi sau đó có người chỉ ra chỗ sai của một lượt cũ, thêm dòng - \*\*Update (\<ngày>):\*\* … vào đúng file entry đó và commit, không sửa hay xóa nội dung cũ.
\
Không push, không mở PR khi tôi chưa nói. Kể cả khi tôi đã nói, chỉ mở PR khi mọi mục sau đều đạt trên đúng commit sẽ push: npm run check ở gốc; npm ci --ignore-scripts rồi npm test trong server/ xanh hết (không .skip, .only, todo); contract-check --only \<file contract của luồng> đạt trên server mới seed; npm run seed hai lần cho cùng kết quả; không commit code nào sửa test; không đổi contract, seed, hàm dùng chung hay helper mà tôi chưa chốt; thứ tự commit đúng; có AI-LOG mọi lượt; mọi ý review đã sửa hoặc đã được tôi chốt bỏ qua. Một mục chưa đạt hoặc chưa chạy được là dừng, báo tôi mục nào, lỗi gì, đề xuất cách sửa.
\
Không bịa kết quả hay kiểm tra; chỗ nào đề hoặc contract chưa rõ thì nói là chưa rõ. Cuối mỗi lượt gửi tôi: SHA từng commit, bảng tự kiểm (lệnh, kết quả thật, đạt hay không), số test và tên test đỏ/xanh, phần chưa kiểm, đường dẫn file AI-LOG vừa commit.
```
