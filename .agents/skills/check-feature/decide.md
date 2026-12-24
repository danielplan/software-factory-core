# How the check ends

Read this with [check-feature](SKILL.md). Before you end, write your notes in
the run file (the **Journeys**, "Fixed while checking", small things under
"Later") and commit. Then call `finish`; what decides is what you give it
([proof.md](proof.md)).

- **Every promise proven** (perhaps with small things not worth a round):
  `done`, with every promise in `promises` and what was built in
  `description`.
- **A promise is not proven.** Report it as `not-proven`, never as something
  softer. When the build is wrong, end `back` (a change list). When no setup
  can show it, a mock of its surroundings included, it is a limited check
  (below), never a stop. Where the real thing is only hard to set up, make a
  mock first ([mocks.md](mocks.md)): a promise seen so is proven, with the
  mock named. A `done` with a promise `not-proven` stops the card, unless the
  check was limited, the owner waived the proof, or a fault is left after one
  round back.
- **Those three leave the card for the owner in Review**: give them the
  answer, `next_step` ([answer.md](answer.md)).
- **It needs only small changes**: make them yourself. Small means a few lines
  each, in what the branch already changed, with no new behaviour: a word or a
  missing translation, spacing, a size or colour, a console error with a plain
  one-line cause. Make each, look at that spot again in the product (a new
  screenshot), list them under "Fixed while checking" in the run file, commit,
  and end `done`.
- **It needs changes you cannot make in a few lines** (behaviour, data, a
  missing part, a screen that does not fit): end `back`. `changes` is the
  **change list**, most important first, each with what to change, where, and
  the evidence (the steps, what happened, what the card or prototype says, a
  screenshot). Keep it to what matters; three real changes beat twelve
  nitpicks. Make the small ones yourself as above and list only the rest. The
  builder makes the changes and you check again.
- **The owner said no proof is needed** (on the card, since your last stop,
  for all promises or for some): their word counts. End `done` with `waived`
  ([owner.md](owner.md)): the card waits in Review, those promises shown as
  not proven, and nothing merges by itself. A comment about something else
  does not skip the proof.
- **A limited check**: a flow needs a signed-in account or a live AI your copy
  cannot reach (your prompt does not say the real AI is there), with no
  stand-in and no mock of your own that shows it. End `done` with `limited`
  ([limited.md](limited.md)): the promises behind it are `not-proven`, each
  with how the owner tries it by hand. The card waits for the owner in Review
  (yellow, Merge asks first).
- **Could not test**: the main flow could not be clicked through to the end
  (no device or emulator, the product would not start after a second try, a
  screen cannot be reached, a browser tool fails). This is never "holds up",
  and never a reason to leave the card stuck: it is a limited check too. Say
  in `limited` what you could not do and what would make it testable.
- **The card itself is unclear or contradicts the prototype**, so no build
  could be right: end `needs_you` and ask what is unclear; the team is asked
  on the card.
