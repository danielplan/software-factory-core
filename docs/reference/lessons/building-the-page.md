# Lessons from building Kobble's page

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit while building Kobble's page (`packages/dashboard`), and what do we keep doing because of them?

- **A new library fails a test until its package is named in backticks.**
  `packages/kits/test/libraries.test.ts` reads the package names from the
  backticks in a blueprint's libraries table: a row that names only the
  library's words (**Sonner**, shadcn's toast) left `sonner` without a row.
  Keep: the Library cell has the package in backticks, as the voice rows do
  ([run](../../../runs/issue-547-quiet-hand-off.md)).
- **What a button does that ends its screen is told by a toast.** A hand-off
  closes the window or page it was pressed on, so a line on that screen
  would go with it. Keep: the toast (Sonner, `components/ui/sonner.tsx`) is
  mounted once in `packages/dashboard/src/app/app.tsx`, inside the router so
  a link in a toast works, and one toast id per thing told (the card's
  number) lets two sources, the button's answer and a status seen changing,
  tell it without showing it twice
  ([quiet hand-off](../features/quiet-hand-off.md)).
- **An address parameter can already mean something on a sibling address.**
  `/build` and `/build/flow` are the same page, and `?card=` already opens
  the flow dialog. Keep: look for the parameter's name before adding it; the
  Build page's card link is `?open=`.
- **A state that follows the address is set while rendering, not in an
  effect.** The lint rule `react-hooks/set-state-in-effect` refuses
  `setOpen` in an effect, and a page function over 12 branches fails the
  complexity rule. Keep: compare the address's value with the last one seen
  and set the state in the render, in a hook of its own
  (`packages/dashboard/src/extensions/factory/linked-card.ts`).
- **A page over its size limit takes a new section as a new page.** The
  feature page for explorations could not take the quiet hand-off's
  paragraph, so it has a page of its own and a link; see
  [size limits](size-limits.md).
- **The builder's shell cannot look at the page.** It cannot keep a server
  running while the browser tools open it, so a builder step could only
  type-check, lint and test; the screens were left to the feature check.
  Uncertain whether this is the same in every copy.
