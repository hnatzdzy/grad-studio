### 2026-12-07 09:47 — Vy — Fix the trial merchant checkout redirect

Tool: OpenAI Codex (GPT-6.1).

> ê nhắn z là sao t, t bỏ key 1 mà k được, bnaj chạy lại thử t mới paste key2 vào á

Diagnose the sandbox response without exposing credentials. The supplied Key2 causes -402 invalid signature; the correct Key1 creates an order successfully but returns `https://qcgateway.zalopay.vn/openinapp`, which the current allowlist rejects. Add this exact official origin to the existing client and server allowlists, retaining the path and credential restrictions. No endpoint or response shape changes. Check the redirect guards and real sandbox checkout, rebuild and restart the existing preview. Keep credentials only in the ignored local environment file.
