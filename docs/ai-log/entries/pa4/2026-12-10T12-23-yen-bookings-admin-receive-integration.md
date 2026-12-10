### 2026-12-10 12:23 — Yến — Receive the verified API integration and reproduce legacy extras failures

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** [Brief](../../../brief/entries/pa4/2026-12-10T12-19-yen-bookings-admin-receive-integration.md), commit 2168d84. Receive the verified #84 handoff, retain the existing untracked test unchanged, reproduce its failures against old creation code and stop before test commitment for review.
- **Verified handoff after fetch:**

| Ref | Published head | Verification |
| --- | --- | --- |
| #77, yen/bookings-admin | 89a992c317e854b927f7ec39cbc242dd5bb7f398 | Equals initial local HEAD |
| #84, hang/pa4-staff-gallery-api | a8f6a806da03dff62ba7b2909d19d77fe9c2ae0c | Contains both 89a992c and 8e4314f, plus origin/main 4239197; every merge-base --is-ancestor exits 0 |
| #86, yen/f4-conversations-admin | 8e4314fcc78940738216f7922379c59c6c66af72 | Equals the reviewed Admin PO36 handoff |

- **Changed:** Merge commit 94d774d receives the exact verified a8f6a80, with no conflicts. The source branch first merged main in 975f73c, A's 89a992c in 4a73a50, then #86's 8e4314f in 5d9a002. This follows Vy's approved ordering in comment 7557338188. The existing untracked test was never staged or rewritten.
- **Contract and old implementation:** bookings-admin.md line 87 names the customer service's server-owned list (Thuê áo cử nhân, Thuê áo dài), requires costume choices from the latest request and all non-costume extras from the accepted snapshot. The received costume-extras.js line 8 exports exactly those two names. The current creation code remains the old line 265, latestRequestExtras ?? proposal.extras. git diff 89a992c for the booking service and repository is empty. No contract or creation-code correction was made.
- **Checks:**

| Command | Actual result |
| --- | --- |
| Initial/final git status | Only server/test/R2-PO36-bookings-admin-legacy-extras.test.js is untracked after the documentation/merge commits |
| Initial/after-merge SHA256 | 9CC18863C41837A9B23D9D602F4C5775EF66960B60845757E3B1F4BAA07FE543, identical |
| Root npm ci | Passed; audit reports one low and one critical vulnerability |
| Root npm run check before brief and merge | Passed |
| Server npm ci --ignore-scripts after handoff | Passed; zero audit vulnerabilities |
| Valid test run on gradstudio_yen_bk_test | node --env-file=.env --test test/R2-PO36-bookings-admin-legacy-extras.test.js; 2 tests, 0 pass, 2 fail, 3.541 s, exit 1 |
| Removing makeup legacy case | Booking creation returns 201. Unchanged price, makeupRequired and items assertions pass. Final assertion at line 134 receives [Thuê áo dài] instead of [Trang điểm, Thuê áo dài]. |
| Adding makeup legacy case | Booking creation returns 201 for the shoot-only snapshot. Unchanged price, makeupRequired and items assertions pass. Final assertion at line 163 receives [Trang điểm, Thuê áo cử nhân] instead of [Thuê áo cử nhân]. |
| Test tracking | git ls-files for the draft path returns no entry. It stays uncommitted for review. |

- **Rejected:** None. No test expectations or implementation were changed.
- **Went wrong → caught by → corrected:** Docker Desktop was initially stopped. docker desktop start restored the daemon, then existing gradstudio-pg and gradstudio-mail were started. The first test attempt ran before PostgreSQL was ready and failed in setup with 57P03 (database system is starting up). That run is an environment failure. After polling pg_isready until accepting connections, the rerun reached the intended extras assertions described above. Containers were not deleted, recreated or stopped.
- **How the review session reads this exact uncommitted file:** Read D:/Temp/gs-yen-bookings/server/test/R2-PO36-bookings-admin-legacy-extras.test.js directly with Get-Content -Raw -Encoding utf8 -LiteralPath. To execute in a separate review worktree, check out this integrated head, copy that single file byte-for-byte from A into server/test, verify the SHA256 above and run it with the reviewer's own database ending in _test. The test source is local filesystem evidence and is not part of a Git commit yet.
- **Stopping point:** Ready for test review under the requested §5 process. No test commit, implementation fix, push or GitHub reply occurs this turn. The full integrated suite, contracts, real-endpoint race and remote CI are outside this requested reproduction step. The test server and pool close in after hooks; Docker and shared containers remain running.
