---
status: accepted
date: 2026-12-21
decision-makers: the maintainer
---

# A card that cannot be checked goes to Review, marked not proven

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A missing way to check (a device that is not there, an app that will not
open) was to be a trade-off, never a stop. The builder carried on, but the
feature check after it stopped the card as a factory problem, with only
Retry to press.

## Considered Options

- Keep stopping such cards, and say so.
- Send them to Review, marked not proven.

## Decision Outcome

Chosen: Review, marked not proven. The check writes a
[limited check](../reference/features/feature-check.md#when-it-cannot-look). When it
ends asking for a setup anyway, or the copy's products do not start, the
factory writes that section itself. Merge on green does not merge, and Merge
asks first. ([Decision 0113](0113-the-drawn-line-is-the-whole-logic.md): no
card with anything open merges by itself.)

### Consequences

- Good, because the owner gets the work and sees what nobody tried.
- Bad, because a product that does not start at all also reaches Review; the
  checks and the yellow mark are what guard it.

## More Information

[The feature check](../reference/features/feature-check.md).
