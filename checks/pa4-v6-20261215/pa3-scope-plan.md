# Option 2 for the `contract:pa3` examples — proposal, not applied (16 December 2026)

Follows the V6 finding in [README.md](README.md): the course checker sends every example of `docs/api/*.md` and does not know the team's `<!-- contract:pa3 -->` scopes, so nine PA#3-only requests fail against Express (seven without `--strict-values`, nine with it). **Nothing in `docs/api/`, `checks/` or the workflow is changed by this file.** Hằng and Yến are asked to check the scope first.

## The nine requests and their blocks

All on the integration tree `9446da8b` (`7376cd7d` + `18a1feac` + `d027ba28`; `docs/api/` is the same on `main` `0f00df61` for these three files).

| # | File and lines (block) | Request | Expected answer |
| --- | --- | --- | --- |
| 1 | `bookings-customer.md` 167–179 | `GET /api/bookings/GS-1020?mode=error` | `500` `INTERNAL` |
| 2 | `catalogue.md` 183–194 | `GET /api/catalogue?mode=empty` | `200`, four empty lists |
| 3 | `catalogue.md` 266–277 | `GET /api/catalogue/packages/pkg-chan-dung-cv?mode=empty` | `200`, package with empty lists |
| 4 | `staff-jobs.md` 903–990 | `POST /api/payments` (GS-1020 remaining) | `201` |
| 5 | the same block | `POST /api/payments/pay-3/result` (mock's simulated gateway) | `200` |
| 6 | the same block | `PATCH /api/staff/jobs/job-GS-1020-edit/editing` | `200` |
| 7 | the same block | `POST /api/staff/jobs/job-GS-1020-edit/editing/report` | `200` |
| 8 | the same block | `POST /api/staff/jobs/job-GS-1020-edit/editing/report` (repeat) | `200` |
| 9 | the same block | `GET /api/admin/bookings/GS-1020` | `200` with `editingHandoff` |

## They are already kept for PA#3

`docs/api/mock/pa3/` (from commit `4d96fb5`, SHA-256 of each file in `manifest.json`, read by `checks/run-mock-contract.mjs` and checked by `checks/contract-view.mjs`) holds the PA#3 contract. For each of the nine, the request block and the answer block of `docs/api/<file>` were searched as exact text in `docs/api/mock/pa3/<file>`: **9/9 requests and 9/9 answers found verbatim, each answer after its request.** Option 2 does not touch `mock/pa3/`, so its checksums, the mock job and every PA#3 expectation stay as they are.

## Proposed change

The diff is [`pa3-move.diff`](pa3-move.diff) (made by [`pa3-move.mjs`](pa3-move.mjs) on a working tree, then reverted): 4 files, 9 lines added, 136 removed.

- `bookings-customer.md`: remove block 1 and its "PA#3 only" sentence; one sentence points to `mock/pa3/bookings-customer.md`; the now pointless `contract:pa4` markers around the ordinary GS-1020 read go (the example stays).
- `catalogue.md`: remove blocks 2 and 3; each prose sentence now says the real server ignores `?mode=empty` and points to `mock/pa3/catalogue.md`.
- `staff-jobs.md`: remove the six-request block; one paragraph points to `mock/pa3/staff-jobs.md` and keeps the reason (Express confirms a payment only from a signed gateway result) and the lead-in to the GS-1022 sequence.
- `README.md`: the sentence on milestone markers says the resource files now hold only examples Express answers and the PA#3-only ones are in `mock/pa3/`.
- One `## Changes` line dated the day of the change in each of the four files. No endpoint, status, field or rule changes; no example that Express answers is removed. Express is not made to answer `?mode=`.
- Not changed: `checks/contract-view.mjs`, `checks/run-server-contract.mjs`, `checks/run-mock-contract.mjs`, their tests, the course checker, the workflow, `server/`, `mock/`.

## Checked on the proposal (then reverted)

| Check | Result |
| --- | --- |
| Course checker, without strict, fresh seed and Express per file (`v6_contract`, not `v6_ui`) | `README.md` 2/2, `bookings-customer.md` 9/9, `catalogue.md` 4/4, `staff-jobs.md` 52/52, all exit 0 |
| The same with `--strict-values` | the same counts, all exit 0 |
| `node --test checks/contract-targets.test.mjs` | 4/4 |
| Prettier on `docs/api/*.md` | clean |

Two drafts failed that test and were corrected before the run above: a README sentence that quoted the marker text (the view rejects any leftover `<!-- contract:` as a malformed scope), and a sentence in `bookings-customer.md` that quoted `GS-1020?mode=error` (the test requires the PA#4 view not to contain it).

With the change, the course checker on the whole `docs/api/` should give 18/19 files without failures except `gallery.md:443` under `--strict-values` (the JPEG of the AGENTS.md §7 exception); only the four changed files were run again here.

## Before applying

1. Hằng (`staff-jobs.md`, F8) and Yến confirm the scope on the pull request where this is posted; AGENTS.md §9 asks before editing another member's file.
2. A brief, then the contract change in its own commit (with the four `## Changes` lines), then the AI-LOG entry; CI (both jobs) and the course checker on the whole folder again.
3. Then update SAR row 1 and BACKEND.md §10 with the result.
