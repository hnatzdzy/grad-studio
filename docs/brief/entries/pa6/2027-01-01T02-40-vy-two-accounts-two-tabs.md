### 2027-01-01 02:40 — Vy — A tab follows another account that signs in in a second tab

- **Tool:** Claude Code, Claude Opus 5.6.
- **Request:** after Claude Code had read out Hằng's second review on [#122](https://github.com/hnatzdzy/grad-studio/pull/122) of `2240f0eb` and proposed to fix both points:

> có, sửa cả hai rồi bật web cho mình thử

- **The two points:**
  1. Linh is signed in in tab A. Somebody signs in as an Admin in tab B. Tab A still shows Linh's screens but calls the API with the Admin's token.
  2. The `?.` left in `client/test/other-tab.test.mjs` from the red step lets two tests pass without checking anything if the function is renamed.
- **Agreed way:** the one of the review: when another token arrives, the tab checks its session again.
- **Limits:** a failing test first; no new dependency. Point 2 is the only change to an existing test, and it makes the test stricter. Local only: Vy tries it before any push.
- **Done when:** the new and existing client tests pass, the case works in a browser with two tabs, and Vy has tried it.
