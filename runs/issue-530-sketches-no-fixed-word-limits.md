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

## Check

Checked once in the running copy (Kobble's page and demo server, made-up data;
no key, so no live Doodle turn: its answers were not tried).

### Journeys

1. **A person wants to see the ways of an exploration under each other.**
   Steps: Explorations, open X-1 (two prototypes). Happened: Prototype A and B
   stand in one column, B under A, each with its Situation chips; no console
   errors, no failed requests.
   ![prototypes stacked](factory/runs/issue-530-check-x1.png)
2. **A person wants to read a sketch with long words.** Steps: on X-2 (a made-up
   board with three sketch ways: very long bold line, a word of 130 letters
   with no spaces, an inline SVG clock icon, an open spot with a long name and a
   long answer). Happened: ways A, B, C stack in one column; every text wraps
   whole, nothing ends in "…", the icon shows, no caption under any sketch.
   ![long text in sketches](factory/runs/issue-530-check-long.png)
3. **A person wants to tap a long answer of an open spot.** Steps: tap
   "Morning, before the shop opens and the first customers arrive". Happened:
   the tap showed as chosen but the server answered 409 "That is not something
   the board does": `partActSchema` in `person-acts.ts` still refused an
   answer over 40 letters. Fixed while checking (below).
4. **A person wants to pick one way.** Steps: "Pick this way" on way B.
   Happened: 200, B shows "Picked", the others are gone, "I pick way B: …" is
   said to Doodle.
   ![way B picked](factory/runs/issue-530-check-picked.png)
5. **A person wants to read a choice with long words.** Steps: X-2's choice
   with a 190-letter way name, a 400-letter line and a long question. Happened:
   everything wraps whole in the card, no "…" and no More button.
   ![long choice](factory/runs/issue-530-check-long-choice.png)

### Fixed while checking

- `person-acts.ts`: an open-spot answer a person taps was still refused over
  40 letters, so a long `data-choices` answer drawn in a sketch could not be
  tapped. The length rule is gone (the answer still has to be one the sketch
  offers). Test added in `drawing-ways.test.ts`; the server tests for drawings,
  ask, choices and the guide pass (40 tests). The running demo server was
  started before the fix, so journey 3 was not re-clicked in the browser: the
  new test covers the same request.

### Not checked

- A live Doodle turn (no key): that a first answer yields prototype variants in
  one column was checked on a seeded board (X-1), not produced live.
- Safety refusals (script, handler, frame, linked icon) through the tests only
  (`explorations-drawings`, `drawing-ways`), not drawn live.

### Later

- The tap shows as chosen at once even when the server refuses it (409 shows an
  error banner, the tap stays marked). Not new to this card.

## What this run taught

Written in `docs/reference/lessons/`: `ways-on-the-board.md` (a limit taken off
the tool must also come off the board's folding; where new guide lines go),
`size-limits.md` (a refused commit hidden by cut output), and
`trying-kobble-in-a-copy.md` (the demo project started by hand on an own port).
