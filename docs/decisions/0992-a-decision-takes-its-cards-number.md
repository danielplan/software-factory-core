---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# A decision takes its card's number

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Each card that recorded a decision took the next free number. Cards built side
by side took the same one, and the second had to be renumbered: the file, the
list, every link and every place that named it. The list itself clashed as
well, because every card added a line at its end.

## Considered Options

- Keep the next free number and settle each clash when main is brought in.
- Give a decision the number of its card, and write the list from the records.

## Decision Outcome

Chosen: a decision takes the number of its card, so card 962 records
`0962-title.md`. A card's second decision is `0962b`, then `0962c`; a card
whose number an older decision has starts at `0962b`. A decision made without
a card takes the number of its pull request, or a card is made first.
Decisions that exist keep their number.

`decisions/index.md` is written from the records by
`npx software-factory check-docs --write`. The check refuses a list that is
not up to date and the same number twice. Bringing main in writes the list
again when only the list clashes, without an agent.

The list is in the order of the numbers. The line above it names the day the
numbering changed: records dated up to then stand first, so in a young
project, whose card numbers can be lower than its old ones, the new ones still
follow the old.

### Consequences

- Good, because cards built side by side never meet on a number or on the list.
- Good, because what the list says about a record ("partly superseded by
  0052") now stands in the record's `status`.
- Bad, because the numbers have gaps and no longer count the decisions.
- Good, because a long list can still be split: an index in a folder below
  `decisions/` (such as `first-fifty/`) keeps the records it names, and the
  main list holds all others.

## More Information

The writing and the checks are in `packages/knowledge-base/src/decisions.ts`;
the merge in `packages/core/src/copies/main-merge.ts`.
