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

## When something is not proven

A card whose last review-ready note says something was not proven (a promise
the feature check could not prove, or a line under `### Not proven` in the
builder's description: `builder/not-proven.ts`) shows a yellow "Not proven"
mark on its board card and the proof list in its panel (`proof-list.tsx`). It
is not merged on green. **Merge** in the panel asks first and lists the lines
("Merge anyway" or Cancel); the server refuses a merge without `anyway` and
answers with the lines (`merge-routes.ts`), so the page's ask is not the only
guard. **Merge all** leaves such cards alone and says why. Sprocket's
`merge_card` gets the same refusal, tells the team what is not proven, and
presses again with `anyway` only after their yes. A merge the owner asks for
on a clash goes through as before: it is their own word.
