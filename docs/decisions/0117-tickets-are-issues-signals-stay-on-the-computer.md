---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# Tickets are issues on the board; signals stay on the computer

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

What Sieve sorted stayed on one computer until it was handed off, so
teammates did not see the backlog. Signals hold people's words, which must
not leave the computer. Where do tickets live?

## Considered Options

- Keep everything on the computer.
- Share signals and tickets through git.
- A ticket is an issue on the team's board; the signals behind it stay local.

## Decision Outcome

Chosen: tickets on the board, through the `tasks` slot, from the first idea
until finished. This changes [decision 0078](0078-backlog-issues-are-signals.md):
an issue Sieve wrote is a ticket, marked, and never a signal. It replaces the
parts of [0051](0051-sieve-suggests-how-to-sort-the-signals.md) and
[0052](0052-sieve-goes-through-them-when-asked.md) where Sieve's things are a
page on one computer; 0052's "only when asked" stays.

What people said never goes to the board: a ticket holds a summary without
names, the count and the sources.

### Consequences

- Good: everyone sees the same backlog, and hand-off moves one issue.
- Bad: two computers each sort their own signals into the same tickets.
- Bad: the board's rate limits and outages now matter; an unwritten ticket
  waits and is sent once later.

### Confirmation

`tickets.test.ts` and `ticket-text.test.ts`, with a pretend board.
