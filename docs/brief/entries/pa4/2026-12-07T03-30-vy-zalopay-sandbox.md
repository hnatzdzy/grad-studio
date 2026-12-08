### 2026-12-07 03:30 — Vy — Add ZaloPay sandbox as a payment option

Tool: OpenAI Codex (GPT-6).

> ủa thực hiện trang zalopay luôn giúp mình đi nhé
> vnpay khá oke nma lại bị vướng chỗ k có app test thử khi quét qr á
> nên làm zalopy luôn, lúc mà nhấn thanh toán thì hiện lên cho khách chọn zalopay hoặc vnpay r mới chuyển hướng nhé

Continue on `vy/f7-real-payments`. Write the contract and red tests before code, keep the existing VNPay and PA#3 mock flows, and apply a ZaloPay result only after a server-side authenticated status query. Keep sandbox credentials out of Git.
