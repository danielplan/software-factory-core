---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# Prototype changes are kept every turn, and the card follows them

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0054: Unused prototype copies are taken away](0054-unused-prototype-copies-are-taken-away.md)
and [0017: The plan card is written while the team talks](0017-plan-card-written-while-talking.md).

## Context and Problem Statement

An exploration lost about 25 rounds of design work. The team changed the
prototype in the chat for most of an hour (smaller buttons, groups that
fold, a stack for new signals); each time Doodle said it compiled and
changed the files in the prototype's copy, but nothing was committed or
pushed. The plan card was last written before those rounds, so the hand-off
text was the old plan. At hand-off the copy was removed with the changes
still in it, and the builder built, faithfully, from the older branch and
the older card.

Two things failed: the changes lived only in a copy, and the card did not
follow what the team decided.

## Considered Options

- Tell Doodle in its guide to commit and to write the card: a rule it can
  forget, as it did.
- Keep and write only at hand-off: the work is still lost to a restart or a
  lost copy before that, and the card still falls behind in between.
- The factory keeps the changes and brings the card up to date itself, at
  the end of each turn and at every hand-off.

## Decision Outcome

Chosen: the factory does it itself, every turn and every hand-off.

- **Every turn's end keeps every copy's changes.** The turn commits and
  pushes each prototype copy that holds changes to the prototype's branch,
  not only the ones Doodle started that turn (`keeping.ts`, `finishing.ts`).
  A restart, a lost copy or a hand-off never loses a change.
- **A hand-off keeps first.** It commits and pushes what is left in the
  copies; when a push is refused the hand-off stops with a plain line saying
  why, instead of going on.
- **A copy with changes is never removed.** Removing a copy refuses while it
  holds changes its branch does not (`removeIdeaCopies`); a hand-off removes
  the copies only after its branch holds everything.
- **The card follows.** A turn that changed the prototype, or settled
  something only in the chat, brings the card's lines up to date in that
  turn when Doodle did not write the card itself. Every hand-off rewrites
  the card first, from the whole conversation and the prototype as it is
  now, every time, not only when something looks stale (`card-update.ts`,
  guide `card-update.md`).

Explorations from before are not recovered.

### Consequences

- Good: what the team sees in the prototype is on its branch and on the
  card, so the builder builds what was agreed.
- Good: one place keeps a change (commit and push), used by the turn, the
  hand-off and the expert's changes alike.
- Bad: every hand-off costs one more Doodle call, and every turn that
  changes the prototype a commit and a push.
