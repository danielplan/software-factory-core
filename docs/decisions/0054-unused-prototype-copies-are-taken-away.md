---
status: accepted
date: 2026-12-07
decision-makers: the maintainer
---

# Unused prototype copies are taken away

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Every prototype has its own copy of the code beside the project
(`<project>-prototypes/`), a gigabyte or more with its installed packages.
Hand off and Drop take an exploration's copies away, but explorations are
often neither: they stay open for weeks, or are left. A card's copy from
`software-factory prototype #7` was never taken away, and the builder's
sweep left every copy in the prototypes' folder alone. On one computer
with a few factories, about 10 GB of copies had piled up, most of them not
opened for weeks.

## Considered Options

- Leave it to the team: they remove copies by hand.
- A clock: look once a day.
- Look when it matters: when the factory starts and before a prototype is
  made or opened (when space is about to be taken), with a card's copy
  also going when its pull request is merged, and sooner when the disk is
  nearly full.

## Decision Outcome

Chosen: look when it matters. The upkeep (`prototypes/upkeep.ts`) runs
when the factory starts and before a prototype is made or opened, at most
once an hour, every five minutes while the disk has less than 10 GB free.

- A handed-off or dropped exploration's copies all go, as Hand off and
  Drop take them, for the ones left from before or while the factory was
  closed.
- Any other copy goes once nobody used it for a while: a setting of each
  computer (Settings › Prototypes, "Take away an unused prototype's copy
  after", 14 days; 0 keeps them). While the disk is nearly full, one
  unused for an hour goes.
- A copy goes only when nothing can be lost: no changes (no new files
  either), no program running in it, the factory not making or running
  it, not locked. Its branch stays, here and on origin.
- The builder's sweep also takes a card's copy
  (`<project>-prototypes/issue-<n>`) once its pull request is merged.

### Consequences

- Good: copies no longer pile up; the disk is freed before it runs out.
- Good: nothing unsaved is lost, and every copy can be made again from its
  branch.
- Bad: a prototype opened again after weeks takes longer to start the
  first time (its copy is made and its packages installed again).
- What was taken away is said on the server's log, not on the board.
