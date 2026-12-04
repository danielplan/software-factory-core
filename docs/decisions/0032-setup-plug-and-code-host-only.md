---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# Setup through a plug, every host through the code host

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Extensions meet the core only at declared plugs and slots
([decision 0011](0011-extensions-plug-in.md)), and the builder, Resolve and
Releases already reach the code host through the `code` slot
([decision 0009](0009-code-host-from-the-code-slot.md)). A few places still
named GitHub in the core: the factory's first setup was handed GitHub's
board setup by name, and the feedback board, the Factory's live events
(`gh webhook forward`), Kobble's updates (its tags and the link to its
changes) and "Agreed by" on a card ran the GitHub CLI or wrote github.com
addresses themselves. Another host could not take their place, and every
extension was handed the GitHub CLI. How should these reach the host?

## Considered Options

- Leave them as they are: GitHub is the only host on the internet today.
- A plug of their own for each (a feedback plug, a live-events plug).
- The setup as a plug on the extension module; everything else as
  optional parts of the code host.

## Decision Outcome

Chosen: the setup as a plug, the rest on the code host.

- **The setup plug.** A tracker add-on may give `setup` on its module (a
  `TrackerSetup`: the facts the setup coach hears about its boards, and
  connecting the board the owner agreed to). The app hands the coach every
  one it finds (`setupsOf`); GitHub's board setup is registered by the
  GitHub add-on, and the core names no tracker.
- **The code host grows optional parts**: `signedIn` (who is signed in),
  `issues` (find by text, open, 👍), `live` (events as they happen,
  checked by the host; the Factory takes them at `LIVE_PATH` and reads the
  board at once), `cloneUrl` and `compareLink`. A host without one does
  without: no live events means the board is read on its timer, no
  `compareLink` means the upgrade's pull request has no link.
- **Kobble's own repository** (the feedback board, its release tags, the
  link to its changes) is on the code host its `RELEASE_SOURCE` names
  (`kobbleHome`: `github:owner/name` is the `github` extension's host),
  whatever fills the factory's own `code` slot. Extensions reach it as
  `host.kobbleHome()`.
- **No host's tool on the host an extension is served with**: `cli` is
  gone from it; the GitHub add-on keeps its own.
- GitHub stays the only host on the internet, with its behaviour as it
  was: the same commands, the same messages.

### Consequences

- Good, because another host (GitLab, say) can fill every part GitHub
  fills, setup included, without changing the core.
- Good, because the feedback board, live events and "Agreed by" are
  tested through a stand-in host as any other code host part.
- Bad, because the code host's contract is longer; the new parts are
  optional, so a host gives only what it has.
- Neutral: Kobble's own repository is on GitHub, so its feedback board and
  release notes still need GitHub's code host; on the page, the feedback
  board signs in through the GitHub add-on's routes, and the board's
  address on the Factory page is built per tracker.

## More Information

[The setup](../reference/features/setup.md),
[plugs and slots](../reference/plugs-and-slots.md#slots),
[add a code host](../how-to/add-a-code-host.md),
[decision 0009](0009-code-host-from-the-code-slot.md).
