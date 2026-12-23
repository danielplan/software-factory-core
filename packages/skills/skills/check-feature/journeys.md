# Journeys: how to walk them and what the Result lists

Read this with [check-feature](SKILL.md).

## Writing them

Start with the main changed path and add paths when needed to prove an
explicit promise or check a plausible regression. One journey can prove
several promises. Let observations guide follow-up: if saving succeeds but
the list shows stale data, open the item again and see where the change was
lost. A small change can need just one journey.

## What else it reaches

A card is checked where it says it changes, and also where it can change
without saying so. Do this after reading the run file and the diff, before the
journeys above are final.

- **Find the screens in reach.** Start from "Reach" in the run file, then check
  it against the diff: data whose limits loosened (longer words, more items, a
  new state) shows on every screen that prints it; a shared component or style
  shows on every screen that uses it. Search the code for the field or the
  component, as the builder should have. A screen the builder missed is a
  finding too. "Reach: nothing beyond the card" with a diff that says
  otherwise is the same.
- **Choose representative screens.** Try a screen with the data most
  likely to expose the regression. Add another if it uses the change
  differently or the first check exposes a problem that may reach it. Use
  existing demo data when it provides a realistic case.
- **Main against the copy, side by side**, for a shared screen: the same
  screen, the same data and the same width, then look at both pictures
  together. Main's picture is the builder's `issue-<card>-before-<screen>.png`
  in the run's folder, or main's address when your prompt names one. When
  neither exists, say in the Result that it was not compared with main, and
  judge the copy by the card and the diff.
- **Judge, do not diff pixels.** What would a person notice: text cut off or
  wrapping oddly, a column pushed out, an overlap, a state that looks broken,
  something moved, missing or doubled. A shifted pixel is not a finding.
- **Anything that changed without the card meaning it is a finding:** fix it in
  place when it is small (a few lines, in what the branch changed), otherwise
  send it back in the change list. Mention any relevant coverage gap in the Result.

## Walking them

- Start from the product’s normal entry point and use its own controls.
  Seed local data when the controls cannot put the product in the needed
  state. Use different inputs when they exercise behavior that matters.
- Watch the visible result of each meaningful action. Inspect the console
  and failed requests at meaningful checkpoints and when something looks
  wrong. Use those signals to decide what to try next.
- A problem is written down at once with its steps to reproduce and a
  screenshot.
- Screenshots: `browser_take_screenshot` with `filename` set to the full path
  your prompt gives in the run's folder
  (`…/factory/runs/issue-<card>-<situation>.png`), then open that same path
  with Read to look at it. Never write a script or edit a test to take one.
- **A page of your own** (a mock, a trial page) is one file, opened straight
  from disk, with no server: see
  [building-screens.md](../factory/building-screens.md#a-page-of-your-own).
- **No browser this turn.** When your prompt says the browser did not
  start (under "No screenshots this turn"), there are no browser tools and
  no screenshots. Reading the code and running the product's tests do not
  prove what a person sees ([proof.md](proof.md)): every promise about the
  screen is **Not proven**: a limited check ([limited.md](limited.md)),
  saying that the browser did not start and what would make it testable. Never build
  a screenshot tool of your own: nothing it makes is worth the time it takes.

## Stand-ins

Where your prompt says **the real AI is there**, the AI is no stand-in: use
it ([real-ai.md](real-ai.md)).

The factory runs your copy's products with **stand-ins** for what needs a
key or an account (an AI service's answer, the code host) when the product
declares some (`standIns` in its `product.json`); your prompt lists them
under your copy's products. Click the flows behind them through to the end
against those answers, and say in the Result that the answers were
stand-ins. A stand-in sign-in (a made-up user and password your prompt
lists) is for the product's real sign-in page: sign in once with it, take
your screenshots after signing in, and name it in the promise's `Mocked` line;
a promise behind sign-in is then proven, not limited. When that one sign-in
fails, do not try again and do not make an account: the check is limited
([limited.md](limited.md)). Where there are none, or one is not enough, you may make a mock of
your own for what surrounds the change (a made-up release, a local git
repository as the remote, an answer changed in the browser, a clock) and
name it in the promise's block ([mocks.md](mocks.md)); what the card
itself changes is never mocked. Never look for a real key or make an account.
With neither a stand-in nor a mock, check what the product does around the
service (what it would send, how it handles an answer through its tests, what a
person sees while the key is not set) and make the check limited
([limited.md](limited.md)).
"Not tried live" holds only what truly needs the owner (a real payment, a
real outside account), with how they try it.

## The Result's Journeys

The Result's **Proof** ([proof.md](proof.md)) comes first: it holds each
promise of the card with its verdict. The Journeys below say how you walked
the product to get there, with the console and the network.

One entry per journey you walked:

```
### Journeys

1. **A person wants to hand a signal off.** Steps: open Signals, pick the
   first, click Hand off, confirm. Happened: the card appeared on the board
   and the signal showed "Handed off". No console errors.
   ![the signal after hand-off](factory/runs/issue-<card>-hand-off.png)
```

Each entry briefly says what you tried and what happened. Mention relevant
console or network findings. Reuse evidence from Proof when it shows the
same result. For a problem, include reproduction steps and a screenshot.

A journey for a screen in reach that the card does not name says so ("in
reach, not in the card"), names the screenshots of main and of the copy side
by side, and says what differs and whether the card meant it.

When a journey needs a product restart, use the scoped restart command in
your prompt. It waits for the replacement to answer while other products
keep running. Verify the result in your browser.
