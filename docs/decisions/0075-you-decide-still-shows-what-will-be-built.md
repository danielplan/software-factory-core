---
status: superseded by 0077
date: 2026-12-12
decision-makers: the maintainer
---

# "You decide" still shows what will be built

[Knowledge base](../index.md) · [Decisions](index.md)

Refines [0004: The hand-off card is the plan](0004-hand-off-card-is-the-plan.md)
and [0017: The plan card is written while the team talks](0017-plan-card-written-while-talking.md).

## Context and Problem Statement

When the team says "you do it" or "you decide", Doodle fills in what
nobody discussed as _Proposed_ and hands it off. Decision 0004 accepted
that ("a proposed part may be wrong; the team sees it in review"). So the
first time the team saw a choice that changes what a person sees or gets was
the built result. How does "you decide" still end in what the team expected,
without Doodle asking more?

## Considered Options

- Ask about every proposed line before a hand-off.
- Keep it as it is: the team sees the choices in review.
- Show the expected result and only the proposed lines that would change it,
  at most three, with Doodle's pick, and accept them with one press.

## Decision Outcome

Chosen: the last one. One test sorts Doodle's proposed lines: would another
reasonable choice change what the person sees or gets? Those lines carry
`shapes: true` (code structure, naming, tests and internals never do), at
most three at once, the ones that matter most. The rest stay _Proposed_ and
are not asked.

A hand-off is held while such a line is still only proposed (the page's Hand
off button and Doodle's `hand_off` alike). Doodle then shows **What you'll
get** (`show_result`): two to four lines of what the person will see and be
able to do, in the product's own words, with its picks, each with one line
why, and **Looks right**, which agrees them all at once. The team may change
one instead; a changed line is taken up like any questioned line. When
nothing outcome-shaping is open there is no question at all.

The builder never decides such a line itself: it asks on the card, as it does
for any owner decision. The owner's assistant that writes a card from chat
(`card new`, `card agree`) shows the same before agreeing (the `kobble` skill).

### Consequences

- Good, because "you decide" means Doodle picks and the team sees the
  picks before the build, not in review.
- Good, because the question is capped and answered with one press; the
  internals are never asked.
- Bad, because the sort is Doodle's judgment: a line it fails to mark
  stays proposed, as before.

## More Information

[The hand-off](../reference/features/explorations.md#the-hand-off) says how it
works and where it lives.
