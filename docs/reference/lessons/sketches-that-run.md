# Lessons: sketches that run scripts

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what goes wrong with a sketch that runs in a frame of its own, and with getting an AI to write one?

What such a sketch does is on
[its feature page](../features/interactive-sketches.md); why it runs apart is
[decision 0110](../../decisions/0110-each-question-once-and-controls-made-on-demand.md).

- **A frame apart is only drawn where the window shows it.** The hand-off's
  photograph uses a window one pixel high and takes the whole page, which
  works for a plain drawing and gave a blank one for a sketch that runs. Keep:
  a sketch that runs gets a window that holds its tallest frame, and the
  picture is cut to the page's content.
- **A sketch may run before its frame has a size,** measure 0, and get no
  `resize` event afterwards. It happened now and then, under load. Keep:
  measure again with a `ResizeObserver`.
- **A picture that is right once is not proven.** The blank part and the
  height of 0 showed only in a real browser, the second only when the test ran
  many times. Keep: read the pixels of the factory's own photograph
  (`packages/server/test/sketch-picture-browser.test.ts`), and run such a test
  many times before trusting it.
- **The real AI did not follow the words alone.** With the guide asking for
  it, it named the answer only once a control was moved, and put the whole
  screen in the box meant for the control. Keep: what a sketch must have is a
  field the tool requires (`starts`) or a refusal that says how to draw it
  ([limits belong in the tools](doodles-guide-and-tools.md)), then tried with
  the real AI.
- **The sketch's own styles win over Kobble's.** The control's box came out
  flat until Kobble's rule for it was marked `!important`.
- **A new kind of question is counted in several places.** An unsent sketch
  waited beside a second question until it counted everywhere one is looked
  for (`asks.ts` in the explorations extension: what waits on the board, what
  refuses another question, what own words settle).
- **Emulated pixel density draws a sketch half size** in Playwright's
  browser; real Chrome at double density does not. Do not chase it as a bug.

([card 877](../../../factory/runs/issue-877-ask-each-question-once.md))
