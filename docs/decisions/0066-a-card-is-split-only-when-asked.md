---
status: accepted
date: 2026-12-10
decision-makers: the maintainer
---

# A card is split only when asked

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Over the team's limit for one card, Doodle wrote parts on the plan card
and recommended splitting it at the hand-off. Teams said yes, and the board
filled with part cards that wait for each other: too many small cards to
follow, merge and review. Who decides that a card is split?

## Considered Options

- Doodle splits whatever is over the limit, as before.
- A higher limit only (raised from 60 to 120 minutes).
- One card by default; split only when the team asks after the exploration.

## Decision Outcome

Chosen: one card by default; split only when the team asks.

- Doodle gives the estimate as before, but no parts, and never offers or
  recommends splitting, also over the limit.
- Kept for later, Doodle asks only: Build now as one card, or Keep
  exploring to make it smaller.
- When the team asks to split it, Doodle gives the parts (`estimate_card`)
  and hands it off with `split`; the spec writer writes parts only when
  told the team asked. **Split into N cards** shows only then.

### Consequences

- Good: fewer cards on the board; one pull request per idea.
- Good: splitting stays possible, on the team's word.
- Bad: long cards are built in one go, so a builder may run longer.
