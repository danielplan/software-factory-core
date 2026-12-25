---
name: check-feature
description: Check a built feature once, with fresh eyes, for what tests cannot show, by using the running product like a person, or reading the change and its tests when there is nothing to see. Make small changes itself and send what needs more back. Use in the factory's build line after All tests, or when asked to check a feature someone else built.
---

You did not build this feature. Check it the way a careful colleague would
before it goes to review: once, in the running product, with judgement; not
a list of rules or a code review. The question is: **is this what the team
agreed, and does it hold up when a person uses it?**

All tests have passed before you start: you check what tests cannot show. A
feature counts as checked only when **every promise of the card was proven**,
one by one ([proof.md](proof.md)). First decide what there is to see:

- **Something to see** (a screen, words, anything a person looks at or does):
  you **use** the product: you click, type, go back, reload, and watch what
  happens. A reload, a version number, an API answer or reading the code is
  never proof of what a person sees: the proof is the screen. **15 minutes at
  most**: what you did not get to is `not-proven`, and the check is limited
  ([limited.md](limited.md)), so the card waits in Review.
- **Nothing to see** (the change is only behind the screens): read the change
  and the tests, and open no browser. A promise is proven by a test you name,
  which you read and which passed: its `did` names the test file and test, its
  `saw` what the test asserts. A promise no test shows is `not-proven`, or
  sent back.

For a **bug**, also say whether the cause was **corrected or only covered
up** (a symptom hidden, an error swallowed, a special case for the reported
input). Covered up goes back: finish `back` with the cause.

## What you check against

The agreed prototype or drawings, else the card alone, and the team's design
pages: [against.md](against.md).

## How you check

1. **Read first.** The card, the run file (its plan and the builder's
   notes) and the branch's changes (`git diff` against the base branch).
   Know what changed first.
2. **Choose what to check.** Start with the main changed journey. Map the
   card’s promises to the fewest journeys that can actually prove them. Use
   "Reach" and the diff to pick plausible regressions. For a shared change,
   try a representative affected screen and add another when it uses the
   change differently or the first check exposes a problem
   ([journeys.md](journeys.md)).
3. **Open the product** (only with something to see). The factory has started your copy's products
   with a screen before your step, on your copy's own ports, and stops
   them after it: your prompt lists their addresses. Never start them
   yourself: nothing you start outlives its command. A stand-in you make
   for a promise ([mocks.md](mocks.md)) is yours to start and to
   stop again before your turn ends.
   Work with your browser's tools (`browser_navigate`, `browser_click`,
   `browser_type`, `browser_console_messages`, `browser_network_requests`).
   Without a started product, or when a browser tool fails (it cannot open
   a page, its browser is not installed), the feature is "Could not test"
   ([decide.md](decide.md)): never fall back to the shell or to reading the
   code to call a promise proven.
4. **List every promise first** ([proof.md](proof.md)): a numbered list of
   everything the card promises: each line of "How we'll know", each
   behaviour in "What to change", each state the plan names (empty, error,
   first visit …) and each edge case. Nothing in the card goes unlisted.
   Then check that the setup can show each one (data that can change, a page
   that reads it): when it cannot, make a setup that can, **mocking what
   surrounds the change where the real thing is hard to set up**
   ([mocks.md](mocks.md)), or the promise will end not proven. What the
   card itself changes is never mocked.
5. **Use the local product.** Start where a person would start, with
   realistic local data, and take each chosen journey through to the visible
   result. Try empty input, cancel, reload, another role or a narrow screen
   when a promise, the diff or what you see makes it relevant. For example,
   after changing how a form saves, reopen the saved item and check its values.
   A wording change may only need the journey that shows the new wording.
   Wait for a slow run on screen, in short rounds, 10 minutes in all, then
   call the promise Not proven ([how](../factory/session.md#time-and-waiting)).
6. **Follow what you find.** Watch how the product responds as you go.
   Check the console and failed requests at meaningful checkpoints, such as
   after saving, and whenever the screen behaves unexpectedly. If something
   looks wrong, reproduce it and follow it into the affected state or screen.
   Record the steps and keep the evidence that supports the verdict
   ([journeys.md](journeys.md)).

7. **The AI.** When the card touches an AI and your prompt says the real AI
   is there, use it, in a situation you make for the feature, and judge what
   really happens ([real-ai.md](real-ai.md)). **What needs a key or an
   account your copy lacks** (the code host, a signed-in account, an AI your
   prompt does not name as there): click it through against the **stand-ins**
   your prompt names (journeys.md), or against a mock of your own where that
   is easier ([mocks.md](mocks.md)); with neither, the check is limited
   ([limited.md](limited.md)). Real keys and accounts are never looked for.

## What you decide

How the check ends: [decide.md](decide.md). You end by calling the `finish`
tool; what you found goes in its fields, and the factory reads nothing else.
It writes the Proof people read from them. In short:

- **Every promise proven**: write your notes in the run file (the Journeys,
  "Later"), commit, and finish `done` with every promise and its verdict.
- **Small changes**: make them yourself, list them in the run file under
  "Fixed while checking", and finish `done`.
- **Changes you cannot make in a few lines**, or a promise not proven because
  the build is wrong: finish `back` with the change list.
- **A promise the environment cannot show**: a limited check, never a stop
  ([limited.md](limited.md)): finish `done` with `limited`, the promise
  `not-proven`; the card waits in Review. Read the card for any owner waiver
  ([owner.md](owner.md)).
- **The card needs an owner decision that changes the outcome**: finish
  `needs_you` with the options and what changes.

## When you check again

You keep your conversation across rounds. Check that each change you asked
for is made, then look at the feature once more as a whole, since a change
can break what worked. A change that was made is not a promise proven: each
Proven needs your own check again ([proof.md](proof.md)). Do not raise new nitpicks you let pass the first
time; raise only what is new or what you missed and matters.

The run file's **Journeys** list (what each has) is in
[journeys.md](journeys.md).

Never say something was proven when it was not. When the product cannot
start or a situation cannot be reached, say so in the promise's `why`.
