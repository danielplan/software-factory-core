# Lessons on what the feature check cannot try

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what went wrong when a card needed a sign-in or a live AI the copy lacks, and what do we keep?

- **Say it at the plan step, not after the build.** A card that mostly
  changed an AI assistant's instructions reached the check after Implement and
  Refactor, and the check stopped it ("couldn't test") because the copy had no
  stand-in and no signed-in account: a whole run lost, the card stopped for
  the owner. Keep: the plan compares the main flow with the stand-ins the
  product declares (`standIns`) and writes "Feature check limited" in its
  Testing (`plan/with-prototypes.md`); the check then does what it can and
  never stops the run for it
  ([card 526](../../../factory/runs/issue-526-feature-check-limited.md),
  [the limited check](../features/limited-feature-check.md)).
- **"Needs live AI" was a guess that nobody had tried.** Two cards ended Not
  proven for it, while the demo project the check starts reaches the
  computer's signed-in `claude`: Doodle answered a technical idea for real
  within two minutes (and showed the two things that card was about), and
  the builder worked a small card in the demo project's own board and local
  git. Keep: before a check says it cannot reach something, try it in the
  copy; a product that can says so in `realAi`
  ([the real AI](../features/feature-check-copy.md#the-real-ai),
  [card 649](../../../factory/runs/issue-649-feature-check-real-ai.md)).
- **The check never makes an account.** An account made in a copy is data no
  one asked for and may be a real one. Keep: it lists what it could not try
  and how the owner tries it; the owner's try is the confirmation.
- **A sign-in the agent may not make is a sign-in the product declares.** The
  check ran with no account and no stand-in, so every feature behind sign-in
  was limited, and on one card the agent also tried the sign-in page several
  times, the first try hanging for 18 minutes. Keep: a product declares a made-up
  login (`standIns.signIn`) and creates that user itself when its stand-in
  setting is on; the agent signs in once and, when that fails, stops there and
  the check is limited; the builder adds the login in the card whose feature
  sits behind sign-in
  ([a stand-in sign-in](../features/feature-check-copy.md#a-stand-in-sign-in),
  [card 608](../../../factory/runs/issue-608-stand-in-sign-in.md)).
- **A heading is the signal, so a stale one holds a card back.** The hand-over
  reads the run file's `### Feature check limited` section
  (`builder/limited-check.ts`) to leave the card in Review instead of merging
  on green. A later check that is no longer limited must take the section out
  (`check-feature/limited.md` says so), or the card never merges by itself.
  Keep: a signal in a file is written by one step, and the step that changes it
  removes it.
- **Not built, on purpose:** a stored "limited" field and a "Confirmed"
  button per untried part. The card's comment and the pull request carry the
  list; a button needs a design (Doodle's) and a field on the card.
