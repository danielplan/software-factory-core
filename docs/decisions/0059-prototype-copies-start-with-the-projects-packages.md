---
status: accepted
date: 2026-12-08
decision-makers: the maintainer
---

# Prototype copies start with the project's packages

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Opening a new prototype took almost four minutes in Coval (X-3, 8 Dec).
Most of it was not the app: the new copy had no installed packages, so its
start ran a full `npm install` (1 min 45 s), then type-checked the whole
server before it answered. Every factory paid this on every new
prototype, and each start command solved it its own way or not at all.

## Considered Options

- Leave it to each project's start command.
- Link the project's `node_modules` into the copy.
- The factory clones the project's installed packages into every new copy,
  copy-on-write; the start only brings them up to the copy's lock file.

## Decision Outcome

Chosen: the factory clones them (`prototypes/packages.ts`), for every
factory, before any start or Tinker uses the copy.

- Every `node_modules` folder of the project's checkout (the root's and
  each package's that git keeps a `package.json` for) is cloned with
  `cp -c` (Mac) or `cp --reflink=always` (Linux), under a passing name,
  renamed when whole.
- Where the disk cannot clone, nothing is copied: the start installs as
  before. A folder the copy has already is never touched.
- The start-command guide says to bring the packages up to the copy's lock
  file (a quick `npm install --prefer-offline`) and to start without code
  checks (no type checking before a server runs, no build, no lint):
  prototypes get no code checks (decision 0040).

### Consequences

- Good, because a new prototype's packages take seconds (about 20 s for
  Coval's 1.6 GB, on an APFS disk) instead of minutes, and no extra room on
  the disk.
- Good, because a link would let a copy's install change the owner's
  packages; a clone cannot.
- Bad, because a checkout that is far behind its lock file still needs the
  start's install to catch up; that install is short, not skipped.
