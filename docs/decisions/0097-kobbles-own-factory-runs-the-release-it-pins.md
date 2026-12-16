---
status: accepted
date: 2026-12-16
decision-makers: the maintainer
---

# Kobble's own factory runs the release it pins, not main

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Kobble's own factory (the hub, folder `kobble-running`) ran from this
repository's source, and its folder followed main. Every merge touching
`packages/` was pulled, the page rebuilt and the factory restarted on code
nobody had released (`changesOwnSource`, decision 0087 and card #539 had
already made restarts cost something). As the hub, it took every other
project's factory down with it. A pull of the newest main changed what the
owner worked with, which was confusing; they wanted it to update only on a
release, as Coval's does.

The repository already pins `software-factory` at a release in its root
`package.json`, and the upgrade pull request raises it. But the workspace's
server also declared the command `software-factory`, so `npx software-factory`
here was the source or the release, whichever npm linked last.

## Considered Options

- Keep running the source, and restart less (only on a tag, or by a press).
- Run the pinned release; the source has a command of its own.
- A button that takes unreleased changes early.

## Decision Outcome

Chosen: run the pinned release. `software-factory` here is only the release
(`node_modules/software-factory`, which loads its own bundled packages, never
the workspace's); the workspace's server declares `software-factory-source`,
the command that runs the source, for developing and trying out Kobble.
Prototypes, tests and the copies that check a card run the source as before.

The existing release path then applies unchanged: an upgrade pull request,
its merge, the install, `runsAnOldKobble`, the wait for the kobolds
([decision 0060](0060-a-new-kobble-waits-for-the-kobolds.md)) and the restart.
`changesOwnSource`, `ownSource` and `buildPage`, which only served running
from source, are gone. The folder may keep following main; it no longer
affects what runs. The builder still starts every card from the newest main.

Settings › Updates says quietly how many changes are merged since the running
release ("7 changes merged, in the next release"): the pull requests merged
into the folder's code since the release's `v<version>` tag. There is no button
to take them early and no row in the sidebar: a fix to Kobble reaches the
running factory with the next release.

### Consequences

- Good, because pulling or merging never restarts the hub on unreleased code.
- Good, because Kobble's own factory takes a release like every project.
- Bad, because a fix merged to Kobble reaches its own factory only with the
  next release (made on its Releases page).
- Bad, because `npm run verify` and the git hooks run the release's checks
  (`software-factory verify`), not the source's, until the next release;
  `npx software-factory-source verify` runs the source's.
- The factory's data in `factory/kobble/` must open on the released Kobble at
  the first switch; a shape main changed beyond the last release is said on
  the card, not lost.
