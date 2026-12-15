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
- **A row that leaves slides out from the press, not from its removal.**
  The list refresh can drop the row before the server's answer arrives,
  which cuts a slide that waits for it. Keep: the row's hook sets
  "leaving" at the click (`use-thing-act.ts`), the row takes
  `animate-thing-out` at once and goes back to `animate-thing-in` if the
  call fails. Under reduced motion `index.css` turns every animation off, so
  the row simply stays until the list drops it
  ([run](../../../runs/issue-554-quicker-hand-off-on-signals.md)).
- **One row, one acting hook.** The opened part of a Signals row made its
  own `useThingAct`, so a press inside it did not slide the row out and the
  pills stayed usable, so a second press could hand off twice. Keep: the row
  creates the hook once and hands it down (`acting`)
  ([run](../../../runs/issue-554-quicker-hand-off-on-signals.md)).
- **A prototype's button can do less than the card says.** The agreed
  prototype's Explore on a Hand off row only moved it to Explore first, so
  the row never left; the card said it opens an exploration. Keep: read what
  each prototype button calls, compare with the card's words, and say any
  difference in the run.
- **Bulk actions on the board's cards run one after the other.** Each hand-off
  makes a card and rewrites Sieve's file; Hand off all calls the route once
  per ready thing in a loop and stops at the first failure
  (`hand-off-ready.ts`), not with `Promise.all`.
- **New animations go to `motion.css`, not `index.css`.** `index.css` is far
  over the size limit and may not grow; Tailwind's `@theme` block works in an
  imported file. The shared rules are on
  [motion and quick actions](../design-motion.md).
- **A type check that hangs may be the machine, not the code.** With other
  copies busy (load average above 20) `tsc` ran past 8 minutes twice, then
  finished in 12 seconds alone. Run it by itself again before suspecting a
  loop.
- **Padding on an inline `<span>` in a table head pads only its first line.**
  An option's line in a choice's trade-off table ran against the column's
  divider from its second line on, while the same words in a grid looked
  right. Keep: a piece of text that wraps and carries padding is a block
  (`block px-2`), as `Difference` in
  `packages/dashboard/src/extensions/explorations/board/choice-node.tsx` is
  ([run](../../../factory/runs/issue-566-choice-option-line.md)).
- **A card the card's words call "an action" may already be an existing
  tool.** Card 577 asked for a card when Sprocket "makes a signal"; Sprocket
  has no such tool, its `add_exploration` parks an idea as a signal and says
  its number. Keep: before adding a tool for a card's words, read the plugs'
  hand-offs (`support.ts` of each extension) for the one that already does it.
- **What Sprocket did is shown from what the tool did, not from what Sprocket
  wrote.** The tool says it (`Done.shown`, `Button.shown`), the talk writes a
  `did` block at the end of the answer, and the chat draws it
  (`packages/dashboard/src/lib/persona-proposal.ts`). Keep: the block holds
  data only (the words are the page's, in three languages); a block
  is stripped in `spoken()`, or a voice call reads it aloud;
  the chat must not import an address helper from an extension, so
  `signalPath` and `cardPath` live in `lib/routes.ts`
  ([run](../../../factory/runs/issue-577-sprocket-action-cards.md),
  [action cards](../features/sprocket-cards.md)).
- **The lint limits shape the first design.** At most 5 parameters, 12
  branches in a constructor and 60 lines in a function: a fourth option on
  `plugInto` became one object, `Talk.finish` a field instead of a
  constructor option, and a long list of buttons was split in two. Plan the
  shape for them instead of finding out at the commit.
