---
status: accepted
date: 2026-12-16
decision-makers: the maintainer
---

# The hub keeps the disk from filling up

[Knowledge base](../index.md) · [Decisions](index.md)

> Build copies are no longer emptied: since
> [decision 0108](0108-one-card-one-owner-one-folder.md) a card's copy goes
> when the card leaves building.
> [decision 0114](0114-folders-go-when-their-card-is-done.md) has the hub look
> after closed projects' card folders again.

## Context and Problem Statement

A disk was down to 2.9 GB while about 24 GB of one project's prototype copies
were left. The rules for taking copies away were right (unused for 14 days,
after an hour when less than 10 GB is free), but they ran only inside a
project's own factory: when its factory was closed, nothing looked, and
nothing looked at the free space before a copy was made or packages
installed. How does Kobble keep a computer's disk from filling up, whether or
not a project's factory is open?

## Considered Options

- Keep tidying in each factory, and ask people to leave factories open.
- A process of its own that only tidies.
- The hub, which already runs for every project on the computer, tidies the
  projects' copies, and what makes a copy looks at the room first.

## Decision Outcome

Chosen: the third.

- **The hub tidies every project it knows** (`app/hub/tidy-projects.ts`): the
  prototypes' upkeep and the emptying of build copies that no card used for
  a day ([decision 0099](0099-build-copies-share-packages-and-empty-themselves-when-idle.md)),
  as it starts and about once an hour, every five minutes while a disk has
  less than 10 GB free (then an hour unused is enough). It takes the
  project's own settings (the days an unused prototype's copy stays, 0 for
  never) from its folder, and every rule about what may go stays: never
  unsaved work, never a running or locked copy. Nothing outside the
  projects' copies: no caches, downloads or Docker.
- **Its projects** are the hub's list and the projects whose factory ran on
  this computer: a factory notes its project's folder in `factories.json`
  under `~/.software-factory` (`known-folders.ts`). The list is read for
  tidying only; being in it does not show a project in the hub. A folder
  that is gone is skipped.
- **A project whose own factory runs is left to that factory**, found by the
  file its factory keeps while it runs, so two never tidy the same copies.
  A closed factory has no board to read, so a build copy is held by no card
  (only its time, its unsaved work and the programs in it count); its
  packages come back by themselves with the next card.
- **One place says how much room is enough** (`disk-room.ts`, 10 GB), read by
  the builder, the prototypes, the upgrade's copy and the upkeeps. Before a
  card is taken, a prototype's copy is made or the upgrade's copy is made,
  with less than that free, the project's copies are tidied first.
- **Still too little room: wait, in words.** A card waits as a pause with the
  reason `disk-full` ([stuck and paused cards](../reference/features/stuck-and-paused-cards.md)):
  in To do when it was not taken yet, not stuck, with how much is free on the
  card (once, not every ten minutes), and every card waits with it, until
  there is room. A prototype's copy that cannot be made says the same in its
  exploration; the upgrade says it in its error.

### Consequences

- Good, because a closed factory no longer leaves its copies for months, and
  a full disk stops new copies before it breaks the computer.
- Good, because a card waiting for room needs nobody: it starts by itself.
- Bad, because the hub's tidying of a closed project does not sweep the
  copies of merged pull requests (that needs the code host, which the
  project's factory has); they go with the next sweep of the factory.
- Nothing for a company to do: no setting, file or command changes.
