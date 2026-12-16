# Journeys: how to walk them and what the Result lists

Read this with [check-feature](SKILL.md).

## Writing them

From the card, 3 to 6 paths, each "a person wants to …": the main path of
every flow the card adds, then wrong or empty input, cancel and back, a
reload in the middle, and the screens around it (the list it adds to, the
page that links to it, the step after it). A small card has three; a large
one up to six. Say them in one line each before you start.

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
- **One journey for each screen in reach that the card does not name**, in the
  same shape as the others ("a person wants to see the basket with a long
  product name"). Start where a person would, with data that meets the hard
  case: long words, many items, the new state. When the product's demo data
  holds such cases (a gallery, a long record), use it rather than making data.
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
  send it back in the change list. The Result says which screens were looked at
  and which were not.

## Walking them

- Start where a person would start, not from a direct link.
- Try each journey with different data where it matters: nothing, one,
  many, long text. Make the data through the product's own screens and
  buttons; write demo files only for what no screen can make.
- After **every** action, not once at the end:
  - read the console (`browser_console_messages`) and the failed requests
    (`browser_network_requests`): an error, a new warning, a request that
    failed or answered with an error;
  - look at the screen: error text, a layout that jumps, text overlapping,
    cut off or shown twice, a control that does nothing when clicked, a
    wrong state after the action (a count, a list, a button still enabled,
    a message that stays).
- A problem is written down at once with its steps to reproduce and a
  screenshot.
- Screenshots: `browser_take_screenshot` with `filename` set to the full path
  your prompt gives in the run's folder
  (`…/factory/runs/issue-<card>-<situation>.png`), then open that same path
  with Read to look at it. Never write a script or edit a test to take one.
- **No browser this turn.** When your prompt says the browser did not
  start (under "No screenshots this turn"), there are no browser tools and
  no screenshots. Reading the code and running the product's tests do not
  prove what a person sees ([proof.md](proof.md)): every promise about the
  screen is **Not proven**, and the check ends `STATUS: blocked`, saying
  that the browser did not start and what would make it testable. Never build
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

Each has its steps, what happened (with what you saw in the console and the
network), and a screenshot of its end, and of any problem. Problems found are
listed with steps to reproduce and a screenshot, as in a change list.

A journey for a screen in reach that the card does not name says so ("in
reach, not in the card"), names the screenshots of main and of the copy side
by side, and says what differs and whether the card meant it.
