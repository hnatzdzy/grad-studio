### 2026-12-15 15:58 — Vy — Remove the BOM of one AI-LOG entry (V1) and run the course checker on gallery.md (V2)

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Tiếp tục PR #100, nhánh vy/pa4-fixes.
> Thực hiện V1 và V2 theo docs/team/SUA-PA4-DOT-1.md.
>
> V1: Xóa duy nhất ký tự BOM đầu entry AI-LOG
> 2026-12-11T23-57-vy-customer-header-notifications.md.
> Chạy logs:check, chưa chạy logs:build.
>
> V2: Chạy contract-check.mjs gốc cho gallery.md
> trên Express với DB riêng, seed mới, không bật
> --strict-values. Đối chiếu với kết quả strict,
> kiểm HTTP và byte JPEG thực tế.
>
> Ghi lệnh, SHA và kết quả thật vào BACKEND.md
> mục Not done và HARNESS.md.
>
> Không sửa checker, runner, workflow, seed,
> contract hoặc hạ kỳ vọng để qua kiểm tra.
>
> Đọc AGENTS.md, ghi brief trước, AI-LOG sau.
> Chạy check, commit riêng từng việc,
> push chung PR #100. Chưa merge.
