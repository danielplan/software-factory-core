---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# Kobble upgrades itself as a pull request, without a card

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A newer Kobble was taken in through the build line: Settings › Updates put
an "Upgrade Kobble to <version>" card in To do, and the builder built it
like any card, through every step, into a pull request. The upgrade itself
needs no judgement: given the new pin, `software-factory upgrade` runs the
migrations, rewrites what the core owns and runs the checks. As a card it
waited behind product work, took the builder's time, and two computers
could each make one card (mended by reading the board again, #101). How
should a newer Kobble reach a project?

## Considered Options

- Keep the card for the builder.
- Kobble makes the pull request itself, as code, in a working copy of its
  own.
- A GitHub Action in each project makes the pull request, without a
  running factory.
- A command a person or a coding agent runs.

## Decision Outcome

Chosen: Kobble makes the pull request itself. When a newer release is out
it works on `kobble/upgrade-<version>` in a working copy of its own: the
new pin, `npm install`, the new release's `software-factory upgrade`, a
commit and a push through the project's git hooks, and the pull request.
Where updates come by themselves it starts without a press, else on
Upgrade. The branch name is the version's, so a second computer takes the
pull request that is there instead of making another. The GitHub Action
was not chosen: it is a second place to set up and keep working in every
repository (its permissions, its token), for a gain only when no factory
runs.

### Consequences

- Good, because the upgrade costs no AI, waits behind no card, and is never
  made twice.
- Good, because the team reviews and merges it like any pull request, and
  every computer then takes it with its next update.
- Bad, because a factory has to run for it to happen.
- Bad, because a migration that breaks the checks or the git hooks stops
  the upgrade: the sidebar says why, and a person or a coding agent
  finishes it (the `upgrade-factory` skill), then Try again.

## More Information

[Settings and updates](../reference/features/settings-and-updates.md#updates),
[Versions](../reference/versions.md).
