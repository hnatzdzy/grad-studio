# Customer chat form review follow-up

[Hằng's review on PR #35](https://github.com/NhatVy177/grad-studio/pull/35#issuecomment-7343061833) asked for a visible, associated label with a compact mobile composer, and send errors immediately below the textarea with draft and focus retained. The review covers both the new-message form and an open conversation.

The local baseline `02c9ee4` placed the general 500 alert above the textarea. Chrome reproduced that at each of the three widths in both views. The field-specific 400 was already below the textarea. Commit `eaf3202` moves the general alert below the composer row. Existing wording, field-error handling, focus restoration and duplicate-request guards are reused.

| Chrome check | Result | Details |
| --- | ---: | --- |
| Baseline at 360/768/1280 px, 16 px text | 72/78 | The 500 alert position failed in all six width/view pairs. [Results](before.json). |
| After at 360/768/1280 px, 16 px text | 78/78 | Both forms. [Results](normal.json). |
| After at 360/768/1280 px, 32 px text | 78/78 | Both forms. [Results](large.json). |
| 360 px, 32 px text, open conversation | 15/15 | Additional hit-testing checks confirmed the send button can receive a pointer at its visible center before both sends. [Results](pointer.json). |

With normal browser text, the label and existing gap add 28 px at 360 px. At 200%, the label wraps to two lines at 360 px with no horizontal page overflow. Chrome exposes the exact label as the textarea's accessible name.

A local proxy returned a delayed contract-shaped 400 field error and forwarded the 500 request to the actual mock in `error` mode. Each width and view issued exactly one request for each failed send despite repeated activation and Enter. The probe moved focus to a link while waiting, then verified that the input regained focus. A further attempt against the normal mock returned 201 and cleared the submitted draft. Each browser process used an isolated mock and a production build. The demo was untouched. `npm run check`, client build and `npm test` (209/209) passed.
