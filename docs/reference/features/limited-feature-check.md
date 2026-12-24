# A limited feature check

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: what happens when a card's main flow needs a signed-in account or a live AI model that the check's copy does not have?

A card can depend on what the copy cannot have: a signed-in account, or a
live AI model (a card that changes what a product's AI assistant says). The
copy has none of the owner's keys and no ready-made account, and the check
never makes an account itself. This used to stop the card ("couldn't
test") after the whole build, waiting for the owner
([card 526](../../../factory/runs/issue-526-feature-check-limited.md)). Now:

- **The plan says it first.** The plan step compares the card's main flow
  with the stand-ins the product declares and writes "Feature check limited:
  needs sign-in" (or "needs live AI"), with the reason, in the plan's Testing.
  A product that has the stand-in is not limited; for sign-in that is a
  declared made-up login (`standIns.signIn`,
  [a stand-in sign-in](feature-check-copy.md#a-stand-in-sign-in)).
- **The check does what it can** (reachable pages, the product's tests,
  screenshots), never stops the run for it, and ends `done` with
  `limited`: the reason, and each part it could not try with how the owner
  tries it (`check-feature/limited.md`).
- **Its untried promises are `not-proven`**, each with the reason,
  and show yellow in Review ([merging](merging.md#when-something-is-not-proven)):
  this is the one case where a promise Not proven goes with `done`
  (`builder/not-proven.ts` lets a limited check pass).
- **The card waits for the owner.** When the checks pass, the hand-over
  (`builder/proven-step.ts`) opens the pull
  request but does not merge by itself; the card goes to Review
  ("review-ready") with the check's words. An owner's own "merge" still
  merges.
- **A check that cannot look at all** (no device or emulator, the app will
  not open, no browser) is never a stop. When it ends asking for a setup
  anyway, or the copy's products do not start, the factory writes a
  limited result itself (`uncheckedResult`) and the card goes to Review marked not proven, so Merge asks first
  ([decision 0106](../../decisions/0106-a-card-that-cannot-be-checked-goes-to-review.md)).
  Each check of a card starts without the last one's result.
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
each untried part. The text in the card's comment and the pull request is
what the owner works from.
