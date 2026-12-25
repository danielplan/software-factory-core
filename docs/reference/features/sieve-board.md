# Sieve's tickets on the board

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Sieve](sieve.md)

**Type:** Reference · Answers: how are Sieve's tickets written to the team's board, and what happens to issues that were there already?

A ticket is an issue on the team's board ([decision
0921](../../decisions/0921-sieve-is-an-open-agent.md)),
written once when it is new and once when Sieve's words change. Its group is a
label `group: …`, Next is a label. Sieve's own tickets carry a hidden mark and
are not read back as signals. Somebody else's issue keeps its text: alone it
is the ticket and only gets a group; joined by more signals, Sieve writes a
ticket of its own and the old issues are closed "Moved into #N" on hand-off.
When the board cannot be reached the page says "not on the board yet" and it
is sent once later. Things from before this change stay on the computer until
the team presses **Put these on the board**.

A ticket another computer wrote is on the page too (`others.ts`), with its
group and the group's icon, which the label's description keeps. Its signals
stay over there; Sieve here adds its own and never writes over it.
