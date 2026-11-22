# Hướng dẫn cài đặt và làm việc với git

> Tài liệu nội bộ. Ai mới vào repo đọc file này trước, rồi đọc `AGENTS.md`.

## 1. Repo của nhóm: tiếp tục repo PA#2

Nhóm **không lập repo mới**. Cả dự án chạy tiếp trên repo của PA#2, nay là `https://github.com/NhatVy177/grad-studio` (tên cũ `gradstudio-pa2`, đổi ngày 22/11), vì rubric PA#3 yêu cầu `brief.md` mới "thay bản PA#2, bản cũ còn trong lịch sử" và `AI-LOG.md` giữ các entry PA#2 ở trên `## PA#3`. Lịch sử dài hơn cũng là bằng chứng cho dòng thời gian rules file của PA#5.

Khi chuyển sang PA#3 (nhánh `vy/pa3-repo-layout`, 21/11), repo được sắp lại thành từng commit riêng:

1. PA#1 (`PROPOSAL.md`, `prototype/`, `reference/`) → `docs/pa1/`; trang tĩnh PA#2 và bằng chứng của nó (`index.html`, `studio.html`, `booking.html`, `styles.css`, `app.js`, `assets/`, `checks/`, `screenshots/`, `scripts/`, `PROTOTYPE.md`) → `docs/pa2/`. Chỉ đổi chỗ bằng `git mv` (thêm một commit riêng sửa link trong `PROTOTYPE.md`), nên `git log --follow` vẫn lần được.
2. Đề bài và rubric → `docs/requires/`.
3. Rules file `AGENTS.md` viết lại cho React + contract + mock (commit riêng, trước mọi code PA#3).
4. Khung `client/`, `mock/`, `server/`, README; tài liệu nhóm; gate (Prettier, ESLint, CI); khung tài liệu nộp bài; quy ước API.

Thư mục `grad-studio/` (khung soạn ngày 18/11, không có `.git`) đã được chép hết vào repo này; sau khi cả nhóm kiểm tra thì có thể xóa.

Việc Vy làm trên GitHub sau khi PR này được merge:

1. ~~Đổi tên repo~~ — **đã làm 22/11**: `gradstudio-pa2` → `grad-studio`. GitHub tự chuyển hướng link cũ. Ai đã clone trước ngày đó chạy một lần: `git remote set-url origin https://github.com/NhatVy177/grad-studio.git` rồi `git remote -v` để kiểm tra.
2. **Settings → Collaborators**: Hằng (`TrucHang676`) và Yến đã có quyền chưa — mời nếu chưa.
3. **Actions**: xác nhận lần chạy CI đầu tiên **xanh**. Chụp lại, sau này dùng cho `checks/ci-runs.png`.
4. **Settings → Branches → Add branch ruleset** cho `main`: *Require a pull request before merging* (1 approval) và *Require status checks to pass* → chọn `gates`. Repo private trên tài khoản miễn phí có thể không bật được; khi đó dùng GitHub Student Developer Pack (GitHub Pro miễn phí) hoặc cả nhóm tự giữ quy tắc "không push thẳng vào main". Ghi lại cách nào đã chọn trong `HARNESS.md`.

## 2. Mỗi thành viên cài máy (một lần)

Cần **Node.js 22 LTS trở lên** (`node -v`), git.

```bash
git clone https://github.com/NhatVy177/grad-studio.git
cd grad-studio
git config user.name  "Họ Tên Thật"          # đúng tên, rubric đọc tên này
git config user.email "<email-đăng-ký-github>"
npm install                                 # cài gate ở gốc
npm run check                               # format + lint, phải chạy được
```

Từ sprint 1 có thêm (xem README ở gốc): `npm run mock`, `npm run dev`.

## 3. Quy trình một việc

```bash
git switch main && git pull                 # luôn bắt đầu từ main mới nhất
git switch -c hang/f1-catalogue             # nhánh <tên>/<việc>

# ... làm việc, nhờ AI nếu cần ...

npm run check                               # format + lint trước khi commit
npm run format                              # nếu check báo lỗi format thì chạy cái này

git add <đúng các file của việc này>        # không dùng `git add .` bừa bãi
git commit -m "Add catalogue page with loading, error and empty states"
# nhớ thêm entry AI-LOG.md trong cùng nhánh

git push -u origin hang/f1-catalogue
```

Mở Pull Request trên GitHub, điền mẫu (checklist tự hiện), gán **người review theo bảng trong KE-HOACH.md**. CI xanh + được duyệt → bấm **Create a merge commit**.

> ⚠️ **Dùng "Create a merge commit"**, không dùng "Squash and merge". Squash gộp các commit thành một commit mới → mã commit trong AI-LOG không còn tồn tại, và tác giả có thể bị đổi. Bật/tắt ở *Settings → General → Pull Requests*: chỉ để lại **Allow merge commits**.

### Đặt tên commit

Câu tiếng Anh, động từ đầu, nói **đã đổi gì**:

- ✅ `Add clash check endpoint to API contract`
- ✅ `Disable Tạo booking until the customer agrees, with reason`
- ❌ `update`, `fix`, `wip`, `done F5`

Một commit = một phần. Contract một commit, màn hình một commit, test một commit. Đừng trộn hai tính năng trong một commit.

### Khi CI đỏ

1. Đọc log trong tab Actions, sửa, push tiếp lên cùng nhánh.
2. **Ghi một dòng vào `HARNESS.md` → "What the harness caught"**: ngày, gate nào, lỗi gì, sửa thế nào, link run. Đây là 25 điểm PA#5, không dựng lại được sau.

### Không bao giờ

- `git push --force`, `git rebase` trên nhánh đã push, `git commit --amend` commit đã push.
- Commit `node_modules/`, `.env`, `server/uploads/`, file database `*.db`.
- Để hai trợ lý AI cùng sửa repo một lúc.

## 4. Khi dùng AI (Claude, Codex, Copilot…)

- Trợ lý tự đọc `AGENTS.md` (Codex, Copilot) hoặc `CLAUDE.md` (Claude Code, file này chỉ trỏ sang `AGENTS.md`).
- Trước khi giao việc cho một màn/tính năng mới: dán phần brief của việc đó vào `brief.md` (nguyên văn cái mình gửi AI).
- Ngay khi xong việc: viết entry vào `AI-LOG.md` theo mẫu đầu file. **Trong ngày**, không viết dồn.
- Commit do **mình** làm, dưới tên mình. Xóa dòng `Co-Authored-By` nếu trợ lý tự thêm — việc dùng AI đã ghi trong AI-LOG.
- Đọc hiểu từng dòng AI viết trước khi commit. PA#6 hỏi cả những dòng đó.

## 5. Nộp bài (người nộp: Vy)

```bash
npm run check && npm test                   # mọi gate xanh
cd client && npm run build && cd ..         # PA#3: client/dist/ phải có
git status                                  # sạch, mọi thứ đã commit + push
```

Zip **chính thư mục làm việc** (không phải bản clone mới — `dist/` bị ignore nên clone sẽ mất):

- Windows: chuột phải thư mục repo (`grad-studio`, hoặc `gradstudio-pa2` nếu máy bạn chưa đổi tên thư mục) → *Send to → Compressed (zipped) folder*, rồi mở zip xóa `node_modules` bên trong; hoặc dùng 7-Zip với loại trừ `node_modules`.
- macOS/Linux: `zip -r 23120192-23120193-23120201_<tổng>.zip grad-studio -x '*/node_modules/*' '*/.env' '*/server/uploads/*'`

Kiểm tra zip: có `.git/`, có `client/dist/`, không có `node_modules/`, `.env`.
