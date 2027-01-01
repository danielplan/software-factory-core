---
status: accepted
date: 2026-12-27
decision-makers: the maintainer
---

# Tests run where they find something, on the cores that are free

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A card took long to reach main. All tests ran 2.3 times a card, Bolt often ran
them once more while building and hit the ten minutes a command may run, and a
run used at most four cores while others were idle. How does a card get there
faster without a fault that all tests would have found?

## Considered Options

- While building, run all tests, the tests near the change, or none.
- A fixed number of tests at once, or cores shared between everything that
  tests on the computer.
- Before a merge after main moved: all tests, or only those the card's or
  main's changes reach.

## Decision Outcome

Chosen: near tests while building, shared cores, and all tests before a merge
as before.

- **Near the change.** `software-factory verify --near` runs the test files
  that import a changed file (or that the builder names), with types and lint.
  All tests come right after. "Near" is one step of importing: by everything a
  change is built into, it reaches most tests. `verify --long` runs all checks
  apart, for when a builder has a reason to.
- **Shared cores.** Each test file of Kobble's waits for one of the computer's
  permits (`~/.software-factory/cores`), so one check gets all of them and
  several get their part. There are as many as the computer has cores, with
  memory kept back. No core is kept back, although the plan asked for some:
  a full run beside another card's work had the 12 cores 95% busy (median).
  Vitest, which takes no permits, is told its part when a check starts while
  others run.
- **How many at once**, measured on a computer with 12 cores while other
  cards were being built (so the times scatter): a full run alone took 880 to
  1086 s with 4 files at once, 454 to 586 s with 9, 475 s with 12 and 592 s
  with 18. Three runs side by side took about 1685 s with 4 each and about
  2000 s with 3 each (9 permits), so the permits are the 12 cores: three
  runs get the 4 each they had before. Timed again that way they took about
  2145 s, with more going on beside them (load 40 instead of 30), so these
  side-by-side times cannot be compared.
- **Before a merge, still all tests.** The smaller run was written and played
  over the 28 recorded runs before a merge (25 to 27 December 2026) and saved
  nothing:
  - Every one of the 28 came out as a full run by its careful rules: package
    files, settings, test helpers or migrations had changed on one side.
  - Even without those rules, the tests reaching either side's changes, with
    those that read the project's files, were 69 to 86 of 100 test files.
  - Of the four red runs, three were tests that depend on timing (cards 1000,
    1053 and 1089) and one a real clash with main (card 1123), which a full run
    caught.

  So the rule of [decision 0113](0113-the-drawn-line-is-the-whole-logic.md)
  stays: only code that passed all tests with the newest main is merged. It can
  be looked at again when main's and a card's changes are small and apart, for
  example once the server's parts import each other less.

- **The merge run goes first** (card 1311). Full runs beside other cards took
  much longer than alone, and the card being merged is the one people wait
  for. While the merge line's checks run, every other run keeps a quarter of
  the permits and the next lint turn goes to the merge run. Nothing running is
  stopped, and no test or lint rule changes. Making the full run itself
  lighter was not chosen.

### Consequences

- A fault far from the change shows in All tests, not while building.
- Tools other than Node's runner and Vitest do not share the cores yet.
