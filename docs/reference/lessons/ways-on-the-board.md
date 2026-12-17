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
- **A pick nobody taps blocks everything.** Ways stay "waiting" until the
  team taps **Pick this way**, and the team often works on in the prototype
  instead: every quick question was refused for the rest of the chat, and
  hand-off asked for the tap too (card 625, a real chat). Keep: a pick the team
  worked past is settled by Doodle (`pick_way`, said in one line); only a real
  open choice is asked. A refusal Doodle reads names the way out (the `ask`
  refusal for waiting ways says "settle it yourself with `pick_way`"), or it
  repeats itself, as it did four times. The coach guide was over its size limit, so the
  Expert and the hand-off moved into `exploration-handoff.md` (read every turn
  by `doodleGuides`) to make room; a refused tool call is dropped from the
  steps shown (`kept-steps.ts`), as a failed sketch is marked; the guide's
  new rules are pinned in `exploration-guide-chat.test.ts`, since the old
  guide test file was near its size limit
  ([card 625](../../../runs/issue-625-doodle-reasons-first.md)).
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
  that were cut making the room (card 563 later made the ways sketches again,
  see below). The first-turn prompt (`opening.ts`) is a
  second place that says how Doodle opens: change it with the guide, with its
  own test. A prototype a person placed by hand keeps its variants in a row
  (`placeOfCard`); only the board's own layout stacks them
  ([card 530](../../../runs/issue-530-sketches-no-fixed-word-limits.md)).
- **The way to open is a rule in four places, not one.** Card 563 made the
  ways sketches first and a prototype only after a pick or on request
  ([decision 0088](../../decisions/0088-doodle-explores-with-sketches-first.md)).
  The rule lives in the coach guide, the first-turn prompt (`opening.ts`), the
  `draw` description and the `prototype` description, and the guide's tests pin
  the old phrases ("Always propose prototypes", "as prototypes, never only
  sketches"): change all four together and the tests with them, or Doodle gets
  two opposite orders. The coach guide could not grow (1,381 words), so the
  new paragraph was made by shortening the "Show it, visually" one. The
  card's text said "no new tests", but the old assertions had to be rewritten.
  Not changed: `skills/use-factory/SKILL.md` (then called `kobble`) still tells an outside chat to try ways
  "side by side as prototypes".
- **A pick removes every other way, so a second set of ways needs its own
  flag.** `pick-way` took off all drawings with a `way`, so technical ways
  beside product ways would have deleted each other, and a second round of ways
  would have taken off the baseline picked before it. A way may now be
  `technical`, and a pick (`wayPicked`) and the wait for a pick (`waysWaiting`,
  which refuses a chat question) work on one set at a time. Keep: a new kind of
  way is a flag on the same drawing, never a second tool, and the pick, the
  waiting rule and the words Doodle reads change together. A guide sentence
  that says what Doodle may do (open technical ways beside product ways) is
  checked against the code that does it first. The tries themselves are only
  a rule in `exploration-technical-ways.md` (a copy of the material, writes in
  the copy only): nothing in code fences Doodle's Bash from the live data
  ([card 621](../../../factory/runs/issue-621-technical-ways.md),
  [decision 0094](../../decisions/0094-explorations-open-up-technical-ways-and-try-them.md)).
