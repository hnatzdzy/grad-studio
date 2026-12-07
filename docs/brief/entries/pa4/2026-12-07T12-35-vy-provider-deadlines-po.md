### 2026-12-07 12:35 — Vy — Align provider deadlines and late receipt reconciliation

Tool: OpenAI Codex (GPT-6.1).

> Tiếp tục nhánh vy/f7-real-payments, chưa tạo PR.
> Sửa thời hạn thanh toán theo từng cổng; server và gateway dùng cùng một hạn, bỏ giới hạn 15 phút chung gây chặn sớm.
> Rà PO 34–35: kiểm lại điều kiện trả 70%; cả VNPay và ZaloPay đều lưu tiền xác minh đến muộn để đối soát, không ghi có booking.
> Đạt: hết hạn được thanh toán lại; kết quả lặp không ghi nhận trùng; tiền đến muộn không đổi booking. Chưa quét được thì báo chưa kiểm, không ghi sandbox đạt.
> Đọc AGENTS.md, kế hoạch §10 và PO-DECISIONS mới nhất. Viết brief trước khi sửa; thực hiện rồi ghi AI-LOG bằng kết quả thật. Contract đổi thì commit trước code; không sửa test/seed để qua gate. Không thêm dependency hoặc sửa phần đồng đội. Chạy các kiểm tra liên quan; commit và push. Chưa tạo PR cho tới khi tôi xác nhận test tay đạt; không tự merge.

Read the latest PO 34–35 and plan on origin/main (0983c6b). Add independent provider lifetime settings, and persist the actual provider timestamps as the payment's public createdAt/expiresAt. Preserve the legacy seed/mock clock behavior; migrate existing linked attempts to their gateway deadline on read without resetting paid or failed outcomes. Capture the verified result receipt time and record late verified money once for either provider, in đồng, without crediting the booking, holding resources or locking photos. Recheck remaining-payment conditions on the server and publish current F7 eligibility to avoid a stale gallery response enabling payment after a shoot rollback. Do not implement or edit Hằng's Staff/gallery endpoints. Add new regression tests before implementation, retain existing tests and seed, and report real sandbox scanning as unverified.
