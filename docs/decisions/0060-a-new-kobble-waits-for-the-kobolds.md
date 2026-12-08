---
status: accepted
date: 2026-12-08
decision-makers: the maintainer
---

# A new Kobble waits for the kobolds

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Updates come by themselves (decision 0057): a new Kobble is merged,
pulled, installed, and the factory starts again on it. Starting again
closes every agent's turn. In Coval on 8 Dec the upgrade to 0.15.12 started
the factory again while the builder was on two cards: both builds were cut
off ("The conversation was closed", "Claude stopped (exit code 143)") and
the cards went to Backlog as stuck, waiting for the owner.

## Considered Options

- Start again at once, as before.
- Start again at once, and pick the cut-off cards up again afterwards.
- Wait until no kobold is at work; meanwhile the builder takes no new card.

## Decision Outcome

Chosen: wait. Before the factory starts again on a new Kobble, the builder
is held (it takes no new card; the ones under way go on), and while any
agent is in a turn (Claude Code kept open, `WarmClaude.working`) or the
builder is on a card (`BoardWork.busy`), the update says "The new Kobble
starts when the kobolds are done" and looks again every ten seconds. Once
none is at work, the factory starts again. Should starting again fail, the
builder takes cards again.

### Consequences

- Good, because no work is cut off by an update, and no card is left stuck
  for the owner.
- Good, because the builder finishes the cards it is on instead of starting
  more, so the wait ends.
- Bad, because a long build (or a conversation left in a turn) delays the
  new Kobble; it is not forced.
