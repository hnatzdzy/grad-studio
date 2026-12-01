# PR46: Vy's one-off documentation self-merge exception

On 2 December 2026 Vy explicitly authorized checking and self-merging **only PR #46**, with brief, AI-LOG, evidence and successful CI on the exact final head. The verbatim instruction is committed before the work in `f26cdfb`. This overrides only the “another member reviews” requirement of AGENTS.md §7 for this documentation PR. It does not change AGENTS.md, waive CI, authorize another feature PR's merge, or claim Hằng/Yến approved.

## Evidence prepared before publication

`audit.json` records the actual pre-final audit commit, base `4b171cd`, changed-file whitelist, protected source-tree IDs, seven original review-record tips, and content audits of all seven consolidation merges. Each merge retains current records and the incoming branch's actual additions without newly duplicated entry headings. The stopped PR35 repair is not an ancestor. The temporary audit program is outside the repository; no checker or gate is replaced.

Allowed changes are `brief.md`, `AI-LOG.md`, `checks/pr44-review/` and this evidence directory. Client/mock/API/CI/package/rules files must remain byte-identical to base. `npm run check` runs before each commit. Earlier PR44 browser/test/HTML results remain historical evidence, not new tests claimed for this documentation exception.

## Required final-head and merge checks

1. Commit the exception record/evidence, push normally, and obtain the final SHA.
2. Repeat scope/ancestry checks on that SHA; inspect latest PR reviews/threads and confirm there is no unresolved blocking request, no conflict and no unexpected head/base change.
3. Require completed successful **push and pull-request CI runs on that exact SHA**, including the existing format/lint, normal contract, mock tests and client build gates. A green run on an older SHA is insufficient. Server tests remain conditional on the repository's existing server package.
4. Publish the final SHA and run URLs in the PR, then merge using `merge` with the expected-head guard. Do not invent a reviewer approval or squash/rebase old records.
5. Fetch and verify the merge parents/tree, confirm source commit preservation on main, and check main's push CI. Record the actual merge SHA/main CI URL in the PR conversation and task report.

Final CI/merge receipts are attached to PR #46 **after** they exist, rather than committed into the very SHA they verify. Committing a later CI receipt would create a new head and require CI again; no circular self-hash or future success is fabricated in this file. The user-authorized merge is conditional until these checks pass. The original dirty checkout, auth/F8 branches and preview processes are preserved.
