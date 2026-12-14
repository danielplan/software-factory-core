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

- The dashboard's tests run in Node without a DOM, so the real layout (a 1200px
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
