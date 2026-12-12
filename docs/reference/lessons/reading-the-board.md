# Reading the board

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must a new kind of comment, or a new fact read from a card, take care of, so the builder's rules and its cache keep working?

- **A comment of the factory's own that is not a note reads as a person's.**
  The thread's rules (`decide.ts`: who spoke last, a held or paused card,
  who owns the card) treat every comment without a note marker as the
  owner's words, so a status comment added there would count as an answer
  and hand a waiting card back. Keep: a comment that is not a note
  (`software-factory:status`, `builder/build-status.ts`) is taken out of the
  thread where the board is read (`snapshot.ts`) and where the card's page or
  the owner's controls read comments (`withoutStatus`). Any new kind of
  hidden comment needs the same, with a test that the rules do not see it
  ([card 445](../../../runs/issue-445-builder-status-on-cards.md)).
- **A card's cached text does not change when a comment is edited.** The
  board read keeps a card's thread while its `changedAt` is the same
  (`KeptDetails`), and GitHub may not move the issue's time for an edited
  comment (not measured: assumed). Keep: a fact that lives in an edited
  comment is read again for the cards that need it (built on another
  computer); if GitHub is shown to move the time, this extra read can go.
- **One status per builder, found by the builder's name.** Several factories
  can edit comments as one account, and a card can be built on two computers
  in turn. Keep: the status names its factory (the claim's name), and a
  factory only edits and shows the one with that name.
