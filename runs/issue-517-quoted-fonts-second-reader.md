# Sketches work with quoted fonts: the second reader too (card #517)

## Request

[Card #517](https://github.com/danielplan/software-factory-core/issues/517).
After #514, Kobble's own factory still refused every sketch in X-18:
`board.json does not fit … at things[1].drawing.tokens["--font-body"]`. The
tokens came from the design pages' style files (`lookTokens` in
`explorations/design-words.ts`, reading `rootVariables`), a second reader
that kept the quote marks.

## What was built

- **One gate in core** (`kobble/drawing.ts`): `drawableLookValue(name, value)`
  takes quote marks off and returns the value when `fitsLookToken` accepts it
  (else null); `drawableLook(tokens)` does it for a whole look.
- **Both readers and the last gate use it**: `tokensIn` (`product-look.ts`),
  `lookOf` in `design-words.ts` (so `lookTokens` and what Doodle is told are
  clean), and `drawnLikeTheProduct` (`talk-things.ts`), which runs every token
  through it before the drawing is saved (the look, or the tokens the drawing
  came with when the product has no look).
- `rootVariables` / `designTokens` stay faithful readers of the CSS (they keep
  the quotes; the core's test for them is unchanged): the board's rule is not
  theirs.

## Tests

`core/test/drawable-look.test.ts` (the gate), `server/test/design-words.test.ts`
(a quoted font in a design page's style file; Kobble's own dashboard theme →
look → drawing passes `drawingSchema`), `server/test/drawn-look.test.ts`
(`drawnLikeTheProduct` with quotes, `;`, `{`, `<`, backslash, long, `url(`,
a bad name → a drawing the schema takes), `product-look.test.ts` unchanged.

## Not done / limits

- Doodle drawing live in X-18 at :4330 needs a live Claude session; not tried
  here. The path from the dashboard's own theme to a schema-valid drawing is
  tested.
- No company change is needed, so no migration.

## Refactor review

Reviewed the diff against its callers: `drawableLookValue` (`tokensIn`),
`drawableLook` (`lookOf` in `design-words.ts`, `drawnLikeTheProduct`), and the
board's drawing schema. The rule is kept once, in core; no copy is left.
One small change: `design-words.ts` had its own 80-letter limit on a value,
now the same as core's rule, so it was removed (no behaviour change except a
quoted value that fits once its quote marks are off is now kept, as the card
asks). The checks near the change pass (18 tests, type check, lint).

Later (optional): `LOOK_TOKENS_MOST` in core (`drawing.ts`) is exported but
unused; `MOST_TOKENS` in `design-words.ts` says the same number (30) and
could use it.

## Result (feature check)

Checked by a second reader, in a conversation of its own.

**Owner's decision (2026-12-14):** the main flow could not be clicked through
here, and the owner chose to go on to review: they will try Doodle's sketch
live in X-18 at :4330 once this is merged and the factory has updated. The
second reader re-read the diff and re-ran the 18 tests (all pass) and found
nothing to change.

**Could not test: the main flow (Doodle draws a sketch in a product whose
fonts are quoted, and it shows on the board).** Doodle's draw tool is
reached only through a Claude session the server starts for the talk, with a
secret token only that session holds (`talks.ts`, `board-tools.ts`). The
copy's demo product has no stand-in for Doodle's answer (the only stand-in,
`KOBBLE_STAND_IN_BOARD`, is for the Factory board's paused cards), and no
Claude key reaches this copy. I did not look for a way around that.

What I did check:

- The tests near the change: 18 of 18 pass (`drawable-look`, `design-words`,
  `drawn-look`, `product-look`). They cover both readers, the last gate
  (`drawnLikeTheProduct`) and Kobble's own dashboard theme → look → a drawing
  the board's schema takes.
- The diff against the card: one gate in core (`drawableLookValue`,
  `drawableLook`) used by `tokensIn`, `lookOf` and `drawnLikeTheProduct`; no
  second copy of the rule is left. It matches the card's plan.
- The screens around it, in the running copy: Home and an exploration
  (X-1) open and show the board, Doodle's panel and the chat. No failed
  requests (all `/api` calls 200).
  ![an exploration open](factory/runs/issue-517-exploration-open.png)

Console: one error on every page load, a hydration warning
("`<button>` cannot be a descendant of `<button>`" in the Sprocket bar's
`SprocketAsk`). It is not from this change (nothing in the diff touches the
page).

What would make it testable: a stand-in the server declares for Doodle's
tools (a scripted answer that calls the draw tool with a quoted font), or
the owner trying it live in X-18 at :4330.

## Refactor

Reviewed the diff against the card and its callers: core's `drawableLookValue`
and `drawableLook` (`kobble/drawing.ts`), their three users (`tokensIn`,
`lookOf`, `drawnLikeTheProduct`) and the tests. The rule lives once, next to
the schema it mirrors; the readers hold no copy. No change made: nothing
worth a refactor.

Checks: the 18 tests near the change pass; typecheck and duplicates pass.
Two checks fail on main as well, untouched by this card: lint's `max-lines`
on `packages/core/src/index.ts` (304 of 300) and knip's unused type
`RunState` in `packages/server/src/prototypes/mode.ts`.

Later: both of those, each a small card of its own.

## Knowledge base

The lesson `docs/reference/lessons/sketches-and-the-products-look.md` now says
that every reader of a product's look, and `drawnLikeTheProduct` as the last
gate, go through core's one rule, and that a test of one reader is not a test
of the rule. Nothing else to add: why Doodle's draw tool could not be tried in
a copy is already in `docs/reference/lessons/trying-kobble-in-a-copy.md`.
