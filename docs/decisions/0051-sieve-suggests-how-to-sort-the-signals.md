---
status: partly superseded by 0052
date: 2026-12-07
decision-makers: the maintainer
---

# Sieve suggests how to sort the new signals; a person decides

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A few days of persona tests leave dozens of new signals. Each waited on
the Signals page for a person to press Fix, Explore or Dismiss, one by
one. Sorting them by hand worked well: the signals that one change
answers went into one card, the bugs that break trust first, and the
wishes that shape one flow into one exploration. But it took an
afternoon, and in practice the new signals often just waited. Sieve, the
sorter, was on the team but never sorted anything.

## Considered Options

- Leave sorting to a person, one signal at a time.
- Sieve files them: makes the cards and explorations on its own.
- Sieve suggests: groups with what to do with each; a person decides.

## Decision Outcome

Chosen: Sieve suggests.

- **Groups, in order.** A little after new signals come in (a test, the
  live app, the feedback board), Sieve reads them, with the open
  explorations and the signals handled before, and puts together what one
  change answers. Each group has a short claim as its title, one plain
  line on why, and a suggestion: fix with one card, explore, dismiss, or
  wait. The group to take on first comes first: what breaks trust or loses
  people's work, then what slows them down, then the wishes.
- **One press per group.** Above the new signals, each suggestion has its
  suggested button dark and the others beside it, plus Not now. Fix opens
  Bolt's plan for the whole group and makes one card with every signal's
  mark; Explore puts them all into one exploration, the open one Sieve
  found or a new one named after the group; Dismiss dismisses them all.
  Not now takes the group off the suggestions; its signals stay in the
  list.
- **Nothing happens on its own.** Sieve never makes a card, an
  exploration or a dismissal by itself: a card asks the builder for work
  and an exploration for the team's time, which only the team gives.
- **Sieve is at work only while it sorts**, with Sort again for a fresh
  look at all the new signals.
- The suggestions stay on this computer, beside the signals
  (`signals/.sorting.json`, out of git).

### Consequences

- Good, because the signals of a test reach the board in a few presses,
  grouped the way a person would group them.
- Good, because one card answers several signals with one cause, instead
  of several cards that clash.
- Bad, because each batch of new signals costs a read-only run of Claude
  Code; Sieve waits a little after signals come in, so one test or sync is
  one run.

## More Information

[Signals](../reference/features/signals.md),
[kobolds](../reference/kobolds.md).
