# Evidence: non-JSON contract examples and the strict PA#4 gate (12 December 2026)

Report: [`../pa4-non-json-gate-options-20261212.md`](../pa4-non-json-gate-options-20261212.md). Everything here was produced by Claude Code (Claude Opus 5.5) for Hằng, on Windows, Node v22.20.0, with no database, Docker, gateway, SMTP or network service beyond `127.0.0.1` fixture ports and read-only `gh` calls. **Proof of concept only:** nothing here is wired into `checks/run-server-contract.mjs`, `checks/contract-execution.mjs` or `.github/workflows/ci.yml`. The allowlist is a fixture, not a team decision.

## probe/

| File | What it is |
| --- | --- |
| `fixture-server.mjs`, `fixture-data.mjs` | `node:http` fixture; `SCENARIO` selects one fault; `PORT=0` picks a free port. JPEG bytes are synthetic (SOI, `JFIF`, EOI), not a repository image |
| `fixture-repo/` | minimal contract: `FRONTEND.md` demo accounts, `docs/api/README.md` (endpoint table, sign-in example), `docs/api/probe.md` (two JSON examples, bodyless JPEG and ICS examples written like `gallery.md:443` and `calendar.md:35`, a 401 example) |
| `run-probe.mjs` | driver: per scenario a fresh fixture, then the **unchanged** `docs/requires/contract-check.mjs` (SHA-256 checked first) in default mode; another fresh fixture, then `--strict-values`; then domain assertions and the classifier. Contract variants are generated under the OS temp folder and removed |
| `classify-report.mjs` | option-3 proof of concept; reads a strict checker report, never sends a request, prints no body |
| `allowlist.json` | fixture allowlist (2 entries, cap 2, expiry 2026-12-16, checker fingerprint, example SHA-256) |
| `count-strict-values.mjs` | static, approximate count of literal values in PA#4 answer examples at a git ref (uses `checks/contract-view.mjs` read-only to select the PA#4 view) |
| `list-bodyless.mjs` | lists bodyless answer blocks per git ref (read-only `git show`) |

## raw/

- `driver.stdout.txt`: the final full run (started 2026-12-12 15:52:40 +0700), exit 0; 56 fixture processes started, 0 alive at the end.
- `<scenario>/default.*`, `<scenario>/strict.*`: checker stdout, stderr, `--json` report (saved as `.json.txt` so the bytes stay exactly as the checker wrote them; Prettier would reformat `.json`), and `exit=… signal=…`.
- `<scenario>/classifier.json.txt`: the classifier's verdict on that strict report.
- `summary.json.txt`: every row and the 11 classifier-only controls.
- `classifier-cli.txt`: the classifier run from the command line on `base` (PASS, exit 0) and `json-amount` (FAIL, exit 1).
- `strict-value-count.txt`: output of `count-strict-values.mjs` for `a05d6192` and `af941c69`.
- `bodyless-examples.txt`: output of `list-bodyless.mjs` for `a05d6192`, `1a01e628`, `66302b99`, `af941c69`, `1ace55b6`.

Strict stdout files contain the raw JPEG bytes the checker prints (`git` and `grep` treat them as binary). They are kept unaltered on purpose: they show the log exposure discussed in the report.

## attempt-1-label-only/

The first full run (15:48 +07). Its classifier matched entries by label only and failed the base control, because the 401 example shares the label of the approved 200 example. Kept as the failed attempt: driver output, the base verdict and the classifier source of that run (as `.mjs.txt`, not executed by anything).

## correction-20261212/

Added 12 December 2026 for Correction C1. `missing-report-probe.mjs` reads `raw/base/strict.json.txt` and the unchanged `probe/classify-report.mjs`, builds six report variants in memory (full, failing-only, one passing example removed, coverage lists emptied, `covered` emptied, no examples) and writes `missing-report-results.json.txt` and `missing-report-stdout.txt` (run 2026-12-12 16:33:50 +0700, exit 0). Nothing in `raw/` was rewritten.

## github/

- `ci-runs.txt`: check runs of the four heads read with `gh api …/commits/<sha>/check-runs`.
- `*-backend-excerpt.txt`: FAIL, result and test-count lines filtered from `gh run view --job <id> --log` of the three backend jobs (full logs were not copied).
- `branch-protection-2026-12-12.txt`: status lines of the protection, rulesets and branch endpoints (read-only).

## Approximations

`count-strict-values.mjs` re-implements the checker's `…` handling closely enough to count. It counts the literal value leaves written in the PA#4 answer examples. The result is an approximate static count, not the number of independent assertions and not a proven number of errors that a weaker mode would let through. It is not an upper or lower bound of what strict compares in a run. The checker compares values for every list item the example shows; only answer items past that number are compared by field name (`contract-check.mjs:222`). Strict also fails on list-length and empty-list notes that are not leaves (`:210`, `:217`, `:220`). It found no unparsable answer body.

- **Update (2026-12-12):** the sentence above replaces the earlier one: "It counts every literal leaf, including list items past the first, which the checker compares by name only, so the count is an upper bound for 'values strict compares'." That explanation misread `contract-check.mjs:222`; found by Codex's review, see Correction C3 in the report.
