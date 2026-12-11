---
status: accepted
date: 2026-12-11
decision-makers: the maintainer
---

# The owner pauses a building card, and takes back a stuck one, from the board

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

With several cards building at once the computer can run out of breath,
and lowering Cards at once helps only the cards that start later. The only
way to stop one already building was to kill processes by hand, which left
the card half done with nothing written down. A card whose branch was open
in a copy outside the factory's copies sat in In progress with nothing
happening, not shown as stuck, and getting it moving again took a terminal;
closing a card found done already took GitHub.

## Considered Options

- Pause stops the card at the end of the step it is on.
- Pause ends the agent's session at once; a runner's step (a check) always
  finishes first.
- Take it back also pushes the branch from the person's copy.
- Take it back only lets go of the branch; the builder pushes it once its
  checks pass.

## Decision Outcome

Chosen: Pause ends the agent's session at once, and Take it back only lets
go of the branch.

- Pause is asked from a building card's panel. A step the runner is on (a
  check) finishes; an agent's session ends at once, and its turn commits
  what it left, as every turn does. The job ends there, so the card no
  longer counts toward Cards at once, and the card waits in In progress
  with a "held" note saying where it stopped.
- Resume is the owner's word on the card, as with Claude's usage limit, so
  any comment carries it on as well; Back to To do puts it in line again.
- A card whose branch is open by hand goes to Stuck, with the folder.
  Take it back detaches that copy at its commit only when nothing there is
  uncommitted, and moves the card to To do; its commits stay on the branch
  and reach the code host with the builder's next passing checks
  ([decision 0007](0007-push-only-passing-work.md)). A copy with changes not
  committed is never touched.
- Every stuck card can be closed: done already (completed) or not needed
  (not planned), with a line on the card saying which.

### Consequences

- Good: the machine is freed within moments, with nothing lost and the card
  saying where it stopped.
- Good: a card held by hand shows as stuck and is handed back with one
  press, without a terminal or GitHub.
- Bad: a session ended in the middle may leave a half-made change committed
  on the branch; the next session goes on from it.
- Bad: a factory that restarts while a Pause is on its way forgets it; the
  card carries on, and Pause is pressed again.
