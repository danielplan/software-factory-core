---
status: accepted
date: 2026-12-23
decision-makers: the maintainer
---

# Folders go when their card or exploration is done, never with work still needed

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A disk filled up again. A card's folder went when the card left building, but
not what Kobble made beside it (demos with their own copies, data, ports, the
check of main in the temporary folder), and a paused or stuck card kept its
packages for good. Which folders go, when, and how is work never lost?

## Considered Options

- Take folders away by age or when the disk is full.
- Take them away by what they belong to: a card, an exploration or one run.
  While it is open, its work is needed.

## Decision Outcome

Chosen: the second. Age and a full disk never remove work still needed; they
only take what can be made again.

- **A card's folder goes with everything beside it** (`card-7-…`,
  `card-7.…`, never `card-70`), by one function (`builder/card-folders.ts`),
  which stops the programs in them first and removes the check of main made
  for that copy.
- **Only once Kobble has seen the code host again.** What a folder holds that
  the code host does not is saved there first. When it cannot be, nothing is
  deleted and Kobble says once which folder it kept and why.
- **A card in progress, paused or stuck keeps its folder.** After a day
  unused it gives back its installed packages and build output, only where
  git ignores them, and never while a program runs in it or beside it. This
  takes up [decision 0099](0099-build-copies-share-packages-and-empty-themselves-when-idle.md)
  again for [decision 0108](0108-one-card-one-owner-one-folder.md)'s folders.
- **A card in To do or Review** loses its folder once all is on the code
  host; its `card-7-data` stays until the card is merged or closed, as git
  ignores it.
- **A merged or closed card** loses everything, its prototype's folder
  (`software-factory prototype #7`) too, also what was left after a crash.
  The hub does the same for a closed project
  ([decision 0100](0100-the-hub-keeps-the-disk-from-filling-up.md)), only
  when the board says the card is finished.
- **A dropped or handed-off exploration's copy** has its changes committed
  and pushed to its branch before it goes; one that cannot be stays. An open
  exploration's unused copy goes only when its commits are on the code host.

The upgrade's `kobble-upgrade` and Sieve's `tryout` stay: one of each per
project, reused.

### Consequences

- Good, because what a card or an exploration made is gone when it is done.
- Good, because removing is checked against the code host as it is now.
- Bad, because a card whose folder cannot be saved stays until someone looks.
- Bad, because ignored files (a local database) still go with the folder.
- Nothing for a company to do: no setting, file or command changes.
