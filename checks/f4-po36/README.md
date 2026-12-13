# PO36 Admin conversation browser evidence

Captured on 9 December 2026 after merging main `4239197`, with the installed Chrome driven by Python Playwright. Express ran on 3001 against the lane's demo database, Vite on 5173, signed in as Thảo. The browser opened `/admin/hoi-thoai?conversationId=conv-linh-pending` directly and reloaded it.

The demo-only fixture called `invalidateProposalForRequest` inside `withConversationLock` and inserted the new booking request in that transaction. No seed source was edited. The invalidation label and reason remained visible, and booking creation stayed disabled with its reason at 360, 768 and 1280 px, with normal and 200% text. `browser-results.json` records the measured viewport widths, lock state and lack of page exceptions. The screenshots show the real Express response, including its existing catalogue dependency error.

| Image | View |
| --- | --- |
| [360 px](invalidated-360.png) | Phone, Chat tab |
| [768 px](invalidated-768.png) | Tablet |
| [1280 px](invalidated-1280.png) | Desktop |
| [1280 px, 200% text](invalidated-1280-text-200.png) | Enlarged text, stacked columns |

The catalogue-dependent proposal form cannot load on this Express branch because `/api/catalogue` is not present; it belongs to Hằng's unmerged #84. A real HTTP replacement request still returned 201, produced a pending proposal with null invalidation metadata, retained the invalidated historical proposal and survived GET reload. Earlier round-nine mock checks also exercised the actual form successfully without any PO36 fields in the frozen PA#3 mock. These are separate results; the screenshots do not claim a successful real-server form submission.
