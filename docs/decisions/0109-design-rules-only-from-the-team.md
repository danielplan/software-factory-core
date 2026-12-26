---
status: accepted
date: 2026-12-23
decision-makers: the maintainer
---

# Design rules come only from what the team said or picked

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A product's UI docs are what Doodle, the builder and the feature check work
from. The builder wrote rules into them from what a run had added, so its own
choices became the team's rules without the team saying anything. Where does a
design rule come from, and how much is the team asked?

## Considered Options

- The builder keeps writing rules from what it built.
- The team confirms each rule (Keep, or Not a rule) before it is written.
- Rules are learned from the team's corrections without asking, and the team is
  asked only when a wish goes against a rule.

## Decision Outcome

Chosen: the third. A rule comes from a correction on the plan, the answer to a
clash, or a comment on the card or pull request, and only when it would hold on
other screens. The rule changes in the same pull request as the screen, so it
is corrected by commenting there.

### Consequences

- Good, because nothing is asked in the usual case, and no rule is the
  builder's own.
- Bad, because a correction with no hand-off teaches nothing.
- Bad, because a rule understood wrong stands unless someone reads the pull
  request, and a card merged by itself is never held for it.

## More Information

Rules are now written while people talk, not from a line on the plan
([decision 1028](1028-one-shared-memory.md)).

[The knowledge base](../reference/features/knowledge-base.md#design-rules-that-learn-from-the-team),
card [850](../../factory/runs/issue-850-kobble-learns-design-rules.md).
