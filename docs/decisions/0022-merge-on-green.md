---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# The builder may merge its own passing work (merge on green)

[Knowledge base](../index.md) · [Decisions](index.md)

Changed by [decision 0110](0110-the-drawn-line-is-the-whole-logic.md): a card
merges by itself only when everything is proven, and nothing is checked or
taken back after a merge.

## Context and Problem Statement

Some teams want the factory to work on its own: a card in To do should end
on main without anyone pressing merge, the way a person who only presses
the button after a glance already works. Every pull request the builder
opens passes its checks ([decision 0007](0007-push-only-passing-work.md)),
but a change can still break main once merged next to other merged work.
How can the builder merge by itself, keep work reaching main through a pull
request ([decision 0006](0006-work-reaches-main-through-a-pull-request.md)),
and keep main working?

## Considered Options

- Push the card's branch straight to main once its checks pass.
- Merge the pull request through the code host, check main after it, and
  when main fails, revert the merge commit on main directly.
- Merge the pull request through the code host, check main after it, and
  when main fails, take the change back out through a pull request of its
  own, merged at once.

## Decision Outcome

Chosen: merge through the code host, and take a failing change back out
through a pull request of its own. It is a setting of the team's, off by
default (Settings › Builder, "When a card passes its checks"). Work still
reaches main only through pull requests, so the release notes list both the
change and its removal. The code host's `merge` is optional: a host without
it leaves the pull request for review, so a new host does not have to merge
on green from the start. A merge that fails because main moved on while the
card was built (cards built side by side, one merged first) sends the card
back to To do to be built again on the newest main, at most twice; any
other refusal leaves it for review.

The merged card stays in Done, because its pull request is merged and the
board's rules keep a merged card there. Building it again is a new card,
"Again: …", stuck in Backlog with what failed and the branch of the earlier
work; a signal says the same when Signals is installed.

### Consequences

- Good, because a team can let cards go from To do to main without a person,
  and main is checked again at the merge commit.
- Good, because nothing reaches main outside a pull request.
- Bad, because a change that breaks main is on main for the minutes the
  checks take, and its removal is one more pull request.
- Bad, because nobody reviews the change before it ships; the team chooses
  this knowingly.

## More Information

`packages/server/src/extensions/factory/builder/merge-on-green.ts`;
[the Factory](../reference/features/factory.md#the-builder).
