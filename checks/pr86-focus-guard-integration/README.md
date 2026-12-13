# #86 focus guard integration: evidence

Evidence for the brief `docs/brief/entries/pa4/2026-12-10T22-41-hang-integrate-admin-focus-guard-pr86.md`, from the working tree of the uncommitted merge of `4d2495d` (#86). Report: [`../pr86-focus-guard-integration-20261210.md`](../pr86-focus-guard-integration-20261210.md).

- `results/guard/`: one run of `--run guard` of the committed review harness `../pr86-focus-guard-review/focus-guard-review.browser.mjs` (SHA-256 `052c1ecf…b33`, unchanged).
  - The run used a fresh seed, Express from the merged working tree and a temp build of that tree.
  - Its folders are the ones described in `../pr86-focus-guard-review/README.md`, including `probes/<case>-hold.json`, which holds Express's status for each held POST.
  - The `html/*.html.txt` documents are byte for byte. Their only trailing whitespace is the app's own, on line 12.

The review evidence in `../pr86-focus-guard-review/` and all earlier evidence were not touched.
