### 2026-12-09 12:35 — Yến — The Admin list also carries the late receipt

Tool: Claude Code, Claude Opus 5.5. The standing constraint block of the first test brief (`2026-12-07T00-38-yen-bookings-admin-tests.md`) still applies.

The previous turn (AI-LOG `2026-12-09T00-11`) stopped on a conflict between two committed tests. `list returns the five seeded bookings in descending order with full detail` (`5ddacdc`) requires each list element to equal its detail. `R8 PO39 the Admin list leaves the late receipt out` (`65717a2`) requires the list to lack `lateReceipt`, which the detail has. Claude Code offered two ways out:

1. The list also carries `lateReceipt`. This keeps the "list equals detail" invariant. It needs a contract change, a replacement for the PO39 list test, and a code change.
2. The list keeps leaving the field out. This needs a change to the old committed test.

Yến's answer in chat:

```text
Cách 1
```

This turn therefore:

- changes `docs/api/bookings-admin.md` so that every Admin booking response, the list included, has `lateReceipt` on each payment;
- replaces the PO39 list test with one that checks the list carries the same receipt as the detail, and sees it red;
- changes the code in its own commit;
- runs the full checks and writes the AI-LOG.

It leaves `5ddacdc` untouched and does not push.
