---
status: accepted
date: 2026-12-24
decision-makers: the maintainer
---

# The drawn line is the whole logic: merge only when everything is proven

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The builder did more than **How it builds** showed. After the last step it
merged, checked main again and could take a change back out, while the card
already said Done and another card was taken. With **Merge by itself** on, a
card merged with a list of what was not proven. How does the factory do only
what the team can see, and merge only what is proven?

## Considered Options

- Keep the check of main after a merge, and draw it as a step.
- Draw the merge as the last step: merge only when everything is proven and
  the checked branch holds the newest main, and run nothing after it.

## Decision Outcome

Chosen: the merge is the last step, and the drawing is all the builder does.

- The line ends **Open the pull request**, **Everything proven?**, **Merge**.
  A step can end a card in Review or Done; each such end is an arrow.
- **Everything proven** means the feature check proved every promise, looked
  at all of it and listed nothing as not checked. A limited or waived check,
  no check at all, or **Merge by itself** off sends the card to Review. The
  owner's **Merge** counts as the yes.
- What the builder says it did not prove is part of what the feature check
  has to answer. There is one list, the check's.
- A card is merged only while its branch holds the newest main. Otherwise it
  goes back to **Run the checks**, three times, then waits in Review. The
  owner's Merge on such a branch goes the same way.
- Nothing is checked or taken back after a merge. When another computer
  merged in between and the merged code differs from what was checked, the
  builder makes a card to look at main.
- Checks of several cards run side by side. They no longer wait for each
  other.

This changes [decision 0022](0022-merge-on-green.md) (no check or revert
after a merge), and narrows [0067](0067-merge-without-asking.md) and
[0070](0070-merge-only-when-asked.md) (what merges by itself).

### Consequences

- Good: a card in Done has no work left, and the map shows every move.
- Good: nothing merges by itself with something open.
- Bad: more cards wait in Review.
- Bad: a suite run twice at once is slower, and a test with a tight time
  limit can fail on a busy computer.

### Confirmation

`packages/server/test/flow-drawing.test.ts` walks every ending of every step
and fails on a move that is no arrow of the line, or an arrow no walk takes.
