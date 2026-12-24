# Room on the disk

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Projects](projects.md)

**Type:** Reference · Answers: how does Kobble keep the computer's disk from filling up, and what does a card or a prototype do when there is too little room?

## What it does

A copy of a project's code with its installed packages takes a gigabyte or
more, and a full disk breaks the whole computer. Two things keep it from
that ([decision 0100](../../decisions/0100-the-hub-keeps-the-disk-from-filling-up.md)):
the hub tidies the copies of every project it knows, also while that
project's factory is closed, and nothing makes a copy, or runs a card's
checks, before the disk has room.

## The hub tidies every project

`ProjectsTidying` (`app/hub/tidy-projects.ts`) starts with the hub and looks
at every project once an hour, every five minutes while a disk has less than
10 GB free. For each project it does what the factory does:

- the prototypes' upkeep ([prototypes](prototypes.md)): a finished
  exploration's copies go, any other copy once it was unused for the days in
  Settings › Prototypes (14 unless set; 0 never), or after an hour unused
  while the disk is nearly full.

The builder's copies go by themselves once their card leaves building ([the
builder's working copies](build-copies.md)).

What may go is as before: never a copy with unsaved work (no new files
either), a running or a locked one. Nothing outside the projects' copies is
touched: no caches, downloads or Docker.

**Which projects:** the hub's list, and the projects whose factory ran on
this computer. A factory notes its project's folder in `factories.json` under
`~/.software-factory` when it starts (`known-folders.ts`); the hub reads that
list for tidying only, and being in it does not show a project in the hub. A
folder that is gone is skipped. A project whose own factory runs (the file
`factory/settings/running.json` names a process that is alive) is left to
that factory, so two never tidy the same copies.

## Room first

`disk-room.ts` says how much is enough, 10 GB, for everyone: the builder, the
prototypes, the upgrade's copy and the upkeeps. Before a copy is made, the free
space is looked at (`shortOfRoom`); below the limit the project's copies are
tidied first (the sweep of merged copies,
prototype copies unused for an hour), then looked at again.

- **A card** (`BuildLine.take`, once the job starts, before the card is
  taken): still too little room, and the card waits as a pause with the reason
  `disk-full` (`builder/disk-pause.ts`). It stays in To do, is not stuck,
  and says on the card, in plain words, how much is free and that it carries
  on by itself; the note is written once, not again each time the factory
  looks (every ten minutes). Every card waits with it: the builder's health
  line (what Sprocket reads) says "Paused until 17:45: there is not enough room
  on the disk (2.9 GB is free)", and on the Factory page a card in progress
  shows "Paused: There is not enough room on the disk"; a card in To do shows
  "Paused, it carries on by itself", the words with how much is free being the
  note on the card itself. Once there is room it starts by itself. A card
  already in progress that goes on after a restart waits the same way.
- **A prototype's copy** (`prototypes/workspace.ts`): not made, and the
  prototype says "The copy of card #7 could not be made: there is not enough
  room on the disk: 2.9 GB is free, and Kobble needs 10.0 GB …"; opening it
  again once there is room makes it.
- **The upgrade's copy** (`updates/upgrade-room.ts`): the same words, as the
  upgrade's error; it is tried again later.

## While a card is built

The disk can fill after a card is taken. The builder looks again, tidying first
as above (`withRoom` and `waitForRoom` in `builder/disk-pause.ts`):

- **Before the checks**, also on the round after a fix: still too little room,
  and the card waits as above, keeping its work. It goes on at the checks, not
  at Implement.
- **When a check fails and the disk is below 10 GB by then**, the failure does
  not count and no agent is asked to fix it. The checks run again at once when
  tidying made room, else after the wait. After two such reruns in one job the
  result counts.
- **The check on main** ([main check](factory-checks.md)) waits the same way,
  and what it found on a full disk is not kept.
- **Before merging** (merge on green) the card waits; once there is room it
  merges, without building again.
- **The check of main after the merge**: the card is merged by then, so the job
  itself waits, says so once on the card (a `waiting-room` note, so the
  card's history does not count it as a session), and checks main again. A
  change is never taken back out for a failure on a full disk.

## What was checked

`disk-wait-checks.test.ts` and `main-fails.test.ts` (the points above, with a
pretend disk). Also
`disk-room.test.ts`, `disk-wait.test.ts` (a card with too little room waits
in To do, once; the copies are tidied first), `tidy-projects.test.ts`,
`hub-tidying.test.ts` (a closed project tidied, one with its factory running
left alone, a noted folder, "never remove") and `upgrade-room.test.ts` in
`packages/server/test`. Not seen: a real disk filling up.

The tests never read this computer's free space: `scripts/test-setup.mjs`
gives its own figure in `KOBBLE_FREE_BYTES`, which `disk-room.ts` takes.

## Open

- A closed project's merged pull requests' copies are not swept by the hub
  (that needs the code host); they go with the next sweep of the factory.
- No page shows the space each project takes.
- A disk that fills and frees itself while the checks run is not noticed:
  that failure counts.
