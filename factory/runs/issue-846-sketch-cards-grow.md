# #846 Sketch cards grow with their sketch, so no word is split or covered

Card: https://github.com/danielplan/software-factory-core/issues/846

## The agreed plan

Product: a sketch on the exploration board is always readable (no word split, nothing covered), and its
card is as wide as the sketch needs.

- A card starts at today's width and grows until the sketch fits, up to about 840 px; only a wider one is
  scaled. It never scrolls. Ways that belong together have the widest one's width. No card over another.
- The label of a new or open spot is one line above its outline, never over content, not cut off.
- On a phone the card is as wide as the screen and the sketch is scaled.
- Cause: `overflow-wrap:anywhere` and sketches' `min-width:0`. Use `break-word`, undo only the zero; add
  the right padding to what `scrollWidth` says; prefer the next comfortable width.
- The hand-off's picture follows the same rule. Doodle's notes: the card is as wide as the sketch.

## Plan and checks

- Unit: width rule, content width, undoing the zero, ways sharing a width, phone.
- Real browser (`sketch-fit-browser.test.ts`): six boxes, labels, too wide, long address, picture size.
- By eye: Board gallery at computer and phone width, the hand-off's picture.

## Reach

Board frame (`drawing-html.tsx`), card width (`nodes.ts`, `drawing-node.tsx`), hand-off picture
(`drawing-pictures.ts`, `PICTURE_FIT`), Doodle's notes, the Board gallery. The spec view shows the
picture, not the frame. Layout (`group-layout.ts`) already works from measured sizes.

## Done

- Core `drawing-document.ts`: the width rule, the CSS, the undone zeros, the picture script.
- Board: each frame says what its sketch needs; `sketch-widths.ts` gives each card its width.
- Gallery: three new sketches (six-step flow, three cards with long labels, a small one), Way B wider.
- Found by eye: labels of two marked chips side by side covered each other; a small inline marked element
  is now at least as wide as its label.
- With today's styles, the six-box row splits all six words (checked with the old document).

## Refactor review

Read the diff against the card: the width rule, its callers in the board and the picture, and the
ways' shared width. No library was added.

- Removed an export nothing used (`sketchFrameWidth`), and named the CSS list of small marked pieces
  once (`SMALL`).
- The width rule is written twice: `sketchCardWidth` and the picture's script (a string, since the
  picture's page has no code of ours). A browser test now holds the two to the same steps.

## Later

- Two marked boxes that are not inline (not chips), side by side and both narrower than their labels,
  could still have labels that overlap.
