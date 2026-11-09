# GradStudio — team rules for PA#2

GradStudio is now the class final project; PA#2 is checked against `GradStudio-final-project-brief.pdf` and the updated PA#2 rubric (05/11/2026). The team chooses layout, content and colours; the pages must deliver the features of the brief's three screens and none of its "Fix these" problems. We stay with static HTML + plain CSS (React is allowed by the rubric but not used). Read that brief, `brief.md`, `PROPOSAL.md`, `docs/pa1/` and `PA2-rubric-responsive-prototype.pdf` before editing. Work through the brief's "Fix these" list and explain every difference from the authors' PA#1 prototype in `PROTOTYPE.md`. Scope decisions the product owners post in the Facebook group (#WAD2431) apply only if cited in the repo.

## Stack and layout

- Three buildless HTML pages: `index.html` (Screen 1, customer) → `studio.html` (Screen 2, Admin) → `booking.html` (Screen 3, customer). All content is written in HTML. Use one local `styles.css`, plain CSS for this milestone and the continuing project unless the team explicitly changes it.
- Start with the phone layout. Breakpoints: `48rem` (768 px) and `68.75rem` (1100 px). Check exact viewport widths 360, 768 and 1280 px.
- One extra rule at `80rem` (1280 px) is allowed only to put the Screen 2 *Booking mới* form fields two per row where its column is wide enough; record the reason in `PROTOTYPE.md` §6. No other breakpoint without a written reason.
- Spacing tokens: 4, 8, 12, 16, 24, 32, 48, 64 px. Use fluid grid tracks, `min-width: 0`, wrapping text and responsive images. Content containers may have a maximum width, never a fixed page/card width.
- Body and control text at least 16 px. Stand-alone links, buttons and summaries at least 44 px tall. Body and button text contrast at least 4.5:1. Keep visible keyboard focus.

## Semantic HTML and navigation

- Each page has `lang="vi"`, UTF-8, a viewport meta tag, descriptive title, header, labelled nav, exactly one main, one h1, a sequential heading outline, and footer.
- Use anchors for navigation and buttons for actions; moving forward uses a relative HTML filename or a form with a relative file action. Every input has a visible associated label. Every image has an appropriate alt attribute.
- Status names, everywhere: conversations Chưa trả lời / Đang tư vấn / Đã chốt lịch / Hoàn thành; bookings Chờ cọc 30% (Screen 3 may say Đã thống nhất lịch · Chờ cọc 30%) / Đã đặt lịch / Hoàn thành.
- One state per static page: Screen 1 = Linh's question; Screen 2 = after Linh agrees (14:00, Đã chốt lịch, Tạo booking enabled, 09:00 clash note); Screen 3 = GS-1024 waiting for the deposit.
- Preserve Linh's initial 09:00 conflict, Mai's 08:00–12:00 booking, Linh's agreement, makeup 13:00–14:00, shoot 14:00–16:00, GS-1024, 1.800.000đ total, 540.000đ deposit and 1.260.000đ remainder. A waiting deposit is not a confirmed reservation.
- Static sample states must be understandable. Never pretend to send chat, reserve resources, persist form values or charge money. Document unimplemented controls.

## Never

- No photos of identifiable people; use our own illustrations or initials, or licensed images with the source named in `PROTOTYPE.md`.
- No demo controls (Màn 1/2/3, Đặt lại demo, Mô phỏng …). Name role handoffs in words ("Nhân viên studio: mở cuộc trò chuyện"). Actions without a page (send message, pay deposit) are disabled buttons with a short visible note.
- No floating chat box; no nested scroll areas for chat or form; no links to nowhere (remove them or mark them as not available).
- No React/Vue, no JavaScript that content or a flow depends on (the single `app.js` only adds the yearbook reveal and polaroid physics and every page must work and show all content without it), inline handlers, JS-only menu, new runtime dependency, CDN-dependent CSS/fonts/images, or build step.
- No root-relative page URLs, missing file targets, empty `href`, or bare `href="#"`.
- No horizontal overflow masking (`overflow-x: hidden/clip`), clipped text, or fixed-height scrolling chat/form panels.
- No `!important`, layout tables, skipped heading levels, placeholder-only labels, or clickable divs.
- Never change or overwrite PA#1 source images. Never invent user prompts, peer feedback, human checks, validator results or rejected AI suggestions.
- Never rewrite existing Git history or attribute work to a teammate who did not do it. Keep commits incremental: rules first, each page, responsive fixes, evidence.

## Done means checked

- Open the files directly with JavaScript disabled. Follow the main flow and every local link/form action.
- At 360/768/1280: viewport width matches; `scrollWidth > clientWidth` is false; no elements extend beyond the right edge; no overlaps or clipping; long Vietnamese content wraps; controls are at least 44 px tall.
- Save nine full-page PNGs in `screenshots/`. Upload each HTML file to the W3C Nu checker and save real results in `checks/`; fix every error.
- Inspect landmarks, headings, names/roles, labels and alt in the browser accessibility tree; record whether it was automated or inspected by a person. Measure text contrast.
- Keep `AI-LOG.md` contemporaneous. Record actual mistakes/checks/fixes and separate assistant self-checks from student review.
- Complete all six `PROTOTYPE.md` sections and seven evidence-based self-assessment rows. Include `.git` in the final ZIP, exclude local caches/dependencies, and match the filename total to the report.
