# docs/design/

- Figma prototype: https://zebra-snail-31177136.figma.site (frames named `<role>/<route>@<width>`, e.g. `customer/lich-chup@360`)
- `data-model.md` — tables and relations (sprint 0, Vy)
- `<screen>.md` — one short spec per screen: what the user does, which endpoints it calls, what loading / error / empty / success look like, where each button goes

## Hand off a Figma Make screen for React

1. Open the team's editable Figma Make file. If you only have the published prototype link above, ask the owner for the Make file or its code ZIP.
2. Open **Files** (under **Add tab** if hidden), then choose **File actions → Download code**. Save the ZIP. [Figma Help](https://help.figma.com/hc/en-us/articles/33649966245783-Edit-the-code-of-a-functional-prototype-or-web-app)
3. Next to your local `gradstudio-team` checkout, create a sibling folder named `figma-reference`. Extract the entire ZIP there. On Yến's machine the export root is `D:\HK7\WAD\PA - GradStudio\figma-reference`. Check that it contains `package.json`, `src/pages/` and `src/styles/theme.css`. If your extraction tool creates an extra folder, give the agent the path containing `package.json`. The full export covers all roles. Keep it outside the repo.
4. Tell the agent the export root, role, route, published link, viewport widths and interaction state. For A1, start in `src/pages/admin/hoi-thoai/InboxPage.tsx`, then follow the imports to `ConversationList.tsx`, `ChatPanel.tsx`, `ResourcePanel.tsx`, `BookingPanel.tsx` and the shared styles. For another screen, find its page under `src/pages/<role>/`.
5. Use the exported components and styles for layout, typography and responsive behavior. Implement changes on the team's React branch using the real API contracts for data and actions. Compare the production build and published prototype at the same width and state, including the font actually rendered for Vietnamese text.

Example prompt:

> Read ../figma-reference/src/pages/admin/hoi-thoai/ and its imported styles. Match Admin A1 for Thảo with Linh's proposal accepted and no booking yet (conv-linh-1024). Compare at 360, 768 and 1280 px. Keep chat, availability and booking creation connected to the documented API.
