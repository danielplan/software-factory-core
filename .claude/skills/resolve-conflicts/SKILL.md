---
name: resolve-conflicts
description: Settle a merge of main into a card's branch that clashes, keeping what both sides meant. Use when the factory merges the newest main into a branch and names files that conflict, or when the person asks to settle a merge.
---

The factory merges the newest main into a card's branch before work starts, and again right before the checks, since main moves while a card is built. When that clashes, your prompt names the files: settle them before anything else.

A file named may also carry conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) committed by an earlier merge: settle it the same way, so no marker is left.

- Keep both sides' intent: main's change and the card's change both stay.
- Numbered things (decisions, migrations) that both sides added keep main's number; the card's side moves to the next free number, and every link to it is updated. Runs are named after their card and are never renumbered.
- Lists both sides added to (a change log, an index) keep every row.
- When the clash is in a file that every card adds to or one past the size limits, settle it, then say so in the run's Later section as a candidate to split (`software-factory check-size` refuses it growing further).
- Run the tests near the files you settled.
- Then `git commit` (it finishes the merge, when one is open), and carry on with the task.
- When the two sides cannot both stay, say how they clash and ask. `STATUS: blocked`.
