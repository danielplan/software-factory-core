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
again ([decision 0058](../../decisions/0058-resolve-only-brings-main-in.md)). A card's pull request button has the
colour of its state: green when it is ready for review, grey as a draft or
closed (closed is struck through), purple once merged, red when it clashes with
main, with **Resolve** under it (`board-card.tsx`).

## When something is not proven

A card with a feature check says what to do next, in one answer with its main
button ([review answer](review-answer.md)); Merge asks first unless that answer
is Ready to merge or Safe to merge. What follows is what a card without an
answer shows, and what is under the answer.

A card whose last review-ready note says something was not seen (a promise
the feature check did not prove, or the owner's word that no proof is needed:
`builder/not-proven.ts`, read back in `builder/not-seen.ts`) shows a yellow
chip on its board card that says how much ("1 of 10 not seen"), with one
short line under the title saying what, in the product's words ("The Live
tab with a real builder at work", and "and 2 more" when there are several).
Its panel lists each, above the pull request (`not-seen.tsx`): what, why in a
few words, and how to try it; what was proven is folded under it with its
pictures (`proof-list.tsx`). Only the check's Proof decides: the builder's
own doubts (its finish's `not_proven`) are given to the check to settle, so
one it proved is no mark; a card whose line has no feature check shows the
builder's list instead, and a card already in Review follows the same rule
from the proof kept on its note. It is not merged on green. **Merge** in the
panel asks first and lists the lines
("Merge anyway" or Cancel); the server refuses a merge without `anyway` and
answers with the lines (`merge-routes.ts`), so the page's ask is not the only
guard. **Merge all** leaves such cards alone and says why.

A list of what the check did not check (a browser, a language) is not such a
mark: every promise can be proven beside it. The card's panel shows it under
**Not checked**, merge on green leaves the card in Review, and **Merge** and
**Merge all** merge it without asking. Sprocket's
`merge_card` gets the same refusal, tells the team what is not proven, and
presses again with `anyway` only after their yes. A merge the owner asks for
on a clash goes through as before: it is their own word.
