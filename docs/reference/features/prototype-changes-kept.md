# Kept changes

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: when is a change to a prototype kept on its branch, and how does the plan card follow what the team changed?

## What it does

- **Every turn keeps every copy's changes.** The end of a turn commits and
  pushes each prototype copy that holds changes to its branch
  (`proto/X-<n>-<key>`), also a copy Doodle changed without asking for the
  prototype again, or one the Expert changed (`keeping.ts`, `finishing.ts`).
  The board's prototype shows the latest kept change in its history, so a
  restart, a lost copy or a hand-off never loses a change.
- **A hand-off keeps first.** It commits and pushes what is left in the
  copies (`ExplorationPrototypes.keepAll`). When a push is refused the
  hand-off stops with a plain line saying why, and nothing is handed off.
- **No work goes with a copy.** `removeIdeaCopies` first commits and pushes
  what a copy holds that its branch on the code host does not; a copy where
  that fails stays. So a dropped exploration keeps its work too. A copy's own settings files do not count as changes
  (`Workspace.uncommitted()`).
- **The card follows.** A turn that kept prototype changes, when Doodle did
  not write the card in the turn, has the card written again from the
  conversation and the prototype as it is now (`followsTurn` in
  `card-update.ts`, guide `card-update.md`): what the person now sees, in the
  product's words, with decisions said only in the chat as lines too.
- **Every hand-off rewrites the card**, after keeping and before the
  hand-off text is written, every time and not only when something looks
  stale (`broughtUpToDate` in `hand-off-now.ts`). A card that cannot be
  written stops the hand-off.
- Explorations from before are not recovered.

The decision: [0091](../../decisions/0091-prototype-changes-are-kept-every-turn-and-the-card-follows.md).

## Checked

`prototype-changes-kept.test.ts` (a turn leaves a pushed commit and a version;
a hand-off keeps first and stops when it cannot; a copy with changes stays),
`card-update.test.ts` and `card-follows-prototype.test.ts` (the card is
rewritten at every hand-off and after a turn that changed the prototype),
`copy-uncommitted.test.ts` (core). Not checked: a real Claude writing the
card; the tests answer with a stand-in.
