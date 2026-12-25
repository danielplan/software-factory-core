# Lessons on resuming a stuck card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: where does a card's job go on after the owner answers, a pause or a revert, and why does the check not guess?

- **An answer goes on at the step the card stopped at.** A job that ended with
  a step stopped for the owner is recorded in `build-runs.json`; the next job
  reads its last step (`stoppedAtStep`) and `walkLine` skips the agent's steps
  before it. Before, every answer started at Implement again: its old
  conversation was continued and told to look at the product in the browser,
  and a stuck feature check came back stuck, over and over. Keep: a step that
  must not run twice is skipped by id, once, so the check sending work back
  still reaches Implement. A card that failed after its rounds ran out is
  not "stopped" and still restarts at Implement: its answer usually asks for
  new work.
- **A step that needs the products does not run without them.** The factory
  starts the copy's products before the check agent; when one does not
  answer, the agent is not run and the launcher's words and the last 15 lines
  of each failing product's output (`ScreensDidNotStart`) are kept: the card
  goes to Review marked not proven, with those words
  ([Try it, the step](../features/feature-check.md#when-it-cannot-look)). An agent handed a
  dead copy only guessed "the servers are down", with no reason, and the
  0.15.34 data-folder fault stayed hidden behind that guess.
- **"Never a stop" has to hold in every step.** The builder carried on
  without a way to check, and the feature check after it stopped the card
  anyway. Keep: a promise about how a card ends is tried with a real card to
  the end of the line, not only in the step that was changed. The same for
  words that say something was done ("Already reported"): they follow what the
  action answered, never the fact that it was due
  ([card 794](../../../factory/runs/issue-794-stuck-cards-three-kinds.md)).
- **A test that starts a product needs a folder that exists.** A product's
  own folder inside `{data}` is made by the product, never `{data}`: test
  with a start command that makes it without `recursive`
  ([card 527](../../../runs/issue-527-servers-always-up-retries-resume-at-the-check.md)).
- **A run that could not reach Claude is waited out, not failed.** After the
  computer slept, a run ended with a lookup error and the whole step was lost.
  `retryingUnreachable` (`builder/retry-unreachable.ts`) tries again after 30
  seconds, 2 and 5 minutes; then `pauseOn` pauses only that card
  (`claude-unreachable`). Two traps: a retry goes on in the conversation only
  once it has answered (`--resume` of one that never began fails, and
  `--session-id` of one that exists is refused), so the run says when it
  answered; and a pause must not mark the conversation as resumable
  (`build-line.ts` does it only after a success). Keep: a new pause reason
  goes in four places (`PAUSE_REASONS`, the sign's type, the page's schema,
  the words in every language) and gets a card on the stand-in board
  (`scripts/kobble-demo-board.ts`) so a check can see it
  ([card 479](../../../factory/runs/issue-479-claude-unreachable.md)).
- **A prompt names a file only after looking for it in the copy.** The run
  file is written by the agent, not the factory, so a card that stopped early
  has none, and a card's column or "started" note says nothing about it. Keep:
  the build line looks in the copy (`builder/run-file.ts`) and the prompt says
  what to do when the file is not there
  ([card 729](../../../factory/runs/issue-729-resumed-without-run-file.md)).
- **The stuck mark does not say which column the card is in.** A stop writes
  its comment, sets the mark and moves the card to Backlog, each a call of its
  own, and a person can move a card too, so a stuck card may sit in Building.
  Comments keep no record of column moves. Keep: read what the builder waits
  for from the last note, not from the column (`stuckOf`)
  ([card 879](../../../factory/runs/issue-879-stuck-box-whole-question.md)).
- **What a step said is gone with its job.** A job that goes on at a later
  step skips Implement, so a description kept only in memory came out empty
  and a pull request had pictures and no words. Keep: what a later step needs
  is written on the card's branch and read back (`builder/built-file.ts`). Such
  a commit is not building: it moves the commit Implement started from, or a
  check that passed before a restart is run again
  ([card 867](../../../factory/runs/issue-867-before-after.md)).
- **Merging a reverted card's branch brings nothing back.** Main already holds
  its commits and then their revert, so an "Again" card finds its old work
  gone. Keep: revert the revert (`git revert <the revert>`), settle what main
  changed since, and read why main failed: later cards may have fixed it. The
  old run file comes back too: name it after the new card (`git mv`) and fix
  its links, or the checks refuse it
  ([card 890](../../../factory/runs/issue-890-drop-again.md)).
- **What is kept is not what this job did.** Reading the kept words back made a
  Resolve comment repeat the card's description and an old proof. Keep: the
  whole card's words (the description) and this round's (the comment) are
  passed apart, and a job that only catches up says so (`catchUp`).
