# F2 registration and sign-in checks — 2026-12-02

Assistant evidence on branch `vy/auth-ui`, based on main `11bb8be`. This is not a claim of human acceptance, another member's review or CI. No push/PR was authorized.

PowerShell test/validation outputs were converted to UTF-8. The known binary-image diagnostic contains NUL bytes; these are rendered as literal `\u0000` in the contract logs so Git displays them as text. Results are unchanged; raw temporary logs remain outside the repo.

| Check | Result |
| --- | --- |
| New `auth-registration.test.mjs` HTTP suite | 6/6 |
| Full `npm test` after the last mock change | 159/159 |
| `npm run check` | Pass before each task commit |
| Client production build | Pass; existing 500 kB bundle warning |
| Contract, fresh mock per mode | Normal 148/148; strict 147/148, only known binary preview `gallery.md:416` |
| Browser on production build, off-origin requests blocked | 148/148 in `browser.json` |
| Rendered HTML through Nu Validator 26.11.28 | 25 documents, exit 0, no messages; see `html-validation.json` |
| Sampled text/placeholder contrast | 126 samples, minimum 5.004:1; see methodology and limits in `contrast.json` |

Browser coverage includes actual registration followed by login, browser validation/confirmation, duplicate e-mail from the API, retained drafts, pending locks and real double clicks, all five demo accounts/four roles, protected return destinations, rejected external/backslash/auth-loop targets, session reload/expiry/error/Retry, password reveals, keyboard focus, labels, accessibility-tree landmarks, and `slow`/`error`/`empty` where the auth contract applies. Widths: 360/768/1280 CSS px, with Chrome default font 16/32px confirmed in the page. Registration in `empty` keeps its single user object; login is deliberately exempt from mock `error`, while session checks and registration can fail. The reproduction script is saved as text, not as a new test runner or dependency; run it with Node after making a temporary `.mjs` copy, passing the repository and an output directory.

The 148-check browser run was on the final markup/layout/glass/beam. The subsequent CSS-only correction made placeholder text fully opaque and cream instead of semi-transparent; a separate run recaptured both normal forms at all six width/font settings for the contrast measurements and screenshots. The rendered error states from the functional run and normal states from the final capture were all validated. Screenshots in `screenshots/auth-*` use the final placeholder styling.

Checks caught and corrected a rotated decorative camera overflowing at 360px/default text 32px; the camera now constrains its width and a container query reduces form padding in narrow text-relative space. No root/body/wrapper overflow hiding was used. Placeholder contrast was improved after sampling. The first contrast probe sampled pixels on icons as if they were input backgrounds; its script was corrected to use the dominant inner-input background color and those erroneous ratios are not treated as application failures.

Read the Figma `AuthScene.tsx`, `LoginPage.tsx`, `RegisterPage.tsx` and the supplied `dky.png`/`dangnhap.png`. The assistant inspected screenshots including desktop registration, mobile form/error states and 200% text. This task did not run a new side-by-side Figma prototype comparison. Camera/beam/card, local fonts, labels, reveals and navigation follow those sources; no prototype success timers, activation/recovery simulation or hard-coded account selector was copied. The footer landmark, readable placeholder contrast, enlarged-text reflow and existing responsive breakpoints take precedence over pixel matching.

Still not checked by a human: graphical Accessibility pane/screen reader, another browser, password-manager behavior and final acceptance. Newly registered accounts are mock memory and reset with the mock. The retained local preview is `http://127.0.0.1:5177`, using the dedicated mock on port 3005; its processes/logs live outside the repository. Existing previews and dirty original checkout files were preserved.
