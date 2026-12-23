### 2026-12-20 00:26 — Vy — PA#5 harness dossier: a short rules file, HARNESS.md in the rubric's seven sections, checks and a draft SAR

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Nhánh mới vy/pa5 từ đầu vy/pa4-final (1b1374c9), worktree riêng D:\Nam4\Web\Project\grad-studio\vy-pa5. Làm phần hồ sơ PA#5 theo docs/requires/PA5-rubric-harness-and-ai-dossier.md, đọc sát chữ từng mức điểm. Đọc trước: rubric PA#5, HARNESS.md, AGENTS.md, AI-LOG.md, docs/team/KE-HOACH.md (phần PA#5).
>
> Không sửa code, test, contract, seed hay cấu hình gate (ci.yml, ESLint, Prettier, package.json); nếu cần sửa thì dừng và báo mình. Không dựng lần đỏ giả cho gate nào. Không sửa entry cũ của brief/AI-LOG, chỉ thêm dòng Update. Không đưa secret vào git, log hay chat. Chỉ làm ở local: không push, không mở PR.
>
> 0. Brief: ghi nguyên văn prompt này, commit riêng.
> 1. Rút gọn AGENTS.md để đọc trong 2 phút (≤ 500 chữ), người lạ đọc vẫn làm theo được: stack, các lệnh (giống mục How to run của HARNESS), quy ước, và danh sách never riêng cho GradStudio (không commit .env, không sửa hay skip test để qua, không đổi schema ngoài migration, không gọi cổng thanh toán ngoài sandbox, không cors() thiếu option, không ghép chuỗi SQL, không thêm package có install script, không viết lại lịch sử đã push…). Phần chi tiết chuyển sang tài liệu nó thuộc về (FRONTEND.md, BACKEND.md, docs/ai-log/README.md, docs/team/KE-HOACH.md), không xóa mất, và AGENTS.md trỏ tới chúng. Một commit, message nói đổi gì và vì sao.
> 2. HARNESS.md xếp lại đúng 7 mục của rubric, theo thứ tự. Nội dung cũ chuyển vào đúng mục, không xóa.
>    - Team: họ tên, MSSV và phần mỗi người làm.
>    - The gates: mỗi gate một dòng gồm kiểm gì, công cụ, lệnh, chạy ở đâu, commit thêm gate, và một lần chạy hoặc commit gate đó đỏ. Prettier và ESLint chưa từng đỏ trên CI: ghi đúng sự thật, dẫn tới lần đỏ ở local (HARNESS 21/11, AI-LOG.md:1435).
>    - How to run them: từ bản clone mới, các bước cài (npm ci, server npm ci --ignore-scripts, PostgreSQL 17 qua DATABASE_URL, biến lấy từ .env.example), rồi mỗi gate một lệnh, kèm link trang Actions.
>    - Rules file timeline: mỗi lần đổi AGENTS.md một dòng (theo git log --follow -p -- AGENTS.md), kể cả lần rút gọn ở bước 1. Ít nhất 2 dòng nối được với một sự cố ở mục Self-review hoặc với một entry AI-LOG.
>    - Self-review: ít nhất 3 sự cố (nên lấy 5), từ ít nhất 2 mốc PA, ít nhất 1 sự cố do gate tự động bắt. Mỗi sự cố ghi trợ lý đã làm ra gì, cái gì bắt được, commit sửa, và rule thêm vào (một dòng timeline) hoặc lý do không cần rule.
>    - Human gates: các bước không hoàn tác được trong GradStudio, ai làm và ghi ở đâu. Ít nhất 1 việc nhóm không giao cho AI, kèm entry Tool: none hoặc dòng Rejected tương ứng. Xác nhận chưa từng commit secret và .env.example không có giá trị.
>    - What we would change: soạn nháp một đoạn, mình duyệt.
> 3. checks/pa5-harness-20261220/: script và log kiểm 3 điều:
>    - mọi commit được nhắc trong HARNESS.md đều có và với tới được từ origin hoặc HEAD;
>    - mục timeline có đủ mọi commit đổi AGENTS.md;
>    - quét toàn bộ lịch sử mọi nhánh không thấy secret.
> 4. SAR PA#5 viết nháp trong checks/pa5-harness-20261220/SAR-draft.md (chưa thay SELF_ASSESSMENT_REPORT.md vì file đó còn là SAR PA#4). Bạn tự chấm theo rubric: hàng nào thỏa hết các ý của mức cao nhất thì cho điểm tối đa, thiếu thì cho mức tương ứng và ghi rõ thiếu gì; mỗi điểm phải có bằng chứng.
> 5. npm run check trước mỗi commit; mỗi phần một commit dưới tên mình, không Co-Authored-By. Entry AI-LOG để cuối, trong docs/ai-log/entries/pa5/, để trống Rejected, Went wrong và Vy checked cho mình điền. Chưa chạy logs:build.
>
> Đạt khi:
> - AGENTS.md ≤ 500 chữ và có đủ stack, lệnh, quy ước, danh sách never.
> - HARNESS.md có đủ 7 mục đúng thứ tự.
> - Script ở bước 3 báo 0 commit không tồn tại, timeline đủ mọi commit đổi AGENTS.md, và 0 secret.
> - Có ≥ 3 sự cố thỏa điều kiện của rubric.
> - SAR nháp có điểm và bằng chứng cho từng hàng.
> - npm run check qua.
> - git diff --stat 1b1374c9..HEAD chỉ gồm AGENTS.md, HARNESS.md, các tài liệu nhận phần chi tiết, checks/pa5-harness-20261220/, brief entry và AI-LOG entry.
> - Chưa push.
