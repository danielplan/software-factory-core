# Taking over a card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: how does the owner move a card that another computer's factory holds to this computer's factory, and what does it check?

Several factories may build from one board, and the claim is the first
`started` note since the factory last let go of the card
([the factory](factory.md)). A pause, a progress line or a held note only
report, so a card another factory paused stays that factory's for as long
as it keeps pausing, and moving it to To do by hand is not enough: the old
start still comes first. When that computer cannot work (its usage limit
is reached, it is switched off), **Build here** in the card's panel, shown
only on a card in Building the board says another factory holds (the same
claim that gives the card its account, known to the page only while this
factory's builder is on), beside the card's other controls, takes it over: it writes a note
marked `moved-back`, "Taken over by \<account\>'s factory, from
\<account\>'s", which lets go of the card, and moves the card to To do, so
the next start, this factory's, is the claim. The other factory leaves it.
When the other factory had pushed the card's branch, the note says so, and
the build carries on from that branch as for any card whose branch is on the
code host. Work that was not pushed, left on the other computer, is not
moved. **Back to To do** on a card the owner paused writes the same mark,
so it lets go of the card too. A card this factory holds, or one nobody
holds, refuses it (`builder/card-controls.ts`, `POST /api/work/build-here`).
A company writes no hidden comment by hand any more.

## Where it lives

| Part      | Where                                                                                                            |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| The rules | `packages/server/src/extensions/factory/builder/`: `card-controls.ts` (`buildHere`), `claim.ts`, `who-builds.ts` |
| The route | `packages/server/src/extensions/factory/card-control-routes.ts` (`POST /api/work/build-here`)                    |
| The page  | `packages/dashboard/src/extensions/factory/` (`card-controls.tsx`, `card-view.ts`: `canBuildHere`)               |

## Checked and not checked

Checked by tests: Build here on a card another factory holds, refused on one
this factory holds or nobody does, the branch said when it was pushed, and the
claim gone after a take-over or Back to To do (`card-controls.test.ts`,
`claim.test.ts`); Build here shown only on such a card (`card-view.test.ts`).
Checked by eye in the demo's stand-in board, with the builder's reading made up
([the run](../../../factory/runs/issue-447-build-here.md)). Not checked: a card
whose branch was pushed, in a real build; the builder starting the taken-over
card. The "take over all paused cards" button is not built.
