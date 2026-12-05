---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# Doodle aligns, the Expert checks the concept: no goal or problem frame

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Doodle opened every new idea by guessing the goal behind it and writing the
problem as what goes wrong for whom; the plan card's Product part said what
it is for, for whom and what changes in their work, and the board was
anchored on a Problem card. Teams that are not made of developers think in
the idea they bring, not in goals and problems: the frame pushed their idea
into words they did not use, and the plan card described why rather than
what. The Expert, in turn, asked whether the change solves the customers'
problem and is worth it, the same frame again.

## Considered Options

- Keep the goal and the problem frame.
- Two loops: Doodle aligns with the team (gets their idea out and shapes it
  into a concept); the Expert checks whether the concept makes sense. No
  goal and no problem frame.

## Decision Outcome

Chosen: two loops, no goal or problem frame.

- **The idea in the team's words.** The board's always-present card is the
  **Idea** (labelled "Your idea" on the board, since the ideas a
  prototype compares are cards too): its title and at most one line, as
  the team said it (`name_exploration` sets it). It is a card like the others, not the
  board's anchor; nothing has to hang from it.
- **Product = the concept.** The plan card's Product part says the main
  pieces and how they work together, the rules that hold, what happens in
  which case and what is left out, one idea per line; its picture is how
  the pieces connect. The hand-off spec's Product step says the same.
- **No goal.** Doodle no longer guesses a goal or writes a Goal line.
  After about five changes to one prototype it still steps back: what moved
  since the first version, and a new direction can be parked as an
  exploration of its own.
- **The Expert checks the concept**: rules that clash, numbers that don't
  add up, cases the concept has no answer for, pieces that are more than
  this change needs. It no longer asks whether it solves the customers'
  problem or is worth it.
- **Stored as `idea`.** The exploration's `problem` and the board's
  `problem` card are now `idea`. Explorations kept before are read the new
  way (`idea-named.ts`): their words and card stay, arrows follow, and the
  next save writes them as `idea`.

### Consequences

- Good, because the board and the plan stay in the team's own words.
- Good, because the builder gets the concept, which is what it builds.
- Bad, because nobody asks why the team wants the change any more; a
  concept that holds together can still be the wrong thing to build.

## More Information

[Explorations](../reference/features/explorations.md); goes on from
[decision 0042](0042-a-conversation-one-step-at-a-time.md) and
[decision 0025](0025-one-expert-in-the-group-chat.md).
