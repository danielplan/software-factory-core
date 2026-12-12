---
status: accepted
date: 2026-12-12
decision-makers: the maintainer
---

# The builder's status lives in one comment on the card, edited in place

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A card in Building showed only the account that took it. The step it was in
lived only on the computer that builds it, and a computer that went away
left its card in Building for ever. The owner wants to see on every computer
what the builder does on each card, whether it is stuck, paused or waiting,
and where it is built.

## Considered Options

- Keep the status in the card's text, next to the agreed plan.
- Keep it in a comment the builder adds at each step.
- Keep it in one comment, edited in place.
- Keep it on a server every computer reads.

## Decision Outcome

Chosen: one comment per card, edited in place.

- The card's text is the owner's words and the plan; a comment can be
  rewritten without touching them.
- A new comment per step would fill the card's conversation and the
  tracker's allowance. One comment is written when the step changes and
  again every 10 minutes while the builder works (a sign of life): a few
  writes an hour per card, on an allowance shared by several factories.
- Every factory already reads each card's thread on the board read, so
  showing the status costs no extra read, but for a card in Building built
  on another computer, which is read again each time because an edited
  comment may not change the card's change time.
- A card built elsewhere with no sign for 30 minutes shows "No sign": its
  computer may be off. Taking such a card over is not part of this.
- The comment is none of the factory's notes: the rules of the thread and
  the card's page never see it, and each factory shows the status of the
  factory that took the card, found by the name hidden in the comment.

### Consequences

- Good: the same sign on every computer, from the card alone.
- Good: no new server, and an older factory that writes no status still
  shows a card (its start counts as the last sign).
- Bad: a tracker that cannot edit comments shows no step for cards built
  elsewhere (`keepComment` is optional on the cards).
- Bad: a card built elsewhere is read in full on every board read.
