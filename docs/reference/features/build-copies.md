# The builder's working copies: one per card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: where does the builder work on a card, what happens to the work when it stops, and how does a copy get its installed packages without filling the disk?

## One folder per card

The builder works on card 7 in `<project>-factory-copies/card-7`, made from
the card's branch when its build starts and never switched to another card
(`builder/card-copies.ts`,
[decision 0108](../../decisions/0108-one-card-one-owner-one-folder.md)). Only
the factory that has the card works in it ([taking over a
card](taking-over-a-card.md)). Each folder has its own ports, test data and
settings ([copy settings](copy-settings.md)). The upgrade's `kobble-upgrade`
and Sieve's `tryout` sit beside them.

## The work is saved each time a build stops

A pause, a question, a failure, a usage limit, and Kobble closing (it waits up
to 15 seconds): what the copy holds that origin does not is pushed as one
commit to `refs/kobble/saved/issue-<n>` (`builder/saved-work.ts`; the commit
is made by core `copies/snapshot.ts`, with an index of its own, so the branch
and the copy stay as they are). It has the commits not pushed and the changes
not committed, new files too; never what git ignores, a settings file
(`.env`) or installed packages. The next build of the card, on any computer,
puts it back: the commits on the branch, the changes uncommitted. When origin's
branch went on or another way since, that branch is used and the saved work
is kept as `factory/issue-<n>-kept-<commit>` on this computer. The ref goes
once the branch on origin has everything.

A folder only replaces or takes away the saved work it put back or wrote
last, which it remembers in git refs of its own
(`refs/worktree/kobble/saved`, `builder/saved-marks.ts`), also after a
restart. When something else is saved (the folder was left on a computer that
lost the card, or Kobble closed before the saved work was put back), that is
not touched: the folder stays with its work, and the log says so. The card's
next build there starts from what is saved, and what the folder held is kept
as `factory/issue-<n>-kept-<commit>`.

`git ls-remote origin
'refs/kobble/*'` lists what is claimed and saved.

## A card picked up again

The builder writes the card's run file itself, so a session that stopped
early (to ask, say) can leave none, and so can work that never left another
computer. A continued card is told to read the run file only when its copy has
one (`builder/run-file.ts`). Otherwise it is told to check what the branch
already holds, open a new run file from the card's plan and carry on.

## When the folder goes

After each reading of the board
([decision 0110](../../decisions/0110-folders-go-when-their-card-is-done.md)):

| Card                         | What goes                                                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| In progress, paused or stuck | Nothing, but after a day unused its installed packages and build folders, where git ignores them, never while a program runs in it or beside it |
| Back in To do, or in Review  | The folder and what is beside it, once everything is on the code host; `card-7-data` stays                                                      |
| Merged or closed             | Everything named `card-7` (never `card-70`), and its prototype's folder, after saving what is not on the code host                              |

"Beside it" is what starts with `card-7-` or `card-7.` (demo factories, data,
ports), and the check of main in the computer's temporary folder
(`builder/card-folders.ts`, `builder/finished-cards.ts`). Programs running
there are stopped first. The code host is fetched again before anything goes;
when it cannot be reached or saving fails, the folder stays and the server's
log says why, once. What git ignores (a local database, a build) goes with the
folder. A card the board no longer lists counts as closed only when the
tracker says so. The hub does the merged and closed cards, and the emptying,
for a closed project.

Programs left in a copy or its demos are also stopped after each turn and
before the checks (`builder/leftovers.ts`; a start of the copy's products,
Sieve's `tryout` and a card's Try it do the same first).

An older Kobble's folders (`build`, `build-2` …) go the same way, their card's
work saved first; one in which a program runs, or with work on no card's
branch, stays for a person to look at. A card whose work is in a folder where a
program runs waits, alone, and looks again every ten minutes
(`builder/folder-busy.ts`).

A copy whose folder was deleted is made again when it is next needed. When
another of the factory's folders was deleted while on a card's branch (an
older Kobble's `build`, say), git forgets it, so the card's own folder can
take the branch.

## Packages come from a clone first

`installIfStale` (`builder/install.ts`) keeps a copy's packages in step with
its lock file (the lock file's hash is kept in
`node_modules/.factory-installed`). Before it runs `npm ci`, a copy takes
its `node_modules` folders copy-on-write (`cp -c` on a Mac,
`--reflink=always` on Linux: `copy-on-write.ts`) from the project's own
folder (`builder/package-donors.ts`), when that has the same lock file and
what is really installed in it (npm's own `node_modules/.package-lock.json`)
says what the lock file says: a `node_modules` folder being there is not
enough.

The clone is made in a passing folder, `.kobble-cloning/node_modules`, which
git ignores as it does any `node_modules`, and moved when whole. The build the
factory keeps inside the packages (`.factory-prepared`) was made for the
project's code, so it is not taken: the copy builds its own. Otherwise, when
the disk cannot clone, or when the cloned packages cannot be put in place,
`npm ci` runs. A card that changes the lock file installs its own; the
project's folder and the other copies stay as
they are, as does a package file edited in a copy. A lock file for each
product and workspaces under one at the top both work: a folder's packages
are those of the nearest lock file above it. A check that found a command
missing (`again`) installs with `npm ci`, never by a clone. On a Mac a
clone of 985 MB of packages took about 22 MB of the disk, in 13 seconds. The
npm, uv and Docker caches are never cleared.

## Packages are never unsaved work

The sweep's and the prototypes' upkeep's look for changes (`changesIn` in
`copy-changes.ts`) leaves `node_modules` out, also where a project's git
tracks a link by that name (installing replaces it with a folder, which git
shows as a change), and so do commits and saved work. A copy whose only change
is its packages goes when it is due.

## What was checked

`saved-work.test.ts` (saved work never replaced by a folder that did not have
it), `one-card-one-owner.test.ts` (two builders at the same moment, work saved and
carried on elsewhere, a folder with unsaved work kept, an older Kobble's
folders), `builder-run-file.test.ts` and `builder.test.ts` (with and without a
run file, a pretend builder), `card-folders.test.ts` (what goes with a card,
what stays), `tidy-projects.test.ts`, `install-clone.test.ts` and `copy-changes.test.ts` in
`packages/server/test`, with real git and stand-in computers. Not seen: two
real computers, GitHub's own handling of these refs, and a disk that cannot
clone (the fallback is tested with a clone that fails).
