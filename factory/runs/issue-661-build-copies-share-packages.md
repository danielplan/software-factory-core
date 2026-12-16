# Build copies share packages and empty themselves when idle

Card [#661](https://github.com/danielplan/software-factory-core/issues/661).

## Plan

(The card's agreed plan.)

1. A build copy takes almost no extra disk for its installed packages: it clones them (copy-on-write) from a place on this computer installed from the same lock file, before `npm ci`.
2. A build copy that has had no card for a day gives its installed packages and build output back; code, branch, commits, uncommitted work and settings stay. The next card installs again by itself.
3. Installed packages never count as unsaved work (the sweep's and the prototypes' upkeep's checks).
4. Not: deleting copies, branches or work; clearing npm, uv or Docker caches; a new setting or screen.

## Reach

- `installIfStale` (`builder/install.ts`) is called from `readyCopy` and `buildShared` (`shared-builds.ts`) and `runChecks` and `runOnce` (`checks.ts`): all take the clone for free; `again` (a command missing) still runs `npm ci`.
- `copy-on-write.ts` (new) holds the clone that `prototypes/packages.ts` had; both use it.
- The sweep (`builder/sweep.ts`) and the prototypes' upkeep (`prototypes/upkeep.ts`) share `copy-changes.ts`: `changesIn` (status without `node_modules`) and `removeCopy` (plain, forced only when the only difference is packages).
- `builder/idle-copies.ts` (new) is run by `tidyingFor` (`builder/tidy-copies.ts`, new) after the sweep, from `connect-work.ts` (`workFor`); `Jobs.working()` names the copies a job works in.
- The copies folder holds the builder's, chat's and the upgrade's (`kobble-upgrade`) copies: all are emptied when idle.
- The stamps inside `node_modules` (`.factory-installed`, `.factory-prepared`) go with it: the shared build runs again in a copy that was emptied.

## Decisions

- A lender is any other worktree of the project (git's list), the project's own first. Known by the lock file's hash and npm's `node_modules/.package-lock.json` agreeing with the lock file (every listed package at the same version, every required one listed), not by a stamp, so the owner's own folder, which has no stamp, lends too.
- "Something installs in it": this process's own installs (`installingHere`) and any program on the computer whose command line is an installer (`installingIn` in `running-in.ts`: ps, then lsof for where it runs; where that cannot be told, nowhere is lent from). The lender's record is also checked not to change while the clone is made.
- Build output is what git ignores in a product's folder (found by its `product.json`) and the copy's top, by usual names: `dist`, `build`, `dist-prototype`, `.next`, `out`. No product setting for it (the card says no new setting); `git check-ignore` is the guard.
- "Uses a card": branch `factory/issue-<n>` and the card open and in progress, stuck, or waiting for "did it work?". A copy on another branch is idle by time alone.
- Idle time is `lastUsed` of the prototypes' upkeep (last commit or switch in git's log, the folder's change time, a `<copy>.used` mark).
- Emptying runs with the sweep (at the board's reading, after a merge, hourly); nothing is said when there was nothing to take.
- Docs: `decisions/0099`, `features/factory.md`, `factory-folder.md`, `features/prototypes.md`. No migration: nothing a company writes or runs changes.

## Checks

- `install-clone.test.ts`: the project's lock file → cloned, no `npm ci`, counted as installed; a package file edited in the copy does not change in the project; a card with another lock file runs its own `npm ci` and leaves the others; a folder with older packages, or none, does not lend; another copy lends when the project has none, and the first `npm ci` can be cloned from by the next; no lending while something installs; a failing clone falls back with nothing half made; `again` installs; `.factory-prepared` not carried; a lock file per product and workspaces under one at the top.
- `idle-copies.test.ts`: a copy idle over a day with an uncommitted file, an edited tracked file and a settings file loses packages and build, keeps the rest and its branch (the upgrade's copy too); used lately, card in progress/stuck/waiting, factory working in it, a program in it → left alone; a `dist` git keeps stays; copies outside the folder are not touched; the board's card states.
- `copy-changes.test.ts`: only a `node_modules` entry (also a tracked link replaced by a folder) is no change; the sweep and the upkeep take such a copy; a changed or new file keeps it.
- `installing-in.test.ts`: a real program with `npm ci` in its words is found in its folder.
- Measured on this Mac with the real clone: 985 MB of packages cloned in 13 s, the disk's free space fell by about 22 MB.
- The 220 server tests near the change, `tsc` and eslint on the server: pass.

## Not seen

- A full build line (a real card on a real project) taking the clone and being emptied a day later: the pieces are tested, the whole day was not waited for.
- Linux (`--reflink=always`) and a disk that cannot clone: the fallback is tested with a clone that fails, not on such a disk.

## Later

- The upgrade's copy (`kobble-upgrade`) is only looked at for idleness by git's log and programs running in it, not by an upgrade under way in this process.

## Refactor

Reviewed the diff against the card: the clone (`package-donors.ts`, `copy-on-write.ts`), the install fallback, the idle emptying (`idle-copies.ts`, `tidy-copies.ts`, `Jobs.working`), the shared unsaved-work check (`copy-changes.ts`) and their callers (`readyCopy`, `buildShared`, `runChecks`, the sweep, the prototypes' upkeep, `workFor`).

- Done: three near-identical walkers that find `node_modules` folders (in `install.ts`, `idle-copies.ts`, `package-donors.ts`) are one, `packagesOf(folder, all)` in `package-donors.ts`. No behaviour change.
- Left as it is: the clone in `prototypes/packages.ts` and the build copy's clone share `copy-on-write.ts` already; `tidyingFor` stays a small file of its own because `connect-work.ts` is at its size limit; the idle copies' `lastUsed` is the prototypes' own function, reused rather than copied.
- Checks: `tsc`, eslint on the server, knip, and the 89 tests near the change pass.

## Result

### What was built

A build copy takes its installed packages by a copy-on-write clone from a folder of the project installed from the same lock file (the project's own first, then another copy), and runs `npm ci` only when none lends. A build copy that no card has used for a day (no card in progress, stuck or waiting, no job of the factory, no program in it) loses its ignored `node_modules` and build folders; its code, branch, commits, uncommitted work and settings stay, and the next card installs again by itself. The sweep's and the prototypes' unsaved-work checks leave `node_modules` out.

### How to try it

The card changes no screen: it works on the disk. The check made a project on this computer (a git repository with this copy's real lock file and a real clone of its 985 MB of packages), built copies in it with the branch's own code, and watched the folders. The script was kept in the copy's git-ignored scratch folder and is not in the branch; the same pieces are covered by `install-clone.test.ts`, `idle-copies.test.ts`, `copy-changes.test.ts` and `installing-in.test.ts`.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** A new build copy with the project's lock file takes almost no extra disk for its packages, and no `npm ci` runs.
   - **Did:** Made a project with a real lock file and 985 MB of real packages installed; added a build copy (a git worktree) and ran the build's `installIfStale` on it, with the real clone.
   - **Mocked:** `npm ci` was replaced by a recorder (no registry here); it was never called in this promise. Nothing else was replaced: the clone, the lender check and the disk are real.
   - **Saw:** `npm ci` runs = 0; the copy then held 985 MB of packages (apparent size) and `node_modules/.bin/tsc --version` ran in it ("Version 6.0.3"); the disk's free space fell by 12 MB (a second run: 17 MB), in about 8 s. The packages count as installed (stamp written).
   - **Verdict:** Proven: about 1 GB of packages for about 15 MB of disk, no install.

2. **Promise:** A card that changes the lock file gets its own packages; the project's folder and the other copies are unchanged.
   - **Did:** In a second copy changed the lock file, then ran `installIfStale` in it.
   - **Mocked:** `npm ci` is a recorder that writes a marker package (no registry).
   - **Saw:** `npm ci` ran once, in that copy only; the marker is in that copy only; the project's and the first copy's `node_modules` have no marker, the project's `.package-lock.json` hash and the first copy's stamp are unchanged.
   - **Verdict:** Proven.

3. **Promise:** A package file edited in a copy does not change in the project's folder.
   - **Did:** Appended a line to `node_modules/typescript/package.json` in the copy.
   - **Saw:** the copy's file hash changed (9332e97c30 → 13d3e11e12), the project's stayed 9332e97c30.
   - **Verdict:** Proven.

4. **Promise:** A copy idle for over a day, with an uncommitted file and a settings file, loses its packages and build output, keeps both files, and the next card builds in it.
   - **Did:** A copy with packages, `app/dist`, an untracked `wip.txt`, an edited tracked file and `app/.env`; ran the emptying two days later.
   - **Mocked:** the clock (two days on) and the board (the card numbers in use were given); the emptying itself is the real code on real folders.
   - **Saw:** `node_modules` and `app/dist` gone; `wip.txt`, `app/.env` and the edit still there; branch `factory/issue-3` and its commit intact; the free space rose by 12 MB (a clone costs little, as promised). The next card's install in it: no `npm ci`, packages back by clone.
   - **Verdict:** Proven.

5. **Promise:** A copy with a stuck card, or with a program running in it, is left alone.
   - **Did:** Three more idle copies: two whose cards (1 and 2) were given as in use, one with a real program (a `node` process, pid 35816) running in its folder, read by the real program finder (`lsof`/`ps`).
   - **Mocked:** the board (card numbers 1 and 2 given as stuck / in use, as `cardsUsing` would); the card-state mapping is covered by `idle-copies.test.ts`.
   - **Saw:** only the idle copy was emptied; the three others kept their `node_modules`.
   - **Verdict:** Proven.

6. **Promise:** A prototype copy whose only change is a `node_modules` entry is taken away when due; one with a changed source file stays.
   - **Did:** Two prototype copies under the project's prototypes folder, one with only packages, one with a changed `app/main.ts`; ran the prototypes' upkeep two days on with a one-day limit. Also a copy of a merged pull request with only packages in it, through the builder's sweep.
   - **Saw:** `changesIn` false / true; the upkeep took away the first and kept the second ("it has changes not committed"); the sweep took away the merged copy.
   - **Verdict:** Proven.

### Journeys

1. **A person wants the factory's page to work as before.** Opened Home, then Factory, in the running page. Both load with their cards; the API requests answered 200. The console shows 2 errors (a `<button>` inside a `<button>` in Sprocket's ask bar): in files this branch does not touch, on main too (see Noticed).
   ![Home](factory/runs/issue-661-home.png)
   ![Factory](factory/runs/issue-661-factory.png)
2. **A new card's copy builds from the project's packages.** Promises 1 to 3 above, with a second card changing the lock file (promise 2).
3. **A copy that was done a day ago gives its room back and takes the next card.** Promises 4 and 5.
4. **Merged and prototype copies with only packages go.** Promise 6.

Not tried: a whole build line on a real card a day later (the pieces were run for real, the day was moved by the clock); a disk that cannot clone (the fallback is in `install-clone.test.ts`, with a failing clone); `npm ci` against a registry. The 18 tests near the change pass.

### Later

- The upgrade's copy (`kobble-upgrade`) is judged idle by git's log and programs in it, not by an upgrade under way in this process (the builder's own note).

### Noticed

- The dashboard logs a React error on every page: a button inside a button (the Sprocket ask bar's face button inside the bar's button). Not from this card.

## Learnings

- Written to `docs/reference/lessons/build-copies-and-packages.md` (traps of lending packages and emptying copies); the feature page `docs/reference/features/build-copies.md` and decision 0099 already hold the rules.
- Seen, not from this card: `packages/core/test/no-company.test.ts` fails on main's own files (a word it keeps out, in two run files, a lessons page and another run file); this branch touches none of them.
