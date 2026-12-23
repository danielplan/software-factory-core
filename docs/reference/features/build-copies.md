# The builder's working copies: packages and idle copies

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: how does a builder's working copy get its installed packages without filling the disk, and when does it give its space back?

## What it does

The builder's working copies sit in `<project>-factory-copies/` (the
builder's, the chat's, and the upgrade's `kobble-upgrade`). Each used to run
a full `npm ci`, about a gigabyte of packages a copy, and nothing ever took
them away. Now they are shared, and emptied when idle
([decision 0099](../../decisions/0099-build-copies-share-packages-and-empty-themselves-when-idle.md)).

A copy whose folder was deleted is made again when it is next needed.

## Packages come from a clone first

`installIfStale` (`builder/install.ts`) keeps a copy's packages in step with
its lock file (the lock file's hash is kept in
`node_modules/.factory-installed`). Before it runs `npm ci`, a copy takes
its `node_modules` folders copy-on-write (`cp -c` on a Mac,
`--reflink=always` on Linux: `copy-on-write.ts`) from another folder of the
project (`builder/package-donors.ts`): the project's own folder first, then
another copy of it. A folder lends only when:

- its lock file is the same (its hash), and what is really installed in it
  (npm's own `node_modules/.package-lock.json`) says what that lock file
  says: a `node_modules` folder being there is not enough;
- nothing installs in it: neither this process (`npm ci` in another copy)
  nor any `npm ci`, `npm install`, `pnpm add` or the like running on the
  computer (`installingIn` in `running-in.ts`).

The clone is made under a passing name and renamed when whole. The build the
factory keeps inside the packages (`.factory-prepared`) was made for the
lender's code, so it is not taken: the copy builds its own. Only when
nothing lends, the disk cannot clone, or the cloned packages cannot be put
in place, does `npm ci` run, and that copy
then lends to the next. A card that changes the lock file finds no lender
and installs its own; the project's folder and the other copies stay as
they are, as does a package file edited in a copy. A lock file for each
product and workspaces under one at the top both work: a folder's packages
are those of the nearest lock file above it. A check that found a command
missing (`again`) installs with `npm ci`, never by a clone. On a Mac a
clone of 985 MB of packages took about 22 MB of the disk, in 13 seconds.

## An idle copy gives its space back

Beside the sweep of merged copies, which leaves the factory's own copies
alone, `builder/idle-copies.ts` empties them (run by `tidyingFor` in
`builder/tidy-copies.ts`: as the board is read, after a merge, and hourly).
A copy is idle when it was last used over a day ago (the prototypes'
`lastUsed`: its last commit or switch, its folder's change time), no card in
progress, stuck or waiting for "did it work?" uses it (its branch is
`factory/issue-<n>`), the factory is not working in it (`Jobs.working`) and
no program runs in it.

What goes: every `node_modules` and each product's build folders (`dist`,
`build`, `dist-prototype`, `.next`, `out`, beside its `product.json` and at
the copy's top), only where git ignores them. A folder git keeps, and a
link by that name, stays. Its code, branch, commits, uncommitted work,
settings files and databases stay. The next card in the copy installs again
by itself (a clone, else `npm ci`) and builds its shared packages again. The
npm, uv and Docker caches are never cleared.

Too little room on the disk (less than 10 GB) changes this: the emptying
takes copies idle for an hour, not a day, before a card is taken, and the
hub does the same for a project whose factory is closed ([room on the
disk](disk-room.md)).

## Packages are never unsaved work

The sweep's and the prototypes' upkeep's look for changes (`changesIn` in
`copy-changes.ts`) leaves `node_modules` out, also where a project's git
tracks a link by that name (installing replaces it with a folder, which git
shows as a change). A copy whose only change is its packages goes when it
is due.

## What was checked

`install-clone.test.ts`, `idle-copies.test.ts`, `copy-changes.test.ts` and
`installing-in.test.ts` in `packages/server/test`. Not seen: a day of a real
factory, and a disk that cannot clone (the fallback is tested with a clone
that fails).
