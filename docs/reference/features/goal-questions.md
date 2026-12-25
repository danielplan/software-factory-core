# Bolt's question about a goal

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what happens when Bolt cannot tell what should be true?

A question about **how** to build something waits on the card in Stuck
([stuck and paused cards](stuck-cards.md)). A question about **what should be
true** does not wait there: the card goes to Explore
([explorations](explorations.md)).

When Bolt ends on such a question (`goal?` on what it asked), the builder
makes an exploration for that card. It opens with the question, what Bolt
found and a suggested goal, and one button to agree it, as it is or edited.
Agreeing answers the card, which goes back to To do with the agreed goal, and
marks the exploration handed off; no new card is made. Doodle does not start by
itself and there is no Hand off button: discussing it makes it an exploration
like any other.

Code: `packages/server/src/extensions/explorations/agree.ts` and
`packages/server/src/extensions/factory/builder/goal-question.ts`; test
`packages/server/test/goal-question.test.ts`.
