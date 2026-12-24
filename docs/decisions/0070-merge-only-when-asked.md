---
status: accepted
date: 2026-12-11
decision-makers: the maintainer
---

# Work goes into main only when the owner says Merge

[Knowledge base](../index.md) · [Decisions](index.md)

Changed by [decision 0113](0113-the-drawn-line-is-the-whole-logic.md): a card
merges by itself only when everything is proven, and nothing is checked or
taken back after a merge. **Merge all** was removed later: each card is merged
on its own.

## Context and Problem Statement

[Decision 0067](0067-merge-without-asking.md) made merge on green the
default, so passing work went into main without the owner looking at it. The
owner wants to decide when work goes in, but with one press: what made
Review pile up was the asking and the extra steps, not the press itself.

## Considered Options

- Merge on green by default (decision 0067).
- Wait for the owner by default; Merge and Merge all do whatever merging
  takes.

## Decision Outcome

Chosen: wait for the owner by default.

- A card that passes its checks waits in Review. The builder merges on
  green only when the team chose **Merge it at once** in Settings.
- **Merge** and **Merge all** stay as decision 0067 made them: one press
  brings main in, settles a clash and merges once every check passes,
  without asking.

### Consequences

- Good: nothing reaches main without the owner's press.
- Good: still one press per card, or one for all of Review.
- Bad: work waits in Review until the owner gets to it, and can go stale;
  Merge settles that when it is pressed.
