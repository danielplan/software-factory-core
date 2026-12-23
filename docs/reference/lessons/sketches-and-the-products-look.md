# Sketches and the product's look

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must whatever reads a product's look, lays a sketch out or shows a tool's step take care of so that a sketch is drawn readably and the chat says the truth?

- **Whatever hands a look to a drawing goes through one gate.** The board
  refuses a drawing whose look tokens hold quote marks, a backslash, a long
  value or an odd name, and a theme written the usual way
  (`"Inter Variable", sans-serif`) did all of that, so every sketch in such a
  product was refused. There are two readers of a product's look (the theme
  file in `product-look.ts`, the design pages' style files in
  `design-words.ts`); card 514 fixed one, and the sketches were still refused
  through the other. Keep: core's `drawableLook` / `drawableLookValue` takes
  quote marks off and asks the one rule (`fitsLookToken`); every reader, and
  `drawnLikeTheProduct` as the last gate before a drawing is saved, goes
  through it, never a copy. A test of one reader is not a test of the rule:
  check a drawing's tokens against the schema for each reader
  ([card 517](../../../runs/issue-517-quoted-fonts-second-reader.md)).
- **A tool the board refused is not a step done.** The chat showed "Drew a
  sketch" for a drawing the board refused, because the step is written when
  the tool is called. Keep: a tool's error answer is a line of its own
  (`TOOL_FAILED`), and the step before it is kept as failed
  ("Couldn't draw the sketch"); only the draw tool is shown so far
  ([card 514](../../../runs/issue-514-sketches-with-quoted-fonts.md)).
- **A sketch's frame never scrolls, and its card grows first.** The frame's
  page hides overflow. `HtmlDrawing` measures what the sketch needs at the
  starting width, so a card that grew is measured the same way again; one wider
  than the widest card is zoomed down by `fitScale`. The picture's script
  (`PICTURE_FIT`) repeats the width rule, and a browser test holds the two
  together (`sketch-fit-browser.test.ts`)
  ([card 846](../../../factory/runs/issue-846-sketch-cards-grow.md)). Uncertain:
  content placed outside the body's box is still not in the height.
- **A word breaks when a box may shrink to nothing, and a long run never
  breaks in a row.** `overflow-wrap:anywhere` and a sketch's own `min-width:0`
  split words; with `break-word` an address in a flex row instead makes the
  whole sketch shrink. Keep: the zeros are undone as `revert-layer`, a marked
  box's width sits in `@layer marks` so any width the sketch sets wins, and a
  run of 40 letters or more gets zero-width spaces.
- **A label drawn outside the layout gets covered or cut.** An absolute
  `::after` takes no room: it ran off the right edge, lay over its neighbour,
  and over the row above a table cell, which takes no margin. Keep: the marked
  box is as wide as its label, a cell or row holds it inside
  (`drawing-marks.ts`); a cell's `::before` cannot read its row's attribute, so
  each label gets its own rule. Try a mark in a narrow box, at the edge, beside
  another and in a table.
- **A test page keeps the first document's script policy.** `setContent` on a
  reused page blocked the next document's nonced script, so the picture's fit
  silently did not run. Keep: a new page for each document.
- **A wide picture can push a grid's text off the side.** A `grid` with no
  column set grows to its widest child; the card's panel needed `grid-cols-1`.
- **A click in a sketch is heard by the page, and the frame's nodes are not
  ours.** A spot with `data-say` says its words when clicked, with the frame
  still without scripts. Keep: `watchSays` (`drawing-frame.ts`) listens on the
  frame's document and reads the clicked node by what it can do (`closest`),
  never `instanceof Element`, which is false across the frame's own page. The
  server accepts only words the drawing carries (`saysOf`), compared as the
  browser reads them: it decodes every entity (`&apos;`, `&#8217;`), or a
  spot with one would be refused on click. A `>` inside a `data-say` or
  `data-choices` still cuts the server's tag reading short (uncertain how
  often Doodle writes one). The dashboard's tests have no DOM, so the click
  is tested against a small stand-in for the document; hover, pointer and
  the check were not seen by the builder (no running server in its session)
  ([card 562](../../../factory/runs/issue-562-sketches-can-be-clicked.md)).
- **Only a real question is clickable, and the frame's styles follow what the
  page listens for.** Doodle drew a way's own screen (answer chips) with
  `data-say`, so the picture answered the team's chat while the pick waited.
  Keep: `data-say` is for a question to the team, never for the screen drawn
  (tool description and guide say so); a way still waiting for its pick gets
  no `Say` or `PartPick` (`drawing-node.tsx`), and `frameDocument(…, false)`
  leaves out the pointer, hover and check, so nothing looks pressable that is
  not. The said check is an `::after` in the flow, after the label: an
  absolute one lay over the label of a short chip
  ([card 626](../../../factory/runs/issue-626-only-real-questions-are-clickable.md)).
- **Telling Doodle to use the real parts is not enough; the turn must hold
  what it would copy.** With only a guide line ("build a screen way from the
  product's real parts"), Doodle drew a basket from colour tokens without
  reading one part, turned `py-6` into `padding:14px` by eye, took a heading
  font from a token's name (the page's headings were plain) and invented an
  empty state's words. Keep: each turn's parts list (`component-words.ts`)
  carries the data itself: each part's class strings (`part-classes.ts`), the
  theme's own element rules (`element-rules.ts`), the product's words files,
  and the rules for using them (a class is its exact CSS; show less of the
  screen, never tighter values; read the parts every time, also around a
  missing piece). Only a comparison with the real page, built from the same
  product, shows what still differs; a copy without the real AI cannot see it
  ([card 699](../../../factory/runs/issue-699-doodle-sketches-use-real-components.md)).
- **A file that reads a product's code for a prompt needs its own filters.**
  A gallery pattern with `\b` after `gallery` took `gallery-card.tsx` for the
  gallery and dropped a real part; strings in `from "lucide-react"` and ids
  looked like class lists. Keep: match a whole folder or file name, ignore
  strings after `from`, `import` and `require(`, and let a single name count
  as a class only inside `className=`, `cn(` or `cva(`. The lint's regex
  rules (`sonarjs/slow-regex`) refuse a long pattern: scan with `indexOf`
  (`element-rules.ts`) or a set of words (`part-classes.ts`) instead.
