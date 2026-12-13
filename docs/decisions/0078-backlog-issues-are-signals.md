---
status: accepted
date: 2026-12-13
decision-makers: the maintainer
---

# The board's Backlog issues are signals, sorted by Sieve

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The board's Backlog is where outside wishes, parked ideas and a
retrospective's findings wait, and people also open issues on the code host
directly. They waited in a list in Explorations, apart from every other
thing heard: nobody sorted them, and a wish in the Backlog and the same wish
from a test or the live app were never put together. Sieve
([0052](0052-sieve-goes-through-them-when-asked.md)) sorts what is heard
into things to hand off, explore or keep for later, which is what these
issues need too.

## Considered Options

- Keep the list in Explorations and let Sieve read it as context.
- Make each open Backlog issue a signal, so Sieve sorts it with the rest.

## Decision Outcome

Chosen: each open issue in the Backlog (or in no column) is a signal from a
new source, `backlog`, once, kept in step with the board.

- **Not every card is one.** A card the builder got stuck on is the
  builder's question and stays in Stuck on the Factory page; a card of an
  unfinished hand-off, and an issue an exploration is linked to, are not
  signals either.
- **Kept in step.** An issue that leaves the Backlog another way (moved to
  a column, closed) takes its signal with it. A board that cannot be read,
  or does not list the issue, changes nothing.
- **The buttons act on the issues.** Hand off moves the issue itself to To
  do with Bolt's plan as its agreed plan, with no new card; with several
  issues in one thing the oldest is the card and the others are closed with
  "Moved into #N". Add to #N closes them the same way. Explore starts the
  exploration from the oldest issue, which stays in Backlog. Later leaves it
  there. Dismiss closes it with "Dismissed by Sieve: <why>". A board that
  cannot close an issue leaves it open, the signal handled in Kobble only.
- **The Backlog list in Explorations goes.** An exploration can still start
  from an issue, through Explore on its signal.

### Consequences

- Good, because the Backlog is sorted with everything else heard, and the
  same wish said twice becomes one thing.
- Good, because Hand off keeps the issue's number, its comments and its
  history.
- Bad, because closing issues on the code host is an act on other people's
  words: the line on each says why and where it went.

## More Information

[Signals](../reference/features/signals.md),
[Sieve](../reference/features/sieve.md).
