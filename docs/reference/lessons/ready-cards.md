# Lessons: ready cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps did making a card Ready only when no owner decision is left show?

- **A check that cannot answer must not stop planning.** The readiness check
  that reads a plan for an owner decision runs in Claude Code, which may be
  missing or slow when a plan is agreed. Keep: it lets the card through when
  it cannot answer, and the builder, which reads the plan's steps before
  `implement` and stops at the start (`factory/first-look.md`), is the second
  guard ([ready cards](../features/ready-cards.md),
  [card 435](../../../runs/issue-435-ready-needs-no-owner-decision.md)).
