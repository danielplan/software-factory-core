# Lessons from sharing packages between build copies and keeping the disk free

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit lending packages to build copies, emptying idle ones and keeping the disk from filling up, and what do we keep doing because of them?

- **A folder with packages is not a lender.** A `node_modules` folder being
  there says nothing about the lock file it came from, and the owner's own
  folder has no stamp. A copy clones only from a folder whose lock file hash
  and npm's own `node_modules/.package-lock.json` agree, and never while an
  installer runs in it (ours or any program: `installingIn`). Keep: know a
  lender by what is installed, and clone under a passing name, renamed when
  whole. The build the factory keeps in the packages (`.factory-prepared`) is
  not carried: it was made for the lender's code
  ([card 661](../../../factory/runs/issue-661-build-copies-share-packages.md)).
- **Packages are never unsaved work, and a tracked link by that name is not
  one either.** A project's git may track a link called `node_modules`;
  installing replaces it with a folder, which git shows as a change. The
  sweep's and the upkeep's look for changes leaves the name out
  (`copy-changes.ts`); anything else still keeps the copy. Emptying an idle
  copy takes only what git ignores, so a `dist` a project keeps stays.
- **A look at the free space of a folder that is not made yet must not fail
  open.** `statfs` on a copies folder that does not exist throws, and a
  throw that reads as "unlimited" lets the copy be made on a full disk.
  `freeOn` goes up to the first folder that is there. Keep: test the room
  check with a folder that is not made yet
  ([card 662](../../../factory/runs/issue-662-hub-keeps-the-disk-from-filling-up.md)).
- **A closed factory has no board and no code host.** The hub tidies a
  closed project with what is on disk alone: the prototypes' upkeep and the
  emptying of idle build copies, with no card holding a copy and no sweep of
  merged pull requests. "Its own factory runs" is the file the factory
  already keeps (`settings/running.json`, a live process), not a new lock; a
  project stopped inside the hub counts as closed. Keep: anything that needs
  the board or the code host stays in the factory.
- **The server's core cannot import an extension.** The room check is in the
  core (`disk-room.ts`) and the prototypes' tidy too, but the emptying of
  build copies lives in the Factory extension; so a prototype's or the
  upgrade's copy tidies only prototype copies, and only the builder and the
  hub (the app) empty build copies. Keep: put a rule both sides need in the
  core, the one that needs the board in the extension.
- **A wait that repeats must not write a note each time.** A card waiting for
  room looks again every ten minutes; written each time that is six
  comments an hour. The pause carries `quiet` when the card's last note from
  the factory is the same wait and the owner has not written since. Keep:
  say a wait once, in the thread, and show the rest on the page.
- **"Never remove" gives way to a nearly full disk.** The "remove after"
  setting at 0 keeps unused prototype copies only while the disk has room;
  below 10 GB an hour unused is enough (decision 0054, now also the hub).
  Say so when the setting is explained.
