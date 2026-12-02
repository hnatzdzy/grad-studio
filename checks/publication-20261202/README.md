# Combined local publication checks

2 December 2026. Assistant: OpenAI Codex (GPT-6). Source integration: cc0a70e, combining the Admin-home, editing-handoff and Superadmin-daily branches from main 165d5f1. Later publication changes are documentation/evidence only.

| Check | Result |
| --- | --- |
| npm run check | pass |
| npm test | 201/201 |
| Client production build | pass; existing large-chunk advisory |
| Fresh-mock contract-check | 156/156 |
| Fresh-mock strict-values | 155/156; known binary preview comparison, gallery.md:420 |
| Admin home browser probe | 96/96 |
| Staff-to-Admin handoff, prefill and customer receipt | 96/96 |
| Superadmin account filters and daily opening rules | 98/98 |
| Nu HTML validator | 26 rendered snapshots, zero messages |
| Source record/ancestry audit | all three task heads are ancestors; all checked brief/log source lines retained |

Run npm test for the committed server regressions, including mock/test/editing-handoff.test.mjs and mock/test/superadmin-daily.test.mjs. Browser probes use separate mock processes and Chrome profiles, with 360/768/1280 px, default text 16/32 px, relevant role guards, modes and retry. They do not touch the live previews. Raw temporary reports: publish-local-ui-tests-20261202.log, publish-local-ui-build-20261202.log, publish-local-ui-contract-20261202-{normal,strict}, and publish-local-ui-browser-{admin-home,handoff,superadmin}-20261202 under Windows Temp. These temporary browser scripts are not part of CI. record-audit.json stores exact source heads and audit counts.

Review policy update, 2 December 2026: Vy withdrew the earlier self-merge exception before any of these changes were merged. Hằng is to review all three parts in PR #54 and merge with a merge commit only after CI succeeds on its final head and review findings are resolved. The earlier authorization remains in the historical brief/log, followed by the dated correction. PR #55 is an Admin-home subset already included in #54 and must not be merged separately. No automatic merge is authorized. The PR description records the current head and its CI state; the check results above remain the earlier combined-code verification, not a claim of peer approval.
