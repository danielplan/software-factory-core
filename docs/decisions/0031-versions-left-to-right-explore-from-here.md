---
status: superseded by 0036, 0037
date: 2026-12-04
decision-makers: the maintainer
---

# A prototype's versions stand left to right; a change can start from an earlier one

[Knowledge base](../index.md) · [Decisions](index.md)

> How the board draws a prototype is superseded by
> [decision 0036](0036-a-prototype-is-one-lane.md): one lane, versions left
> to right, variants forking it. The history model here still holds.

## Context and Problem Statement

A prototype kept its versions as a list folded under its card
([decision 0030](0030-variants-as-boxes-versions-go-back-on-top.md)). The
team could go back to one, but could not see how the prototype had grown,
nor try a new direction from an earlier version while keeping the current
one: going back replaced it, and the next change was always made on the
newest. How does the team see the versions on the board and explore from
any of them?

## Considered Options

- Each version a board thing of its own (a new kind), laid out and linked
  like the other cards.
- The versions drawn with the prototype's card, left to right from its
  `history`, with an arrow from the version each was made on; an earlier
  version picked as where the next change starts.
- A git branch per direction explored, each a prototype of its own.

## Decision Outcome

Chosen: the versions drawn with the prototype's card, left to right, from
its history.

- The card is the current version, on the right, the only one that runs.
  Each earlier version is a small box left of it: its picture, what
  changed, the variants chosen just before it, **Explore from here** and
  **Go back**. Only the newest three are boxes; older ones fold into a
  stub that lists them, so the board stays calm.
- Each version keeps the version it was made on (`on`). An arrow leads
  into each version from that one: the one before it, or an earlier one
  the team explored from or went back to.
- **Explore from here** marks an earlier version (`startsFrom`). The next
  change Tinker starts is made on that version's code: its files become
  the copy's again as a commit on top (as going back does), its record on
  the board comes back, and the result is a new version on the right with
  its arrow from the version it started from. Until then the current
  version keeps running. Choosing a variant, another way or digging
  deeper work on the current version and drop the mark.
- The branch only moves forward: directions are drawn from `on`, not kept
  as git branches.
- Doodle and the Expert read which version is current, which one the next
  change starts from, and what each version was made on.

### Consequences

- Good, because the team sees how the prototype grew and tries a new
  direction from any version without losing the current one.
- Good, because nothing new is kept beside the history: one field on each
  version, one on the prototype, and the branch stays a plain history.
- Bad, because only the current version runs: an earlier one is a
  picture, taken on this computer, until the team goes back to it.
- Bad, because the versions cannot be moved apart from the prototype's
  card on the board.
- Bad, because Explore from here works for the next change asked of
  Tinker, not for choosing a variant or adding another way.

## More Information

Built on [decision 0030](0030-variants-as-boxes-versions-go-back-on-top.md);
see [prototypes](../reference/features/prototypes.md).
