# The feature check

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does the feature check do to a card's feature, when does it say "couldn't test", and how do stand-ins let it click through flows behind a key?

The check is a step of the build line (`check-feature`, after Refactor): a
checker that did not build the feature, in a conversation of its own, uses
the running product once. It is not a second review of the code and not a
look at screens: a feature counts as checked only when its main flow was
clicked through to the end and every promise of the card was proven on screen
([the proof](feature-check-proof.md)).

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

## Repeatable checker evals

Run a saved case from the core checkout when changing the checker prompt,
skill or tools. For example, compare the empty section with the populated
control under the same promise:

```sh
npm run --silent eval:agents -- --provider codex --case checker-empty --case checker-content --trials 2
```

Use `--provider claude` for Claude Code, `--model` to select a model, and
`--help` to list cases. Codex requires app-server support for named
permissions profiles. Each trial starts a fresh local fixture. Redirect
stdout to a JSON file and attach it to the card or PR with the command and
outcome counts. The readable summary goes to stderr. Treat unavailable
trials as missing evidence. These evals run separately from offline checks
and the per-card feature check.

## The builder's screenshots

The check's instructions list the screenshots the builder saved in the run's
folder (`issue-<card>-….png`), or say there are none. A picture the run file
names that is not in the copy is named as missing, so the check takes its own
screenshot and does not try to open it again. The card's activity says how
many the builder left (`The builder left 2 screenshots…`), so a later look
back can tell whether the builder never saved them or the factory lost them.

## What it leaves

The run file's Result has a **Journeys** list: each journey's brief steps and
what happened, reusing screenshots from Proof where they show the same result. Problems are
listed with steps to reproduce and a screenshot, as a change list. "Not tried
live" holds only what truly needs the owner (a real payment, a real outside
account), with how the owner tries it.

## Outcomes

| It found                                                                   | It ends                                             | The card                                 |
| -------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------- |
| Every promise proven, main flow clicked through                            | `STATUS: done`                                      | goes on                                  |
| Changes it cannot make in a few lines, a promise not proven                | `STATUS: back` (the change list)                    | goes back to Implement, up to two rounds |
| It needs sign-in or live AI, no stand-in                                   | `STATUS: done`, [limited](limited-feature-check.md) | waits in Review                          |
| The main flow could not be clicked through, or no setup can show a promise | `STATUS: blocked` ("couldn't test")                 | waits for the owner                      |

"Couldn't test" is `asksWhen` on the step
(`extensions/factory/flow-steps.ts`); the dashboard's step panel lists it.

## Stand-ins

The factory starts the copy's products with a screen on the copy's own ports
before the step and stops them after it (`builder/copy-servers.ts`).

- **Own ports.** Each copy holds one of 120 places on the computer
  (`placeOf` in `builder/copy-env.ts`), a hundred ports each. A place whose
  copy is gone is free again, and a real copy takes back a place that a copy
  in the temporary folder holds (tests' leftovers once held all 120, and
  copies then started on the usual ports).
- **Every product moves.** A product with a `port` moves to the copy's, other
  code too: its part gets the port and `PORT` (`other-code` kit), which the
  start command reads.
- **Products find each other.** A product's `copyEnv` is added in the copy,
  so `"{port:<id>}"` points it at another product's moved port (Kobble's own
  page: `KOBBLE_API_PORT`, read by its dev server's `/api` proxy).

The check's copy has none of the owner's keys: what it cannot reach is made up
(`standIns`) or, for the AI, the real one is used (`realAi`)
([what the copy has instead of keys](feature-check-copy.md)).

## When the products do not start

The factory starts the products before the agent runs. When one does not
answer, the step stops there and the agent is not run: the card says what the
launcher reported and the last 15 lines of each failing product's output. The owner's answer then
resumes at the check, not at Implement: a job that ended with a step stopped
for the owner goes on at that step once they answer, and the agent's steps
before it are not run again (`stoppedAtStep` in `builder/build-runs.ts`,
`resumeAt` of `walkLine`). A copy's screen that does not start is
`ScreensDidNotStart` (`builder/copy-servers.ts`)
([card 527](../../../runs/issue-527-servers-always-up-retries-resume-at-the-check.md)).
A product that makes its own folder inside a copy's `{data}` starts because
the factory makes `{data}` itself first (`withEnv` in `builder/copy-servers.ts`).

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
