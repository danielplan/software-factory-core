---
status: accepted
date: 2026-12-26
decision-makers: the maintainer
---

# Five stages in the sidebar, and kobolds that do the preparing

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The sidebar listed pages by the extension that brought them, and three of them
asked for work before they gave any: a test needed a persona, a task and days,
a release needed preparing, and looking back at a card sat on a page of its own
that had to be installed.

## Considered Options

- Keep the pages and add shortcuts.
- Five stages of the work in the sidebar, with kobolds that prepare by
  themselves and ask the team only to say yes.

## Decision Outcome

Chosen: five stages (Signals, Planning, Factory, Testing, Shipping), with old
addresses leading to the new ones. Mimic plans its own tests; personas live on
the Testing page. A new kobold, Parcel, keeps the next version ready and never
ships by itself; it shows what GitHub's own workflows do with a release, and
Kobble gets no server access. Looking back is part of the factory, not an
extension; Kobble's own findings go to its makers only when the switch is on,
which makes [findings go to Kobble by default](0027-factory-findings-go-to-kobble-by-default.md)
true only for teams that had it on.

### Consequences

- Good, because the team decides instead of preparing.
- Bad, because Parcel asks the AI by itself after merges.

## More Information

[Shipping](../reference/features/releases.md),
[Testing](../reference/features/testing.md),
[looking back](../reference/features/looking-back.md).
