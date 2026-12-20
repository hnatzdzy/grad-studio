### 2026-12-20 16:19 — Vy — A red run or commit for every gate in HARNESS.md, and the Windows-only runner test failure

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Nhánh vy/pa5, worktree D:\Nam4\Web\Project\grad-studio\vy-pa5. Nâng hàng 2 (Gates that run and can fail) của SAR PA#5 từ 23 lên 25 theo đúng dòng 22–25 của docs/requires/PA5-rubric-harness-and-ai-dossier.md: "For every gate, The gates names a run or commit where it went red", và gate trên bản sao sạch phải đạt "or HARNESS.md names exactly what fails and why".
>
> Việc cần làm:
>
> 1. HARNESS.md §2, cột "Went red":
>    - Formatter: thêm commit dcb4b0fe (Yến, 02/12) đỏ ở npm run format:check, file checks/a2/w3c-2026-12-02-fixes.json; 8a7be828 làm xanh. Giữ lần đỏ local 21/11 đang có.
>    - Contract runner tests: thay "No red run recorded" bằng a7208a81 → b131dcee và 8a08d212 → d64cf2a8, mỗi cặp ghi đỏ vì sao.
>    - Linter: giữ lần đỏ local 28/11, kiểm lại entry AI-LOG đó được commit đúng ngày 28/11 và ghi commit id của entry.
>    - Sửa câu đầu §2 cho khớp: "Red" là một run CI, một commit, hoặc một lần chạy local được ghi lại lúc đó.
> 2. Ghi rõ trong HARNESS.md §2 và §3 lỗi chỉ có trên Windows: test "checker crashes, signals, missing or malformed JSON remain failures and later files run" (checks/contract-execution.test.mjs:10) báo null !== 'SIGTERM' trên Windows, trên CI Linux vẫn xanh; nói lý do.
> 3. Thêm script vào checks/pa5-harness-20261220/: mỗi commit đỏ/xanh vừa nêu được checkout vào một worktree tạm, chạy đúng lệnh gate, và ghi exit code ra file .txt. Script tự dọn worktree tạm. Chạy lại harness-check.mjs để chắc mọi commit HARNESS nêu đều có trong một bản clone mới của GitHub.
> 4. checks/pa5-harness-20261220/SAR-draft.md: hàng 2 thành 25 với bằng chứng mới, cập nhật tổng.
>
> Ràng buộc: không sửa code, test, contract, seed hay cấu hình gate (ci.yml, ESLint, Prettier, package.json); không sửa test SIGTERM cho qua. Không dựng lần đỏ giả: chỉ dùng commit đã có trên GitHub. Không sửa entry cũ của brief/AI-LOG, chỉ thêm dòng Update. Nếu một commit không đỏ/xanh như mô tả khi chạy thật thì dừng và báo mình.
>
> Thứ tự commit: brief trước; HARNESS; script và kết quả; SAR nháp; AI-LOG cuối. npm run check đạt trước mỗi commit. Chỉ làm ở local, không push.
>
> Xong khi: HARNESS §2 có lần đỏ cho đủ 9 gate; file kết quả của script cho thấy mỗi commit đỏ có exit khác 0 và commit xanh có exit 0; harness-check báo 0 commit thiếu trên bản clone mới; lỗi Windows được nêu đích danh.

- **Follow-ups of 20 December 2026** (Vy's messages, verbatim):
  - 16:44, after the assistant stopped because `d64cf2a8` is red on Windows (the SIGTERM test) and green in CI run 48109495238 at `0fa6d013` with the same runner files, and offered A (main pair `a7208a81` → `b131dcee`, `8a08d212` kept as a red, `d64cf2a8` recorded as green on Linux CI and red on Windows), B (drop the second pair) or C (run in a Linux container): "chọn A / tiếp tục"
