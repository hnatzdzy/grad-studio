### 2026-12-11 23:34 — Vy — Customer account menu and notification bell

Tool: Codex, GPT-6.1 Sol.

Request: Create vy/customer-header-notifications from the latest published integration, leaving PR #91 unchanged. Replace the customer's direct header sign-out with an avatar/name account menu, with Escape/outside closing, keyboard/mobile support and focus restoration. Add a customer bell like Admin: all/unread filters, count, unread dot/bold text, explicit single/all read actions, per-customer PostgreSQL persistence, and booking navigation even when the read write fails, with a dismissible destination warning. Preserve /thong-bao and its mobile menu item, real reminders and every other role's behaviour.

Base: origin/hang/pa4-staff-gallery-api at 1a01e62873d93edc6ba41e574c43bf34fecf96f9. This is a separate worktree, not the review branch. The customer header lives in PublicHeader.jsx; only its customer account/bell branch will change. Customer read state will have a separate resource and migration 013 (012 is reserved by PR #91); existing reminders and Admin endpoints remain unchanged.

Contract before test/code; commit failing regressions before implementation. No dependency, seed or gate changes. Check permissions, isolation, durability, keyboard and 360/768/1280; build and run the web for Vy. Record actual checks in AI-LOG, commit/push, without opening or merging a PR.
