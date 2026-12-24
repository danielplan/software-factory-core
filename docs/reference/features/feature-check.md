# The feature check

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does the feature check do to a card's feature, what happens when it cannot test, and how do stand-ins let it click through flows behind a key?

The check is **Try it**, a step of the build line (`check-feature`, after All
tests): a checker that did not build the feature, in a conversation of its own,
checks what tests cannot show. A feature counts as checked only when every
promise of the card was proven ([the proof](feature-check-proof.md)).

- **Something to see:** it uses the running product, 15 minutes at most; what
  it did not get to is not proven, and the card waits in Review. It is not a
  second review of the code and not a look at screens: the main flow is clicked
  through to the end and proven on screen.
- **Nothing to see:** it reads the change and the tests and opens no browser; a
  promise is proven by a test it names, which it read and which passed.
- **A bug:** it also says whether the cause was corrected or only covered up;
  covered up goes back to Build.

It is not made again when a card goes back only for the tests
([the build line](build-line.md#the-same-code-is-never-tested-twice)).

## What it does

- It reads the card, the builder’s run file and the diff, then chooses
  journeys that prove the promises and cover plausible regressions. A small
  change can need one journey. One journey can prove several promises.
- It walks the chosen journeys through the local product from the usual
  entry point, with realistic data. It adds relevant edge cases or follow-up
  based on what changed and what it observes.
- It checks the console and failed requests at meaningful points and when
  behavior looks wrong. For a shared change, it tries representative affected
  screens and expands the check when a distinct use or a finding warrants it.
- Each turn gets a browser of its own, made sure of before it starts. One
  that is missing blocks the check instead of letting it pass unseen:
  [the check's browser](feature-check-browser.md).
- With a prototype it compares against the agreed variant; without one,
  against what the card says. Small things it changes itself and lists under
  "Fixed while checking".

## Waiting for slow work

A trial or demo run is watched on screen in rounds of 30 seconds, until it
shows success or failure, for at most 10 minutes in all; then the promise is
Not proven. Every agent of the factory is refused `sleep`
(`core/src/agents/claude.ts`; Claude Code only, Codex has no such list), and
the guide says how to wait, in building too
([session.md](../../../packages/skills/skills/factory/session.md), card #775).
The 10 minutes are the guide's rule; no program counts them.

## Repeatable agent evals

The saved cases for the checker, the builder, explorations, hand-off and
the try-out, and how to run them, are on [Repeatable agent evals](agent-evals.md).

## The builder's screenshots

The check's instructions list the screenshots the builder saved in the run's
folder (`issue-<card>-….png`), or say there are none. A picture the run file
names that is not in the copy is named as missing, so the check takes its own
screenshot and does not try to open it again. The card's activity says how
many the builder left (`The builder left 2 screenshots…`), so a later look
back can tell whether the builder never saved them or the factory lost them.

## What it leaves

What it found is [its finish](feature-check-proof.md); the factory writes that
to `issue-<card>-feature-check.md` in the run's folder. The run file has a
**Journeys** list: each journey's brief steps and
what happened, reusing a promise's screenshots where they show the same result. Problems are
listed with steps to reproduce and a screenshot, as a change list.

## Outcomes

| It found                                                                   | It ends                                     | The card                                 |
| -------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------- |
| Every promise proven, main flow clicked through                            | `done`                                      | goes on                                  |
| Changes it cannot make in a few lines, a promise not proven                | `back` (the change list)                    | goes back to Implement, up to two rounds |
| It needs sign-in or live AI, no stand-in                                   | `done`, [limited](limited-feature-check.md) | waits in Review                          |
| The main flow could not be clicked through, or no setup can show a promise | `done`, [limited](limited-feature-check.md) | waits in Review                          |

## Stand-ins

The factory starts the copy's products with a screen on the copy's own ports
before the step and stops them after it (`builder/copy-servers.ts`).

Each copy has ports of its own, so two copies never meet
([starting a copy's products](copy-start.md)).

The check's copy has none of the owner's keys: what it cannot reach is made up
(`standIns`) or, for the AI, the real one is used (`realAi`)
([what the copy has instead of keys](feature-check-copy.md)).

## When no screen can be reached

A check that has no address for the product cannot click anything: it says
"couldn't test" and does not guess an address. Two things caused this on the
card that made the check use the product
([card 474](../../../runs/issue-474-feature-check-clicks-through-the-product.md)):
a port the copy's page needs was held by a program from another folder (the
owner's own dev page), so the page did not start; and the prompt named the
server's command but no address. Keep: the prompt lists an address for every
product the step has to click, and a product's stand-ins are declared before a
card relies on them. Kobble's own server declares one: a made-up board for the
demo project (`KOBBLE_STAND_IN_BOARD`, seeded by `scripts/kobble-demo-board.ts`
with the real "This computer" board, cards in In progress paused for each
reason), so a paused card can be clicked through. A flow behind its AI answers
or the code host is a [limited check](limited-feature-check.md)
([card 480](../../../runs/issue-480-paused-cards-real-reason.md)).

The checker, and Implement, can [restart a product](step-products.md).
