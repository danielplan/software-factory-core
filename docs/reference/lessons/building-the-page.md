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
- **A switch on the board's reading bounces back.** The Factory view
  (`/api/kobble/factory?read=…`) changes only when the board is read again,
  so a switch driven by its `builder.on` fell back to the old position after
  a click. Keep: the builder pill takes the position from the live state
  (`useFactoryState`), which changes at once, and holds the asked position
  for 4 seconds (`held-switch.ts`)
  ([run](../../../factory/runs/issue-581-factory-page-redesign.md)).
- **The React lint rules shape a hook.** `react-hooks/purity` refuses
  `Date.now()` in a render and `react-hooks/set-state-in-effect` refuses a
  state set in an effect. Keep: let go of a hold by comparing in the render
  (`if (held === actual) setHeld(null)`) and by a timer's callback, and test
  the rule as a plain function.
- **A page piece of 80 lines or 12 branches fails lint, and a type imported
  back from its parent makes a cycle.** The card panel had to be split into
  head, tabs and bodies, and the shared `Known` type moved to the child
  (`panel-tabs.tsx`). Keep: split by what changes together at the start, and
  run `npm run check:borders:dashboard` with lint.
- **A mocked board read shows the hard states.** The demo board has no Hint
  sent, Clash or Waiting card. Keep: in the browser, answer
  `/api/kobble/factory?*` from a `page.route` that edits the real answer
  (more cards, `builder.now`, `stuck`), and match requests with a regular
  expression: the page adds `?project=acme`, so `**/api/builder` matched
  nothing and the click reached the demo's real builder, which started a
  made-up card. Mock the switch's post too, or turn it off again.
- **The Board gallery (X-6) is the explorations board's cards**, not the
  Factory board's. A change to the Factory's cards is looked at with a mocked
  read, as above ([environment](../features/environment.md)).
- **A new row can push a full index over its limit.** One row in
  `features/index.md` took it from 1,186 to 1,205 words. Keep: link a new
  page from its feature page and leave the index alone when it is near the
  limit.
- **`prettier --write` on a whole package changes files the card never
  touched.** Run it on the folders the card changes.
- **The builder's shell can look at the page.** One command that starts the
  demo server and Vite (`nohup`, the copy's own ports) and waits with `curl
--retry` leaves them up for the browser tools; see
  [trying Kobble in a copy](trying-kobble-in-a-copy.md).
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
- **`useFactoryState()` opens a stream of its own on every call.** A part that
  only needs the state reads the cached answer (`useQuery` on `STATE_KEY`
  with `skipToken`, `extensions/factory/use-flow.ts`), as `useActivity` does;
  only the app's root and the builder pill hold the stream.
- **The sign names a step by its name, not its id.** The page finds the step
  on the line by that name and takes the id for the words in the language
  shown (`step-names.ts`). A card that is not building has no step in its
  sign: its last run's last step (`/api/kobble/factory/runs`) is where it
  stopped, known only on the computer that built it.
- **`Date.now()` in a component fails the lint (`react-hooks/purity`).** Give
  the function a default argument (`now = Date.now()`) and pass `undefined`
  ([run](../../../factory/runs/issue-638-building-card-shows-its-step.md)).
- **The lint limits shape the first design.** At most 5 parameters, 12
  branches in a constructor and 60 lines in a function: a fourth option on
  `plugInto` became one object, `Talk.finish` a field instead of a
  constructor option, and a long list of buttons was split in two. Plan the
  shape for them instead of finding out at the commit.
- **A read whose address changes keeps its answer only while it loads.**
  TanStack's `keepPreviousData` fills the gap while the new address is
  pending, not once it has failed, and shares structure only inside one
  address. Keep: `useRead(path, schema, { keep: true })` also falls back to
  the cache's newest answer at the same address without its query string and
  shares the new answer with it (`packages/dashboard/src/api/query.ts`), so
  a failed read keeps the board and unchanged cards keep their objects
  ([run](../../../factory/runs/issue-643-factory-redraw-only-what-changed.md)).
- **The page's tests have no DOM, and only `.ts` modules with `.ts` imports
  load.** A `memo` cannot be rendered twice in a test. Keep: put the logic
  in a `.ts` module and test the identity `memo` relies on; leave "does not
  draw again" to the browser check.
