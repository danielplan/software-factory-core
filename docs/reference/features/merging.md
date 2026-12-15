# Merging

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: when does a card's work go into main: on **Merge**, or by itself once its checks pass, and what happens when it clashes?

A card that passes its checks waits in Review for **Merge**
([decision 0070](../../decisions/0070-merge-only-when-asked.md)), unless the
team turned on the switch in the settings menu at the head of Review (`auto-merge.tsx`): then the
builder merges its own pull request as soon as every check passes, checks
main again and takes the change back out when main fails (merge on green,
`merge-on-green.ts`). The switch is the builder's setting "When a card
passes its checks" in Settings, so either place changes both; it changes
what happens to cards that pass from then on, and the ones already in
Review stay for Merge or Merge all. **Merge**
(in the card panel, on a clashing card, and **Merge all** in that menu, `merge-routes.ts`) merges at once when it can; when the pull request
clashes or the code host will not merge it as it is, the card goes back to
the builder with the merge ask, to bring main in, settle the clash and merge
once every check passes. It walks only the runner's steps (take,
sync, the checks, the pull request) with their fixers, not the whole line
again ([decision 0058](../../decisions/0058-resolve-only-brings-main-in.md)). The pull request's button has its
state's colour (see [the design system](../design-system.md#pieces)).
