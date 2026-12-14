### 2026-12-14 20:59 — Vy — Package makeup in the Admin planner

```text
Duyệt phương án 2. Tiếp tục PR #98.
Bổ sung includesMakeup vào API catalogue từ dữ liệu
PostgreSQL hiện có, giữ nguyên nghiệp vụ PO 32, 36.

Cho phép cập nhật contract và backend trong phạm vi này.
Commit contract trước, test đỏ trước triển khai.
Không hard-code, sửa seed, checker hoặc workflow.

Thực hiện checkbox trang điểm như yêu cầu trước.
Kiểm tra ảnh hưởng PA#3, PA#4 và strict contract.

Ghi brief, AI-LOG, chạy check, test, build,
kiểm 360/768/1280 và 200%.
Commit/push chung #98, giữ Draft.
phần của ai trước đó thì báo người đó giúp mình nhen
```

The read-only checkbox follows the selected package or the customer's latest request. Explain the reason and preserve staffing, duration, availability checks and proposal submission.
