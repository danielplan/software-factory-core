---
status: superseded by 0036
date: 2026-12-04
decision-makers: the maintainer
---

# Each variant is a card of its own on the board

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype's variants were boxes inside its card
([decision 0030](0030-variants-as-boxes-versions-go-back-on-top.md)): one
wide card holding two or more live screens, which could only be moved
together. The team wants each variant as a card of its own, placed and
compared like the other cards, while what belongs to the whole prototype
(its versions, the data shown, how it runs, its tests) stays together.

## Considered Options

- Each variant a board thing of its own (a new kind), kept in step with
  the prototype's variants.
- Each variant drawn as a card of its own from the prototype's variants,
  the prototype's card kept as the home of what is the whole prototype's.
- Each variant a card, and the shared parts on the first variant's card.

## Decision Outcome

Chosen: each variant drawn as a card of its own from the prototype's
variants; the prototype's card stays and keeps what is the whole
prototype's.

- A variant's card (`<prototype id>~<key>`) shows its name, how it differs,
  its own live screen at `?variant=`, Open, its own phone QR code and
  Choose this one. It is dragged on its own; where a person put it is kept
  with the prototype (`variantPlaces`, optional, so older boards read as
  before).
- Until moved, the variants' cards hang under the prototype's card, side
  by side, a gap between them; the layout places the prototype's card with
  room for them below.
- The arrow from the choice the variants answer leads into each variant's
  card.
- The prototype's card keeps its name, its current and earlier versions,
  the made-up data shown (picked once, shown on every variant's screen),
  how it runs and its last persona test. It was chosen over the first
  variant's card because choosing a variant removes the others: the shared
  parts would jump from card to card, and a variant's card would mean two
  things.
- Choosing a variant removes the other variants' cards with their code, as
  before; with one variant left, the prototype's card shows its screen
  again. With one variant only, nothing changes.

### Consequences

- Good, because each variant is placed, compared and pointed at like any
  card, and nothing keeps a second record of the variants.
- Good, because the versions, data and run state stay in one place.
- Bad, because a prototype with variants takes two rows on the board: its
  card and its variants' cards under it.
- Bad, because a moved variant's card keeps its place only while that
  variant exists: one chosen away and made again later starts where it was
  left.

## More Information

[Prototypes](../reference/features/prototypes.md).
