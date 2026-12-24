---
status: accepted
date: 2026-12-16
decision-makers: the maintainer
---

# Build copies share packages and empty themselves when idle

[Knowledge base](../index.md) · [Decisions](index.md)

> The emptying of idle copies and the lending between copies are superseded by
> [decision 0108](0108-one-card-one-owner-one-folder.md); the clone of the
> project's own packages stays. The emptying of idle copies is back, for each
> card's folder, in
> [decision 0114](0114-folders-go-when-their-card-is-done.md).

## Context and Problem Statement

A factory's disk filled up. The builder's working copies held about 30 GB,
mostly packages installed again in each copy by `npm ci`, and nothing ever
emptied them: a copy that built one card a week ago still held its whole
install. Prototype copies had been solved already
([decision 0059](0059-prototype-copies-start-with-the-projects-packages.md)),
the builder's had not.

## Considered Options

- Link the project's `node_modules` into every copy.
- Clone the packages from a place on this computer installed from the same
  lock file, and install only when there is none; empty copies that are
  idle.
- Delete finished copies.

## Decision Outcome

Chosen: the second.

- **Clone before `npm ci`** (`builder/install.ts`, `builder/package-donors.ts`).
  A copy takes its `node_modules` folders copy-on-write from the project's
  own folder, else from another copy of the project. A folder lends only
  when its lock file is the same (its hash) and npm's own record of what is
  installed (`node_modules/.package-lock.json`) says what the lock file
  says; a `node_modules` folder merely being there is not enough. It never
  lends while something installs in it (this process's own installs, and
  any `npm ci`, `npm install` or the like running on the computer). The
  build the factory keeps inside the packages (`.factory-prepared`) was made
  for the lender's code and is not taken. Where the disk cannot clone, or
  nothing lends, `npm ci` runs as before, and that copy can then lend to the
  next. A card that changes the lock file finds no lender and installs its
  own; no other folder changes. Projects with a lock file for each product
  and workspaces under one at the top both work: a folder's packages are
  those of the nearest lock file above it.
- **Empty idle copies** (`builder/idle-copies.ts`), beside the sweep, which
  leaves the factory's own copies alone. A copy of the factory's folder
  (the builder's, and the upgrade's `kobble-upgrade`) that was last used
  over a day ago, whose card is not in progress, stuck or waiting for an
  answer, in which the factory does not work and no program runs, loses its
  `node_modules` and its products' build folders (`dist`, `build`,
  `dist-prototype`, `.next`, `out`), and only where git ignores them. Its
  code, branch, commits, uncommitted work, settings files and databases
  stay. The next card in it installs again by itself, usually by a clone.
- **Packages are never unsaved work** (`copy-changes.ts`). The sweep's and
  the prototypes' upkeep's look for changes leaves out `node_modules`, also
  where a project's git tracks a link by that name (installing replaces it
  with a folder, which git shows as a change), so such a copy goes when it
  is due.
- No new setting, no new screen. The npm, uv and Docker caches are never
  cleared: other tools use them.

### Consequences

- Good, because a new build copy takes seconds and almost no room (on a Mac
  a clone of 985 MB of packages used about 22 MB), and an idle copy gives
  its space back.
- Good, because a link would let a copy's install change the packages of
  the others; a clone cannot.
- Bad, because the first card in an emptied copy waits for its packages to
  come back (a clone's seconds, or `npm ci` when nothing lends).
- Nothing for a company to do: no setting, file or command changes.
