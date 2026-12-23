# Lessons on proving every promise of a card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what went wrong when a card passed its feature check without anyone seeing what it promised, and what do we keep?

- **A proxy is not the promise.** A card asked that switching the situation
  show new data. Its check counted a reload, a rising world version and an API
  answer as success, while its own report listed "Visible data change in the
  frame" under "Not checked": the demo page never read the world, and the
  before and after pictures differed only in the highlighted chip. The
  step ended `done`, the pull request showed green, and the promise was
  never seen. A card with no browser at all passed the same way before it.
  Keep: the check lists every promise of the card first and proves each one
  on screen, with the steps, what it saw (a screenshot before and after that
  really differ) and a verdict; a reload, a version or an API answer is
  never proof of what a person sees
  (`check-feature/proof.md`).
- **"Passed, but not checked" says nothing.** A report that holds the
  card's main promise under "Not checked" and ends `done` is a pass nobody
  can tell from a real one. Keep: the Proof opens with one plain sentence,
  "It works as intended: all N promises proven" or "Not proven: promises 2
  and 5", and a promise not proven never ends `done`: the build is wrong
  (`back`) or no setup can show it (`blocked`).
- **When the setup cannot show it, make one that can.** A prototype that
  never reads the data cannot show data changing; picking harder does not
  help. Keep: the check looks at what each promise needs on screen before it
  walks anything, makes a setup that can show it (made-up data, a page that
  reads it) or blocks, never swaps the promise for an easier one.
- **The factory reads the promises, not the `done`.** A checker's `done`
  can be wrong, so the build line looks at each promise it reports and stops
  the card when one is `not-proven` (`builder/not-proven.ts`); a finish with no
  promises (the shape of #571's report) is refused; the limited check ([limited
  check](../features/limited-feature-check.md)) is the one exception, as its
  untried promises are the owner's to try. Keep: a rule that matters is
  enforced where the work is handed on, not only written in a guide.
- **One question, one rule.** The stop gate read every "Not proven" in the
  run file, the review note only the Proof, so a proven card stuck on an old
  note. Keep: both read the check's promises, from one place
  ([card 707](../../../factory/runs/issue-707-proven-card-not-stuck.md)).
- **Test the guard on the shape of the failure, not on the rule.** The first
  guard stopped only a Proof that said Not proven, so a report shaped like
  #571's (no Proof at all, the promise under "Not checked") still ended
  `done`; the feature check of this very card found it. Keep: the test
  gives the old report's shape and runs the whole line on it
  ([card 623](../../../factory/runs/issue-623-promise-seen-not-proven.md)).
- **A stricter step changes every test that fakes it.** Once a check needs
  promises, each pretend check that answered `done` was stopped. Keep: the test
  helpers finish with one proven promise when a pretend check says nothing of
  its own (`test/pretend-finish.ts`, used by `setUp`), and
  the factory skips the check on a branch that changes nothing, as there is
  nothing to prove (`builder/check-ends.ts`).
- **Doubts must reach the one who merges.** A builder's "untested" or "not
  opened in a browser" sat in the pull request's text while Review showed
  green. Keep: what touches a promise goes in the finish's `not_proven`; the proof list and those lines ride on the review-ready note,
  so the card in Review shows a yellow mark and the proof (promise, verdict,
  screenshot), and Merge, Merge all and Sprocket's Merge ask first
  ([merging](../features/merging.md)).
- **Not built, on purpose:** a verdict stored apart from the note (the note
  already carries it with the card), and a Board gallery card for it: the
  gallery holds the exploration board's cards, and this mark is on the
  Factory page.
- **A formatting slip is not a missing proof.** A check wrote a full Proof,
  six promises each with a Verdict, but without the word "Promise:" in front
  of each, and the factory said "its Result has no Proof", twice; the owner
  wrote that no proof was needed and the next check was stopped for the same
  reason. Reading more shapes and asking for the text again only moved the
  problem. Keep: the check gives its promises as typed fields and the factory
  writes the Proof ([an agent's answer](an-agents-answer.md)).
- **When the real thing is hard to set up, mock its surroundings.** The same
  card needed a release and a remote the check's copy never has. Keep: the
  check makes a stand-in for what surrounds the change (never for what the
  card changes), names it, and the promise is Proven with the mock beside it;
  and the owner's word that a proof is not needed counts, judged by the
  checker and shown in Review as not proven.
  A mock rides on the promise's `why` in the proof mark, so Review shows it
  with no new field; the owner's waiver is a field the checker fills
  (`waived`), never words matched in the comment
  ([card 640](../../../factory/runs/issue-640-feature-check-mocks-owner-formatting.md)).
- **A skill page has the page limit too.** Adding the mock and owner rules to
  `check-feature/proof.md` took it past 1,200 words and the commit was
  refused; they live in `mocks.md` and `owner.md`, linked from `proof.md`.
  Check the size before adding to a guide that already has several rules.
- **One voice decides the mark.** Five cards in Review all said "Not proven":
  the builder's own doubt ("not opened in a browser") set the mark although the
  check had proved all six promises, two headings in a row read as an empty
  list, and a long line was cut. Keep: the builder's doubts go to the check to
  settle; with a check only its promises not proven (and the owner's word) are
  what was not seen; the check gives `look_at` and `try_it` for
  each, so the board says "1 of 10 not seen" and what
  ([card 648](../../../factory/runs/issue-648-not-proven-mark-says-what.md)).
- **The same mark can mean three different things.** Three cards in Review all
  said "Not proven": one needed only a merge, one a look after it, one a real
  second check. The owner was stuck. Keep: the check, which knows what it tried,
  writes one answer (merge, merge and look after, try it first, check again,
  broken) with a plain sentence of what could happen; the factory corrects an
  answer that cannot be right, and each answer has one main button
  ([review answer](../features/review-answer.md),
  [card 655](../../../factory/runs/issue-655-review-says-what-next.md)).
