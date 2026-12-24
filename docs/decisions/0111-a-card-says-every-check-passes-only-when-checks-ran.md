---
status: accepted
date: 2026-12-24
decision-makers: the maintainer
---

# A card says "every check passes" only when checks ran

[Knowledge base](../index.md) · [Decisions](index.md)

Changed by [decision 0113](0113-the-drawn-line-is-the-whole-logic.md): nothing
is checked on main after a merge and no card is built again because main moved,
so the words are said by the steps that open Review and merge. A card with no
`verify` command to run still merges by itself when the feature check proved
everything.

## Context and Problem Statement

Cards said "every check passes" when nothing had checked them: the shared
packages are in no product, so a card that changed only them ran no check.
`alsoChecks` let a product's `verify` cover such folders for the push hook,
but the builder did not read it.

## Considered Options

- Give each of Kobble's products its own `verify`, and run it twice when a card
  changes both.
- Let one product's `verify` cover the shared folders it names in `alsoChecks`,
  in the builder too, and say "no checks ran" wherever a card said "every check
  passes" and nothing checked the code.
- Only name the folders, and leave the words as they were.

## Decision Outcome

Chosen: the second.

- **`alsoChecks`** (optional, in a product's `product.json`): folders from the
  project's top whose change the product's `verify` command also checks. The
  builder, merge on green and `software-factory verify` read it. Nothing
  changes for a product without it.
- **The words** (`builder/no-checks.ts`): when no product with a `verify`
  command holds a changed file, ready for review, not merged by itself, merged
  on green, left for review, built again and "main brought in" say no checks
  ran, why, and what to add. With a check they say what they said before.
  Merge on green still merges: the team chose it; the card says plainly that
  nothing was checked.

Which checks run, and the words: [which checks run](../reference/features/checks-that-ran.md).
