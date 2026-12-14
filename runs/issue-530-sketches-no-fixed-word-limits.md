# Sketches: no fixed word limits, ways stacked under each other (card #530)

## Request

[Card #530](https://github.com/danielplan/software-factory-core/issues/530):
Doodle's sketches and question box are never refused for length (only safety
and structure stay), the `caption` field goes away, the ways and the variants of
a prototype are stacked in one column, and Doodle proposes prototypes (variants)
as the ways, with sketches kept for logic and flows. Decision:
[0084](../docs/decisions/0084-sketches-have-no-word-limits-and-ways-are-prototypes.md).

## Plan and checks

- Sketch safety only: `drawing-html.ts` keeps the script, handler, frame and
  network refusals; label, total, open-spot and `data-choices` limits are gone.
  Check: `explorations-drawings.test.ts`, `drawing-ways.test.ts`.
- Icons: plain inline SVG passes; an icon from an address, `<use href>` to an
  address, an icon font (`@font-face` with `url(https://…)`) is refused. Check: the
  same test.
- Question box and choices: no length refusals (`asks.ts`, `ask-tool.ts`,
  `board-things.ts`, `option-words.ts`); structure stays. Check:
  `exploration-ask.test.ts`, `doodle-tools.test.ts`, `choice-option-names.test.ts`.
- Caption removed: tool, board, words Doodle reads, guide; old boards still open.
  Check: `drawing-ways.test.ts`.
- Board: long words wrap (frame, spot answers, chat taps), one column for ways
  and variants. Check: `group-layout.test.ts` and the browser (screenshots).
- Guide and first answer: ways are prototype variants, sketches for logic.
  Check: `exploration-guide.test.ts`.

## Decisions I made

- The size cap stays, as a bound on what the board keeps, raised from 12,000 to
  60,000 letters (room for inline icons and long words); it counts nothing
  said.
- `data-choices` has no count rule either (the card says "count/length").
- `way` stays on the `draw` tool for logic ways; screen ways are prototype
  variants in the guide and the first-turn prompt (`opening.ts`).
- `caption` stays in the stored record as an optional field from older boards
  (like `aside`), so a board with one still opens; nothing writes or shows it.
- A prototype a person placed by hand keeps its variants in a row from where it
  was put (`placeOfCard`): it is the person's placement. Later, if wanted.
- The prototype guide had no room (its test caps it at 480 words), so the
  "ways are prototypes" lines are in the coach guide, which got shorter overall.

## Later

- Variants of a hand-placed prototype could stack too (needs the cards' heights
  where `movedTo` computes the drop).
