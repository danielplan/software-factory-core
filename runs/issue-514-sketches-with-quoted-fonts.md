# Sketches work when the product's font name has quote marks (card #514)

## Request

[Card #514](https://github.com/danielplan/software-factory-core/issues/514).
Every sketch in a product whose theme writes its font in quote marks
(`--font-body: "Inter Variable", sans-serif`) was refused by the board, and the
chat still said "Drew a sketch".

## What was built

- **The reader fits the board** (`explorations/product-look.ts`, `tokensIn`):
  quote marks are taken off a value (the font stays), and a token is kept only
  when core's `fitsLookToken` (`kobble/drawing.ts`, the board's own rule for a
  name and a value) accepts it. One rule, no second copy: a long value, a
  backslash or an odd name no longer sinks a whole drawing either.
- **A refused sketch reads as not drawn.** Core's `describeEvent` gives a tool
  that answered with an error a line of its own (`TOOL_FAILED`, "A tool
  failed: why"). The kept steps (`coach/kept-steps.ts`) turn the `draw` step
  before it into `draw_failed`; the page shows "Couldn't draw the sketch ·
  <title>" (`steps.json` in every language, `step-icons.ts`).

## Tests

`product-look.test.ts` (quoted fonts fit the board's schema; nothing the board
would refuse is kept), `warm-and-activity.test.ts` (a failed tool answer),
`talk-steps.test.ts` (the step becomes `draw_failed`), `i18n.test.ts`.

## Not done / limits

- Only `draw` is shown as failed; another tool's refusal stays the step it was.
  The failure is matched to the step before it, so two draws called at once
  could mark the wrong one.
- No company's change is needed, so no migration.

## Refactor review

Reviewed the whole diff against its callers: `tokensIn` (one caller,
`productLook`), `describeEvent` (every Claude Code run, through `warm.ts`),
`KeptSteps.took` (the explorer's talk) and the step words. The board's rule is
kept once, in core (`fitsLookToken`); no copy is left in the server. No change
made: nothing was duplicated, and each helper is used where it lives.

Later (optional, not needed for this card):

- A failed tool answer carries no tool name, so `KeptSteps` marks the draw step
  before it. A failing tool that is not a kept step (for example a web look-up)
  right after a successful draw would mark that draw as failed. Matching by
  the tool call's id (`tool_use_id`) would remove this; it needs the id in the
  activity line.
- Other tools Doodle uses could get failed words the same way as `draw`.
