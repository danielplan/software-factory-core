# Content a product makes comes from where it makes it (card #497)

## Request

[Card #497](https://github.com/danielplan/software-factory-core/issues/497).
When a prototype shows content the product would make itself (suggested
questions, defaults, examples, lists), Doodle builds it from where the
product would really make it and settles that logic with the team instead of
typing in fixed text; the Expert asks where such content comes from and
whether it fits every business.

## What was built

- **Doodle's guide** (`packages/skills/guides/exploration-prototype.md`, the
  "As minimal as possible" bullet): the team's words go straight into the
  screen; content the product would make itself comes from the made-up
  world's data, the business's setup or its AI, never fixed text; undecided
  logic is settled on the board first (a sketch beside the screen: source,
  rule, what shows when it doesn't fit; the rule on the plan; a team
  question only if it changes what they get). The guide went from 476 to 475
  words by tightening other bullets without dropping a rule (the test keeps
  it at 476 or fewer).
- **The Expert's guide** (`packages/skills/guides/expert.md`, Product step 1):
  say back where each piece's content comes from, and ask whether it fits
  every business the product is for (one without sales, a new one with no
  data). 1,532 words, from 1,533.
- Tests in `packages/server/test/exploration-guide.test.ts`; docs line in
  `docs/reference/kobolds.md` (the page is near its size limit, so
  `features/prototypes.md`, over it, was not grown).
- The made-up world is unchanged; no migration (the guides are the core's and
  arrive with the upgrade).

## Checked

- The guide tests pass. Not checked here: the card's own check (a live
  exploration whose screen shows suggestions, with two situations).
