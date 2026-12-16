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
- **A factory writes to the card before it knows it won.** The status line
  and the "started" comment go up at the first step, and the claim is checked
  four seconds later, so the factory that loses has already written both.
  Keep: the loser deletes its own two comments before it leaves
  (`builder/claim.ts`, `StatusKeeper.drop`), and tries once only: a retry
  could take an earlier round's start, which the winner's claim may stand on.
  A failed deletion goes to the activity and the factory still leaves; a
  second computer's status then stays until someone removes it (not measured
  on real GitHub: only the test's stand-in board was used)
  ([card 457](../../../factory/runs/issue-457-loser-takes-status-away.md)).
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
- **A record kept only by the run that makes it drifts from the board.** An
  exploration was marked handed off only at the end of its own hand-off run,
  so cards a person moved to To do (or `gh project item-edit`) left it
  "unfinished" and its Hand off again would rewrite a card the builder had.
  Keep: a record that follows cards looks at the board when it is read
  (`hand-off-seen.ts`), not while its own run works, and never on a board
  that failed to read; a write that would change a card first asks where it is
  and leaves one the builder has alone (card 458).
- **Words that name where a card is go stale.** A toast said "in To do" for a
  card In progress. Keep: say a stage only where the answer carries it; where
  the page merely saw the change, use words that name none.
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
- **A card is given its pull request only where the board reads it.** The
  snapshot (`snapshot.ts`, `pullRequestOf`) finds the pull request for cards
  in Doing and Review, so a card in To do had none, and the build prompt,
  which lists the card's and the pull request's comments together
  (`reviewTimeline`), missed what the owner wrote on the pull request when
  they asked for a change. Keep: a card in To do that was built before (it
  has a `review-ready` note) reads its pull request when it is open; one that
  is not open stays out, or a merged one would move the card to Done instead
  of building the change. Any prompt that shows the owner's words takes them
  from `reviewTimeline`, never from the card's thread alone
  ([card 607](../../../factory/runs/issue-607-owner-request-in-build-prompt.md)).
- **A board with no events shows the builder's moves only when told.** The
  board on this computer sends no events, so a card the builder took stayed
  in To do on the page, with the chip "Building", until "Read it again": the
  builder's own steps read the board again only when the whole job ended.
  The build line now tells the board at each step (`onStep` of `Jobs.run`),
  for every kind of board, with no polling. Keep: whatever moves a card on its
  own (taking it, a step) must also ask for a reading, since only a code host
  with live events tells the page for it
  ([card 656](../../../factory/runs/issue-656-five-small-fixes.md)).
