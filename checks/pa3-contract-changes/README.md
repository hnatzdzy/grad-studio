# PA#3 criterion 5 — Contract and mock change history

The audit uses the Git history reachable from `02c9ee4`. It started with the 153 non-merge commits touching `docs/api/` or `mock/` and checked the relevant merge resolutions where contract or mock behaviour could have changed. It matched substantive revisions to the resource `## Changes` or `mock/README.md`, reusing the existing entries for changes already recorded. Test-only commits, comment-only edits and reverted attempts do not imply additional API changes.

`93d36d1` adds 42 entries to 12 API Markdown files and `mock/README.md`. Each entry gives the original change date, the change, the reason, and at least one reachable commit from that date. A diff check verified all 87 commit references and that each file's content preceding `## Changes` and all existing entries stayed byte-for-byte the same after normalizing line endings. The checker, executable mock, seed and HTTP example blocks have no changes in this audit.

## Contract checker

Every run started its own normal-mode mock on an ephemeral port. The first pair ran before the change-log additions. The second pair used the contract tree in `93d36d1`.

| Mode | Before | After | Exit after |
| --- | ---: | ---: | ---: |
| Normal | 158/158 | 158/158 | 0 |
| `--strict-values` | 157/158 | 157/158 | 1 |

The single strict failure is `GET /api/previews/ph-GS-1020-001` from [gallery.md](../../docs/api/gallery.md#what-the-contract-check-can-and-cannot-check-here). The response is HTTP 200 with actual JPEG bytes. The example intentionally omits a body, since the checker does not compare binary content. The same difference is a note in normal mode. The gallery contract retains its explanation, and [the independent HTTP tests](../../mock/test/gallery.test.mjs) cover the preview bytes and response headers.

The after-check commands were `node docs/requires/contract-check.mjs --repo . --base http://127.0.0.1:59553` and `node docs/requires/contract-check.mjs --repo . --base http://127.0.0.1:59554 --strict-values`, with two separate mock processes started using `PORT=0`. The assistant ran the checks on this local branch. The demo at port 5179 was not used.
