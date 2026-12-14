# Sketches take the full width and never scroll (card #532)

## Request

[Card #532](https://github.com/danielplan/software-factory-core/issues/532):
a sketch on the exploration board takes the board item's full width and never
scrolls; one wider than its frame is scaled down to fit.

## What I found

- The frame (`drawing-html.tsx`) took its height from the body's box, which
  leaves out what overflows sideways, and the frame's document could scroll:
  a sketch with a fixed 1200px width showed a horizontal scrollbar, and the
  missing height a vertical one. Only `svg` had `max-width:100%`.

## Done

- `drawing-frame.ts`: `html,body{overflow:hidden}` in the frame's base styles;
  `fitScale(contentWidth, frameWidth)` gives the factor (never above 1).
- `drawing-html.tsx`: `fit` resets the body's `zoom`, measures the page's
  `scrollWidth` against its `clientWidth`, zooms the body by `fitScale` and sets the
  frame's height from the zoomed body. It runs again when the body's size changes
  (the board item is resized).
- Tests (`drawing-frame.test.ts`): the frame's document hides overflow; `fitScale`
  for wider, equal, narrower and zero sizes.

## Not checked

- (Superseded by the feature check below, which ran it in a browser.) The dashboard's tests run in Node without a DOM, so the real layout (a 1200px
  div in a 400px frame) was not run in a browser: the session cannot serve a page
  (no background commands, `file:` pages are blocked). The scaling relies on CSS
  `zoom` and `getBoundingClientRect` returning the zoomed height, as Chrome,
  Safari and current Firefox do. Worth a look on the board with a wide sketch.

## Refactor review

- Reviewed the diff (`drawing-frame.ts`, `drawing-html.tsx`, the tests) and the one
  caller of `HtmlDrawing` (`drawing-node.tsx`). The scale rule is a pure function
  next to the frame's other rules, the browser-only measuring stays in the component,
  and nothing else repeats it. The resize observer cannot loop: `fit` resets and sets
  the zoom in one go, so the body's size is the same once it ends unless the content
  really changed.
- Findings: none worth a change. No standard library fits (CSS `zoom` is the platform's).
- Later: content positioned outside the body's box (absolute, sticking out below)
  still falls outside the frame's height; it did before as well.

## Result (feature check)

**Built:** a sketch on an exploration board fills its item's width; one wider than the
frame is scaled down (CSS `zoom` on its body) to fit, the frame is as tall as the scaled
sketch, and the frame's document never scrolls.

**How to try it:** open an exploration whose board has a sketch with fixed pixel widths
(here: a demo board with a 1200px-wide, a 900x700px and a narrow sketch). Each fills the
item's width, whole, with no scrollbar; resizing the item rescales it.

### Journeys

1. **A person wants to see a wide sketch on the board.** Steps: Explorations, open "One
   invoice a month for businesses", whose board got a 1200px-wide sketch (made in the demo
   project's `board.json`, as no screen draws one on demand). Happened: before my fix the
   sketch was cut off at the right edge (the "Total and VAT" box clipped, no scaling);
   after it, the sketch is zoomed to 0.37, its right edge at 449px of a 454px frame, the
   frame 94px tall (the scaled height), `body.scrollWidth == clientWidth`. No console errors.
   ![before the fix: cut off](factory/runs/issue-532-board-sketches.png)
   ![after the fix: scaled to the width](factory/runs/issue-532-board-fixed.png)
2. **A person wants a tall and wide sketch.** The 900x700 sketch: zoom 0.49, frame 356px,
   whole sketch visible, no scrollbar (same screenshot).
3. **A person wants a normal sketch to stay as drawn.** The narrow sketch: zoom 1, 430px
   wide in a 454px frame, untouched (same screenshot).
4. **A person resizes the board item.** Narrowed the frame to 250px: zoom 0.20, frame 53px;
   back to 454px: zoom 0.37, frame 94px. No loop, no console error, every `/api` request 200.

### Fixed while checking

- `drawing-html.tsx`: the builder's version measured `documentElement.scrollWidth`, but
  with `overflow:hidden` on both html and body the body clips its own overflow, so the page
  reported its own width (454) and `fitScale` always returned 1: a wide sketch was cut off,
  not scaled. It now measures `body.scrollWidth` / `body.clientWidth`.

### Not checked

- The pure-JS tests cannot show the layout; it was checked in the browser (Chrome). Safari
  and Firefox were not tried (CSS `zoom` is supported there in current versions).
- The demo sketches were put on the board by editing the demo project's file, outside the repository.

### Later

- Pre-existing, not this card: the console shows a React "button cannot be a descendant of
  button" error on every page (the Sprocket bar's "Meet Sprocket" button inside the "Ask anything" button).
