# Lessons on what Try it cannot try

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what went wrong when a card needed a sign-in or a live AI the copy lacks, and what do we keep?

- **"Needs live AI" was a guess that nobody had tried.** Two cards ended not
  proven for it, while the demo project reaches the computer's signed-in
  `claude`. Keep: before saying something cannot be reached, try it in the
  copy; a product that can says so in `realAi`
  ([the real AI](../features/feature-check-copy.md#the-real-ai),
  [card 649](../../../factory/runs/issue-649-feature-check-real-ai.md)).
- **Never make an account.** An account made in a copy is data no one asked for
  and may be a real one. Keep: the line stays open and says how a person can
  see it.
- **A sign-in the agent may not make is a sign-in the product declares.** Every
  feature behind sign-in went untried, and once the agent tried the sign-in
  page several times, the first hanging for 18 minutes. Keep: a product declares
  a made-up login (`standIns.signIn`) and creates that user itself when its
  stand-in setting is on
  ([a stand-in sign-in](../features/feature-check-copy.md#a-stand-in-sign-in),
  [card 608](../../../factory/runs/issue-608-stand-in-sign-in.md)).
- **Not being able to look is never a stop.** A card stopped for want of a way
  to check after a whole build
  ([card 526](../../../factory/runs/issue-526-feature-check-limited.md)). Keep:
  open lines, and `needs you` when a mistake would do harm
  ([Try it, the step](../features/feature-check.md#when-it-cannot-look)).
