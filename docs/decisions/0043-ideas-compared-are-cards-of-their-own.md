---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# Ideas compared are cards of their own, in one group

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Two ideas compared were drawn inside one prototype card: one lane forking
into two rows, each with its own buttons. On the board it read as one thing
with two screens, not as "this or that". Labels and boxes added inside the
card made it busier, not clearer.

## Considered Options

- Keep one card and mark the two ideas inside it (a divider, an "or").
- One card per idea, the cards together in one group; the choice as before.

## Decision Outcome

Chosen: one card per idea.

- While a prototype's lane forks into two or more ideas, the board draws
  each idea as a card of its own (id `<prototype>~<idea>`), titled with the
  idea's name, running its idea, with **Choose this one** and Open/phone
  under it.
- The cards sit together in one group: the prototype's topic, or its name
  when it has none.
- The first card carries the path the team came from (and the stub of
  folded ideas); the others show only their idea.
- The choice the ideas answer stays as it was; one arrow from it meets the
  first card.
- The data does not change: the prototype is still one thing. Moving a
  card moves the prototype, picking a card picks it, and keeping an idea
  turns the cards back into one lane.

This partly supersedes
[0036](0036-a-prototype-is-one-lane.md) and
[0037](0037-the-board-shows-ideas.md): ideas compared are no longer rows of
one lane.

### Consequences

- Good, because two ideas read as two things to choose between.
- Good, because the group says they answer the same question.
- Bad, because the path behind the ideas sits only on the first card.

## More Information

[Prototypes](../reference/features/prototypes.md).
