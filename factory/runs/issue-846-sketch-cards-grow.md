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

## Feature check, round 1: back to the builder

Tried in the copy's page: the Board gallery, an exploration X-7 drawn by the real Doodle, and sketches
written into X-7's `board.json` for the hard cases. Cases 1a to 1c break "nothing covers anything else"
and "not cut off at the edge of the sketch". Test each in the real browser test.

### Change list

1. **Labels still cover and get cut** (`drawing-document.ts`, `BASE`).
   - a. Marked box at the right edge of a row is cut off ("New: cha"), the card grown to 720 and zoomed.
     Sketch: `<div style="display:flex;gap:8px"><div style="flex:1">Delivery address and day</div><div data-new="New: change the delivery day" style="width:34px;border:1px solid var(--line)">Day</div></div>`
     The label must count as part of the sketch wherever the box sits; a wider card or zoom does not help
     a box pinned to the right.
     ![right edge](issue-846-check-right-edge.png)
   - b. Two marked narrow boxes side by side: one label covers the other ("New: rememb").
     Sketch: two `width:60px` divs in a flex row, `data-new="New: remember the basket for a month"` and
     `data-open="Which reminder do we send first?"`.
   - c. Marked table cell: the label covers the row above ("Standard delivery"), since a cell takes no
     margin. Sketch: a two-row table with `data-new="New: evening slot"` on the second row's first `td`.
     ![two boxes and a table](issue-846-check-labels.png)
   - While there: in Doodle's row of seven equal steps the marked step is pushed 20 px down and is
     shorter than its neighbours. Keep the room for the label without knocking one step out of line
     if the chosen fix allows it.
     ![Doodle's flow](issue-846-check-doodle.png)
2. **A very long address shrinks the whole sketch to half size** instead of breaking: in a flex row
   `overflow-wrap:break-word` never breaks it (the box's smallest width is the whole word), so everything
   in the sketch becomes unreadable. The plan says such a word may break; let it (only very long runs,
   never ordinary words). Sketch: two `flex:1;min-width:0` boxes, one holding
   `https://example.com/` and 200 letters.
   ![long address](issue-846-check-wide-address.png)

### Fixed while checking

- Doodle's `draw` note said "480 to 840 px" as if the sketch could be 840 wide; the real Doodle set
  `width:840px` and was scaled to 93 %. It now says its own width goes up to 790 px.

### Seen working so far (not to redo by the builder)

- Gallery: no split word, no card over another; all open ways 600 wide; six-step flow 720.
  ![row](issue-846-check-row.png) ![ways](issue-846-check-ways.png)
- A card grew from 480 to 840 while the board was open, as Doodle redrew it.
  ![grown](issue-846-check-grown.png)
- A 1400 px sketch is scaled on the board at computer width, without scrolling.
- Phone (390 px): cards 366 wide, sketches scaled.
  ![phone flow](issue-846-check-phone-flow.png) ![phone cards](issue-846-check-phone-cards.png)

Was still to see (done in the fix below): the pictures a real hand-off makes (the copy's server stopped answering
before it; X-1 in the demo now holds the three gallery sketches and is ready to hand off).

## Fix after round 1

All of it is styles and text in the sketch's document (`drawing-marks.ts`), so the board and the
picture have it alike.

- A marked box is at least as wide as its label (a rule per label; a smallest width the sketch sets
  inline stays): no label is cut at the right edge or lies over the neighbour's.
- A marked table cell or row holds its label inside, since a cell takes no margin above.
- In a row whose style says it is one (inline flex or grid columns), every step takes the room the
  marked one needs, so all stay in line. A row made by a class only keeps the marked step lower.
- A run of 40 letters or more gets places to break, so an address no longer shrinks the sketch.
- Trade-off: a narrow marked box grows to its label's width.
- Board gallery: a new sketch with all these cases. Seen on the board and in a real hand-off of X-1
  (`issue-846-tight-places.png`, `issue-846-handoff-tight-places.png`).
