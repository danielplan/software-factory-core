---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# The answer to a goal question is the goal

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Doodle asks about the goal first
([decision 0026](0026-doodle-asks-the-goal-the-expert-punches-holes.md)),
often with tap answers. Once the person tapped one, Doodle wrote it on the
Goal card and then asked "is this right?" with Yes, that's right and Change
it ([decision 0029](0029-quick-questions-in-the-chat.md)). The person had
just said it: confirming their own answer is a step that adds nothing.

## Considered Options

- Keep the confirm.
- The answer is the goal: written on the Goal card as agreed at once.

## Decision Outcome

Chosen: the answer is the goal. Doodle writes the person's answer, tapped or
in their own words, on the Goal card with `agreed`, says in one line what it
wrote and goes on. It never sends a confirm for the goal. The person changes
the goal on its card whenever they want. A confirm with `goal: true` from an
older conversation still agrees the goal.

### Consequences

- Good, because the goal takes one answer instead of two.
- Bad, because a goal Doodle shortened badly is agreed until someone
  changes it on the card; Doodle keeps their words and says what it wrote.

## More Information

[Explorations](../reference/features/explorations.md).
