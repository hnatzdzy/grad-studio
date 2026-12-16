### 2026-12-15 11:43 — Vy — Fix the five findings of Hằng's review of #96

- **Tool:** Claude Code, Claude Sonnet 5.5.
- **Request:**

> Duyệt cả 6 quyết định theo đề xuất của Hằng.
>
> Tiếp tục sửa đầy đủ 5 finding trên PR #96.
> Thực hiện đúng thứ tự contract, test đỏ, code
> và kiểm chứng như Hằng đề nghị.
>
> Giữ dữ liệu cũ, chống trùng lịch, không ảnh hưởng
> Google Login và các chức năng đã đạt.
>
> Hướng dẫn mình tạo Google Cloud Project riêng
> cho Calendar để mình thực hiện song song.
>
> Ghi brief, AI-LOG, chạy đầy đủ kiểm tra.
> Commit/push, nhờ Hằng review lại.
> Không tự merge.

Source: [Hằng's review of 2026-12-15 04:02 on 6662ccd1](https://github.com/hnatzdzy/grad-studio/pull/96#pullrequestreview). The six decisions Vy approved as Hằng proposed: (1) the calendar left in the old Google account stays and is no longer updated, said in the contract and the dialog; (2) `known_calendars` in migration 019 so A → B → A creates no second calendar; (3) a separate Google Cloud project for Calendar, and the client id in the encrypted token's associated data; (4) a `confirm` step with the bearer token after the callback; (5) no automatic revoke in the callback, only when the customer disconnects; (6) past sessions are not written into a new calendar after switching account.
