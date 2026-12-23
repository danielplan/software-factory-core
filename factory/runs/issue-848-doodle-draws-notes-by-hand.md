# #848 Doodle draws its notes on a sketch by hand, so they never look like the screen

Card: https://github.com/danielplan/software-factory-core/issues/848

## The agreed plan

In a sketch of a screen, what is in Doodle's orange with a hand-drawn line is Doodle talking; the rest is
the real screen. Only the one new thing is marked.

- A loose line around the new part, drawn in under a second, stays; it replaces the dotted outline. Then a
  white tag with Doodle's face, "New: …". The same part several times: a line each, one tag. The tag covers
  no text (first free edge, or the one covering least).
- Doodle's face in the card's corner hides and shows the notes (click, tap, keyboard); no notes, no face.
- An open spot is drawn the same way with "?"; its answers stay under the picture.
- Doodle's explanations go below the screen; flows and diagrams keep their words inside.
- Reduced motion: no drawing step by step. Moving the board does not draw again.
- `[data-new]` / `[data-open]` stay, so saved sketches get the look. The frame runs no scripts. The
  hand-off's picture shows the finished line and tag; the builder's guide says so.
- Doodle's instructions change; the draw tool gets an optional `note`. New words in en, de, it.

## Plan and checks

- Unit: the pen line, the tag's place, what has notes (`core/test/drawing-notes.test.ts`); the face is
  Doodle's (`dashboard/test/drawing-notes-face.test.ts`).
- Real browser (`server/test/sketch-notes-browser.test.ts`): chip under text, list under title, three
  parts with one tag, open spot, older "New: " mark, none, finished in the picture.
- By eye: the Board gallery, hide/show, keyboard, phone, reduced motion, move and zoom, the picture.

## Reach

Board frame (`drawing-html.tsx`), card bar (`drawing-node.tsx`), hand-off picture and its cache key
(`drawing-pictures.ts`), the words of a drawing for Doodle and the card (`drawing-words.ts`), Doodle's
instructions, the builder's guide (`implement/unclear.md`), the drawing's schema, the Board gallery.

## Done

- Core `drawing-notes.ts` places the notes for the board and the picture; the CSS marks and their room in
  the layout (#846) are gone; `drawing-marks.ts` is now `drawing-breaks.ts`.
- An older mark whose words start with "New:" is shown with it once.
- Space on the face button was taken by the board's panning: the button has `nokey`.
- Gallery: `drawing-11` (a chip three times, a note).

## Refactor review

Reviewed: the notes module and its two callers (board frame, picture), the drawing card, the draw tool,
the words of a drawing, the docs.

- A drawing in HTML has its own body; the other forms no longer pass its two props through.
- A pending re-place of the notes is cancelled with the frame's listeners.
- When a sketch's notes were first drawn is kept once per sketch, not once per version of its HTML.
- Kept as they are: Doodle's face and colour exist in the core and the page, held together by a test; the
  picture's script lists the functions it needs, held by the browser test.
- Checked: type check, lint, borders, duplicates, size, drawing tests. Not clicked on the board after these
  changes (no product runs in this step).

## Later

- A sketch with many marks in tight rows, scaled down on a phone, has tags over each other and over words.
