# What the check's copy has instead of keys

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: what does the feature check's copy have where the owner's keys and accounts are missing (stand-ins for the outside world, the real AI), and why is the AI never a pretend one?

The check's copy has none of the owner's keys. What a product cannot reach
there is either made up (a stand-in) or, for the AI, used for real.

## Stand-ins

A product declares stand-ins for what it cannot reach (the code host, a made-up
board) as `standIns` in its `product.json`: `about` says what they stand in for
and how they answer, `env` holds the settings that switch them on (`{copy}` is
filled in). The factory adds those settings only when it starts the product for
[Implement](step-products.md) or the check (`copyParts(…, { standIns: true })`
in `builder/copy-servers.ts`); the owner's app and a command an agent runs
itself never get them. The check's prompt lists the stand-ins that run, and the Result says the
answers were stand-ins. The kits' lessons say how a product makes one. Where
they do not reach, the check may mock what surrounds the change
([proof](feature-check-proof.md)).

### A stand-in sign-in

The copy has no account, and the check never makes one. A product with a
feature behind sign-in declares a made-up login instead:
`standIns.signIn` (`user` and `password`, both made up, never a real account).
The product creates that user itself when its stand-in setting is on (like
`PRETEND_AI`), never by default. The check's prompt lists the login with the
stand-in (`signInLine` in `builder/copy-stand-ins.ts`); the agent signs in once
on the product's real sign-in page, takes its screenshots after signing in and
names it as `mocked` ("stand-in sign-in"), and the promises behind
sign-in are proven, and the check is not limited. When that one
sign-in fails the agent stops there (no retries, no waiting on it) and the
check is [limited](limited-feature-check.md). A product that has none gets one
from the builder, in the same card and pull request, when the card's feature
sits behind sign-in (the kits' lessons say how); nothing is migrated for the
products that already exist, since the field is optional.

## How a card is tried by hand

A product may also say how a situation is made for the owner's **Try it**
(`tryIt`): [Try it](try-it.md). The check's prompt lists its words
(`tryItSection`).

## The real AI

Where the copy reaches an AI without a key of its own, the check uses it for
real. A pretend AI answers what it was told to answer, so it can never show
what the real one does: two cards ended "Not proven" on a guess that the AI
could not be tried, while the demo project reaches the computer's signed-in
`claude` (Doodle answered a technical idea for real, and the builder worked a
small card on the demo's own board and local git, through implement and
refactor in about a minute).

- **A product says so** as `realAi` in its `product.json`: `about` (which AI,
  what stays in the copy) and `how` (how to bring it into a situation that shows
  a feature; `{copy}` is filled in). No settings to switch on: the real `claude`
  is the default. What that AI sends as feedback from Kobble's demo goes to
  [a made-up board](feedback-board.md#in-a-trial).
- **The prompt names it** for the products the factory started, a server that
  came up behind a page too (`Started.screen` is false for it;
  `realAiSection` in `builder/copy-stand-ins.ts`, `realAiOf` in
  `builder/copy-servers.ts`). It once listed only products with a page, so
  #671's check was never told that Doodle's real AI was there and took the
  builder's word that it "needs a live AI key" (#686). The launcher passes the whole environment on, so
  a server the factory starts reaches `claude` as one started by hand.
- **The check does the rest** (`check-feature/real-ai.md`): it makes the
  situation in the copy's own project (an exploration with a technical idea, one
  small card), uses the AI as a person would, tries two or three messages when
  the promise is about how the AI behaves, and quotes what was said in the
  Proof.
- **Only the outside world is made up**: the code host, a release, Claude's
  usage limit being reached, named as `Mocked` in the Proof. Never the AI.
- **"Needs live AI" is no reason** for a promise to be Not proven where the copy
  reaches the AI. A product that declares no `realAi` and needs a key stays
  [limited](limited-feature-check.md).
- **Small and safe.** No AI run for a card that does not touch the AI, and none
  in the normal test suite. Everything stays in the copy (its own board, its
  local git, its own home folder), and the check stops what it started. A usage
  limit or an unreachable Claude pauses the card as for any run.
- **Nothing to migrate**: `realAi` is optional and the skills come with every
  upgrade.

Kobble's own server declares it for its demo project
([trying the AI in a copy](../lessons/trying-the-ai-in-a-copy.md)).
