---
status: accepted
date: 2026-12-26
decision-makers: the maintainer
---

# Merging does not hold up the factory: checks side by side, tested once, tested together

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A card that worked took long to reach main, and every card behind it waited.
Merging took seconds; before it, all tests ran again because main had moved
(about seven minutes, one card at a time), all tests ran twice after Try it
changed something, and the parts of a check ran one after another. How does a
card reach main sooner, while only tested code ever does?

## Considered Options

- Pick only the tests a change needs, or merge first and test afterwards:
  rejected, as main could then hold code no run had passed.
- Run the parts of a check side by side, test what Try it fixed once, and
  test waiting cards together.

## Decision Outcome

Chosen: all three. This changes parts of
[decision 0115](0115-build-all-tests-try-it-merge.md) ("tests go last") and
[decision 0962](0962-merge-runs-on-the-spot.md) ("one merge at a time").

- **Side by side.** A product's `verify` is one command, or named parts
  (`{name, command, after}`) that the core runs side by side, all to the end,
  each with its own result. An unreliable test or a failure main has too
  excuses only its own part.
- **Tested once.** A card that merges by itself goes to the merge line without
  tests between Try it and it; the line brings main in, tests and merges. A
  card that waits in Review is still tested first.
- **Tested together.** Cards waiting to be merged go as one group: the newest
  main, each card in the line's order, one run of all tests, and main goes
  straight to that commit (`CodeHost.together`). Main never holds a part of a
  group. Red, the cards go one by one and no agent fixes a group.

### Consequences

- One red card costs the group one run before the cards go alone.
- A code host that cannot keep the branches' commits on main (GitHub without
  merge commits, an add-on without `together`) merges one by one.
- A grouped card is not tested against the cards after it alone: the group was
  tested as a whole, which is what main receives.
