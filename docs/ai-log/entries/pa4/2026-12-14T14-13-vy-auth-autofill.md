### 2026-12-14 14:13 — Vy — Keep the auth field background during autofill

- **Who / Tool:** Nguyễn Nhật Vy, OpenAI Codex, GPT-6.
- **Request:** See the 14:11 authentication autofill brief on 14 December 2026.
- **Changed:** client/src/components/auth/auth.css in the UI commit following aae5a38e. Clip autofill paint to the text, use the paper text and caret colours and leave forced-colour mode to the browser.
- **Rejected:** Disabling autocomplete would remove the saved email suggestions the customer wants to use.
- **Checks:** Reproduced the light fill on both forms in Chrome. Chrome DevTools Autofill.trigger with a sample address exercised the native autofill state on login and registration at 360, 768 and 1280 px. Compared background pixels, text colour, value, focus, blur, editing and horizontal fit. All six cases passed. npm run check, client build, 224 root tests, 5 client tests and git diff --check passed. No real account submitted. Other browsers and human confirmation pending.
