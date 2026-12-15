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
- **A board that was not read, or does not list a card, is not a card that
  closed.** Signals keeps a signal for each Backlog issue and takes it away
  when the issue leaves the Backlog (`signals/backlog.ts`); reading "gone"
  from a failed or partial read would wipe every signal at once. Keep: change
  nothing when the board has a problem; a card the board lists as closed
  leaves as dismissed, one listed in a column as fixed, one not listed at all
  stays ([card 469](../../../runs/issue-469-sieve-sorts-the-backlog.md)).
- **What the board lists as an idea also holds other cards' own.** The
  Backlog holds the builder's stuck cards and a hand-off's unfinished ones
  beside the ideas, and a card can be an issue a fix or an exploration made.
  Keep: take ideas from the `work` plug's `ideas()` (it leaves out stuck and
  unfinished cards) and leave out issues an exploration is linked to; never
  give Sieve the Backlog's issues as "open cards", or a signal is matched to
  its own issue (card 469, same run).
- **A note lets go of a card only when it is not a report.** The claim is the
  first `started` note since the factory's last note that is not a report
  (`claim.ts`: `started`, `progress`, `paused`, `held` and `replied` only
  report), so a card another factory paused stayed its own for as long as it
  paused, moving it to To do by hand did nothing, and Back to To do wrote a
  comment with no note mark. Keep: a control that hands a card over writes a
  marked `moved-back` note (Build here, Back to To do), and a new note kind
  says on purpose whether it is a report. Its words on the page are those of
  the note, so they say where the card is now ("Moved back to To do", not
  "to planning")
  ([card 447](../../../factory/runs/issue-447-build-here.md)).
- **The page knows who holds a card only while the builder is on.** The
  holder (`builtBy`) is read from the thread by the builder's work
  (`SeenBuilders`, `board-work.ts`), so with the builder off a card another
  computer holds shows neither its account nor Build here. Keep: test a
  control that depends on it with the builder on, and say so in the stand-in
  text (same card).
