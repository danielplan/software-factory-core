---
status: accepted
date: 2026-12-10
decision-makers: the maintainer
---

# Merging happens without asking

Merge on green by default was taken back in
[decision 0070](0070-merge-only-when-asked.md); Merge doing whatever merging
takes still holds.
[Decision 0113](0113-the-drawn-line-is-the-whole-logic.md) sends Merge through
the checks again when main moved.

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Merge on green ([decision 0022](0022-merge-on-green.md)) was a team's
choice, off by default. On a busy day (Coval, 10 Dec) pull requests waited in
Review while other cards merged, so every one of them came to clash with
main. Resolving a clash took the owner's Resolve, then the merge on GitHub
took another step, and the builder asked how two sides go together even when
its run had failed before it tried. How much should merging need the owner?

## Considered Options

- As before: merging waits for the owner unless the team chose merge on green.
- Merge on green by default; Merge on the board does whatever merging takes.

## Decision Outcome

Chosen: merge on green by default; Merge on the board does whatever merging
takes.

- The builder merges its own pull request once every check passes, unless the
  team chose **Wait for your review**.
- **Merge** (the card panel, a clashing card, and **Merge all** at the head
  of Review) merges at once when it can. When the pull request clashes or the
  code host will not merge it as it is, the card goes back to To do with the
  merge ask: the builder walks only the runner's steps, settles the clash and
  merges once every check passes, whatever the team chose. Resolve is now
  this Merge.
- A clash left after the builder's turn gets one more go in the same
  conversation before the owner is asked; a run that failed before trying is
  a failure, not a question.

### Consequences

- Good: pull requests stop piling up in Review and going stale.
- Good: one press merges, clash or no clash.
- Bad: a factory that never chose updates to merging by itself; a team that
  wants to review first picks Wait for your review.
