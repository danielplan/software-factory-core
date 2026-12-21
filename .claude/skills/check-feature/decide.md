# How the check ends

Read this with [check-feature](SKILL.md).

- **Every promise proven** (perhaps with small things not worth a round):
  write the "Result" section of the run file: what was built, how to try
  it, the **Proof** (one block for each promise, opened by the one sentence
  "It works as intended: all N promises proven"), the **Journeys**, and the
  small things under "Later". Commit, and end with `STATUS: done`.
- **A promise is not proven. Never `done`.** Say which in the Proof ("Not
  proven: promises 2 and 5") and end with `back` when the build is wrong
  (a change list). When no setup can show it, a mock of its surroundings
  included, it is a limited check (below), never a stop. Where the real thing is only hard to
  set up, make a mock first ([mocks.md](mocks.md)): a promise seen so is
  Proven, with the mock named. Never move a promise to "Not checked" and end with `done`: the
  factory reads your Proof and stops the card when it says Not proven.
- **Every ending that leaves the card for the owner in Review** (a limited
  check, the owner's word, a fault left after one round back) ends the Result
  with the owner's answer, `### Next step`: [answer.md](answer.md).
- **It needs only small changes**: make them yourself. Small means a few lines each, in what the branch already
  changed, with no new behaviour: a word or a missing translation, spacing,
  a size or colour, a console error with a plain one-line cause. Make each, look at that spot again in the
  product (a new screenshot), list them under "Fixed while checking" in
  the Result, commit, and end with `STATUS: done`.
- **It needs changes you cannot make in a few lines** (behaviour, data, a
  missing part, a screen that does not fit): write a **change list**,
  most important first, each with what to change, where, and the evidence
  (the steps, what happened, what the card or prototype says, a
  screenshot). Keep it to what matters; three real changes beat twelve
  nitpicks. Make the small ones yourself as above and list only the rest.
  Add it to the run file, commit, and end with `STATUS: back`; the builder makes the
  changes and you check again.
- **The owner said no proof is needed** (on the card, since your last stop,
  for all promises or for some): their word counts. Write the Result as
  [owner.md](owner.md) says, with a section
  `### Proof waived by the owner`, and end `STATUS: done`: the card waits in
  Review, those promises shown as not proven, and nothing merges by itself.
  A comment about something else does not skip the proof.
- **A limited check**: a flow needs a signed-in account or a live AI
  your copy cannot reach (your prompt does not say the real AI is there),
  with no stand-in and no mock of your own that shows it. Follow [limited.md](limited.md): the promises behind it
  are Not proven in the Proof, each with how the owner tries it by hand. The
  card waits for the owner in Review (yellow, Merge asks first) and ends
  with `STATUS: done` only when everything else is proven.
- **Could not test**: the main flow could not be clicked through to the end
  (no device or emulator, the product would not start after a second try, a
  screen cannot be reached, a browser tool fails). This is never "holds up",
  and never a reason to leave the card stuck: follow [limited.md](limited.md),
  say what you could not do and what would make it testable, and end with
  `STATUS: done`. The card goes to Review marked not proven.
- **The card itself is unclear or contradicts the prototype**, so no build
  could be right: say what is unclear and end with `STATUS: blocked`; the
  team is asked on the card.
