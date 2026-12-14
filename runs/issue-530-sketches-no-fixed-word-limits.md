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

## Result

Tried in the browser on a made-up board (three sketch ways with long labels, a
word with no spaces, an inline SVG icon, a long `data-choices` answer, no
caption). The ways stand under each other in one column; every long text wraps
whole, the long answers wrap inside their tap, nothing ends in "…".

![the three ways stacked in one column, beside the rest of the board](factory/runs/issue-530-ways-stacked.png)

![one way with long text, an inline icon and long answers, wrapped, no caption](factory/runs/issue-530-way-long-text.png)

Tests: sketch safety and long words (`explorations-drawings`, `drawing-ways`),
question box and choices (`exploration-ask`, `doodle-tools`,
`choice-option-names`), no caption and old boards (`drawing-ways`), guide and
first-turn prompt (`exploration-guide`), one column (`group-layout`). Type check,
lint on the changed files and the 279 dashboard tests pass. Not checked: a real
Doodle turn (no key here): that it follows the new guide is for the first real
explorations to show; the stacking of variants of a prototype is tested in the
layout, not seen with a live prototype.

## Later

- Variants of a hand-placed prototype could stack too (needs the cards' heights
  where `movedTo` computes the drop).

## Refactor

Reviewed the diff against its callers (draw tool, asks, choice words, the
board's cards and layout). One gap against the card: the choice card still
folded an option's line over 90 letters (and a table cell over 120) to two
lines with a **More** (`MoreText`), so a long way's line was clamped. Removed
`more-text.tsx`, `folded`, `MOST_DIFFERENCE`/`MOST_CELL` and the two `more` /
`less` words in the three languages; the card now wraps those words whole.
Also: the choice tool's line advice no longer says a limit, and the feature
page for explorations drops the old 60/90-letter wording. No new behaviour
beyond the card.
