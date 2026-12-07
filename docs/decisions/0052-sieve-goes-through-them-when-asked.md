---
status: accepted
date: 2026-12-07
decision-makers: the maintainer
---

# Sieve goes through the signals when asked: hand off, explore first or later

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

[0051](0051-sieve-suggests-how-to-sort-the-signals.md) had Sieve sort the
new signals on its own, a little after they came in, and show groups
above the list with four suggestions (fix, explore, dismiss, wait) and a
row of buttons each. Tried on a real product's signals, it asked too much
at once: a list of signals and a second list of groups, four buttons per
group, and a Fix that still opened a popup to wait for Bolt's plan. The
one question the team has to answer for each thing, "is it clear enough
to build?", was hidden among them. And a thing that was the same as an
open card on the board became a second card.

## Considered Options

- Keep 0051's suggestions above the list.
- A plain list, and Sieve going through it when asked, with three kinds
  and one button each (the sketch agreed, `list-v7`, then `list-v8` for
  Done, Explore and signals that come in after).

## Decision Outcome

Chosen: the plain list, gone through when asked.

- **A plain list first.** The new signals as a list, with Sieve in its
  top row: "Sieve can go through these and say what to do with each.",
  and **Go through them**. Sieve no longer goes through them on its own.
- **Three kinds.** Each thing is to **hand off** (clear enough: one good
  answer), to **explore first** (more than one good answer; it names the
  open question), or for **later**. Sieve never suggests dismissing; the
  team can, from the ⋯ menu.
- **Bolt's plan before it is shown.** Every thing to hand off has Bolt's
  plan when the things appear, so **Hand off** makes the card at once
  with that plan as its agreed plan; no popup. A thing moved to Hand off
  with the menu is planned then.
- **The board is known.** Sieve is given the open cards. When a thing is
  the same as one, its button is **Add to #N**: the signals and their
  marks go to that card as a comment, not a new card.
- **One button per thing**, dark on the first only; the rest in the ⋯
  menu. **Explore** opens the exploration at once, and Doodle starts
  from the signals.
- **Done** sits under the things: a row per thing, the last first, with
  where it went (Card #N with its column now, Added to #N, Exploration X-n, or
  Dismissed).
- **New signals after that** wait in a box above the things ("2 new since
  Sieve went through them", **Go through them**). Sieve reads only those
  and is given the things on the page: it adds a signal to a thing there
  (marked **+1 new**, its plan made again) or makes a new thing in its
  place in the order. The things, the moves and Done stay; there is no
  going back to the plain list.

### Consequences

- Good, because the team answers one question per thing, with the plan
  already there, and nothing waits on a popup.
- Good, because a thing already on the board does not become a second
  card.
- Bad, because going through them now costs Sieve's run and a plan per
  thing to hand off, before anything shows; a Hand off the team never
  presses was planned for nothing.

## More Information

[Signals](../reference/features/signals.md),
[kobolds](../reference/kobolds.md).
