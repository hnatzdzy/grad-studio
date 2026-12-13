### 2026-12-11 11:50 — Vy — Booking review contract

Tool: Codex, GPT-6.

Request (verbatim, line wrapping normalised):

> Làm contract cho chức năng đánh giá sau booking trên nhánh vy/booking-reviews từ bản tích hợp mới nhất. Chưa code API/UI.
>
> Đọc AGENTS.md, kế hoạch và contract hiện có trước.
> Quy định:
> - Chỉ khách sở hữu booking Hoàn thành được đánh giá.
> - Mỗi booking một đánh giá: 1–5 sao và nhận xét.
> - Server lấy người đánh giá từ tài khoản đăng nhập.
> - Khách xem lại đánh giá sau khi tải lại trang.
> - Ghi rõ việc hiển thị công khai, dữ liệu trả về, validation và lỗi quyền, chưa hoàn thành, đánh giá trùng.
> - Bổ sung ví dụ request/response và bảng endpoint.
>
> Giữ nguyên Chi tiết booking. Giao diện sau này chỉ thêm “Trải nghiệm của bạn” và modal theo hình 2 đã duyệt.
> Chưa thêm sửa/xóa đánh giá hoặc phản hồi của Admin.
> Không sửa phần catalogue của Hằng.
>
> Ghi brief trước, AI-LOG sau bằng kết quả thật.
> Chạy check, commit riêng contract và push.
> Báo contract để mình duyệt trước khi viết test/code.
> Chưa tạo PR, không tự merge.

Scope and starting point:

- Separate worktree `D:/Nam4/Web/Project/grad-studio/vy-booking-reviews`, branch `vy/booking-reviews`, starting from published `origin/yen/bookings-admin` at `b325a1f` (contains the #84 integration at `7d945ff`). This is not a claim that #77 or #84 has merged into main. Main was inspected at `1ace55b`.
- Read the repository rules, plan §5 and §10, PO decisions, and the current customer booking, gallery, catalogue and API index contracts before drafting. The external B5 proposal is context, not an approved endpoint specification.
- This explicit request authorises drafting the B5 contract now, before the plan §5 date of 17 December. Keep it on this unmerged branch until Vy approves the contract and later implementation is checked. Do not change gates to conceal the currently missing endpoints.
- Write a separate review resource and update only the shared API index. Leave `catalogue.md`, catalogue code, mock, seed, migrations, tests and client/server source unchanged.
- No booking is completed in the current seed. Success examples must complete an existing eligible booking through the documented final-link and receipt operations, not a seed edit or an invented completed fixture.
- Run `npm run check` before each commit; verify example syntax and endpoint coverage without claiming runtime success for an unimplemented contract. Record actual checks in a separate AI-LOG entry, commit and push. No PR or merge.

- **Update (2026-12-11 11:52):** Source inspection found that GS-1022 belongs to the already seeded customer An (`u-an`), not `customer2`. The checker resolves token placeholders only from the demo tables in FRONTEND.md/BACKEND.md. Announced the minimal additional documentation change to Vy: add An's existing credentials as a row in Vy's BACKEND.md demo table so fresh-seed success examples can use `{{token:an}}`. Do not change the seed, authentication or the other members' resource contracts.
