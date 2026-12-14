# Ways on the board

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must a change to the ways Doodle draws side by side take care of, in the guide, the tool and the board?

- **Where the ways stand is the board's job, not Doodle's.** Doodle only
  gives each way its letter (A to D); the layout puts the unplaced ones in one
  column, as it does the variants of a prototype (`group-layout.ts`; the row of
  card 487 went with card 530). A guide line that asked
  Doodle to place them would depend on every turn going well. Keep: a rule
  about the look of the board is in the layout, with a test, and the guide
  says only what the team sees ([card 487](../../../runs/issue-487-explorations-open-up-then-narrow-down.md)).
- **A way picked stays, so every count of "the ways" must skip it.** A pick
  removes the others but keeps the picked drawing with its letter and its
  "yes". Anything that asks "which ways are there" (the layout's row, the
  hold on chat questions in `waysWaiting`) counts only ways not picked, or a
  second set of ways joins the old baseline's row and no longer waits for its
  pick. A redraw clears the "yes" (so the picked way shows **Pick this way**
  again): not changed, listed under Later in the run
  ([card 487](../../../runs/issue-487-explorations-open-up-then-narrow-down.md)).
- **Removing a state is not removing it from old boards.** The folded
  "Not picked" way left the page, but `aside` stays in the stored drawing so an
  older board still reads; the board does not draw such a way. Keep: remove
  what is written by new code, keep reading what old code wrote, and say so
  where the field is declared (`core/src/kobble/drawing.ts`).
- **The guide's word count and its pinned phrases.** The coach guide is held
  to the length it had (1,391 words) while a card replaces its lines, and its
  tests pin phrases (`exploration-guide.test.ts`): cutting a sentence that
  looked like a duplicate broke one (the hand-off line "They don't need to try a
  prototype first"). Keep: run the guide's test after each cut, and make the
  room by cutting what the tool descriptions already say.
- **Taking a limit off the tool means looking at the board too.** Card 530
  removed the tool's length refusals, but the choice card still folded an
  option's line over 90 letters (and a cell over 120) to two lines with a
  **More**, so the words the tool now accepts were clamped. The refactor step
  found it. Keep: when a limit goes, search the page for where the same
  number is used to cut or fold (`line-clamp`, `truncate`, a `MOST_…`
  constant), and say it in the card's checks
  ([card 530](../../../runs/issue-530-sketches-no-fixed-word-limits.md)).
- **Where new guide lines go when a page has no room.** The prototype guide is
  held to 480 words by its tests, the coach guide to the length it had;
  "ways are prototypes" went into the coach guide, with the caption lines
  that were cut making the room. The first-turn prompt (`opening.ts`) is a
  second place that says how Doodle opens: change it with the guide, with its
  own test. A prototype a person placed by hand keeps its variants in a row
  (`placeOfCard`); only the board's own layout stacks them
  ([card 530](../../../runs/issue-530-sketches-no-fixed-word-limits.md)).
