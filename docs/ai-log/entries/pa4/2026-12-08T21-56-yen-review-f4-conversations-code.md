### 2026-12-08 21:56 — Yến — Review of F4 admin conversations code (WG-43 lane B)

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 2 of WG-43](../../../brief/entries/pa4/2026-12-08T21-56-yen-review-f4-conversations-code.md): check Codex's code on `yen/f4-conversations-admin` at `96bebd1`, local only (GitHub still has `beaa5ce`). That covers the code commit `2cb5f21` and the AI-LOG `96bebd1`.
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-2\REVIEW-WG-43.md`, lane B: B-1 to B-5).
- **Rejected:** Nothing was proposed for the repository. The review asks Codex to drop the duplicated `perPerson` headcount check and let `proposeTime` report it (B-2), keeping the `fixed` check that the committed test needs.
- **Went wrong → caught by → told it:** The first manual probe run reported one false FAIL on "data unchanged": the login itself writes `users.last_login_at`. The probe script was changed to log in before taking the data fingerprint, and the re-run passed.
- **Checks:**
  - **History:** Only `d9633a7` touches the lane's test file. `git diff d9633a7 96bebd1` on it is empty. The code touches only the four `conversations-admin.js` files and two lines in `routes/index.js`.
  - **Red run:** At `d9633a7`, `conversations-admin`: 37 tests, 37 failed (36 with 404, 1 on the generic 404 message), in 14.4 s.
  - **Full test run:** `npm ci --ignore-scripts`, then `npm test` on `gradstudio_yen_cr_test` at `96bebd1`: 186 tests, 186 passed, in 78.1 s.
  - **Contract:** On a freshly seeded `gradstudio_yen_cr`, port 3201: `--only conversations-admin.md` gave 8/8, with and without `--strict-values`.
  - **Trial merge with `main` `6a0a1a1` (not committed):** One conflict, in the import block of `routes/index.js`. After it: `npm test` 241/241 in 110.0 s, and `checks/run-mock-contract.mjs` 162/162.
  - **Manual requests:** `scripts/b.mjs` with real demo logins checked F4 (list, detail, message, a new proposal replacing the old one, a proposal outside opening hours rejected, status back to `Đang tư vấn`), S1 strings in body, path and query, and S4 for linh, customer2, staff3 and superadmin: 46/46 OK.
  - **Code reading:** The code calls `checkClash`, `proposeTime` and `setConversationStatus` inside `inTransaction`. Unknown body fields are rejected, and `process.env` is read only in `config.js`. The `perPerson` headcount check repeats part of `proposeTime` (B-2).
  - **Interface:** API on 3001 behind a proxy that sends only `/api/catalogue` to the PA#3 mock, because Hằng's `GET /api/catalogue` is not on `main` yet. `/admin/hoi-thoai` passed at 1280 and 360: the list, a message kept after reload, the locked Tạo booking button with its reason, the 09:00 check naming Mai busy 08:00–12:00, the new proposal replacing the old one, and Linh's no-access screen. Screenshots `B-01` to `B-08` are in `vong-2\anh\`. Booking creation from the screen was tried only on an uncommitted A + B merge: one POST, 201, GS-1025.
  - **Not done:** a green CI run of this code (it is not pushed), timing on the grader's one-CPU image, two concurrent proposal requests, and a fresh `npm run check`.
  - **Cleanup:** All servers stopped. The review worktree is clean, and Codex's worktrees are unchanged.
