# Lessons on the page's data

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Lessons](../index.md) · [Building the page](building-the-page.md)

**Type:** Reference · Answers: which traps have we hit showing the board, live state and what a kobold did on Kobble's page?

- **A switch on the board's reading bounces back.** The Factory view
  (`/api/kobble/factory?read=…`) changes only when the board is read again,
  so a switch driven by its `builder.on` fell back to the old position after
  a click. Keep: the builder pill takes the position from the live state
  (`useFactoryState`), which changes at once, and holds the asked position
  for 4 seconds (`held-switch.ts`)
  ([run](../../../../factory/runs/issue-581-factory-page-redesign.md)).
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
  ([run](../../../../factory/runs/issue-577-sprocket-action-cards.md),
  [action cards](../../features/everywhere/sprocket-cards.md)).
- **`useFactoryState()` opens a stream of its own on every call**, and a
  browser keeps only about six to one server. A part that only needs the state
  uses `useStateRead` (`packages/dashboard/src/api/live.ts`); the page's own
  stream keeps it up to date.
- **The sign names a step by its name, not its id.** The page finds the step
  on the line by that name and takes the id for the words in the language
  shown (`step-names.ts`). A card that is not building has no step in its
  sign: its last run's last step (`/api/kobble/factory/runs`) is where it
  stopped, known only on the computer that built it.
- **A read whose address changes keeps its answer only while it loads.**
  TanStack's `keepPreviousData` fills the gap while the new address is
  pending, not once it has failed, and shares structure only inside one
  address. Keep: `useRead(path, schema, { keep: true })` also falls back to
  the cache's newest answer at the same address without its query string and
  shares the new answer with it (`packages/dashboard/src/api/query.ts`), so
  a failed read keeps the board and unchanged cards keep their objects
  ([run](../../../../factory/runs/issue-643-factory-redraw-only-what-changed.md)).
- **Second tab hangs: parts of Home opened a stream each.** A browser keeps
  six connections to one address, for all its tabs together, and
  `useFactoryState()` opens a stream of changes that holds one. With three
  parts of a page calling it, two tabs left none for a press. Keep: only `App`
  calls it; every other part reads `useStateRead()`
  (`packages/dashboard/test/one-stream.test.ts`).
