---
status: accepted
date: 2026-12-16
decision-makers: the maintainer
---

# A card says "every check passes" only when checks ran

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

On 16 December 2026 all of Kobble's tests were run on main: 13 of 1,991 failed,
after a day of cards that all said "every check passes". Kobble's own products
(`packages/server`, `packages/dashboard`) had no `verify` command, and the
shared packages are in no product, so no check ever ran for a card that
changed them, and the card said it did anyway.

## Considered Options

- Give each of Kobble's products its own `verify`, and run it twice when a card
  changes both.
- Let one product's `verify` cover the project, so the suite runs once, and
  name the folders it covers in `product.json`; say "no checks ran" wherever a
  card said "every check passes" and nothing checked the code.
- Only add the commands, and leave the words as they were.

## Decision Outcome

Chosen: the second.

- **`alsoChecks`** (optional, in a product's `product.json`): folders from the
  project's top whose change the product's `verify` command also checks;
  `"."` is the whole project. `checksFor` and `software-factory verify` (the
  push hook) read it. Nothing changes for a product without it.
- **The words** (`builder/no-checks.ts`): when no product with a `verify`
  command holds a changed file, ready for review, not merged by itself, merged
  on green, left for review, built again and "main brought in" say no checks
  ran, why, and what to add. With a check they say what they said before.
  Merge on green still merges: the team chose it; the card says plainly that
  nothing was checked.
- **Kobble's own check** (`scripts/verify-kobble.ts`, the server's `verify` and
  `recheck`): the type check, the lint and the tests for what the change can
  reach, everything when that cannot be told safely. Because Kobble's factory
  runs the release it pins ([decision 0097](0097-kobbles-own-factory-runs-the-release-it-pins.md)),
  `alsoChecks` and the words reach this repository with its next upgrade.

Which checks run, and the words: [which checks run](../reference/features/checks-that-ran.md).
