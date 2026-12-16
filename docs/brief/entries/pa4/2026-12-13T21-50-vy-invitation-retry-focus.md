### 2026-12-13 21:50 — Vy — Invitation retry keyboard focus on PR #96

- **Tool:** OpenAI Codex, GPT-6.
- **Request:** Vy asked to address Hằng's three F5 findings on 56a771f7, preserve the retry guard and recovery, and request another review on the same Draft PR. Leave migration 015 and Google 403 handling for separate decisions. Use mocked Google only, no mail, no changes to existing databases.
- **Acceptance:** Commit the failing browser regression before the component fix. Check pending and rejected retries, successful handoff and focus moved outside the invitation at 360/768/1280. Run check, tests and build. Record the results, push and keep the PR unmerged.
- **Original request:**

> Tiếp tục #96, đọc review mới nhất của Hằng.
>
> Sửa ba lỗi focus F5 của thao tác Thử lại.
> Giữ vị trí khi đang gửi hoặc gặp lỗi.
> Không kéo focus lại khi người dùng đã chuyển ra ngoài.
> Vẫn chặn request trùng và giữ hành vi phục hồi hiện có.
>
> Trước khi sửa migration 015 hoặc xử lý 403,
> trình phương án riêng cho hai nhận xét đó.
> Không tự reseed hoặc xóa dữ liệu cũ.
>
> Đọc AGENTS.md, ghi brief, regression đỏ trước code,
> AI-LOG kết quả thật. Chạy check, test, build
> và kiểm 360/768/1280.
> Mock Google, không gửi lời mời thật.
> Push vào #96, nhờ Hằng review lại.
> Giữ Draft, không tự merge.
