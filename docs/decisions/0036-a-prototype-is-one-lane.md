---
status: partly superseded by 0037, 0043
date: 2026-12-04
decision-makers: the maintainer
---

# A prototype is one lane on the board, like a git graph

[Knowledge base](../index.md) · [Decisions](index.md)

> What the lane draws is superseded by
> [decision 0037](0037-the-board-shows-ideas.md): ideas, not every version;
> Explore from here is gone. The lane itself still holds.

## Context and Problem Statement

A prototype was spread over several cards: a header card with its
versions, a card of its own for each variant under it
([decision 0034](0034-variants-as-cards-of-their-own.md)), and its earlier
versions in a strip on the header
([decision 0031](0031-versions-left-to-right-explore-from-here.md)). The
team found the board confusing: it was hard to see which card was the
prototype, which version ran, and where the variants came from. They want
one prototype to be one thing on the board, its versions on it, the way a
git graph shows a branch.

## Considered Options

- Keep the header card and the variants' cards, in one group frame that
  moves as one.
- One framed lane per prototype: its versions left to right, joined by
  lines, variants forking it into rows.
- One card per version, joined by arrows the layout places.

## Decision Outcome

Chosen: one framed lane per prototype.

- The lane is one board thing, framed and titled with the prototype's
  name. It moves as one and keeps where a person put it, like any card.
  The separate header card and the variants' own cards go; nothing is kept
  per variant on the board (`variantPlaces` stays readable, no longer
  written).
- Its versions run left to right, each joined by a line to the version it
  was made on. A change on the newest version of a row continues the row;
  Explore from here on an earlier version starts a new row off it; Go back
  adds that version's code as a new version on top of its row (the history
  of [decision 0030](0030-variants-as-boxes-versions-go-back-on-top.md)
  and [decision 0031](0031-versions-left-to-right-explore-from-here.md) is
  unchanged).
- Earlier versions are small frozen pictures with their number and what
  changed, with Explore from here and Go back. Only the newest version
  runs: the tip of its row is live (screen, Open, the phone's QR code).
  The tip of a row the team explored away from is a picture too.
- Variants fork the lane from the version they started at: one row each,
  each tip live with "Keep A, drop B". Picking ends the other rows, their code
  dropped as before; the lane goes on as one row showing the kept
  variant, and what was picked over what sits on the fork.
- The choice the variants answer stays a card of its own, with one arrow
  into the lane's fork, not one per variant.
- Past about five columns the oldest versions fold into an "N earlier"
  stub on the left, which lists them.
- Under the lane, a slim footer: the made-up data shown, how it runs, the
  earlier version the next change starts from, its last persona test.
- With one version and one way, the lane is its one live screen in a light
  frame, no wider than the single card it replaces.
- Doodle and the Expert read the lane in the board's words: each row's
  versions, which tip runs, where a row was explored off, and where the
  variants fork.

This supersedes decision 0034 entirely, and the parts of decisions 0030
and 0031 that put variants as boxes in one card and earlier versions in a
strip on the card. Their history model (versions, going back on top,
Explore from here) holds.

### Consequences

- Good, because one prototype is one thing on the board: placed, moved and
  pointed at as one, its story readable left to right.
- Good, because the lane draws what the history already says: no new
  record, and the same rules for the page and for the kobolds.
- Bad, because a lane with variants is as tall as its rows, and wider than
  a card once it has a few versions; folding keeps it to about five
  columns.
- Bad, because only the newest version runs: a row explored away from
  shows its tip as a picture, and going back is the way to run it again.

## More Information

[Prototypes](../reference/features/prototypes.md).
