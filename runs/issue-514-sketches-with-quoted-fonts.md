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

## Result (check-feature)

**Built:** a product theme's quoted font (`--font-body: "Inter Variable", sans-serif`)
is read with the quote marks taken off, and every token kept passes the
board's own rule (`fitsLookToken`), so a sketch is no longer refused for it.
A draw the board refuses reads "Couldn't draw the sketch · <title>" in the
chat, not "Drew a sketch".

**How to try it:** in a product whose theme quotes its font, ask Doodle for a
sketch on an exploration: it appears on the board and the step reads "Drew a
sketch". To see the failed step: a refused draw shows "Couldn't draw the
sketch" (English), "Non è riuscito a fare lo schizzo" (Italian), "Skizze nicht
gezeichnet" (German).

### Journeys

1. **A person wants to see a sketch the board refused read as not drawn.**
   Steps: open Explorations → "One invoice a month for businesses" (X-2); the
   kobold's chat holds a normal draw step and a failed one (I wrote the two
   step marks into the demo copy's `conversation.md`, because no screen can
   make them without a live Claude: **the answers were seeded, not made by
   Doodle**). Happened: the normal step reads "Drew a sketch · Storyboard",
   the failed one "Couldn't draw the sketch · Grouped list" with the kobold's
   words after it; same pen icon, same line style as the steps around it. No
   console errors, no failed requests.
   ![a drawn step and a failed step in the chat](factory/runs/issue-514-failed-step.png)
2. **A person wants the chat around it to keep working.** Steps: open the
   explorations list and X-1 (no steps in its chat). Happened: the board and
   chat show as before, no console errors.
   ![an exploration without steps](factory/runs/issue-514-exploration-x1.png)
3. **Wrong input to the reader** (tests, not clicks): a quoted font, an odd
   name, a long value, a backslash: `product-look.test.ts`; a failed tool
   answer turned into `draw_failed` through the kept steps: `talk-steps.test.ts`,
   `tool-failures.test.ts`; the words in all three languages: `i18n.test.ts`.
   All 20 tests of those four files pass. Tool answers reach the new code:
   `warm.ts` passes Claude Code's `user` events to `describeEvent`.

### Not checked

- **Doodle drawing a sketch in a product with a quoted font, live, on the
  board.** Doodle needs a live Claude session and this copy declares no
  stand-in for it, so the whole path (theme read → draw call → board accepts)
  was checked by its tests only, and the failed step by seeded chat words.
  The card's own check, "Doodle draws a sketch in X-18 at :4330", is for the
  owner to try.

### Later

- The browser console shows an error on every page of the page's dev build:
  "<button> cannot be a descendant of <button>" (the "Meet Sprocket" button
  in the sidebar); it is not from this card.

## Knowledge base

Lesson `docs/reference/lessons/sketches-and-the-products-look.md` (new, in the
lessons index); the feature page `docs/reference/features/explorations.md`
names the `draw_failed` step. Suggestion for the factory core: none, this is
the core's own code.
