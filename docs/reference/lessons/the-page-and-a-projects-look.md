# The page under a project's own look

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps came from a project's own look and from one-line text on the page, and how do we check a page part that no unit test can load?

These were met fixing [card 663](../../../factory/runs/issue-663-home-table-menu-icon.md).

- **A colour that is set by the page cannot be assumed to show on any look.**
  The menu's icon used its own colour on a tint of it, and a project's strong
  `--sidebar-active` hid it. Keep: on the open page the icon takes
  `--sidebar-active-foreground` (`OPEN_PAGE_ICON` in `sidebar-links.tsx`).
- **The menu draws its open page in more than one place.** The team pages
  (`team-pages.tsx`) have their own link with the same open-page colours, and
  had the same bug. Keep: when a rule is about the open page, look for every
  place that sets `bg-sidebar-active` and use the one shared constant.
- **One-line Markdown needs a rule for every block it can meet.** `INLINE` in
  `markdown.tsx` turned paragraphs and lists into words but let a table
  through as a table. Keep: a block that react-markdown can make (here the
  GFM table) gets a rule in `INLINE`, cells as words, or it is drawn whole in
  a row, a chip or a clamped preview.
- **A component cannot be loaded by the unit tests.** They run as plain `.ts`
  with Node's type stripping, which cannot read JSX. To check what a component
  draws without the product, bundle a small `.tsx` script from the copy's
  scratch folder with `npx esbuild … --bundle --platform=node --format=cjs
  --jsx=automatic --loader:.css=empty` (not `esm`: React's server build needs
  `require`) and print `renderToStaticMarkup` of it. It shows the markup, not
  the look: the look stays for the browser.
