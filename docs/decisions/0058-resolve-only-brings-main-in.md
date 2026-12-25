---
status: accepted
date: 2026-12-08
decision-makers: the maintainer
---

# Resolve only brings main in

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A card in Review whose pull request clashes with main has **Resolve**. It
put the card back in To do, and the builder walked the whole build line
again: Implement, Refactor, Check the feature and Record learnings, each an
agent session, for a card that was already built, checked and reviewed.
Only main had moved. The same happened when merge on green found main had
moved on (`merge-again`). Most of that time went into work nobody asked
for.

## Considered Options

- Keep walking the whole line.
- Merge main in and push, with no checks.
- Walk only the runner's steps: take the card, sync with main (the agent
  settles what clashes), the checks (the agent fixes what is red), the pull
  request.

## Decision Outcome

Chosen: the runner's steps only (`catchUpFlow`, core `lines.ts`).

- A card walks it when, since it was last handed over (`review-ready` or
  `merge-again`), the owner said nothing on it but Resolve's words, or
  nothing at all after `merge-again` (`onlyCatchesUp`, `decide.ts`).
- Any other word from the owner is a change, and the card walks its whole
  line as before.
- When main goes in by itself, no agent turn runs at all; when it clashes,
  Resolve conflicts settles it. The checks always run: main's change and
  the card's can break each other without clashing.
- The pull request hears what was settled, or "Brought in the newest main"
  when nothing clashed.

### Consequences

- Good, because a clash costs one short agent session at most, not a whole
  build.
- Good, because a merge that breaks something is still caught by the
  checks before it is pushed.
- Bad, because a clash that changes what the feature does is not checked
  in the running product again; the owner sees it in review. Since
  [decision 0115](0115-build-all-tests-try-it-merge.md) Try it looks again
  when the product changed.
  Since [decision 0116](0116-merge-runs-on-the-spot.md) Resolve and Merge run
  at once, without going back to To do and without Try it.
