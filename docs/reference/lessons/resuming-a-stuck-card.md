# Lessons on resuming a stuck card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: where does a card's job go on after the owner answers, and why does the check not guess?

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
  answer, the step stops with the launcher's words and the last 15 lines of
  each failing product's output (`ScreensDidNotStart`). An agent handed a
  dead copy only guessed "the servers are down", with no reason, and the
  0.15.34 data-folder fault stayed hidden behind that guess.
- **A test that starts a product needs a folder that exists.** A product's
  own folder inside `{data}` is made by the product, never `{data}`: test
  with a start command that makes it without `recursive`
  ([card 527](../../../runs/issue-527-servers-always-up-retries-resume-at-the-check.md)).
