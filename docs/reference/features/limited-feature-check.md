# A limited feature check

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: what happens when a card's main flow needs a signed-in account or a live AI model that the check's copy does not have?

A card can depend on what the copy cannot have: a signed-in account, or a
live AI model (a card that changes what a product's AI assistant says). The
copy has none of the owner's keys and no ready-made account, and the check
never makes an account itself. This used to end `STATUS: blocked` ("couldn't
test") after the whole build, with the card stopped for the owner
([card 526](../../../factory/runs/issue-526-feature-check-limited.md)). Now:

- **The plan says it first.** The plan step compares the card's main flow
  with the stand-ins the product declares and writes "Feature check limited:
  needs sign-in" (or "needs live AI"), with the reason, in the plan's Testing.
  A product that has the stand-in is not limited; for sign-in that is a
  declared made-up login (`standIns.signIn`,
  [a stand-in sign-in](feature-check-copy.md#a-stand-in-sign-in)).
- **The check does what it can** (reachable pages, the product's tests,
  screenshots), never stops the run for it, and adds a section
  `### Feature check limited` to the run file's Result: the reason, and each
  part it could not try with how the owner tries it. It ends `STATUS: done`
  (`check-feature/limited.md`).
- **Its untried promises are Not proven** in the Proof, each with the reason,
  and show yellow in Review ([merging](merging.md#when-something-is-not-proven)):
  this is the one case where a promise Not proven goes with `done`
  (`build-line.ts` lets a limited check pass).
- **The card waits for the owner.** When the checks pass, the hand-over
  (`builder/hand-over.ts`, reading `builder/limited-check.ts`) opens the pull
  request but does not merge on green; the card goes to Review
  ("review-ready") with the section's text. An owner's own "merge" still
  merges.
- **A check that cannot look at all** (no device or emulator, the app will
  not open, no browser) is never a stop. When it ends asking for a setup
  anyway, or the copy's products do not start, the factory writes the section
  itself and the card goes to Review marked not proven, so Merge asks first
  ([decision 0106](../../decisions/0106-a-card-that-cannot-be-checked-goes-to-review.md)).
  The next check of the card starts without the factory's section.
- **A broken part** is told on the card; it goes back to To do like any
  change the owner asks for, is built again and checked again.

Where the copy reaches the real AI (`realAi` in the product's `product.json`),
an AI is no reason to be limited: the check uses it for real
([the real AI](feature-check-copy.md#the-real-ai)).
A product that declares none and needs a key stays limited as above.
A feature behind sign-in is limited only when the product has no stand-in
sign-in, or the one sign-in the agent tries with it fails; the builder adds the
stand-in sign-in in the card that builds such a feature.

Not built: a stored "limited" field on the card and a "Confirmed" button for
each untried part. The section in the card's comment and the pull request is
what the owner works from.
