---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# A factory can keep its cards and code on this computer only

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Every factory needed a GitHub board and a GitHub repository: the builder
pushed there and opened pull requests there, and the cards were issues. A
person who installs a factory on their own computer to try it, or a tool
that runs a factory in the background for its own generated code, has no
GitHub account to give and nothing to share. Where do the cards and the code
go then?

## Considered Options

- Keep GitHub required.
- A board and a code host on this computer, as one add-on that fills both
  slots.
- Let the builder commit straight to main when there is no host.

## Decision Outcome

Chosen: an add-on, "This computer" (`packages/server/src/extensions/local/`),
that fills `tasks` and `code` like GitHub does, so the builder, the card
panel and Resolve stay as they are.

- **The code's home** is a bare repository named kobble-home.git inside the
  project's own git folder, made the project's `origin` when the add-on is
  connected. The builder pushes a card's branch there and brings in main
  from there, as it does with GitHub; the owner's folder takes the new main
  the way it takes merged work from GitHub (Settings › Updates).
- **A merge request** stands for a pull request: one record in the records
  store (`requests/3.json`). Merging it merges its branch into main inside
  the home with `git merge-tree` (no working copy needed) and closes its
  card; it can be taken back with a new commit. The code host's optional
  `merge` (the one merge on green uses) lets the card panel show Merge.
- **The cards** are records too (`cards/12.json`), in the factory's own
  stages as columns. Both kinds stay on this computer, out of git, like the
  signals.
- **Where the code lives** follows the tracker when the tracker keeps code
  too (GitHub, this computer); with Jira it stays with GitHub.

### Consequences

- Good, because a factory runs with git and Claude Code alone: no account,
  nothing published, and work still reaches main only through a merge
  request whose checks passed (decisions 0006 and 0007).
- Good, because merge on green ([decision 0022](0022-merge-on-green.md))
  works here too, through the same `merge`.
- Bad, because there are no releases: they are published on GitHub, and the
  Releases page says so. The feedback board still needs the GitHub CLI, since
  it reaches Kobble's own repository.
- Bad, because nobody else sees the board: one computer, one person.

## More Information

[Plugs and slots](../reference/plugs-and-slots.md#slots),
[decision 0009](0009-code-host-from-the-code-slot.md).
