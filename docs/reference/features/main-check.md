# Checking whether main already fixes a card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does the builder do before Implement to not build a card whose problem a card merged on main already fixed?

## What it does

A card can wait on the board while other cards are built and merged, and one
of them may fix the same failure. So the build line has a step of its own,
**Check if main fixes it** (`check-main`), right after **Sync with main**
and before **Implement**. A building card shows it like any other step.

It has two parts:

1. **A plain look** (`builder/main-check.ts`, no AI). Main's history, as the
   copy has it after the sync, is read for the pull requests merged after
   the card was made: pull requests and cards are numbered in one order, so
   those numbered above the card's. The card's own earlier pull request is
   not one of them. The newest 30 are kept. When there are none, the step
   passes at once and no agent turn is spent.
2. **A short agent look**, only when there are some (`check-main`, the skill
   of the same name). The prompt lists them (the card each came from, its
   title, its commit); the agent reads the few that could cover the card,
   checks the claim against the code on the branch, and builds nothing.
   It answers `STATUS: done` (none does, or it is not sure: Implement goes
   on) or `STATUS: already-fixed` naming the card.

## What a match does

The card stops as a card the builder cannot go on with does
(`note: blocked`): it waits in Backlog, stuck, with the agent's words naming
the fixing card and a line saying what the team can do: close it, or say in
a comment that it still happens and move it to **To do**. No Implement run
is started. It is a question for the team, not a decision: the look is a
judgement on text and can wrongly flag a card.

## When it is skipped

- **A card started before** (In progress, or a "started" note on it) goes
  straight to Implement: the look is for a card's first start only, so the
  owner's "build it here after all", a next session and a card sent back from
  Review are never held up by it. (`startedBefore`.)
- **A team's own line** that leaves the step out does not run it.
- **A card that only needs the newest main** (the catch-up line) does not
  get it: it walks the runner's steps only.

Implement's own first look (`STATUS: already-done`) stays as the backstop for
what this check missed.
