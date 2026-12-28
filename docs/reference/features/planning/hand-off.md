# Sending an exploration to be built

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: what happens when a plan is sent to be built?

## The hand-off

**The Expert reads the plan before what the team will get is shown**, once per
exploration, so nothing is asked after a yes
([decision 1177](../../../decisions/1177-the-expert-asks-one-question-at-a-time.md)).
While it reads, the chat says **The Expert reads the plan**. Each choice it
finds is asked as one question ([Doodle and the Expert](doodle-and-expert.md#the-expert));
then what they will get says **Read by the Expert. Nothing is left open.**, or
how many points are left to Bolt, with **Hand off** and **Change something**.

**Sending only sends**, from that button, **Send it to be built**, words,
`kobble hand-off` or Sprocket's window: nothing reads or asks after it. What
the Expert found and nobody settled is written into the plan as left to Bolt,
also when it is sent while the Expert still reads. `kobble hand-off` prints
those points. When the Expert cannot look, the plan is shown and sent as
usual.

Once sent, the page keeps Plan, Doodle and Expert, and its board and plan are
read only; a running app shows its last picture, as on the ticket. Then:

1. The plan is the ticket: the one the exploration came from, moved to
   **To do**, or a new one. The board on the ticket is read only.
2. It reads the board again first and refuses when the agreement changed.
3. **The estimate** is a range from the last 30 cards Bolt built
   (`past-builds.ts`). Over the team's limit (Settings › AI models, Builder,
   "Ask before long cards") the card is made **Planned**
   ([planned cards](../factory/cards/planned-cards.md)). Only when the team asks to split it,
   two to five parts, each its own card and pull request (`split.ts`).
4. The card carries the label `explored: <title>` and, until the hand-off is
   done, `factory: hand-off not finished`
   ([unfinished hand-off](unfinished-hand-off.md)). `handoff.md` keeps a copy.
5. The exploration keeps the card's number and closes. The prototype's copy is
   removed; its branch stays and the builder starts from it
   ([decision 0003](../../../decisions/0003-build-from-the-agreed-prototype.md)).

The team sees how it goes on one card in the chat
([quiet hand-off](quiet-hand-off.md)). See also
[agreed reaches the builder](agreed-reaches-builder.md).
