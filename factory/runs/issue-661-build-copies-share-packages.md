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
