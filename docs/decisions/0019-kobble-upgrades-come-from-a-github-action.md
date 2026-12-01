---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# Kobble upgrades come from a GitHub Action, not the factory

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A newer Kobble was taken in through the factory: Settings › Updates put an
"Upgrade Kobble to <version>" card in To do, and the builder built it like
any card, through the whole line, into a pull request. The upgrade itself
needs no judgement: given the new pin, `software-factory upgrade` runs the migrations, rewrites what the core owns and
runs the checks. As a card it waited behind product work, took the
builder's time, needed a running factory, and two computers could each make
one card (fixed by reading the board again, #101). Does the upgrade need the
factory at all?

## Considered Options

- Keep the card for the builder.
- The factory opens the pull request itself, without the builder.
- A GitHub Action in each project opens the pull request, without the
  factory.
- The core's release step opens pull requests in the projects it knows.

## Decision Outcome

Chosen: a GitHub Action in each project. The core writes
`.github/workflows/kobble-upgrade.yml` in every project, like `lefthook.yml`
(decision 0015). Once a day, or started by hand, it compares the newest
`release-<version>` tag with the pin, and when there is a newer one and no
pull request for it yet (open, merged or closed), it pins it, runs
`npm install` and `npx software-factory upgrade`, and opens a pull request
from `kobble/upgrade-<version>`. The factory only follows that pull
request; the sidebar shows it while it waits to be merged. The release step
opening pull requests was not chosen because the core would have to name
the companies and hold write access to their repositories.

### Consequences

- Good, because the upgrade happens whether or not a factory runs, costs
  no AI, waits behind no card, and cannot be made twice: the branch name is
  the version's.
- Good, because the team sees it as the ordinary dependency pull request
  they already know how to review and merge.
- Bad, because a migration that breaks the checks is not mended by itself:
  the pull request says what the upgrade found, and a person or a coding
  agent finishes it on the branch (the `upgrade-factory` skill).
- Bad, because with GitHub's own token the repository must allow Actions
  to create pull requests, the pull request starts no other workflow, and
  a change to a file in `.github/workflows` cannot be pushed; the secret
  `KOBBLE_UPGRADE_TOKEN` lifts all three.
- Bad, because only a project on GitHub gets it; another code host needs
  its own.

## More Information

[Settings and updates](../reference/features/settings-and-updates.md#updates),
[Versions](../reference/versions.md).
