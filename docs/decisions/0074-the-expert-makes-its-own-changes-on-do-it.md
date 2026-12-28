---
status: superseded by 1177
date: 2026-12-12
decision-makers: the maintainer
---

# The Expert makes its own changes on Do it, and labels them

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

An Expert point ended in Fix it, which handed the suggestion on: to Tinker
as a change when the point was about a prototype, otherwise to Doodle in
words posted as the team's ("Let's do what the Expert suggests"). The
Expert said what was wrong but not clearly what it would change, small
fixes to how screens look sat apart as Tidy up, and a change made this way
carried no mark of who made it and could not be taken back. The team does
not read the plan card, yet a point about the plan could only land there.

## Considered Options

- Keep the hand-off: Fix it passes the suggestion on to Tinker or Doodle.
- The Expert does it: on the team's go it makes the change itself, with
  the same board tools as Doodle, and labels what it did.

## Decision Outcome

Chosen: the Expert does it. This replaces the hand-off parts of
[0050](0050-the-expert-in-the-teams-flow.md): Fix it, passing a point to
Doodle in the team's words, naming the fix while Tinker works, and Tidy up.

- **A point says its change.** Besides the problem, a point has `change`:
  what the Expert would change on the board, in one sentence ("I'd …"), and,
  when a diagram shows it, a `preview`. A point with no concrete change is a
  remark: the team can only Leave it or ask Why?.
- **Do it** gives the Expert a turn of its own with the board's tools
  (`add_note`, `add_diagram`, `add_choice`, `change_thing`, `remove_thing`,
  `link`, `unlink`) and a change to the point's prototype through Tinker.
  It may change only what its point is about and what it adds; anything
  else is refused. It acts only after the press. When it needs input first,
  it asks under its point, which stays open.
- **Its steps are kept on the point** (`work`) and tick off in the same
  card; when it is done the chat gets one quiet line, and Doodle hears what
  changed with the team's next words, so it does not redo it. Doodle keeps
  the plan card; the Expert never shows or proposes a plan edit, because
  the team does not read the plan.
- **Everything it touched is labelled** on the board (`by: expert` and an
  `expert` label with what it did), with the thing as it was kept on the
  point. **Keep** drops the label; **Undo** puts the thing back (what it
  added goes, what it changed or took off returns). A change to a
  prototype can be kept, and is gone back through the prototype's versions.
  Once the exploration moves on, what nobody decided counts as kept.
- **Tidy up goes.** A small fix to how screens look is a normal point the
  Expert carries out.

### Consequences

- Good, because a point says what it would change, and one press makes it,
  with a mark and a way back.
- Good, because the team never has to read or edit the plan to act on the
  Expert.
- Bad, because the Expert now writes on the board: the scope check
  (`expert-work.ts`) and the labels are what keep that safe.
- Follow-up: what the team decides on the board (keeping a change, picking
  a choice) should settle the matching plan lines.

## More Information

[Doodle and the Expert](../reference/features/planning/doodle-and-expert.md).
