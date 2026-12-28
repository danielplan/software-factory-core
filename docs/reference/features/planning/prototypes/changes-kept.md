# Kept changes

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: when is a change to a prototype kept on its branch, and what keeps it from being lost?

## What it does

- **Every turn keeps every copy's changes.** The end of a turn commits and
  pushes each prototype copy that holds changes to its branch
  (`proto/X-<n>-<key>`), also a copy Doodle changed without asking for the
  prototype again (`keeping.ts`, `finishing.ts`).
  The board's prototype shows the latest kept change in its history, so a
  restart, a lost copy or a hand-off never loses a change.
- **A hand-off keeps first.** It commits and pushes what is left in the
  copies (`ExplorationPrototypes.keepAll`). When a push is refused the
  hand-off stops with a plain line saying why, and nothing is handed off.
- **No work goes with a copy.** `removeIdeaCopies` first commits and pushes
  what a copy holds that its branch on the code host does not; a copy where
  that fails stays. So a dropped exploration keeps its work too. A copy's own settings files do not count as changes
  (`Workspace.uncommitted()`).
- Explorations from before are not recovered.

The decision: [0091](../../../../decisions/0091-prototype-changes-are-kept-every-turn-and-the-card-follows.md);
since [0985](../../../../decisions/0985-explore-is-one-open-talk.md) nothing rewrites
the plan after a change: Doodle writes the plan as it talks.

## Checked

`prototype-changes-kept.test.ts` (a turn leaves a pushed commit and a version;
a hand-off keeps first and stops when it cannot; a copy with changes stays),
`copy-uncommitted.test.ts` (core).
