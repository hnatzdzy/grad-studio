# Google product icons

Stored locally so the page never loads them from another site.

| File | Product | Downloaded from | Size |
| --- | --- | --- | --- |
| `google-calendar.png` | Google Calendar | https://www.gstatic.com/images/branding/product/2x/calendar_2020q4_48dp.png | 96 × 96 px |
| `google-maps.png` | Google Maps | https://www.gstatic.com/images/branding/product/2x/maps_48dp.png | 96 × 96 px |

Downloaded on 2026-12-15 from Google's own `gstatic.com` product-branding path, unchanged: not recoloured, cropped, redrawn or animated. They are shown at 24 px (`1.5rem`) so the 96 px files stay sharp on 2x screens.

Checked on 2026-12-15 against Google's Partner Marketing Hub pages ("Product co-branding" and "How to show Google's brand"; read through a summarising fetch, and those pages carry an "content due for an audit" banner, so the team should re-read them):

- Permission: "To use a Google product icon in your work, create a Partner Marketing Hub account to find assets and request permission through our approval form." **We have not asked for that permission.** The two PNGs come from the public `gstatic.com` product-branding path, not from the Partner Marketing Hub. This is an open item for the team before release, not a finished check.
- Placement: "Use product icons only when necessary", for example to show an action such as opening something in a Google product. Our use is that: each icon sits beside text that names the product and says what the link does.
- Never on their own: "Don't use product icons by themselves". Ours always have a text label next to them.
- Our brand stays more prominent: "Make sure your brand is more prominent than Google's product icon." The icons are 24 px beside GradStudio's own page, and are not GradStudio's logo.
- Do not suggest Google's endorsement: "Make sure it doesn't seem like this is coming from Google."
- Not changed: the files are not recoloured, cropped, redrawn or animated.
- The pages give no icon-specific rule for resizing or clear space, and do not name the Calendar or Maps icons.

If the team asks for permission, or wants the current icon files, take them from the Partner Marketing Hub and replace these two files; no code change is needed. If permission is refused, replace the two `<img>` icons with a neutral calendar and map-pin icon of our own; the text labels already name the products.
