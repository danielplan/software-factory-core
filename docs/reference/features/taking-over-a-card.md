# Taking over a card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: how does the owner move a card that another computer's factory holds to this computer's factory, and what does it check?

Several factories may build from one board, and each card has one owner: the
factory named by `refs/kobble/claims/issue-<n>` on origin
([decision 0108](../../decisions/0108-one-card-one-owner-one-folder.md)). A
factory takes a card by making that ref, which git allows only while it is not
there, before it writes or copies anything; a card paused there stays its own.
The ref goes when the card leaves building; on a card in To do that is this
factory's (Build here) it stays until the card is built.

When that computer cannot work (its usage limit is reached, it is switched
off), **Build here** in the card's panel, shown only on a card in Building the
board says another factory holds (known to the page only while this factory's
builder is on), beside the card's other controls, takes it over: the claim
moves to this factory, a note marked `moved-back` says "Taken over by
\<account\>'s factory, from \<account\>'s", and the card goes to To do, where
this factory builds it next. When the card changes hands at that very moment,
the button says so and nothing is written. The other factory leaves the card:
it saves nothing over it and stops before it would push the branch. A session
running there goes on until then.

The build carries on from what the other factory pushed, or saved when its
build stopped ([the builder's working copies](build-copies.md)); the note says
when there is some. Work it did since its last stop stays in its own folder.
**Back to To do** on a card the owner paused writes the same mark, and the
factory lets go of the card with its next reading of the board, once its work
is saved (`letGo` in `card-copies.ts`). A claim older
than ten minutes on a card in To do was left behind: the next factory takes
it. A card this factory holds, or one nobody holds, refuses Build here
(`builder/card-controls.ts`, `POST /api/work/build-here`).

## Where it lives

| Part      | Where                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The rules | `packages/server/src/extensions/factory/builder/`: `card-controls.ts` (`buildHere`), `claims.ts`, `card-refs.ts`, `owned.ts`; the comment: `claim.ts`, `who-builds.ts` |
| The route | `packages/server/src/extensions/factory/card-control-routes.ts` (`POST /api/work/build-here`)                                                                          |
| The page  | `packages/dashboard/src/extensions/factory/` (`card-controls.tsx`, `card-view.ts`: `canBuildHere`)                                                                     |

## Checked and not checked

Checked by tests: Build here on a card another factory holds, refused on one
this factory holds or nobody does, the branch said when it has work, and the
claim gone after a take-over or Back to To do (`build-here.test.ts`,
`claim.test.ts`); Build here shown only on such a card (`card-view.test.ts`).
Checked by eye in the demo's stand-in board, with the builder's reading made up
([the run](../../../factory/runs/issue-447-build-here.md)). Not checked: a card
whose branch was pushed, in a real build; the builder starting the taken-over
card. The "take over all paused cards" button is not built.
