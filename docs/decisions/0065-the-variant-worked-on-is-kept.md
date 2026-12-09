---
status: accepted
date: 2026-12-09
decision-makers: the maintainer
---

# The variant worked on is kept

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Once the team starts changing one variant of a prototype, the others are
no longer compared: they stay on the board, running, until somebody
presses **Choose this one** or tells Doodle. Nobody does, because the team
already moved on. When do the other variants go?

## Considered Options

- Only when chosen, as before.
- Doodle chooses for the team when it thinks they moved on.
- The factory keeps the variant worked on alone after a quiet while.

## Decision Outcome

Chosen: the factory keeps the variant worked on alone after a quiet
while.

- A change asked for one variant names it (Doodle's `variant` on
  `change_prototype`; Tinker is asked "On variant B only: …"). The
  prototype keeps which one (`workedOn`: the variant, whether every change
  named it, when the last was asked). A change for all of them leaves it
  as it is; one for another variant ends it.
- Every minute the factory looks at the open explorations: a prototype with
  several variants, whose changes all named the same one, with nothing
  asked for 15 minutes and Tinker not at work on it, keeps that variant as
  its baseline, as **Choose this one** does (a short Tinker run, the
  others go with their code, chosen by the factory in the usage log).
  Doodle hears why and says it in one line.
- Adding a variant, a new question, keeping one or going back starts it
  over. Going back to an earlier version brings the others back.

### Consequences

- Good: the board stops showing ideas the team left behind, without a step
  of their own.
- Good: nothing is lost: the history keeps every version.
- Bad: a variant left only to look at it once more goes after 15 minutes
  of changes on another; going back brings it back.
