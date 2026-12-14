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
