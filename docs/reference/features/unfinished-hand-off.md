# Unfinished hand-off

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what happens when a hand-off stopped part-way, and when its cards reach To do some other way?

A hand-off ([explorations](explorations.md#the-hand-off)) that stops
part-way leaves its cards remembered on the exploration (`partCards`) and
marked `factory: hand-off not finished`. The exploration's page says so,
and its button reads **Hand off again**.

The board can move the cards on without the hand-off: a person moves
them, or `gh project item-edit` does. So when an exploration's page or
list is read (not while its hand-off runs), an exploration still being
explored with remembered cards looks at them on the board (a done one has
nothing to settle, and the board is read over the network, so the list does
not read it for the done ones): when every one is in To do
or further along (or closed), it counts as handed off: its status
becomes handed off, its first card is its `work`, `handoff.md` says so,
its prototypes are taken away as after a hand-off, and the mark comes
off its cards (`hand-off-seen.ts`). A card still in Backlog leaves the
hand-off unfinished; a board that cannot be read changes nothing. Handing off
again looks first too: with every card past Backlog it writes nothing
and says which cards are already there. A card the builder has (In
progress, Review, Done) is never written again nor closed as a
leftover, also when the other cards still wait in Backlog: it is left as
it is, and the answer names it.
Handing off again writes each remembered card anew, title and text, as
the hand-off is now (a card the factory made is its own: no second plan
added below the first); the Backlog issue an exploration started from
keeps its title and words, the plan added (or replaced) below them.
A hand-off tried again with fewer cards than before (split into fewer
parts, or one card now, Build now after a split that failed) carries on
with the first ones; each card left over is taken off the board and
closed as not planned, replaced by the hand-off's first card (a note on
both), its hand-off marks taken off, and forgotten.

## Checked

`packages/server/test/hand-off-on-board.test.ts`: cards moved to To do by
hand (all, one still in Backlog, moved on or closed, a hand-off under way, a
board that cannot be read); handing off again with every card past Backlog,
with one card In progress, and with a leftover In progress.
