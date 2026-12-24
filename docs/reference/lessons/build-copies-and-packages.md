# Lessons from sharing packages between build copies and keeping the disk free

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit lending packages to build copies and keeping the disk from filling up, and what do we keep doing because of them?

- **A folder with packages is not a lender.** A `node_modules` folder being
  there says nothing about the lock file it came from, and the owner's own
  folder has no stamp. A copy clones only from a folder whose lock file hash
  and npm's own `node_modules/.package-lock.json` agree; npm writes that file
  last. Keep: know a lender by what is installed, and clone inside a passing
  folder git ignores (`.kobble-cloning/node_modules`), moved when whole: a
  half copy git could see made `git clean` fail and stopped the card. The build the factory keeps in the packages (`.factory-prepared`) is
  not carried: it was made for the lender's code
  ([card 661](../../../factory/runs/issue-661-build-copies-share-packages.md)).
- **A clean-up that throws stops the whole step.** Removing a half-copied
  folder failed with "Directory not empty" and the card's run ended before
  building, though `npm ci` would have worked. Keep: clearing away leftovers
  after borrowing is best effort (`removeWhatItCan`), never a reason to stop.
  Prototypes and try copies clone on their own way
  (`packages/server/src/prototypes/packages.ts`), which does not yet hold to
  this
  ([card 832](../../../factory/runs/issue-832-half-copied-packages.md)).
- **Packages are never unsaved work, and a tracked link by that name is not
  one either.** A project's git may track a link called `node_modules`;
  installing replaces it with a folder, which git shows as a change. The
  sweep's and the upkeep's look for changes leaves the name out
  (`copy-changes.ts`); anything else still keeps the copy.
- **A folder switched from card to card mixes them up.** Two builds met in
  one copy and work not committed was lost. Keep: one folder per card, saved
  before it goes
  ([decision 0108](../../decisions/0108-one-card-one-owner-one-folder.md)).
- **A look at the free space of a folder that is not made yet must not fail
  open.** `statfs` on a copies folder that does not exist throws, and a
  throw that reads as "unlimited" lets the copy be made on a full disk.
  `freeOn` goes up to the first folder that is there. Keep: test the room
  check with a folder that is not made yet
  ([card 662](../../../factory/runs/issue-662-hub-keeps-the-disk-from-filling-up.md)).
- **A closed factory has no code host, and its board only through a
  tracker.** The hub runs the prototypes' upkeep there, with no sweep of merged
  pull requests, and takes a card's folder only when the board says the card is
  merged or closed. "Its own factory runs" is the file the factory already
  keeps (`settings/running.json`, a live process), not a new lock; a project
  stopped inside the hub counts as closed. Keep: without an answer from the
  board, nothing of a card goes
  ([card 873](../../../factory/runs/issue-873-folders-go-when-done.md)).
- **A wait that repeats must not write a note each time.** A card waiting for
  room looks again every ten minutes; written each time that is six
  comments an hour. The pause carries `quiet` when the card's last note from
  the factory is the same wait and the owner has not written since. Keep:
  say a wait once, in the thread, and show the rest on the page.
- **"Never remove" gives way to a nearly full disk.** The "remove after"
  setting at 0 keeps unused prototype copies only while the disk has room;
  below 10 GB an hour unused is enough (decision 0054, now also the hub).
  Say so when the setting is explained.
- **A deleted folder still holds its branch for git.** Git keeps listing a
  worktree whose folder is gone and refuses to check its branch out anywhere
  else. `git worktree add --force` takes over only the entry of the same path,
  so with one folder per card, a deleted older folder still blocked the card.
  Keep: when freeing a branch, look at every entry git lists, not only folders
  that exist, and forget only the factory's own
  ([card 777](../../../factory/runs/issue-777-sync-step-deleted-copy.md)).
- **Room looked at once is not room later.** The disk was looked at only when
  a card was taken; it filled during a build, and checks and fix agents ran on
  it. Keep: whatever runs a card's checks goes through `withRoom`
  (`packages/server/src/extensions/factory/builder/disk-pause.ts`), and judge
  "the disk filled meanwhile" by the free space when the check fails
  ([card 871](../../../factory/runs/issue-871-checks-wait-for-room.md)).
- **A wait can make the next job forget where the card stopped.** A second
  pause, at `take`, was the card's last run, and Implement ran again; a wait
  at a fixer step would do the same. Keep: runs that only waited at `take` or
  `sync` are passed over (`stoppedAtStep`), and a pause is thrown from a step
  of the line, not from a fixer.
- **A new kind of report on a card is a new note kind.** A wait written as
  `progress` showed in the card's history as "Session 1 of 3 done". Keep: add
  the kind to `NOTES` and `REPORTS` in `builder/protocol.ts`, and its words to
  the card's history.
- **A really short disk can be tried in a demo.** The tests use a pretend one
  (`KOBBLE_FREE_BYTES`, the `room` and `full` options), which a running product
  does not take. The feature check of card 871 pointed the demo's folder of
  copies at a 3 GB memory disk, and back.
- **What is made beside a folder is the folder's too.** Removing `card-7` and
  `card-7-home` left demos with their own copies, data and the check of main
  behind, gigabytes per card. Keep: one function takes a folder with every
  `<name>-…` and `<name>.…`, and anything new made beside a copy is named so.
- **"On the code host" means fetched now.** A remote-tracking ref can name a
  branch that was deleted. Keep: `fetch --prune` before trusting it to delete
  ([card 873](../../../factory/runs/issue-873-folders-go-when-done.md)).
