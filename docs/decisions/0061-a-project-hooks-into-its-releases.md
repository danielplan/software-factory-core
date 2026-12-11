---
status: accepted
date: 2026-12-08
decision-makers: the maintainer
---

# A project hooks into its releases

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Two things went wrong around releases on 8 Dec. Kobble's own release was
made on the Releases page, but publishing its package was a command run by
hand afterwards (`npm run release -- --push`), and it failed when run from
another copy than the one holding the `release` branch. And Kobble's own
upgrade to 0.15.13 in one company stopped at its commit: the team's own git
hook (`changes row`, in `factory/hooks.yml`) asks for a row in
`CHANGES.md` whenever the skills change, and the upgrade rewrites the
skills the core owns. The hooks were right to run; the team had no place to
add what its rules ask for.

## Considered Options

- Skip the team's git hooks on Kobble's upgrade commit.
- Tell the team's hooks it is an upgrade (a setting) and let each hook let
  it through.
- Let the project declare its own command for each moment, in
  `factory.json`, run by the factory where it fits.

## Decision Outcome

Chosen: the project's own hooks in `factory.json`, like `prototype.start`.

- `release.after`: once a release is made on the Releases page, the
  factory runs it in a clean copy of the code at the release's tag (beside
  its other copies, removed afterwards), told `FACTORY_VERSION`,
  `FACTORY_TAG` and `FACTORY_PROJECT`. The page shows it running, done, or
  failed with its last lines and **Run again**. The release stays made
  whatever the hook does. Kobble's own factory publishes its package with
  it, so a release of the core is one button.
- `upgrade.after`: in Kobble's own upgrade's copy, after
  `software-factory upgrade` and before the commit, told
  `FACTORY_UPGRADE_FROM` and `FACTORY_UPGRADE_TO`. What it changes is
  committed with the upgrade, and what it says goes into the pull request.
  When it fails, the upgrade stops before anything is pushed.

The git hooks always run; nothing is skipped. The core's publishing script
works without the `release` branch checked out (a detached copy of its own,
pushed to the branch), so it runs from any copy.

### Consequences

- Good, because a team keeps its own rules (a change log, a deploy) and
  Kobble's releases and upgrades go through with them, by themselves.
- Good, because a release of the core needs no command typed afterwards.
- Bad, because a hook is the team's code run by the factory: a slow or
  broken one holds up the upgrade, or leaves a release made but not
  published until it is run again. Each is stopped after an hour.
