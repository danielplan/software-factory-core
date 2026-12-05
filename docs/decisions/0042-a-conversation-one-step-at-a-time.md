---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# A conversation, one step at a time; Tinker says what it did

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Once the goal was agreed, Doodle's guide had it draw the picture, offer a
choice of two or three ways, make the prototypes and ask its question, all
in one answer. The team got a picture, a choice, two prototypes on their
way and a question about what counts as "soon", which would have changed
what Tinker was already building, so they did not know where their answer
would go. Then Tinker's message in the chat was only a list of files: its
last paragraph, where it had put them.

## Considered Options

- Keep one rich answer per step of the plan.
- A conversation: each answer does one thing; questions before building;
  nothing asked while Tinker builds; Tinker says what it did in plain words.

## Decision Outcome

Chosen: a conversation.

- Each answer of Doodle's does one thing: asks one question, or shows one
  thing on the board (the picture, or one choice) and asks about it, or
  hands one prototype to Tinker and says so.
- What changes what gets built is asked before it is built; the prototype
  comes once the answer is in.
- Questions go in the chat, with tap answers when they help; a choice on
  the board is for really different ways to compare, two at most.
- The answer that hands a prototype to Tinker ends without a question:
  Tinker says when it is done, and the team tries it then.
- Tinker's last words start with one or two plain sentences for the team:
  what they can now see or do, and where. Files and libraries go on a
  `For the build:` line, kept with the version for the build and never
  shown in the chat.

### Consequences

- Good, because the team always knows what an answer of theirs is for.
- Good, because Tinker's message reads as what changed on the screen.
- Bad, because the first prototype comes one or two answers later than
  before.

## More Information

[Explorations](../reference/features/explorations.md),
[Prototypes](../reference/features/prototypes.md).
